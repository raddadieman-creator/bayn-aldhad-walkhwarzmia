const { put } = require('@vercel/blob');

const AXES = ['design', 'nav', 'content', 'games', 'ghazal'];
const BENEFIT = ['نعم، استفدت كثيرًا', 'استفدت إلى حد ما', 'لم أستفد'];

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method' });
  }
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  if (!b || typeof b !== 'object') return res.status(400).json({ ok: false, error: 'bad body' });

  const rec = { t: new Date().toISOString() };
  for (const k of AXES) {
    const n = Number(b[k]);
    if (!Number.isInteger(n) || n < 1 || n > 5) return res.status(400).json({ ok: false, error: 'bad ' + k });
    rec[k] = n;
  }
  if (!BENEFIT.includes(b.benefit)) return res.status(400).json({ ok: false, error: 'bad benefit' });
  rec.benefit = b.benefit;

  try {
    await put('ratings/' + Date.now() + '.json', JSON.stringify(rec), {
      access: 'private',
      addRandomSuffix: true,
      contentType: 'application/json'
    });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('rate failed', e && e.message);
    return res.status(500).json({ ok: false, error: 'store' });
  }
};
