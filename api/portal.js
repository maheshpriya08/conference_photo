export default async function handler(req, res) {
  const scriptUrl = process.env.APPS_SCRIPT_URL;
  if (!scriptUrl || !/^https:\/\/script\.google\.com\/macros\/s\//.test(scriptUrl)) {
    return res.status(500).json({ ok: false, error: 'APPS_SCRIPT_URL is not configured in Vercel.' });
  }

  try {
    if (req.method === 'GET') {
      if (req.query.action !== 'gallery') return res.status(400).json({ ok: false, error: 'Unknown GET action.' });
      const day = String(req.query.day || '');
      const upstream = await fetch(scriptUrl + '?action=gallery&day=' + encodeURIComponent(day));
      const data = await upstream.json();
      return res.status(upstream.ok ? 200 : upstream.status).json(data);
    }

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json({ ok: false, error: 'Method not allowed.' });
    }

    const upstream = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body || {})
    });
    const data = await upstream.json();
    return res.status(upstream.ok ? 200 : upstream.status).json(data);
  } catch (error) {
    return res.status(502).json({ ok: false, error: 'Backend communication failed: ' + error.message });
  }
}
