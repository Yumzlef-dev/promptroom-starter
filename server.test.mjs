import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import { createApp } from './server.mjs';
import { issue, validate, normalizeRelease, TTL_SECONDS } from './session.mjs';

const config = {secret:'test-only-placeholder-not-a-production-secret',releaseUrl:'https://x.com/example/status/1234567890123456789',followUrl:'https://x.com/example',secure:true};
test('normalize only approved social URL shapes',()=>{
  assert.equal(normalizeRelease('https://twitter.com/Example/status/1234567890123456789?s=20'),config.releaseUrl);
  for(const x of ['https://x.com.evil.example/example/status/1234567890123456789','https://x.com@evil.example/example/status/1234567890123456789','https://x.com/example','http://x.com/example/status/1234567890123456789'])assert.equal(normalizeRelease(x),null);
});
test('24-hour signed pass expires and rejects tampering',()=>{
  const now=Date.now(), {token,expiresAt}=issue(config.secret,now);
  assert.equal(expiresAt,Math.floor(now/1000)*1000+TTL_SECONDS*1000);
  assert.equal(validate(config.secret,token,expiresAt-1000),expiresAt);
  assert.equal(validate(config.secret,token,expiresAt),null);
  assert.equal(validate(config.secret,token.replace(/^\d/, '9'),now),null);
  assert.equal(validate('another-secret',token,now),null);
});
test('HTTP preview, correct release, no follow requirement, expiry, no static private source',async t=>{
  let now=Date.now();const server=createApp(config,undefined,()=>now);
  server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
  const base='http://127.0.0.1:'+server.address().port;
  const get=(path,pass)=>fetch(base+path,{headers:pass?{cookie:pass}:{}});
  const unlock=(url,origin)=>fetch(base+'/api/unlock',{method:'POST',headers:{'Content-Type':'application/json',...(origin?{origin}:{})},body:JSON.stringify({url})});
  const html=await get('/');assert.match(await html.text(),/Promptroom Starter/);assert.match(html.headers.get('Content-Security-Policy'),/default-src 'self'/);
  const p=await get('/api/catalog');assert.match(p.headers.get('Cache-Control'),/no-store/);const preview=await p.json();assert.equal(preview.expiresAt,null);assert.ok(preview.prompts.every(x=>!Object.hasOwn(x,'prompt')));assert.ok(preview.localModels.every(x=>!Object.hasOwn(x,'guide')));
  assert.equal((await unlock('https://x.com/example/status/1234567890123456799')).status,403);
  assert.equal((await unlock(config.releaseUrl,'https://other.invalid')).status,403);
  const r=await unlock(config.releaseUrl);assert.equal(r.status,200);const h=r.headers.get('Set-Cookie');assert.match(h,/Max-Age=86400/);assert.match(h,/HttpOnly/);assert.match(h,/Secure/);assert.match(h,/SameSite=Strict/);
  const pass=h.split(';')[0],{expiresAt}=await r.json();const full=await (await get('/api/catalog',pass)).json();assert.ok(full.prompts[0].prompt);assert.ok(full.localModels[0].guide);
  assert.equal((await get('/catalog.example.mjs',pass)).status,404);
  now=expiresAt;const expired=await (await get('/api/catalog',pass)).json();assert.equal(expired.expiresAt,null);assert.equal(expired.prompts[0].prompt,undefined);
  assert.equal((await unlock(config.releaseUrl)).status,200);
});
