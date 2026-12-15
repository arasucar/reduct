import { promises as fs } from 'node:fs';

export const guides = {
  'help/how-to-use.md': 'reader',
  'agent/README.md': 'readme',
  'agent/reference/README.md': 'reference',
  'AGENTS.md': 'planning',
} as const;

/** Topic name → file in docs/guide. The order here is the order of the full reference. */
const topics = ['roles', 'workflow', 'mapping', 'planning-procedure', 'completion', 'formatting', 'commands'] as const;

const doc = (relative: string) => fs.readFile(new URL(`../docs/${relative}`, import.meta.url), 'utf8');

export async function readGuide(kind: string) {
  if (kind === 'planning') return doc('PLANNING_AGENTS.md');
  if (kind === 'readme') return doc('AGENT_GUIDE.md');
  if ((topics as readonly string[]).includes(kind)) return doc(`guide/${kind}.md`);
  if (kind === 'reference') {
    const parts = [await doc('AGENT_GUIDE.md'), ...(await Promise.all(topics.map(topic => doc(`guide/${topic}.md`))))];
    return parts.map(part => part.trimEnd()).join('\n\n') + '\n';
  }
  if (kind === 'reader') {
    const body = (await doc('guide/reader.md')).replace(/^# How to use Reduct\n+/, '');
    return `---\nschema_version: 1\nid: GUIDE-ui\ntype: guide\ntitle: How to use Reduct\n---\n# How to use Reduct\n\n${body}`;
  }
  throw new Error(`Unknown guide topic. Use readme, reference, planning, reader, ${topics.join(', ')}.`);
}

export const readApplicationGuide = () => doc('APPLICATION_AGENTS.md');
