// Publish a tested game build as an ordinary fast-forward on the game-only branch.
import {execFileSync} from 'node:child_process';
import {cpSync, mkdtempSync, rmSync, existsSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const git = (...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const remote=process.env.CASEBOOK_PAGES_REMOTE || 'origin';
assert.match(remote,/^[a-z0-9][a-z0-9_-]*$/i);
const link=git('remote','get-url','--push',remote);
if (remote==='origin') {
  assert.match(link,/^(?:https:\/\/github\.com\/|git@github\.com:)Awgregg84\/peculiar-casebook(?:\.git)?$/i,'Check your origin before publishing');
}
const report=JSON.parse(readFileSync('artifacts/pages/report.json','utf8'));
assert.ok(!report.failure&&!report.errors.length&&report.checks.length>=6,'Run the Pages check first');
assert.ok(existsSync('pages/.nojekyll')&&existsSync('pages/install/index.html')&&existsSync('pages/sw.js'));
const head=git('rev-parse','--short','HEAD');
const folder=mkdtempSync(join(tmpdir(),'casebook-publish-'));
try {
  git('fetch','--no-tags',remote,'refs/heads/gh-pages');
  const base=git('rev-parse','FETCH_HEAD');
  git('worktree','add','--detach',folder,base);
  try {
    // Only replace the dedicated Casebook export. Never wipe a different site.
    assert.ok(existsSync(join(folder,'.nojekyll'))&&
      readFileSync(join(folder,'index.html'),'utf8').includes('The Peculiar Casebook')&&
      readFileSync(join(folder,'sw.js'),'utf8').includes('peculiar-casebook-')&&
      !existsSync(join(folder,'CNAME')),'Check the destination. Expected the Casebook game branch.');
    git('-C',folder,'rm','-rq','--','.');
    cpSync('pages',folder,{recursive:true});
    git('-C',folder,'add','--all');
    if (git('-C',folder,'diff','--cached','--name-only')) {
      git('-C',folder,'commit','-qm','Update Casebook from '+head);
      const commit=git('-C',folder,'rev-parse','HEAD');
      git('push',remote,commit+':refs/heads/gh-pages');
      assert.equal(git('ls-remote',remote,'refs/heads/gh-pages').split(/\s/)[0],commit);
      console.log('Verified the Pages branch at '+commit);
    } else console.log('The Pages branch already contains this build.');
  } finally {git('worktree','remove','--force',folder)}
} finally {rmSync(folder,{recursive:true,force:true})}
