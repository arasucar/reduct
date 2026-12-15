import type { Doc } from '../src/model';
import type { WorkOverview as Summary } from '../src/workflow';
import { RecordIcon } from './presentation';
import Markdown from 'react-markdown';

export function WorkContext({summary,docs,choose}:{summary:Summary;docs:Doc[];choose:(id:string)=>void}) {
  function card(label:string,type:string,ids:string[]) {
    if(!ids.length)return null;
    return <div className={`workflow-card type-${type}`}><RecordIcon type={type}/><div><strong>{label}</strong>{ids.map(id=>{const d=docs.find(d=>d.meta.id===id);return d?<div key={id}><button className="document-link" onClick={()=>choose(id)}>{d.meta.title}</button></div>:null;})}</div></div>;
  }
  if(!summary.planIds.length&&!summary.analysisIds.length&&!summary.briefIds.length&&!summary.blockers.length&&!summary.testingObservations.length)return null;
  return <section className="work-context" aria-label="Work context">
    <h2>Work context</h2>

    <div className="workflow-documents">{card('Plan','plan',summary.planIds)}{card('Archived analysis','analysis',summary.analysisIds)}{card('Archived brief','implementation',summary.briefIds)}</div>
    {!!summary.blockers.length&&<section className="work-scope-notes"><strong>Implementation blockers</strong><small>Independent agreed scope can continue.</small>{summary.blockers.map(item=><Markdown key={item.documentId}>{item.text}</Markdown>)}</section>}
    {!!summary.testingObservations.length&&<section className="work-scope-notes"><strong>Observe during testing</strong><small>These items do not block initial implementation.</small>{summary.testingObservations.map(item=><Markdown key={item.documentId}>{item.text}</Markdown>)}</section>}
  </section>;
}

export function AffectedFeatures({summary,docs,choose}:{summary:Summary;docs:Doc[];choose:(id:string)=>void}) {
  return <section className="affected-work discussion-features"><strong>Affected features</strong><div className="affected-feature-links">{summary.affectedFeatureIds.map(id=>{const feature=docs.find(d=>d.meta.id===id);return feature?<button className="button" key={id} title={feature.meta.title} onClick={()=>choose(id)}><span>{feature.meta.title}</span><span aria-hidden="true">↗</span></button>:null;})}{!summary.affectedFeatureIds.length&&<p>No feature links recorded yet.</p>}</div></section>;
}
