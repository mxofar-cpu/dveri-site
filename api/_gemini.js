// Общие функции для обращения к Google Gemini. Ключ берётся только из переменной окружения на сервере.
const KEY = process.env.GEMINI_API_KEY;
const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-nano-banana-2.1';
const LEGACY_IMAGE_MODEL = process.env.GEMINI_LEGACY_IMAGE_MODEL || 'gemini-2.5-flash-image';
const TEXT_MODEL = process.env.GEMINI_TEXT_MODEL || 'gemini-2.5-flash';
const API_REVISION = process.env.GEMINI_API_REVISION || '2026-05-20';

export const hasKey = () => Boolean(KEY);

/* ---------- защита от злоупотреблений ---------- */
const hits = new Map();
export function guard(req, kind) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  const origin = req.headers.origin || '';
  const allowed = process.env.ALLOWED_ORIGIN;
  if (allowed ? origin !== allowed : origin && !origin.endsWith('//' + host)) return { code: 403, msg: 'forbidden' };
  const limit = Number(kind === 'render' ? process.env.RENDERS_PER_HOUR || 10 : process.env.DESIGNS_PER_HOUR || 40);
  const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim() + ':' + kind;
  const now = Date.now(), arr = (hits.get(ip) || []).filter(t => now - t < 3600e3);
  if (arr.length >= limit) return { code: 429, msg: 'rate_limited' };
  arr.push(now); hits.set(ip, arr);
  if (!KEY) return { code: 503, msg: 'no_key' };
  return null;
}

/* ---------- поиск картинки в ответе любой формы ---------- */
function findImage(o, depth = 0) {
  if (!o || typeof o !== 'object' || depth > 12) return null;
  const inl = o.inlineData || o.inline_data;
  if (inl && typeof inl.data === 'string' && inl.data.length > 1000) return { data: inl.data, mime: inl.mimeType || inl.mime_type || 'image/png' };
  if (o.output_image && typeof o.output_image.data === 'string') return { data: o.output_image.data, mime: o.output_image.mime_type || 'image/png' };
  if (o.type === 'image' && typeof o.data === 'string' && o.data.length > 1000) return { data: o.data, mime: o.mime_type || o.mimeType || 'image/png' };
  for (const v of Array.isArray(o) ? o.slice().reverse() : Object.values(o)) { const r = findImage(v, depth + 1); if (r) return r; }
  return null;
}

async function post(url, body, extra = {}) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY, ...extra }, body: JSON.stringify(body) });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  return { ok: r.ok, status: r.status, json, text: text.slice(0, 500) };
}

/* ---------- редактирование фото: комната + эскиз двери -> фотореализм ---------- */
export async function editImage(b64jpeg, prompt, aspect) {
  const errors = [];
  const tries = [
    () => post(`${BASE}/interactions`, { model: IMAGE_MODEL, input: [{ type: 'text', text: prompt }, { type: 'image', mime_type: 'image/jpeg', data: b64jpeg }], response_format: { type: 'image', mime_type: 'image/jpeg', aspect_ratio: aspect, image_size: '1K' } }, { 'Api-Revision': API_REVISION }),
    () => post(`${BASE}/interactions`, { model: IMAGE_MODEL, input: [{ type: 'text', text: prompt }, { type: 'image', mime_type: 'image/jpeg', data: b64jpeg }] }, { 'Api-Revision': API_REVISION }),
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

/* ---------- подбор параметров двери по описанию ---------- */
export async function askJson(prompt) {
  const r = await post(`${BASE}/models/${TEXT_MODEL}:generateContent`, { contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } });
  if (!r.ok) throw new Error(`${r.status}: ${r.text}`);
  const txt = r.json?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  return JSON.parse(txt);
}
