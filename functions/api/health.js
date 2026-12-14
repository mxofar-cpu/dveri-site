import { makeCore, json } from '../../lib/gemini.js';
export function onRequestGet({ env }) { return json({ ok: true, ai: makeCore(env).hasKey }); }
