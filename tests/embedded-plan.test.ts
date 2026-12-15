import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { initFixture as init, legacyRecord } from './helpers.js';
import { handoffText, handoffWarnings, hasHandoffWarnings, summarizeWork } from '../src/workflow.js';
import { visibleTreeRecords } from '../src/tree.js';
import { actionableNotifications } from '../web/Notifications';

async function workspace(t: any) {
  const repo = await fs.mkdtemp(path.join(os.tmpdir(), 'reduct-handoff-'));
  t.after(() => fs.rm(repo, { recursive: true, force: true }));
  return init(repo);
}

test('Work Plans support review, comments and history; copying leaves owner questions behind', async t => {
  const store = await workspace(t);
  const feature = await store.create('feature', 'Language', 'MODULE-gamma');
  let work = await store.create('work', 'Remove Follow Device', feature.meta.id);
  work = await store.saveBody(
    work.meta.id,
    '# Language\n\n## Plan\n\n### Proposed behavior\nUse English by default.\n\n### Open questions\nKeep saved choices?\n\n## Implementation outcome\nNot started.\n',
    work.hash,
  );
  work = await store.submitReview(work.meta.id, work.hash);
  let docs = (await store.load()).docs;
  assert.equal(summarizeWork(work, docs).stage, 'ready_for_review');
  assert.equal(summarizeWork(work, docs).questions[0].text, 'Keep saved choices?');
  const owner = { name: 'Owner', email: 'owner@example.test' };
  const thread = await store.comment(work.meta.id, work.hash, 'Keep my selection.', 'Use English by default.', owner);
  assert.equal(thread.meta.target_id, work.meta.id);
  const revision = docs.find(d => d.meta.type === 'snapshot' && d.meta.parent === work.meta.id)!;
  assert.equal((await store.compare(work.meta.id, revision.meta.id)).added, 0);

  const copied = handoffText(work, docs);
  assert.ok(copied.includes('Use English by default.'));
  assert.ok(copied.includes(`(${work.meta.id})`));
  assert.ok(copied.includes(`Language: .reduct/${feature.path} (${feature.meta.id})`));
  assert.ok(!copied.includes('Keep saved choices?'));
  assert.ok(!copied.includes('Not started.'));
  assert.equal(handoffWarnings(work).openQuestions, 'Keep saved choices?');
  assert.deepEqual(
    actionableNotifications(docs, {}).filter(n => n.targetId === work.meta.id).map(n => n.kind),
    ['questions'],
  );

  work = await store.saveBody(work.meta.id, work.body.replace('Keep saved choices?', 'None.'), work.hash);
  assert.equal(work.meta.status, 'draft', 'changing the Plan returns it to draft');
  work = await store.submitReview(work.meta.id, work.hash);
  docs = (await store.load()).docs;
  assert.equal(hasHandoffWarnings(handoffWarnings(work)), false);
  assert.deepEqual(
    actionableNotifications(docs, {}).filter(n => n.targetId === work.meta.id).map(n => n.kind),
    ['review'],
  );
  assert.equal((await store.load()).errors.length, 0);
});

test('handoff warnings flag template text and uncertain wording outside code', async t => {
  const store = await workspace(t);
  const fresh = await store.create('work', 'Toolbar', 'MODULE-alpha');
  assert.equal(handoffWarnings(fresh).placeholders.length, 4, 'a new Work Plan is all template text');
  assert.equal(handoffWarnings(fresh).openQuestions, '', 'the template answers "None."');

  const body = [
    '# Toolbar',
    '## Plan',
    '### Requested change',
    'Use the floating toolbar.',
    'Maybe hide it on narrow screens.',
    'Spacing is TBD.',
    'Should we keep the old shortcut?',
    '```js',
    '// TODO: is this example fine?',
    '```',
    '### Decisions',
    'Persist the position per document.',
    '### Testing observations',
    'Should widths below 320px collapse?',
  ].join('\n\n');
  const work = await store.saveBody(fresh.meta.id, body, fresh.hash);
  const warnings = handoffWarnings(work);
  assert.deepEqual(warnings.flagged, [
    'Maybe hide it on narrow screens.',
    'Spacing is TBD.',
    'Should we keep the old shortcut?',
  ]);
  assert.deepEqual(warnings.placeholders, []);
  const copied = handoffText(work, (await store.load()).docs);
  assert.ok(copied.includes('// TODO: is this example fine?'), 'code is copied unchanged');
  assert.ok(!copied.includes('Should widths below 320px collapse?'), 'testing observations stay behind');
});

