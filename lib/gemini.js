// Общий код для обращения к Google Gemini. Ключ берётся из переменных окружения Cloudflare (env), в браузер не попадает.
const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const hits = new Map();

export function makeCore(env) {
  const KEY = env.GEMINI_API_KEY;
  const IMAGE_MODEL = env.GEMINI_IMAGE_MODEL || 'gemini-nano-banana-2.1';
  const LEGACY_IMAGE_MODEL = env.GEMINI_LEGACY_IMAGE_MODEL || 'gemini-2.5-flash-image';
  const TEXT_MODEL = env.GEMINI_TEXT_MODEL || 'gemini-2.5-flash';
  const API_REVISION = env.GEMINI_API_REVISION || '2026-05-20';

  /* защита: только со своего сайта и не больше N запросов в час с одного адреса */
  function guard(request, kind) {
    const url = new URL(request.url);
    const origin = request.headers.get('origin') || '';
    const allowed = env.ALLOWED_ORIGIN;
    if (allowed ? origin !== allowed : origin && origin !== url.origin) return { code: 403, msg: 'forbidden' };
    const limit = Number(kind === 'render' ? env.RENDERS_PER_HOUR || 10 : env.DESIGNS_PER_HOUR || 40);
    const ip = (request.headers.get('cf-connecting-ip') || 'x') + ':' + kind;
    const now = Date.now(), arr = (hits.get(ip) || []).filter(t => now - t < 3600e3);
    if (arr.length >= limit) return { code: 429, msg: 'rate_limited' };
    arr.push(now); hits.set(ip, arr);
    if (!KEY) return { code: 503, msg: 'no_key' };
    return null;
  }

  async function post(url, body, extra = {}) {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY, ...extra }, body: JSON.stringify(body) });
    const text = await r.text();
    let json = null; try { json = JSON.parse(text); } catch {}
    return { ok: r.ok, status: r.status, json, text: text.slice(0, 500) };
  }

  /* комната + эскиз двери -> фотореалистичное фото */
  async function editImage(b64jpeg, prompt, aspect) {
    const errors = [];
    const input = [{ type: 'text', text: prompt }, { type: 'image', mime_type: 'image/jpeg', data: b64jpeg }];
    const tries = [
      () => post(`${BASE}/interactions`, { model: IMAGE_MODEL, input, response_format: { type: 'image', mime_type: 'image/jpeg', aspect_ratio: aspect, image_size: '1K' } }, { 'Api-Revision': API_REVISION }),
      () => post(`${BASE}/interactions`, { model: IMAGE_MODEL, input }, { 'Api-Revision': API_REVISION }),
      () => post(`${BASE}/models/${LEGACY_IMAGE_MODEL}:generateContent`, { contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: 'image/jpeg', data: b64jpeg } }] }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: aspect } } }),
    ];
    for (const t of tries) {
      try {
        const r = await t();
        const img = r.ok && findImage(r.json);
        if (img) return img;
        errors.push(`${r.status}: ${r.text}`);
      } catch (e) { errors.push(String(e)); }
    }
    throw new Error('Gemini не вернул картинку: ' + errors.join(' | '));
  }

  /* подбор параметров двери по описанию */
  async function askJson(prompt) {
    const r = await post(`${BASE}/models/${TEXT_MODEL}:generateContent`, { contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } });
    if (!r.ok) throw new Error(`${r.status}: ${r.text}`);
    const txt = r.json?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
    return JSON.parse(txt);
  }

  return { hasKey: Boolean(KEY), guard, editImage, askJson };
}

/* ищет картинку в ответе любой формы (новый и старый API Gemini) */
function findImage(o, depth = 0) {
  if (!o || typeof o !== 'object' || depth > 12) return null;
  const inl = o.inlineData || o.inline_data;
  if (inl && typeof inl.data === 'string' && inl.data.length > 1000) return { data: inl.data, mime: inl.mimeType || inl.mime_type || 'image/png' };
  if (o.output_image && typeof o.output_image.data === 'string') return { data: o.output_image.data, mime: o.output_image.mime_type || 'image/png' };
  if (o.type === 'image' && typeof o.data === 'string' && o.data.length > 1000) return { data: o.data, mime: o.mime_type || o.mimeType || 'image/png' };
  for (const v of Array.isArray(o) ? o.slice().reverse() : Object.values(o)) { const r = findImage(v, depth + 1); if (r) return r; }
  return null;
}

export const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
