import { makeCore, json } from '../../lib/gemini.js';
const ASPECTS = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9'];

export async function onRequestPost({ request, env }) {
  const core = makeCore(env);
  const g = core.guard(request, 'render'); if (g) return json({ error: g.msg }, g.code);
  const body = await request.json().catch(() => null) || {};
  const { image, prompt, aspect } = body;
  if (typeof image !== 'string' || !image.startsWith('data:image/jpeg;base64,') || image.length > 4_000_000) return json({ error: 'bad_image' }, 400);
  if (typeof prompt !== 'string' || prompt.length < 20 || prompt.length > 3000) return json({ error: 'bad_prompt' }, 400);
  try {
    const out = await core.editImage(image.slice(image.indexOf(',') + 1), prompt, ASPECTS.includes(aspect) ? aspect : '3:4');
    return json({ image: `data:${out.mime};base64,${out.data}` });
  } catch (e) {
    console.error(String(e));
    return json({ error: 'render_failed' }, 502);
  }
}
