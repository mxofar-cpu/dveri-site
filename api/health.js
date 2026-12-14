import { hasKey } from './_gemini.js';
export default function handler(req, res) { res.status(200).json({ ok: true, ai: hasKey() }); }
