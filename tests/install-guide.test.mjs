import { test } from 'node:test';
import assert from 'node:assert/strict';
import jsQR from 'jsqr';
import worker from '../worker/index.js';
import {installGuide} from '../worker/install.js';

test('The public installation card scans to the game root only, with no family data', async()=>{
  const secret=crypto.randomUUID();
  for (const origin of ['https://peculiar-casebook.example.workers.dev','https://play.example.org','https://127.0.0.1:8796']) {
    const res=await worker.fetch(new Request(origin+'/install?code='+secret),{
      FAMILY_CODE:secret, ASSETS:{fetch(){throw Error('unexpected asset request')}}
    });
    assert.equal(res.status,200);
    const html=await res.text();
    assert.equal(html.includes(secret),false);
    assert.doesNotMatch(html,/\b(Declan|Cora)\b|<script|<img|<iframe/i);
    assert.match(html,/href="\/"/);
    assert.equal(decode(html),origin+'/');
  }
});

test('The public install guide scans to the correct project folder without a password',async()=>{
  const url='https://awgregg84.github.io/peculiar-casebook/';
  const html=await installGuide(url,{pages:true}).text();
  assert.doesNotMatch(html,/family code|Enter the code|password/i);
  assert.match(html,/href="\.\.\/"/);
  assert.equal(decode(html),url);
});

function decode(html){
    const size=Number(html.match(/viewBox="0 0 (\d+) /)[1]);
    const width=8*size;
    const pixels=new Uint8ClampedArray(4*width**2).fill(255);
    for (const [,x,y] of html.matchAll(/M(\d+) (\d+)h1v1h-1Z/g)){
      for (let i=0;i<8;i++)for(let j=0;j<8;j++){
        const k=4*((8*Number(y)+i)*width+8*Number(x)+j);
        pixels.fill(0,k,k+3);
      }
    }
    return jsQR(pixels,width,width)?.data;
}
