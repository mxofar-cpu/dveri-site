import { guard, editImage } from './_gemini.js';
const ASPECTS = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9'];

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const g = guard(req, 'render'); if (g) return res.status(g.code).json({ error: g.msg });
  const { image, prompt, aspect } = req.body || {};
  if (typeof image !== 'string' || !image.startsWith('data:image/jpeg;base64,') || image.length > 4_000_000) return res.status(400).json({ error: 'bad_image' });
  if (typeof prompt !== 'string' || prompt.length < 20 || prompt.length > 3000) return res.status(400).json({ error: 'bad_prompt' });
  try {
    const out = await editImage(image.slice(image.indexOf(',') + 1), prompt, ASPECTS.includes(aspect) ? aspect : '3:4');
    res.status(200).json({ image: `data:${out.mime};base64,${out.data}` });
  } catch (e) {
    console.error(e);
    res.status(502).json({ error: 'render_failed' });
  }
}
