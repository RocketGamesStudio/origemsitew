// A chave fica só no servidor (variável GEMINI_API_KEY)
const MODELO = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const m = req.body?.messages;
  const ok = Array.isArray(m) && m.length > 0 && m.length <= 40 &&
    m.every(x => ['user', 'assistant'].includes(x?.role) && typeof x.content === 'string') &&
    JSON.stringify(m).length <= 60000;
  if (!ok) return res.status(400).json({ erro: 'pedido inválido' });
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: m.map(x => ({ role: x.role === 'assistant' ? 'model' : 'user', parts: [{ text: x.content }] })),
      generationConfig: { maxOutputTokens: 8000 }
    })
  });
  const d = await r.json();
  const c = d.candidates?.[0];
  const text = (c?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
  if (!r.ok || !text) { console.error(JSON.stringify(d)); return res.status(r.ok ? 502 : r.status).json({ erro: 'falha na IA' }); }
  res.status(200).json({ text, truncated: c.finishReason === 'MAX_TOKENS' });
}
