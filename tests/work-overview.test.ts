import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { initFixture as init } from './helpers.js';
import { encode, hash } from '../src/model.js';
import { summarizeWork } from '../src/workflow.js';
import { visibleTreeRecords } from '../src/tree.js';
import { serve } from '../src/server.js';
async function fixture(t:any) {
  const repo=await fs.mkdtemp(path.join(os.tmpdir(),'reduct-overview-'));t.after(()=>fs.rm(repo,{recursive:true,force:true}));
  const store=await init(repo);const a=await store.create('feature','Media','MODULE-alpha');const b=await store.create('feature','Canvas','MODULE-beta');
  const work=await store.create('work','Deletion repair',a.meta.id,'maintenance','simple');const plan=await store.create('plan','Review deletion',work.meta.id);
  return {store,a,b,work,plan};
}
test('work overview supports simple flow without analysis, cross-feature links, questions and real outcome evidence',async t=>{
  const {store,a,b,work,plan}=await fixture(t);
  const current=await store.saveBody(plan.meta.id,'# Review\n\n## Open questions\nShould deletion block Calendar work?\n',plan.hash);
  const updated=await store.updateWork(work.meta.id,work.hash,{workflow_mode:'simple',status:'needs_owner_decision',affected_features:[a.meta.id,b.meta.id]});
  await store.comment(current.meta.id,current.hash,'Explain the rejection behavior.','',{name:'Owner',email:'owner@example.test'});
  let state=await store.load();let overview=summarizeWork(updated,state.docs);
  assert.equal(overview.mode,'simple');assert.equal(overview.analysisIds.length,0);assert.equal(overview.stage,'needs_owner_decision');
  assert.deepEqual(overview.affectedFeatureIds.sort(),[a.meta.id,b.meta.id].sort());assert.equal(overview.openThreadIds.length,1);assert.ok(overview.questions[0].text.includes('Calendar'));
  assert.ok((await store.context(b.meta.id)).includes(work.meta.id));assert.ok((await store.briefing(b.meta.id)).text.includes(plan.path));
  assert.equal(overview.outcome,'');assert.equal(overview.verification,'');
  const result=await store.saveBody(work.meta.id,'# Repair\n\n## Implementation outcome\nGuard added; no schema changes.\n\n## Verification results\nSource checked. Device verification not run.\n',updated.hash);
  state=await store.load();overview=summarizeWork(result,state.docs);
  assert.ok(overview.outcome.includes('Guard added'));assert.ok(overview.verification.includes('not run'));
  await assert.rejects(store.updateWork(work.meta.id,updated.hash,{workflow_mode:'extended',status:'completed',affected_features:[]}),/changed/);
});
test('completed work and its documents hide together while features and review history remain recoverable',async t=>{
  const {store,a,b,work}=await fixture(t);
  const closed=await store.updateWork(work.meta.id,work.hash,{workflow_mode:'simple',status:'completed',affected_features:[b.meta.id]});
  const docs=(await store.load()).docs;const filtered=visibleTreeRecords(docs,false);
  assert.ok(filtered.some(d=>d.meta.id===a.meta.id));assert.ok(!filtered.some(d=>d.meta.id===closed.meta.id));
  assert.ok(!filtered.some(d=>d.meta.parent===closed.meta.id));
  assert.equal(visibleTreeRecords(docs,true).length,docs.length);
  assert.equal(summarizeWork(closed,docs).verification,'');
});
test('reader workspace supplies overviews but rejects lifecycle updates',async t=>{
  const {store,work,b}=await fixture(t);const server=await serve(store,0);t.after(()=>new Promise<void>(resolve=>server.close(()=>resolve())));
  const address=server.address();assert.ok(address&&typeof address==='object');const base=`http://127.0.0.1:${address.port}`;
  const workspace=await (await fetch(base+'/api/workspace')).json();assert.equal(workspace.workOverviews[work.meta.id].mode,'simple');
  const input={id:work.meta.id,hash:work.hash,status:'review',workflow_mode:'extended',affected_features:[b.meta.id]};
  const headers={'Content-Type':'application/json','X-Reduct-Token':workspace.token};
  assert.equal((await fetch(base+'/api/work-settings',{method:'POST',headers,body:JSON.stringify(input)})).status,403);
  assert.equal((await fetch(base+'/api/work-settings',{method:'POST',headers,body:JSON.stringify(input)})).status,403);
  const updated=await (await fetch(base+'/api/workspace')).json();assert.equal(updated.workOverviews[work.meta.id].mode,'simple');assert.equal(updated.role,'reader');
  assert.ok(!updated.workOverviews[work.meta.id].affectedFeatureIds.includes(b.meta.id));
});

test('planning separates settled decisions, blockers and testing observations while delivery continues',async t=>{
  const {store,work,plan}=await fixture(t);
  await store.write(plan.path,encode({...plan.meta,status:'superseded'},plan.body),plan.hash);
  const started=await store.updateWork(work.meta.id,work.hash,{workflow_mode:'simple',status:'in_progress',affected_features:[]});
  const body='# Work\n\n## Plan\n\n### Owner decisions\nUse the floating toolbar.\n\n### Implementation blockers\nExport policy needs an owner decision; toolbar work can proceed.\n\n### Testing observations\nObserve the extreme-width fallback during owner testing.\n';
  const changed=await store.saveBody(started.meta.id,body,started.hash);
  assert.equal(changed.meta.status,'in_progress');
  const summary=summarizeWork(changed,(await store.load()).docs);
  assert.equal(summary.stage,'in_progress');assert.deepEqual(summary.questions,[]);
  assert.equal(summary.decisions[0].text,'Use the floating toolbar.');
  assert.ok(summary.blockers[0].text.includes('Export policy'));assert.ok(summary.testingObservations[0].text.includes('fallback'));
  const pending=await store.updateWork(changed.meta.id,changed.hash,{workflow_mode:'simple',status:'awaiting_verification',affected_features:[]});
  const adjusted=await store.saveBody(pending.meta.id,body.replace('floating toolbar','floating toolbar with the tested fallback'),pending.hash);
  assert.equal(adjusted.meta.status,'awaiting_verification');
});

