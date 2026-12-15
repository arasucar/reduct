import test from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { initFixture as init } from './helpers.js';

test('agent entrypoints preserve application rules and briefings point to files without embedding plans', async t => {
  const repo=await fs.mkdtemp(path.join(os.tmpdir(),'reduct-entrypoints-'));
  t.after(()=>fs.rm(repo,{recursive:true,force:true}));
  await fs.writeFile(path.join(repo,'AGENTS.md'),'# Existing application rules\nKeep the original validation restrictions.\n');
  const store=await init(repo);
  assert.ok((await fs.readFile(path.join(repo,'AGENTS.md'),'utf8')).startsWith('# Existing application rules'));
  assert.ok((await fs.readFile(path.join(store.root,'AGENTS.md'),'utf8')).includes('planning and documentation agent'));
  const feature=await store.create('feature','Language','MODULE-gamma');
  const request=await store.shortBriefing(feature.meta.id,feature.hash);
  assert.ok(request.text.includes(path.join(store.root,feature.path)));
  assert.ok(request.text.includes(path.join(store.root,'AGENTS.md')));
  assert.ok(!request.text.includes(feature.body));
  assert.ok(request.text.length<1000);
  await assert.rejects(store.shortBriefing(feature.meta.id,'stale'),/changed/);
});
