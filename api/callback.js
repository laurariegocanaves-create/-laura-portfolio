// Step 2: GitHub sends the browser back here. We check who it is on the server before letting anyone in.
import { config, cookies, setCookie, newSession, noStore, OWNER, REPO, ALLOWED } from './_auth.js';

const fail = (res, msg) => { res.statusCode = 302; res.setHeader('Location', '/admin/?error=' + encodeURIComponent(msg)); res.end(); };
const gh = (path, token) => fetch('https://api.github.com' + path, { headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'User-Agent': 'riego-cms' } });

export default async function handler(req, res) {
  noStore(res);
  let cfg; try { cfg = config(); } catch (e) { return fail(res, e.message); }
  const url = new URL(req.url, 'https://x');
  const code = url.searchParams.get('code'), state = url.searchParams.get('state');
  const saved = cookies(req).cms_state;
  setCookie(res, 'cms_state', '', 0, 'Lax');
  if (!code || !state || !saved || state !== saved) return fail(res, 'Login expired. Please try again.');

  const r = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: cfg.id, client_secret: cfg.secret, code })
  });
  const tok = (await r.json().catch(() => ({}))).access_token;
  if (!tok) return fail(res, 'GitHub did not confirm the login. Please try again.');

  const user = await (await gh('/user', tok)).json().catch(() => ({}));
  const login = String(user.login || '').toLowerCase();
  if (!ALLOWED.includes(login)) return fail(res, 'This GitHub account is not allowed to edit this site.');
  const repo = await (await gh(`/repos/${OWNER}/${REPO}`, tok)).json().catch(() => ({}));
  if (!repo.permissions || !repo.permissions.push) return fail(res, 'This account cannot change the website files.');

  setCookie(res, 'cms_session', newSession(tok, login, cfg.secret), 8 * 3600);
  res.statusCode = 302; res.setHeader('Location', '/admin/'); res.end();
}
