import test from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initFixture } from './helpers.js';

const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url));
const run = (repo: string, input: string, ...args: string[]) =>
  spawnSync(process.execPath, ['--import', import.meta.resolve('tsx'), cli, ...args, '--repo', repo], {
    encoding: 'utf8',
    input,
  });

async function fixture(t: { after: (fn: () => Promise<void>) => void }) {
  const repo = await fs.mkdtemp(path.join(os.tmpdir(), 'reduct-input-'));
  t.after(() => fs.rm(repo, { recursive: true, force: true }));
  return { repo, store: await initFixture(repo) };
}

test('write and patch read a body from standard input with the usual hash and attribution rules', async t => {
  const { repo, store } = await fixture(t);
  const feature = await store.create('feature', 'Export', 'MODULE-alpha');
  const body = '# Export\n\n## Current behavior\n\nWrites CSV.\n';
  const written = run(repo, body, 'write', feature.meta.id, '--hash', feature.hash, '--body-file', '-', '--agent', 'Agent');
  assert.equal(written.status, 0, written.stderr);
  let current = await store.get(feature.meta.id);
  assert.equal(current.body, body);
  assert.deepEqual(current.meta.updated_by, { actor_kind: 'agent', agent_name: 'Agent' });

  const stale = run(repo, '# Stale\n', 'write', feature.meta.id, '--hash', feature.hash, '--body-file', '-', '--agent', 'Agent');
  assert.notEqual(stale.status, 0, 'a stale hash is still rejected');

  const patched = run(repo, 'Writes CSV and JSON.\n', 'patch', feature.meta.id, '--hash', current.hash, '--section', 'Current behavior', '--body-file', '-', '--agent', 'Agent');
  assert.equal(patched.status, 0, patched.stderr);
  current = await store.get(feature.meta.id);
  assert.match(current.body, /Writes CSV and JSON\./);

  const twice = run(repo, 'x', 'patch', feature.meta.id, '--hash', current.hash, '--match-file', '-', '--body-file', '-', '--agent', 'Agent');
  assert.match(twice.stderr, /Standard input is already used/);
});

test('complete accepts --features with one --note instead of an acknowledgement file', async t => {
  const { repo, store } = await fixture(t);
  const feature = await store.create('feature', 'Export', 'MODULE-alpha');
  let work = await store.create('work', 'Add JSON export', 'MODULE-alpha');
  work = await store.updateWork(work.meta.id, work.hash, {
    workflow_mode: 'simple',
    status: 'in_progress',
    affected_features: [feature.meta.id],
  });
  work = await store.saveBody(
    work.meta.id,
    work.body + '\n## Implementation outcome\n\nAdded JSON export.\n\n## Verification results\n\nRan the export tests: passed.\n',
    work.hash,
  );
  const args = ['complete', work.meta.id, '--hash', work.hash, '--verification', 'passed', '--agent', 'Agent'];
  assert.match(run(repo, '', ...args, '--features', feature.meta.id).stderr, /--note/);
  const done = run(repo, '', ...args, '--features', feature.meta.id, '--note', 'Documented JSON export.');
  assert.equal(done.status, 0, done.stderr);
  assert.equal((await store.get(work.meta.id)).meta.status, 'completed');
});
