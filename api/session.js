// The editor asks here whether you are logged in. Without a valid encrypted session cookie it gets nothing.
import { config, readSession, noStore } from './_auth.js';

export default function handler(req, res) {
  noStore(res); res.setHeader('Content-Type', 'application/json');
  let cfg; try { cfg = config(); } catch (e) { res.statusCode = 503; return res.end(JSON.stringify({ error: e.message })); }
  // only answer requests coming from the editor page on this same site
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin') { res.statusCode = 403; return res.end('{}'); }
  const s = readSession(req, cfg.secret);
  if (!s) { res.statusCode = 401; return res.end('{}'); }
  res.end(JSON.stringify({ login: s.u, token: s.t, expires: s.exp }));
}
