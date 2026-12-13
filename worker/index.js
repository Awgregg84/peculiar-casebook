import { cover } from './cover.js';
import { installGuide } from './install.js';

// The Worker must run before every static asset. A family code authorizes a
// device to download the game. It cannot revoke an existing offline copy.
const COOKIE = '__Host-casebook';
const YEAR = 365 * 24 * 60 * 60;
const encode = text => new TextEncoder().encode(text);
const hex = buffer => Array.from(new Uint8Array(buffer), n => n.toString(16).padStart(2, '0')).join('');
const unhex = string => new Uint8Array(string.match(/../g).map(pair => parseInt(pair, 16)));
const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-Robots-Tag': 'noindex, nofollow'
};

function lockScreen(status, head = false) {
  return new Response(head ? null : cover(status), {
    status,
    headers: {
      ...privateHeaders,
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; frame-ancestors 'none'; form-action 'self'; base-uri 'none'"
    }
  });
}

function deny(status) {
  return new Response(null, { status, headers: privateHeaders });
}

async function keyFor(secret) {
  return crypto.subtle.importKey('raw', encode(secret), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign','verify']);
}

// Bind the signed expiry to this origin and a random session identifier.
// The family code itself stays out of the cookie and all response bodies.
async function makeCookie(key, origin, now) {
  const session = (now + YEAR) + '.' + hex(crypto.getRandomValues(new Uint8Array(16)));
  const signature = await crypto.subtle.sign('HMAC', key, encode(origin + '/' + session));
  return COOKIE + '=' + session + '.' + hex(signature) +
    '; Path=/; Max-Age=' + YEAR + '; Secure; HttpOnly; SameSite=Lax';
}

async function hasAccess(request, key, origin, now) {
  const value = (request.headers.get('Cookie') || '').split(';')
    .map(part => part.trim()).find(part => part.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  if (!value || !/^\d{10}\.[0-9a-f]{32}\.[0-9a-f]{64}$/.test(value)) return false;
  const [expires, nonce, signature] = value.split('.');
  if (Number(expires) <= now || Number(expires) > now + YEAR + 60) return false;
  return crypto.subtle.verify('HMAC', key, unhex(signature), encode(origin + '/' + expires + '.' + nonce));
}

// Bound the form even if a client omits Content-Length.
async function readCode(request) {
  const reader = request.body?.getReader();
  if (!reader) return '';
  const buffer = new Uint8Array(2048);
  let offset = 0;
  for (;;) {
    const {value,done} = await reader.read();
    if (done) break;
    if (offset + value.length > buffer.length) {
      await reader.cancel();
      return '';
    }
    buffer.set(value, offset);
    offset += value.length;
  }
  const form = new URLSearchParams(new TextDecoder().decode(buffer.subarray(0, offset)));
  return (form.get('code') || '').trim();
}

async function unlock(request, key, secret, origin, now) {
  if (request.headers.get('Origin') !== origin) return deny(403);
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !==
    'application/x-www-form-urlencoded') return deny(415);
  const typed = await readCode(request);
  const proof = await crypto.subtle.sign('HMAC', key, encode('unlock/' + secret));
  if (!await crypto.subtle.verify('HMAC', key, proof, encode('unlock/' + typed))) {
    return lockScreen(403);
  }
  return new Response(null, {
    status: 303,
    headers: { ...privateHeaders, 'Set-Cookie': await makeCookie(key, origin, now), Location: '/' }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const home = ['/', '/index.html', '/unlock'].includes(url.pathname);
    const head = request.method === 'HEAD';
    const secret = typeof env.FAMILY_CODE === 'string' ? env.FAMILY_CODE.trim() : '';
    if (secret.length < 16 || secret.length > 128 || !env.ASSETS?.fetch) {
      return home ? lockScreen(503, head) : deny(503);
    }
    if (url.pathname === '/install' && request.method === 'GET') return installGuide(url.origin);
    const now = Math.floor(Date.now() / 1000);
    const key = await keyFor(secret);
    if (request.method === 'POST' && url.pathname === '/unlock') {
      return unlock(request, key, secret, url.origin, now);
    }
    if (!head && request.method !== 'GET') return deny(405);
    if (url.pathname === '/unlock' || !await hasAccess(request, key, url.origin, now)) {
      // Never return a 200 login page for a game URL. The service worker must
      // reject any incomplete update and keep the previous version intact.
      return home ? lockScreen(401, head) : deny(401);
    }
    // With Workers Assets html_handling set to "none" resolve / explicitly,
    // leaving /index.html and the standalone game routes free of redirects.
    if (url.pathname === '/') url.pathname = '/index.html';
    const assetRequest = new Request(url, request);
    assetRequest.headers.delete('Cookie');
    assetRequest.headers.delete('Authorization');
    const response = await env.ASSETS.fetch(assetRequest);
    const headers = new Headers(response.headers);
    for (const [name, value] of Object.entries(privateHeaders)) headers.set(name, value);
    return new Response(head ? null : response.body, {status: response.status, headers});
  }
};
