// Step 1: send the browser to GitHub's own sign-in page.
import crypto from 'node:crypto';
import { config, setCookie, noStore, origin } from './_auth.js';

export default function handler(req, res) {
  noStore(res);
  let cfg; try { cfg = config(); } catch (e) { res.statusCode = 500; return res.end(e.message); }
  const state = crypto.randomBytes(24).toString('base64url');
  setCookie(res, 'cms_state', state, 600, 'Lax'); // Lax so it survives the round trip to github.com
  const u = new URL('https://github.com/login/oauth/authorize');
  u.searchParams.set('client_id', cfg.id);
  u.searchParams.set('redirect_uri', origin(req) + '/api/callback');
  u.searchParams.set('scope', 'public_repo');
  u.searchParams.set('state', state);
  u.searchParams.set('allow_signup', 'false');
  res.statusCode = 302; res.setHeader('Location', u.toString()); res.end();
}