test('a fenced heading cannot hide instructions from the copied Plan', async t => {
  const store = await workspace(t);
  const work = await store.create('work', 'Reservations', 'MODULE-alpha');
  const instruction = 'Reject deletion while a reservation is active.';
  const saved = await store.saveBody(
    work.meta.id,
    `# Reservations\n\n## Plan\n\n### Accepted behavior\nUse this example:\n\`\`\`markdown\n## Testing observations\n\`\`\`\n${instruction}\n`,
    work.hash,
  );
  assert.ok(handoffText(saved, (await store.load()).docs).includes(instruction));
});

test('Bug Plans copy their fix scope with the same rules', async t => {
  const store = await workspace(t);
  const feature = await store.create('feature', 'Export', 'MODULE-alpha');
  const bug = await store.create('bug', 'Empty export', feature.meta.id);
  assert.match(bug.body, /### Fix scope/);
  const filled = await store.saveBody(
    bug.meta.id,
    bug.body
      .replace('Describe the fix scope and what must stay unchanged.', 'Write a header row for empty exports.')
      .replace('Record settled answers here.', 'Keep the existing filename.')
      .replace('Describe how the result will be checked.', 'An empty table exports one header row.'),
    bug.hash,
  );
  assert.equal(hasHandoffWarnings(handoffWarnings(filled)), false);
  const copied = handoffText(filled, (await store.load()).docs);
  assert.ok(copied.includes('Write a header row for empty exports.'));
  assert.ok(!copied.includes('Describe the actual behavior'), 'the bug report is not part of the Plan copy');
});

test('archived briefs and analysis stay readable, read-only and copy their exact body', async t => {
  const store = await workspace(t);
  const work = await store.create('work', 'Pressure range', 'MODULE-gamma');
  await assert.rejects(store.create('implementation', 'New brief', work.meta.id), /no longer separate records/);
  await assert.rejects(store.create('analysis', 'New analysis', work.meta.id), /no longer separate records/);
  const brief = await legacyRecord(
    store,
    'implementation',
    'Pressure instructions',
    work.meta.id,
    '# Instructions\n\nUse 10% to 150%.\n',
    { status: 'ready_for_handoff', source_plan: work.meta.id },
  );
  const docs = (await store.load()).docs;
  assert.equal((await store.load()).errors.length, 0);
  assert.equal(handoffText(brief, docs), brief.body);
  await assert.rejects(store.saveBody(brief.meta.id, '# Changed\n', brief.hash), /archived/);
  assert.match((await store.briefing(brief.meta.id)).text, /Archived implementation record/);
  assert.match((await store.shortBriefing(brief.meta.id)).text, /read-only/);
  assert.equal(visibleTreeRecords(docs, false).some(d => d.meta.id === brief.meta.id), false);
  assert.equal(visibleTreeRecords(docs, true).some(d => d.meta.id === brief.meta.id), true);
  assert.deepEqual(summarizeWork(work, docs).briefIds, [brief.meta.id]);
});

test('Plans written from 0.2.x templates do not raise false warnings', async t => {
  const store = await workspace(t);
  const work = await store.create('work', 'Old template', 'MODULE-alpha');
  const old = await store.saveBody(
    work.meta.id,
    '# Old template\n\n## Plan\n\n### Requested change\n\nShow the ETA.\n\n### Scope and expected result\n\nDescribe essential behavior, success criteria, and exclusions.\n\n### Open questions\n\nNone. Add only material questions; identify blocked scope and continue independent work.\n',
    work.hash,
  );
  const warnings = handoffWarnings(old);
  assert.equal(warnings.openQuestions, '');
  assert.deepEqual(warnings.placeholders, ['Describe essential behavior, success criteria, and exclusions.']);
  assert.deepEqual(summarizeWork(old, (await store.load()).docs).questions, []);
});
