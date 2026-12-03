// Log out: forget the session here and cancel the GitHub key so it can never be reused.
import { config, readSession, setCookie, noStore } from './_auth.js';

export default async function handler(req, res) {
  noStore(res);
  if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
  try {
    const cfg = config(), s = readSession(req, cfg.secret);
    if (s) await fetch(`https://api.github.com/applications/${cfg.id}/token`, {
      method: 'DELETE',
      headers: { Authorization: 'Basic ' + Buffer.from(cfg.id + ':' + cfg.secret).toString('base64'), Accept: 'application/vnd.github+json', 'User-Agent': 'riego-cms', 'Content-Type': 'application/json' },
      body: JSON.stringify({ access_token: s.t })
    }).catch(() => {});
  } catch {}
  setCookie(res, 'cms_session', '', 0);
  res.statusCode = 204; res.end();
}
