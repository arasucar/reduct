import { test } from 'node:test';
import assert from 'node:assert/strict';
import { actionableNotifications } from '../web/Notifications';
import { decode,encode } from '../src/model.js';

const record=(id:string,type:string,status:string,extra:Record<string,unknown>={})=>decode(encode({schema_version:1,id,type,title:id,status,...extra},'body'));
test('notifications include decisions, plans needing review or answers, and unseen agent replies only',()=>{
  const docs=[record('WORK','work','needs_owner_decision'),record('PLAN','plan','ready_for_review'),record('DONE','work','completed'),record('THREAD','review','resolved',{target_id:'PLAN',messages:[{id:'MSG',actor_kind:'agent'}]}),record('WAITING','review','open',{target_id:'PLAN',messages:[{id:'ASK',actor_kind:'human'}]})];
  const notifications=actionableNotifications(docs,{});
  assert.deepEqual(notifications.map(i=>i.kind).sort(),['decision','review','reply'].sort());
  assert.equal(notifications.find(i=>i.kind==='reply')?.threadId,'THREAD');
  assert.equal(notifications.some(i=>i.id==='DONE'||i.id==='WAITING'),false);
  assert.equal(actionableNotifications(docs,{THREAD:'MSG'}).some(i=>i.kind==='reply'),false);
});

test('a Plan under review with open questions asks for answers instead of a plain review',()=>{
  const open=decode(encode({schema_version:1,id:'WORK',type:'work',title:'Work',status:'ready_for_review'},'# Work\n\n## Plan\n\n### Scope\nDo it.\n\n### Open questions\nWhich default?\n'));
  const answered=decode(encode({schema_version:1,id:'WORK',type:'work',title:'Work',status:'ready_for_review'},'# Work\n\n## Plan\n\n### Scope\nDo it.\n\n### Open questions\nNone.\n'));
  assert.deepEqual(actionableNotifications([open],{}).map(i=>i.kind),['questions']);
  assert.deepEqual(actionableNotifications([answered],{}).map(i=>i.kind),['review']);
});
