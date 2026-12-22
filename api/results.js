const { list, get } = require('@vercel/blob');
const crypto = require('crypto');

function same(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

async function readText(stream) {
  const chunks = [];
  for await (const c of stream) chunks.push(Buffer.from(c));
  return Buffer.concat(chunks).toString('utf8');
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const code = process.env.RESULTS_CODE;
  const given = req.headers['x-code'] || '';
  if (!code || !same(given, code)) return res.status(401).json({ ok: false, error: 'code' });

  try {
    const items = [];
    let cursor;
    do {
      const r = await list({ prefix: 'ratings/', limit: 1000, cursor });
      items.push(...r.blobs);
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);

    const rows = [];
    for (let i = 0; i < items.length; i += 20) {
      const part = await Promise.all(items.slice(i, i + 20).map(async (it) => {
        try {
          const g = await get(it.pathname, { access: 'private' });
          if (!g || !g.stream) return null;
          return JSON.parse(await readText(g.stream));
        } catch (e) { return null; }
      }));
      rows.push(...part.filter(Boolean));
    }
    rows.sort((a, b) => (a.t < b.t ? 1 : -1));
    return res.status(200).json({ ok: true, rows });
  } catch (e) {
    console.error('results failed', e && e.message);
    return res.status(500).json({ ok: false, error: 'store' });
  }
};
