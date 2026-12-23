import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { cookie, issue, normalizeRelease, readCookie, validate } from './session.mjs';
import * as demo from './catalog.example.mjs';

const staticFiles = new Map([
  ['/', ['index.html','text/html']], ['/index.html',['index.html','text/html']],
  ['/style.css',['style.css','text/css']], ['/app.js',['app.js','text/javascript']]
]);
const headers = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'self'",
  'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'private, no-store', 'Vary': 'Cookie'
};
const knownOrigin = (req, config) => {
  const origin = req.headers.origin;
  if (!origin) return true; // Non-browser clients are supported.
  return origin === (config.origin || (config.secure ? 'https://' : 'http://') + req.headers.host);
};
function preview(catalog) {
  return {
    prompts: catalog.prompts.map(({id,title,category,model,description}) => ({id,title,category,model,description})),
    localModels: catalog.localModels.map(({id,title,category,bytes,description}) => ({id,title,category,bytes,description}))
  };
}
async function requestJson(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) throw new Error('bad type');
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (Buffer.byteLength(body) > 2048) throw new Error('too large');
  }
  return JSON.parse(body);
}
export function createApp(config, catalog = demo, now = Date.now) {
  const release = normalizeRelease(config.releaseUrl);
  const secret = config.secret;
  if (!release || typeof secret !== 'string' || secret.length < 32) throw new Error('Set RELEASE_URL and a strong SESSION_SECRET (32+ characters)');
  const secure = config.secure === true;
  const name = secure ? '__Host-promptroom' : 'promptroom_dev';
  const follow = typeof config.followUrl === 'string' && /^https:\/\/x\.com\/[a-z0-9_]{1,15}\/?$/i.test(config.followUrl) ? config.followUrl : '';
  return createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const respond = (status, data, type = 'application/json', extra = {}) => {
      res.writeHead(status, {...headers,'Content-Type':type+'; charset=utf-8',...extra});
      res.end(req.method === 'HEAD' ? undefined : type === 'application/json' ? JSON.stringify(data) : data);
    };
    const expiresAt = validate(secret, readCookie(req.headers.cookie, name), now());
    try {
      if (req.method === 'POST' && url.pathname === '/api/unlock') {
        if (!knownOrigin(req, config)) return respond(403,{error:'Origin not allowed'});
        let data;
        try { data = await requestJson(req); } catch { return respond(400,{error:'Send a valid JSON link'}); }
        if (normalizeRelease(data?.url) !== release) return respond(403,{error:'Use the current release post link'});
        const access = issue(secret, now());
        return respond(200,{expiresAt:access.expiresAt},'application/json',{'Set-Cookie':cookie(name,access.token,secure)});
      }
      if (!['GET','HEAD'].includes(req.method)) return respond(405,{error:'Method not allowed'});
      if (url.pathname === '/api/session') return respond(200,{expiresAt, releaseUrl:release, followUrl:follow});
      if (url.pathname === '/api/catalog') return respond(200,{...(expiresAt ? catalog : preview(catalog)),expiresAt});
      const file = staticFiles.get(url.pathname);
      if (!file) return respond(404,{error:'Not found'});
      return respond(200, await readFile(new URL(file[0],import.meta.url), 'utf8'),file[1]);
    } catch { return respond(500,{error:'Request failed'}); }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const env = process.env;
  const secure = env.NODE_ENV === 'production';
  if (secure && !env.APP_ORIGIN?.startsWith('https://')) throw new Error('Set APP_ORIGIN to your public HTTPS origin in production');
  const catalog = env.CATALOG_FILE ? await import(pathToFileURL(resolve(env.CATALOG_FILE)).href) : demo;
  const server = createApp({secret:env.SESSION_SECRET, releaseUrl:env.RELEASE_URL, followUrl:env.FOLLOW_URL, secure,origin:env.APP_ORIGIN},catalog);
  server.listen(Number(env.PORT || 8787),env.HOST || '127.0.0.1',() => console.log('Promptroom starter listening on port ' + (env.PORT || 8787)));
}
