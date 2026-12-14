import { guard, askJson } from './_gemini.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const g = guard(req, 'design'); if (g) return res.status(g.code).json({ error: g.msg });
  const { text, lists, current, lang } = req.body || {};
  if (typeof text !== 'string' || !text.trim() || text.length > 600) return res.status(400).json({ error: 'bad_text' });
  const L = JSON.stringify(lists || {}).slice(0, 3000), C = JSON.stringify(current || {}).slice(0, 1000);
  const prompt = `You configure a custom solid-wood door for a carpentry workshop's website. The customer described the door they want (any language):
<<<${text}>>>
Current configuration: ${C}
Allowed values per key: ${L}
Meanings: style classic=raised panels, shaker=flat recessed panels, modern=flush slab with grooves, glazed=glass top + panel bottom, arch=arched top panel, rustic=vertical planks with strap hinges. finish oil=natural, light=light stain, dark=dark stain, paint=enamel (then choose paint colour). panels=number of panels. hinge L/R=hinge side. w/h=leaf size in mm.
Return ONLY a JSON object with the keys you change (values exactly from the allowed lists; numbers for w/h, strings otherwise) plus "note": one short friendly sentence in ${lang === 'hy' ? 'Armenian' : 'Russian'} telling the customer what you chose and anything that could not be matched.`;
  try { res.status(200).json(await askJson(prompt)); }
  catch (e) { console.error(e); res.status(502).json({ error: 'design_failed' }); }
}
