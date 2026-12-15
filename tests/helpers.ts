import { init } from '../src/seed.js';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { encode } from '../src/model.js';
import type { Store } from '../src/store.js';

/** Product modules are explicitly created test fixtures, never initialization defaults. */
export async function initFixture(repo:string) {
  const store=await init(repo);
  for(const slug of ['alpha','beta','gamma','delta']) {
    await store.write(`modules/${slug}/module.md`,encode({schema_version:1,id:`MODULE-${slug}`,type:'module',title:`Fixture ${slug}`},`# Fixture ${slug}\n`),null);
  }
  return store;
}

/** Records from earlier Reduct versions (analysis, implementation briefs) are no longer created by the Store. */
export async function legacyRecord(store:Store,type:'analysis'|'implementation',title:string,parentId:string,body=`# ${title}\n\nLegacy ${type} content.\n`,meta:Record<string,unknown>={}) {
  const parent=await store.get(parentId);
  const id=`${type.toUpperCase()}-${randomUUID()}`;
  await store.write(path.join(path.dirname(parent.path),`${type}.md`),encode({schema_version:1,id,type,title,parent:parentId,status:'draft',...meta},body),null);
  return store.get(id);
}
