import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';

const origin = 'https://casebook.example';
const familyCode = () => crypto.randomUUID();
function fixture() {
  const hits = [];
  const env = {
    FAMILY_CODE: familyCode(),
    ASSETS: { async fetch(request) {
      hits.push(request);
      return new Response('Private game', { headers: { 'Cache-Control': 'public', ETag: '"release"' } });
    }}
  };
  function visit(path, cookie = '', method = 'GET', base = origin) {
    return worker.fetch(new Request(base + path, {method, headers: {cookie}}), env);
  }
  function unlock(code = env.FAMILY_CODE, from = origin) {
    return worker.fetch(new Request(origin + '/unlock', {
      method: 'POST', body: new URLSearchParams({code}), headers: from ? {Origin: from} : {}
    }), env);
  }
  return {hits, env, visit, unlock};
}
const cookie = res => res.headers.get('Set-Cookie').split(';')[0];

test('Missing or inadequate family code prevents downloading any game content', async () => {
  const {hits,env,visit,unlock} = fixture();
  for (const missing of [undefined, '', '123456789', ' '.repeat(20), 'X'.repeat(129)]) {
    env.FAMILY_CODE = missing;
    for (const path of ['/', '/install', '/sw.js', '/assets/game.js']) {
      const res = await visit(path);
      assert.equal(res.status, 503);
      assert.doesNotMatch(await res.text(), /<form|Private game/);
    }
    assert.equal((await unlock()).status, 503);
  }
  assert.equal(hits.length, 0);
});

test('The lock screen is self-contained and cannot be saved as a game response', async () => {
  const {hits,env,visit} = fixture();
  const res = await visit('/?code=' + env.FAMILY_CODE);
  assert.equal(res.status, 401);
  assert.match(res.headers.get('Cache-Control'), /no-store/);
  assert.match(res.headers.get('Content-Security-Policy'), /form-action 'self'/);
  const html = await res.text();
  assert.match(html, /<form action="\/unlock" method="post">/);
  assert.match(html, /type="password" id="code" name="code"/);
  assert.match(html, /href="\/install"/);
  assert.doesNotMatch(html, /<script|<img|<iframe|Private game/);
  assert.equal(html.includes(env.FAMILY_CODE), false);
  for (const path of ['/index.html','/sw.js','/manifest.webmanifest','/pip.html','/ink.html',
    '/wood.html','/ember.html','/assets/app.js','/GAME_DESIGN.md','/icon-192.png']) {
    for (const method of ['GET','HEAD']) {
      const denied = await visit(path, '', method);
      assert.equal(denied.status, 401);
      assert.equal((await denied.text()).includes('Private game'), false);
    }
  }
  assert.equal((await visit('/assets/game.js', '', 'POST')).status, 405);
  assert.equal(hits.length, 0);
});

test('Rejected submissions do not grant access or echo the code', async () => {
  const {hits,env,unlock} = fixture();
  for (const candidate of ['', 'wrong', familyCode(), 'a'.repeat(4096), '<img src=x onerror=evil>']) {
    const res = await unlock(candidate);
    assert.equal(res.status, 403);
    assert.equal(res.headers.has('Set-Cookie'), false);
    assert.doesNotMatch(await res.text(), /<img src=x/);
  }
  for (const site of ['https://elsewhere.example', 'null', null]) {
    const res = await unlock(env.FAMILY_CODE, site);
    assert.equal(res.status, 403);
    assert.equal(res.headers.has('Set-Cookie'), false);
  }
  const invalid = await worker.fetch(new Request(origin + '/unlock', {
    method: 'POST', body: 'code=' + env.FAMILY_CODE, headers: {origin}
  }), env);
  assert.equal(invalid.status, 415);
  assert.equal(hits.length, 0);
});

test('Successful unlock sets a remembered host-only cookie and serves the offline files', async () => {
  const {hits,env,visit,unlock} = fixture();
  const accepted = await unlock(' ' + env.FAMILY_CODE + ' ');
  assert.equal(accepted.status, 303);
  assert.equal(accepted.headers.get('Location'), '/');
  const header = accepted.headers.get('Set-Cookie');
  assert.equal(header.includes(env.FAMILY_CODE), false);
  for (const part of ['__Host-', 'Secure', 'HttpOnly', 'SameSite=Lax', 'Path=/', 'Max-Age=31536000']) {
    assert.ok(header.includes(part));
  }
  assert.doesNotMatch(header, /Domain=/i);
  const auth = cookie(accepted);
  for (const path of ['/?start=1','/index.html','/ember.html','/ink.html','/wood.html','/sw.js','/assets/app.js']) {
    const result = await visit(path, 'other=1; ' + auth + '; ignored=ok');
    assert.equal(result.status, 200);
    assert.equal(await result.text(), 'Private game');
    assert.match(result.headers.get('Cache-Control'), /private, no-store/);
    assert.equal(result.headers.get('ETag'), '"release"');
    const last = hits.at(-1);
    assert.equal(last.url, origin + (path === '/?start=1' ? '/index.html?start=1' : path));
    assert.equal(last.headers.has('Cookie'), false);
  }
  const head = await visit('/wood.html', auth, 'HEAD');
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  assert.equal((await visit('/unlock', auth)).status, 401);
});

test('Only an intact, unexpired session from this host and current code is accepted', async t => {
  t.mock.timers.enable({apis:['Date'], now:Date.UTC(2026, 1, 1)});
  const {hits,env,visit,unlock} = fixture();
  const auth = cookie(await unlock());
  const second = cookie(await unlock());
  assert.notEqual(auth, second);
  for (const fake of [
    auth.slice(0,-1) + (auth.endsWith('a') ? 'b' : 'a'),
    auth.replace(/=[0-9]{10}/, '=' + (Math.floor(Date.now()/1000) + 600)),
    'fake' + auth, auth + '.extra', auth.slice(0,-1), '__Host-casebook=' + env.FAMILY_CODE
  ]) {
    assert.equal((await visit('/', fake)).status, 401);
  }
  assert.equal((await visit('/', auth, 'GET', 'https://different.example')).status, 401);
  const old = env.FAMILY_CODE;
  env.FAMILY_CODE = familyCode();
  assert.equal((await visit('/', auth)).status, 401);
  env.FAMILY_CODE = old;
  t.mock.timers.tick(365 * 24 * 60 * 60 * 1000);
  assert.equal((await visit('/', auth)).status, 401);
  assert.equal(hits.length, 0);
});
