import { markdownSection, implementationPlanText } from './document-content.js';
import { placeholders } from './templates.js';
import type { Doc } from './model.js';

export { closedWorkStatuses, visibleTreeRecords } from './tree.js';
export { markdownSection } from './document-content.js';
// "None." may be followed by guidance, as in templates from 0.2.x.
const unanswered = (text: string) => !!text && !/^(none\.?|no open questions\.?)(\s|$)/i.test(text);

export type WorkOverview = {
  id: string;
  plan: string;
  mode: 'simple' | 'extended';
  stage: string;
  analysisIds: string[];
  planIds: string[];
  briefIds: string[];
  affectedFeatureIds: string[];
  openThreadIds: string[];
  questions: { documentId: string; text: string }[];
  decisions: { documentId: string; text: string }[];
  blockers: { documentId: string; text: string }[];
  testingObservations: { documentId: string; text: string }[];
  outcome: string;
  verification: string;
};
export function summarizeWork(work: Doc, docs: Doc[]): WorkOverview {
  const children = docs.filter(d => d.meta.parent === work.meta.id && !d.meta.merged_into);
  const plans = children.filter(d => d.meta.type === 'plan' && d.meta.status !== 'superseded');
  const briefs = children.filter(d => d.meta.type === 'implementation');
  const targetIds = new Set([work.meta.id, ...children.map(d => d.meta.id)]);
  let stage = String(work.meta.status ?? 'planning');
  if (
    ![
      'completed',
      'superseded',
      'rejected',
      'in_progress',
      'awaiting_verification',
      'needs_owner_decision',
      'ready_for_implementation',
    ].includes(stage)
  ) {
    if (work.meta.status === 'ready_for_review' || plans.some(p => p.meta.status === 'ready_for_review'))
      stage = 'ready_for_review';
    else stage = 'planning';
  }
  const questionSources = plans.length
    ? plans
    : markdownSection(work.body, ['plan'])
      ? [work]
      : children.filter(d => d.meta.type === 'analysis');
  const outcome = markdownSection(work.body, ['implementation outcome', 'outcome']);
  const verification = markdownSection(work.body, ['verification results', 'verification']);
  const requested = [
    work.meta.parent,
    ...(work.meta.related ?? []),
    ...(Array.isArray(work.meta.affected_features) ? (work.meta.affected_features as string[]) : []),
  ];
  return {
    id: work.meta.id,
    plan: plans.length ? '' : markdownSection(work.body, ['plan']),
    mode: work.meta.workflow_mode === 'simple' ? 'simple' : 'extended',
    stage,
    analysisIds: children.filter(d => d.meta.type === 'analysis').map(d => d.meta.id),
    planIds: plans.map(d => d.meta.id),
    briefIds: briefs.map(d => d.meta.id),
    affectedFeatureIds: docs
      .filter(d => d.meta.type === 'feature' && requested.includes(d.meta.id))
      .map(d => d.meta.id),
    openThreadIds: docs
      .filter(d => d.meta.type === 'review' && d.meta.status === 'open' && targetIds.has(String(d.meta.target_id)))
      .map(d => d.meta.id),
    questions: questionSources
      .map(d => ({
        documentId: d.meta.id,
        text: markdownSection(d.body, ['open questions', 'open questions for review']),
      }))
      .filter(q => unanswered(q.text)),
    decisions: questionSources
      .map(d => ({ documentId: d.meta.id, text: markdownSection(d.body, ['decisions', 'owner decisions']) }))
      .filter(q => !!q.text && !/^Record owner answers/.test(q.text) && !placeholders.includes(q.text)),
    blockers: questionSources
      .map(d => ({ documentId: d.meta.id, text: markdownSection(d.body, ['implementation blockers', 'blockers']) }))
      .filter(q => !!q.text && !/^List only decisions/.test(q.text) && !/^(none\.?|no blockers\.?)$/i.test(q.text)),
    testingObservations: questionSources
      .map(d => ({ documentId: d.meta.id, text: markdownSection(d.body, ['testing observations']) }))
      .filter(q => !!q.text && !/^Record reversible details/.test(q.text) && !/^none\.?$/i.test(q.text)),
    outcome: /^Record delivered changes/.test(outcome) ? '' : outcome,
    verification: /^Record checks actually run/.test(verification) ? '' : verification,
  };
}

const owned = (doc: Doc) => ['work', 'bug'].includes(doc.meta.type);

/** The text "Copy for implementation" places on the clipboard: the settled Plan without owner-directed notes. */
export function handoffText(doc: Doc, docs: Doc[]): string {
  // Archived briefs from earlier versions are copied exactly as they were prepared.
  if (!owned(doc)) return doc.body;
  const features = summarizeWork(doc, docs).affectedFeatureIds.map(id => {
    const feature = docs.find(d => d.meta.id === id)!;
    return `- ${feature.meta.title}: .reduct/${feature.path} (${id})`;
  });
  return [
    `# Implement: ${doc.meta.title}`,
    `Record: .reduct/${doc.path} (${doc.meta.id})\nPlan version: ${doc.hash}`,
    ...(features.length ? [`Affected features:\n${features.join('\n')}`] : []),
    implementationPlanText(doc),
    `When finished, record the outcome and actual checks in ${doc.meta.id} and update the affected Feature records.`,
  ].join('\n\n');
}

export type HandoffWarnings = { openQuestions: string; flagged: string[]; placeholders: string[] };

const uncertain = [/\bTBD\b/, /\bTODO\b/, /\?\s*$/, /\bI think\b/i, /\bmaybe\b/i, /\byou could\b/i, /\bshould we\b/i];

/** Owner-directed or unsettled text that would otherwise reach the implementation agent. */
export function handoffWarnings(doc: Doc): HandoffWarnings {
  if (!owned(doc)) return { openQuestions: '', flagged: [], placeholders: [] };
  const questions = markdownSection(markdownSection(doc.body, ['plan']), ['open questions', 'open questions for review']);
  const flagged: string[] = [];
  const unsettled: string[] = [];
  let fenced = false;
  for (const raw of implementationPlanText(doc).split('\n')) {
    const line = raw.trim();
    if (/^(```|~~~)/.test(line)) fenced = !fenced;
    if (fenced || !line || line.startsWith('#')) continue;
    if (placeholders.includes(line)) unsettled.push(line);
    else if (uncertain.some(pattern => pattern.test(line))) flagged.push(line);
  }
  return { openQuestions: unanswered(questions) ? questions : '', flagged, placeholders: unsettled };
}

export const hasHandoffWarnings = (w: HandoffWarnings) => !!(w.openQuestions || w.flagged.length || w.placeholders.length);
