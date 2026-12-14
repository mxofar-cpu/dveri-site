// Cloudflare Worker: отдаёт сайт из папки public и обрабатывает /api/*
import { makeCore, json } from '../lib/gemini.js';

const ASPECTS = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9'];

async function render(request, core) {
  const g = core.guard(request, 'render'); if (g) return json({ error: g.msg }, g.code);
  const { image, prompt, aspect } = await request.json().catch(() => null) || {};
  if (typeof image !== 'string' || !image.startsWith('data:image/jpeg;base64,') || image.length > 4_000_000) return json({ error: 'bad_image' }, 400);
  if (typeof prompt !== 'string' || prompt.length < 20 || prompt.length > 3000) return json({ error: 'bad_prompt' }, 400);
  try {
    const out = await core.editImage(image.slice(image.indexOf(',') + 1), prompt, ASPECTS.includes(aspect) ? aspect : '3:4');
    return json({ image: `data:${out.mime};base64,${out.data}` });
  } catch (e) { console.error(String(e)); return json({ error: 'render_failed' }, 502); }
}

async function design(request, core) {
  const g = core.guard(request, 'design'); if (g) return json({ error: g.msg }, g.code);
  const { text, lists, current, lang } = await request.json().catch(() => null) || {};
  if (typeof text !== 'string' || !text.trim() || text.length > 600) return json({ error: 'bad_text' }, 400);
  const L = JSON.stringify(lists || {}).slice(0, 3000), C = JSON.stringify(current || {}).slice(0, 1000);
  const prompt = `You configure a custom solid-wood door for a carpentry workshop's website. The customer described the door they want (any language):
<<<${text}>>>
Current configuration: ${C}
Allowed values per key: ${L}
Meanings: style classic=raised panels, shaker=flat recessed panels, modern=flush slab with grooves, glazed=glass top + panel bottom, arch=arched top panel, rustic=vertical planks with strap hinges. finish oil=natural, light=light stain, dark=dark stain, paint=enamel (then choose paint colour). panels=number of panels. hinge L/R=hinge side. w/h=leaf size in mm.
Return ONLY a JSON object with the keys you change (values exactly from the allowed lists; numbers for w/h, strings otherwise) plus "note": one short friendly sentence in ${lang === 'hy' ? 'Armenian' : 'Russian'} telling the customer what you chose and anything that could not be matched.`;
  try { return json(await core.askJson(prompt)); }
  catch (e) { console.error(String(e)); return json({ error: 'design_failed' }, 502); }
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/api/')) {
      const core = makeCore(env);
      if (pathname === '/api/health' && request.method === 'GET') return json({ ok: true, ai: core.hasKey });
      if (pathname === '/api/render' && request.method === 'POST') return render(request, core);
      if (pathname === '/api/design' && request.method === 'POST') return design(request, core);
      return json({ error: 'not_found' }, 404);
    }
    return env.ASSETS.fetch(request);
  },
};
