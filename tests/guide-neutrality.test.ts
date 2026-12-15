import test from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { readGuide, readApplicationGuide } from '../src/guides.js';
import { initFixture as init } from './helpers.js';

// Collaboration style belongs to each application's own instructions, not to Reduct.
const styleRules = /multiple-choice|one question at a time|routine (technical )?details|act alone only/i;

test('shipped agent guides do not prescribe a collaboration style', async () => {
  const kinds = ['readme', 'planning', 'reference', 'reader', 'mapping', 'roles', 'workflow',
    'planning-procedure', 'completion', 'formatting', 'commands'];
  for (const kind of kinds) assert.doesNotMatch(await readGuide(kind), styleRules, kind);
  assert.doesNotMatch(await readApplicationGuide(), styleRules, 'application');
});

test('agent briefing defers collaboration style to the application', async t => {
  const repo = await fs.mkdtemp(path.join(os.tmpdir(), 'reduct-neutral-'));
  t.after(() => fs.rm(repo, { recursive: true, force: true }));
  const store = await init(repo);
  const feature = await store.create('feature', 'Language', 'MODULE-gamma');
  const briefing = await store.briefing(feature.meta.id);
  assert.doesNotMatch(briefing.text, styleRules);
  assert.match(briefing.text, /application’s AGENTS\.md for how to work with the owner/);
});
