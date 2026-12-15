import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { compareLines } from './compare.js';
import {
  planTemplate,
  simplePlanTemplate,
  recordTemplate,
  workTemplate,
  bugTemplate,
  briefTemplate,
  briefingOwnerInstruction,
  briefingRevisionNote,
  briefingReporting,
} from './templates.js';
import { inspectBrief, summarizeWork } from './workflow.js';
import { planText, markdownSection, briefPrepared } from './document-content.js';
import { closedWorkStatuses } from './tree.js';
import { recordIndex, readableRecord, currentRecord, contextSize, section } from './agent-output.js';
import {
  appendMessage,
  decode,
  encode,
  hash,
  identityValid,
  messages,
  Problem,
  type Doc,
  type Identity,
  type Message,
  type Meta,
  type PassageSelection,
} from './model.js';

export class Store {
  root: string;
  constructor(
    public repo: string,
    public agentName?: string,
    public updateReason?: string,
  ) {
    this.repo = path.resolve(repo);
    this.root = path.join(this.repo, '.reduct');
  }
  async safe(relative: string) {
    if (!relative || path.isAbsolute(relative) || relative.includes('\0')) throw new Problem('Invalid record path');
    const root = await fs.realpath(this.root);
    const target = path.resolve(root, relative);
    if (!target.startsWith(root + path.sep)) throw new Problem('Path escapes the workspace');
    // Reject symlink components, including a symlink .reduct root.
    if ((await fs.lstat(this.root)).isSymbolicLink()) throw new Problem('Symlink workspaces are not supported');
    let cursor = root;
    for (const segment of path.relative(root, target).split(path.sep)) {
      cursor = path.join(cursor, segment);
      try {
        if ((await fs.lstat(cursor)).isSymbolicLink()) throw new Problem('Symlink records are not supported');
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
      }
    }
    return target;
  }
  async load() {
    const docs: Doc[] = [],
      errors: string[] = [];
    const walk = async (directory: string) => {
      for (const item of await fs.readdir(directory, { withFileTypes: true })) {
        if (item.name.startsWith('.')) continue;
        const absolute = path.join(directory, item.name);
        if (item.isSymbolicLink()) {
          errors.push(`Symlink skipped: ${path.relative(this.root, absolute)}`);
          continue;
        }
        if (item.isDirectory()) await walk(absolute);
        else if (item.name.endsWith('.md') && !['README.md', 'AGENTS.md'].includes(item.name)) {
          try {
            const doc = decode(await fs.readFile(absolute, 'utf8'), path.relative(this.root, absolute));
            if (doc.meta.type === 'review') messages(doc);
            docs.push(doc);
          } catch (e) {
            errors.push((e as Error).message);
          }
        }
      }
    };
    try {
      await this.safe('README.md');
      await walk(this.root);
    } catch (e) {
      errors.push((e as Error).message);
    }
    const byId = new Map<string, Doc>();
    for (const doc of docs) {
      if (byId.has(doc.meta.id)) errors.push(`Duplicate ID: ${doc.meta.id}`);
      byId.set(doc.meta.id, doc);
    }
    const allowed: Record<string, string[]> = {
      feature: ['module'],
      bug: ['feature'],
      bug_document: ['bug'],
      work: ['module', 'feature'],
      plan: ['work', 'bug'],
      analysis: ['work', 'bug'],
      task: ['work', 'bug', 'feature'],
      review: ['module', 'feature', 'bug', 'bug_document', 'work', 'plan', 'analysis', 'implementation'],
      implementation: ['work', 'bug'],
      snapshot: ['bug', 'bug_document', 'work', 'plan', 'feature', 'module', 'analysis', 'implementation'],
    };
    for (const doc of docs) {
      const parent = doc.meta.parent ? byId.get(doc.meta.parent) : undefined;
      if (
        !['module', 'guide'].includes(doc.meta.type) &&
        (!parent || !allowed[doc.meta.type]?.includes(parent.meta.type))
      )
        errors.push(`${doc.meta.id}: missing or invalid parent`);
      if (['module', 'guide'].includes(doc.meta.type) && doc.meta.parent)
        errors.push(`${doc.meta.id}: modules and guides cannot have parents`);
      if (parent) {
        const prefix = path.dirname(parent.path) + path.sep;
        const legacyBugHome =
          doc.meta.type === 'bug' &&
          doc.meta.migrated_from_work === true &&
          parent.meta.type === 'feature' &&
          docs.some(
            m =>
              m.meta.type === 'module' &&
              m.meta.id === (doc.meta.original_work_module ?? parent.meta.parent) &&
              doc.path.startsWith(path.dirname(m.path) + path.sep),
          );
        if (!doc.path.startsWith(prefix) && !legacyBugHome)
          errors.push(`${doc.meta.id}: directory does not match parent`);
      }
      for (const id of doc.meta.related ?? [])
        if (!byId.has(id)) errors.push(`${doc.meta.id}: missing related record ${id}`);
      const seen = new Set([doc.meta.id]);
      let cursor = parent;
      while (cursor) {
        if (seen.has(cursor.meta.id)) {
          errors.push(`${doc.meta.id}: parent cycle`);
          break;
        }
        seen.add(cursor.meta.id);
        cursor = byId.get(cursor.meta.parent ?? '');
      }
      if (doc.meta.type === 'review' && doc.meta.target_id !== doc.meta.parent)
        errors.push(`${doc.meta.id}: review target must equal parent`);
    }
    return { docs, errors };
  }
  async get(id: string) {
    const state = await this.load();
    const docs = state.docs.filter(d => d.meta.id === id);
    if (docs.length !== 1)
      throw new Problem(docs.length ? 'Duplicate record ID' : 'Record not found', docs.length ? 409 : 404);
    return docs[0];
  }
  gitIdentity(): Identity | null {
    const value = (key: string) => {
      try {
        return execFileSync('git', ['-C', this.repo, 'config', '--get', key], {
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
      } catch {
        return '';
      }
    };
    const identity = { name: value('user.name'), email: value('user.email'), source: 'git' };
    return identityValid(identity) ? identity : null;
  }
  async write(relative: string, raw: string, expected: string | null) {
    const target = await this.safe(relative);
    const parsed = decode(raw, relative);
    if (this.agentName && !['snapshot', 'review'].includes(parsed.meta.type))
      raw = encode(
        {
          ...parsed.meta,
          updated_by: { actor_kind: 'agent', agent_name: this.agentName },
          updated_at: new Date().toISOString(),
          update_reason: this.updateReason ?? 'Agent document update',
        },
        parsed.body,
      );
    const locks = await this.safe('.locks');
    await fs.mkdir(locks, { recursive: true });
    const lock = path.join(locks, hash(relative));
    let handle;
    try {
      handle = await fs.open(lock, 'wx');
    } catch {
      throw new Problem('Another writer is saving this record. Retry.', 409);
    }
    const temporary = path.join(path.dirname(target), `.tmp-${randomUUID()}`);
    try {
      let current: string | null = null;
      try {
        current = hash(await fs.readFile(target, 'utf8'));
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
      }
      if (current !== expected) throw new Problem('This file changed since you opened it. Reload before saving.', 409);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(temporary, raw, { flag: 'wx' });
      // Recheck to catch direct external edits made while preparing the write.
      let latest: string | null = null;
      try {
        latest = hash(await fs.readFile(target, 'utf8'));
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
      }
      if (latest !== expected) throw new Problem('An external edit occurred. Reload before saving.', 409);
      await fs.rename(temporary, target);
    } finally {
      await fs.unlink(temporary).catch(() => {});
      await handle.close();
      await fs.unlink(lock).catch(() => {});
    }
  }
  async saveBody(id: string, body: string, expected: string) {
    const doc = await this.get(id);
    if (doc.meta.type === 'bug_document' || doc.meta.merged_into)
      throw new Problem('This is archived evidence. Update its parent Bug instead.');
    if (['review', 'snapshot'].includes(doc.meta.type))
      throw new Problem('Use review actions; revision snapshots are read-only.');
    if (typeof body !== 'string' || body.length > 200000) throw new Problem('Invalid document body');
    const meta = { ...doc.meta };
    if (
      (['plan', 'implementation'].includes(meta.type) ||
        (['work', 'bug'].includes(meta.type) && planText(doc) !== markdownSection(body, ['plan']))) &&
      body !== doc.body
    ) {
      // Refining a Plan does not erase implementation or testing progress.
      if (
        !['work', 'bug'].includes(meta.type) ||
        !['in_progress', 'awaiting_verification'].includes(String(meta.status))
      )
        meta.status = 'draft';
      delete meta.approved_by;
      delete meta.approved_at;
      delete meta.approved_body_hash;
    }
    await this.write(doc.path, encode(meta, body), expected);
    return this.get(id);
  }
  async patchBody(
    id: string,
    expected: string,
    replacement: string,
    selection: { section: string } | { match: string },
  ) {
    const doc = await this.get(id);
    if (doc.hash !== expected) throw new Problem('This file changed since you opened it. Reload before saving.', 409);
    let start: number, end: number;
    if ('section' in selection) {
      const selected = section(doc.body, selection.section);
      start = selected.content;
      end = selected.end;
      replacement = `\n${replacement.trimEnd()}\n${end < doc.body.length ? '\n' : ''}`;
    } else {
      if (!selection.match) throw new Problem('Provide a nonempty exact passage');
      start = doc.body.indexOf(selection.match);
      if (start < 0) throw new Problem('Passage not found');
      if (doc.body.indexOf(selection.match, start + 1) >= 0) throw new Problem('Passage is ambiguous');
      end = start + selection.match.length;
    }
    // Reuse the canonical write path, including immutable-record and approval rules.
    return this.saveBody(id, doc.body.slice(0, start) + replacement + doc.body.slice(end), expected);
  }
  async create(type: string, title: string, parentId?: string, workKind = 'enhancement', workflowMode = 'simple') {
    if (type === 'bug_document')
      throw new Problem('Bug documentation belongs in the Bug record. Separate bug documents are no longer created.');
    if (
      !['module', 'feature', 'bug', 'work', 'plan', 'analysis', 'implementation'].includes(type) ||
      typeof title !== 'string' ||
      !title.trim() ||
      title.length > 160
    )
      throw new Problem('Provide a record type and title.');
    const allowed: Record<string, string[]> = {
      feature: ['module'],
      bug: ['feature'],
      work: ['module'],
      plan: ['work'],
      analysis: ['work'],
      implementation: ['work'],
    };
    let parent = parentId ? await this.get(parentId) : undefined;
    // Older callers may supply a Feature; keep it as a link and use its Module as home.
    const homeFeature = type === 'work' && parent?.meta.type === 'feature' ? parent : undefined;
    if (homeFeature) parent = await this.get(homeFeature.meta.parent!);
    if (type === 'module' ? !!parent : !parent || !allowed[type]?.includes(parent.meta.type))
      throw new Problem('Invalid parent for this record type');
    if (type === 'work' && !['enhancement', 'investigation', 'maintenance'].includes(workKind))
      throw new Problem('Invalid work kind. Create a bug under its Feature instead of a bug Work.');
    if (['work', 'bug'].includes(type) && !['simple', 'extended'].includes(workflowMode))
      throw new Problem('Invalid workflow mode');
    const slug =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 70) || 'untitled';
    let relative: string;
    if (type === 'module') relative = `modules/${slug}/module.md`;
    else if (type === 'plan' || type === 'analysis' || type === 'implementation')
      relative = path.join(path.dirname(parent!.path), `${type}.md`);
    else
      relative = path.join(
        path.dirname(parent!.path),
        type === 'feature' ? 'features' : type === 'bug' ? 'bugs' : 'work',
        slug,
        `${type}.md`,
      );
    const id = `${type.toUpperCase()}-${randomUUID()}`;
    let body = type === 'plan' ? planTemplate(title) : recordTemplate(title, type);
    if (type === 'plan' && parent?.meta.workflow_mode === 'simple') body = simplePlanTemplate(title);
    let source: Record<string, unknown> = {};
    if (type === 'implementation') {
      const plan =
        (await this.load()).docs.find(
          d => d.meta.type === 'plan' && d.meta.status !== 'superseded' && d.meta.parent === parentId,
        ) ?? (parent && markdownSection(parent.body, ['plan']) ? parent : undefined);
      if (!plan) throw new Problem('Write the Plan section in this work document first.');
      const version = await this.snapshot(plan.meta.id, plan.hash, 'brief_preparation');
      source = { source_plan: plan.meta.id, source_revision_id: version.meta.id, source_plan_hash: plan.hash };
      const features = summarizeWork(parent!, (await this.load()).docs).affectedFeatureIds;
      const state = await this.load();
      const reporting = [
        `Work: ${path.join(this.root, parent!.path)} (${parent!.meta.id})`,
        ...features.map(id => {
          const feature = state.docs.find(d => d.meta.id === id)!;
          return `Feature: ${path.join(this.root, feature.path)} (${id})`;
        }),
      ].join('\n');
      body = briefTemplate(title, reporting, path.join(this.root, 'agent/README.md'));
    }
    if (type === 'work') body = workTemplate(title);
    if (type === 'bug') body = bugTemplate(title);
    await this.write(
      relative,
      encode(
        {
          schema_version: 1,
          id,
          type,
          title: title.trim(),
          ...(parent ? { parent: parent.meta.id } : {}),
          status: 'draft',
          ...(['work', 'bug'].includes(type)
            ? {
                ...(type === 'work' ? { work_kind: workKind } : {}),
                workflow_mode: workflowMode,
                ...(homeFeature ? { affected_features: [homeFeature.meta.id] } : {}),
              }
            : {}),
          ...source,
        },
        body,
      ),
      null,
    );
    return this.get(id);
  }
  async comment(
    id: string,
    expected: string,
    text: string,
    quote: string,
    author: Identity,
    actor: 'human' | 'agent' = 'human',
    agentName?: string,
    selection?: PassageSelection,
  ) {
    if (!identityValid(author) || (actor === 'agent' && !agentName))
      throw new Problem('An author name and email (and agent name for agent replies) are required');
    const target = await this.get(id);
    if (target.hash !== expected) throw new Problem('Document changed; reload before commenting', 409);
    if (
      !['module', 'feature', 'bug', 'bug_document', 'work', 'plan', 'analysis', 'implementation'].includes(
        target.meta.type,
      )
    )
      throw new Problem('This record cannot receive comments');
    if (typeof quote !== 'string' || quote.length > 10000) throw new Problem('Invalid selected passage');
    if (selection !== undefined) {
      if (
        !selection ||
        !quote.trim() ||
        !Number.isInteger(selection.start) ||
        !Number.isInteger(selection.end) ||
        selection.start < 0 ||
        selection.end <= selection.start ||
        selection.end > target.body.length ||
        typeof selection.source !== 'string' ||
        selection.source.length > 10000 ||
        target.body.slice(selection.start, selection.end) !== selection.source
      )
        throw new Problem('Selected passage is not in this document');
    } else if (quote && !target.body.includes(quote)) throw new Problem('Selected passage is not in this document');
    const version = await this.snapshot(id, expected, 'comment');
    const reviewId = `REVIEW-${randomUUID()}`;
    const meta: Meta = {
      schema_version: 1,
      id: reviewId,
      type: 'review',
      title: `Review of ${target.meta.title}`,
      parent: id,
      target_id: id,
      target_path: target.path,
      target_hash: target.hash,
      target_revision: version.meta.id,
      quote,
      ...(selection
        ? {
            quote_source: selection.source,
            quote_unique: target.body.indexOf(selection.source) === target.body.lastIndexOf(selection.source),
            quote_start: selection.start,
            quote_end: selection.end,
          }
        : {}),
      intent: 'clarification',
      status: 'open',
      messages: [],
    };
    const thread = decode(encode(meta, ''), '');
    const message: Message = {
      id: `MSG-${randomUUID()}`,
      author,
      actor_kind: actor,
      ...(agentName ? { agent_name: agentName } : {}),
      created_at: new Date().toISOString(),
      kind: 'comment',
    };
    const relative = path.join(path.dirname(target.path), 'reviews', `${reviewId}.md`);
    await this.write(relative, appendMessage(thread, message, text), null);
    return this.get(reviewId);
  }
  async reply(
    id: string,
    expected: string,
    text: string,
    kind: 'reply' | 'resolve' | 'reopen',
    author: Identity,
    actor: 'human' | 'agent',
    agentName?: string,
  ) {
    if (!identityValid(author) || (actor === 'agent' && !agentName)) throw new Problem('Invalid author/agent identity');
    const doc = await this.get(id);
    if (doc.meta.type !== 'review') throw new Problem('Not a review thread');
    const target = await this.get(String(doc.meta.target_id));
    const message: Message = {
      id: `MSG-${randomUUID()}`,
      author,
      actor_kind: actor,
      ...(agentName ? { agent_name: agentName } : {}),
      created_at: new Date().toISOString(),
      kind,
      addressed_hash: target.hash,
    };
    const updated = {
      ...doc,
      meta: { ...doc.meta, status: kind === 'resolve' ? 'resolved' : kind === 'reopen' ? 'open' : doc.meta.status },
    };
    await this.write(doc.path, appendMessage(updated, message, text), expected);
    return this.get(id);
  }
  async followUp(id: string, expected: string, text: string, author: Identity) {
    const thread = await this.get(id);
    if (thread.meta.type !== 'review') throw new Problem('Not a clarification thread');
    return this.reply(id, expected, text, thread.meta.status === 'resolved' ? 'reopen' : 'reply', author, 'human');
  }
  async snapshot(id: string, expected: string, reason = 'checkpoint') {
    const doc = await this.get(id);
    if (
      !['bug', 'bug_document', 'work', 'plan', 'module', 'feature', 'analysis', 'implementation'].includes(
        doc.meta.type,
      ) ||
      doc.hash !== expected
    )
      throw new Problem('Plan changed; reload before retaining a revision', 409);
    const versions = (await this.load()).docs.filter(d => d.meta.type === 'snapshot' && d.meta.parent === id);
    // Routine retention follows text changes; explicit checkpoints and approvals retain exact metadata.
    const automatic = [
      'comment',
      'submitted_for_review',
      'brief_preparation',
      'brief_source_reconciliation',
      'before_source_reconciliation',
      'before_bug_document_consolidation',
      'before_bug_document_archive',
    ].includes(reason);
    const existing =
      versions.find(d => d.meta.source_hash === expected) ??
      (automatic
        ? versions.find(
            d => d.body === doc.body && d.meta.title === doc.meta.title && d.meta.source_type === doc.meta.type,
          )
        : undefined);
    if (existing) return existing;
    const snapshotId = `REV-${expected}`;
    const relative = path.join(path.dirname(doc.path), 'revisions', `${snapshotId}.md`);
    await this.write(
      relative,
      encode(
        {
          ...doc.meta,
          id: snapshotId,
          type: 'snapshot',
          source_type: doc.meta.type,
          source_path: doc.path,
          parent: id,
          source_hash: doc.hash,
          snapshot_reason: reason,
          retained_at: new Date().toISOString(),
          title: doc.meta.title,
        },
        doc.body,
      ),
      null,
    );
    return this.get(snapshotId);
  }
  async submitReview(id: string, expected: string) {
    const doc = await this.get(id);
    if (
      !['work', 'bug', 'plan'].includes(doc.meta.type) ||
      (['work', 'bug'].includes(doc.meta.type) && !markdownSection(doc.body, ['plan'])) ||
      doc.hash !== expected
    )
      throw new Problem('Plan changed. Reload before submitting.', 409);
    if (doc.meta.status === 'ready_for_review') {
      await this.snapshot(id, expected, 'submitted_for_review');
      return doc;
    }
    await this.write(doc.path, encode({ ...doc.meta, status: 'ready_for_review' }, doc.body), expected);
    const updated = await this.get(id);
    await this.snapshot(id, updated.hash, 'submitted_for_review');
    return updated;
  }
  async readyBrief(id: string, expected: string, author: Identity, ownerInstruction?: string) {
    const doc = await this.get(id);
    if (doc.meta.type !== 'implementation' || !identityValid(author))
      throw new Problem('Choose an implementation brief and author profile.');
    if (doc.hash !== expected) throw new Problem('Brief changed; reload before approving.', 409);
    if (/\[Write (settled behavior|concrete tasks|verification criteria|agreed scope) here\.\]/.test(doc.body))
      throw new Problem('Fill in settled behavior, tasks, scope, and acceptance criteria before handoff.');
    const revision = await this.get(String(doc.meta.source_revision_id));
    if (revision.meta.type !== 'snapshot' || revision.meta.parent !== doc.meta.source_plan)
      throw new Problem('Brief has no valid source review version.');
    if (inspectBrief(doc, (await this.load()).docs).drift !== 'current')
      throw new Problem('The plan changed. Reconcile the brief and update its source version before handoff.');
    const meta = {
      ...doc.meta,
      status: 'ready_for_handoff',
      approved_by: author,
      approved_at: new Date().toISOString(),
      approved_body_hash: hash(doc.body),
      ...(ownerInstruction
        ? {
            owner_decision: {
              instruction: ownerInstruction,
              channel: 'direct_agent_conversation',
              recorded_by: this.agentName ?? 'agent',
            },
          }
        : {}),
    };
    await this.write(doc.path, encode(meta, doc.body), expected);
    const updated = await this.get(id);
    await this.snapshot(id, updated.hash, 'manual_handoff_approval');
    return updated;
  }
  async compare(id: string, revision: string) {
    const [current, previous] = await Promise.all([this.get(id), this.get(revision)]);
    if (
      !['bug', 'bug_document', 'work', 'plan', 'module', 'feature', 'analysis', 'implementation'].includes(
        current.meta.type,
      ) ||
      previous.meta.type !== 'snapshot' ||
      previous.meta.parent !== id
    )
      throw new Problem('Choose a retained revision of this plan or document');
    const comparison = compareLines(previous.body, current.body);
    return {
      ...comparison,
      currentHash: current.hash,
      revisionId: previous.meta.id,
      retainedAt: previous.meta.retained_at,
      sourceHash: previous.meta.source_hash,
      added: comparison.lines.filter(l => l.kind === 'added').length,
      removed: comparison.lines.filter(l => l.kind === 'removed').length,
    };
  }
  async updateWork(
    id: string,
    expected: string,
    input: { workflow_mode: string; status: string; affected_features: string[] },
  ) {
    const work = await this.get(id);
    if (!['work', 'bug'].includes(work.meta.type) || work.hash !== expected)
      throw new Problem('Work item changed. Reload before saving.', 409);
    if (
      !['simple', 'extended'].includes(input.workflow_mode) ||
      ![
        'draft',
        'planning',
        'review',
        'ready_for_review',
        'ready_for_implementation',
        'needs_owner_decision',
        'in_progress',
        'awaiting_verification',
        'completed',
        'superseded',
        'rejected',
      ].includes(input.status)
    )
      throw new Problem('Invalid work settings');
    const docs = (await this.load()).docs;
    if (
      !Array.isArray(input.affected_features) ||
      input.affected_features.some(id => !docs.some(d => d.meta.id === id && d.meta.type === 'feature'))
    )
      throw new Problem('Choose valid affected features');
    await this.write(
      work.path,
      encode(
        {
          ...work.meta,
          workflow_mode: input.workflow_mode,
          status: input.status,
          affected_features: [
            ...new Set([...(work.meta.type === 'bug' ? [work.meta.parent!] : []), ...input.affected_features]),
          ],
        },
        work.body,
      ),
      expected,
    );
    return this.get(id);
  }
  async refreshBriefSource(id: string, expected: string, expectedPlanHash: string) {
    const brief = await this.get(id);
    if (brief.meta.type !== 'implementation' || brief.hash !== expected)
      throw new Problem('Brief changed. Reload before updating its source.', 409);
    const plan = await this.get(String(brief.meta.source_plan));
    if (
      !(
        (plan.meta.type === 'plan' && plan.meta.parent === brief.meta.parent) ||
        (['work', 'bug'].includes(plan.meta.type) && plan.meta.id === brief.meta.parent)
      ) ||
      plan.hash !== expectedPlanHash
    )
      throw new Problem('Plan changed. Read it before updating the source.', 409);
    await this.snapshot(id, brief.hash, 'before_source_reconciliation');
    const version = await this.snapshot(plan.meta.id, plan.hash, 'brief_source_reconciliation');
    const meta: Meta = {
      ...brief.meta,
      status: 'draft',
      source_revision_id: version.meta.id,
      source_plan_hash: plan.hash,
    };
    delete meta.approved_by;
    delete meta.approved_at;
    delete meta.approved_body_hash;
    await this.write(brief.path, encode(meta, brief.body), expected);
    return this.get(id);
  }
  async recordHandoff(id: string, expected: string, revisionId: string, author: Identity, ownerInstruction?: string) {
    const work = await this.get(id);
    if (!['work', 'bug'].includes(work.meta.type) || work.hash !== expected)
      throw new Problem('Work item changed. Reload before recording the handoff.', 409);
    if (!identityValid(author)) throw new Problem('An owner profile is required.');
    const version = await this.get(revisionId);
    const brief = await this.get(String(version.meta.parent));
    if (
      version.meta.type !== 'snapshot' ||
      brief.meta.type !== 'implementation' ||
      brief.meta.parent !== id ||
      !briefPrepared(version)
    )
      throw new Problem('Choose a saved brief with complete instructions from this work item.');
    const record = {
      revision_id: revisionId,
      at: new Date().toISOString(),
      by: author,
      ...(ownerInstruction ? { owner_instruction: ownerInstruction, recorded_by: this.agentName ?? 'agent' } : {}),
    };
    await this.write(
      work.path,
      encode(
        {
          ...work.meta,
          handoff_revision_id: revisionId,
          handoff_at: record.at,
          handoff_by: author,
          handoffs: [...(Array.isArray(work.meta.handoffs) ? work.meta.handoffs : []), record],
        },
        work.body,
      ),
      expected,
    );
    return this.get(id);
  }
  async finishWork(
    id: string,
    expected: string,
    verificationState: string,
    ownerInstruction?: string,
    featureUpdates: { id: string; hash: string; reason: string }[] = [],
  ) {
    const work = await this.get(id);
    if (!['work', 'bug'].includes(work.meta.type) || work.hash !== expected)
      throw new Problem('Work item changed. Reload before recording completion.', 409);
    if (!['passed', 'pending', 'accepted_limitations'].includes(verificationState))
      throw new Problem('Declare verification as passed, pending, or accepted_limitations.');
    const docs = (await this.load()).docs;
    const summary = summarizeWork(work, docs);
    if (
      !summary.outcome ||
      !summary.verification ||
      /^not reported/i.test(summary.outcome) ||
      /^not reported/i.test(summary.verification)
    )
      throw new Problem('Record an implementation outcome and actual verification results first.');
    if (verificationState === 'accepted_limitations' && !ownerInstruction)
      throw new Problem('An explicit owner instruction is required to accept verification limitations.');
    if (!Array.isArray(featureUpdates)) throw new Problem('Feature acknowledgements must be an array.');
    if (
      summary.affectedFeatureIds.some(featureId => {
        const feature = docs.find(d => d.meta.id === featureId)!;
        return !featureUpdates.some(
          update =>
            update.id === featureId &&
            update.hash === feature.hash &&
            typeof update.reason === 'string' &&
            update.reason.trim().length > 3,
        );
      })
    )
      throw new Problem(
        'Review each affected feature and supply its current hash plus an update/no-change explanation.',
      );
    await this.write(
      work.path,
      encode(
        {
          ...work.meta,
          status: verificationState === 'pending' ? 'awaiting_verification' : 'completed',
          verification_state: verificationState,
          feature_updates: featureUpdates,
          ...(ownerInstruction ? { verification_owner_instruction: ownerInstruction } : {}),
        },
        work.body,
      ),
      expected,
    );
    return this.get(id);
  }
  async briefing(id: string, expected?: string) {
    const focus = await this.get(id);
    if (expected && focus.hash !== expected)
      throw new Problem('This document changed. Refresh before copying its briefing.', 409);
    if (focus.meta.type === 'implementation') {
      const source = await this.get(String(focus.meta.source_revision_id));
      const assessment = inspectBrief(focus, (await this.load()).docs);
      const ready = briefPrepared(focus) && assessment.drift === 'current';
      const driftNote =
        assessment.drift !== 'current'
          ? 'The plan changed or its source is missing. Reconcile the brief before execution.\n\n'
          : '';
      return {
        hash: focus.hash,
        openThreads: 0,
        text: `# ${ready ? 'Implementation handoff' : 'Draft implementation brief — review only'}: ${focus.meta.title}\n\n${driftNote}${ready ? 'Implement these instructions when the owner manually hands this brief to you for implementation. No separate approval record is required.' : 'Do not execute this draft. Its content is incomplete or its source needs updating.'}\n\nBrief file: ${path.join(this.root, focus.path)}\nBrief hash: ${focus.hash}\nSource review version: ${path.join(this.root, source.path)}\n\n${focus.body}`,
      };
    }
    if (focus.meta.type === 'review') throw new Problem('Choose the feature or plan instead of a review thread');
    const state = await this.load();
    const primary = focus.meta.type === 'snapshot' ? await this.get(focus.meta.parent!) : focus;
    const scope = new Map([[primary.meta.id, primary]]);
    let cursor = primary;
    while (cursor.meta.parent && !scope.has(cursor.meta.parent)) {
      const parent = state.docs.find(d => d.meta.id === cursor.meta.parent);
      if (!parent) break;
      scope.set(parent.meta.id, parent);
      cursor = parent;
    }
    for (const item of [...scope.values()])
      for (const related of item.meta.related ?? []) {
        const other = state.docs.find(d => d.meta.id === related);
        if (other) scope.set(related, other);
      }
    if (primary.meta.type === 'plan')
      for (const sibling of state.docs.filter(d => d.meta.parent === primary.meta.parent && d.meta.type === 'analysis'))
        scope.set(sibling.meta.id, sibling);
    if (['work', 'bug', 'feature', 'module'].includes(primary.meta.type)) {
      let frontier = [primary.meta.id];
      for (let depth = 0; depth < 3; depth++) {
        const children = state.docs.filter(
          d =>
            frontier.includes(d.meta.parent ?? '') &&
            ['feature', 'bug', 'bug_document', 'work', 'plan', 'analysis'].includes(d.meta.type),
        );
        children.forEach(d => scope.set(d.meta.id, d));
        frontier = children.map(d => d.meta.id);
      }
    }
    const featureIds = new Set([...scope.values()].filter(d => d.meta.type === 'feature').map(d => d.meta.id));
    for (const work of state.docs.filter(
      d => ['work', 'bug'].includes(d.meta.type) && !closedWorkStatuses.includes(String(d.meta.status)),
    )) {
      const overview = summarizeWork(work, state.docs);
      if (scope.has(work.meta.id) || overview.affectedFeatureIds.some(id => featureIds.has(id))) {
        scope.set(work.meta.id, work);
        for (const id of overview.affectedFeatureIds) {
          const feature = state.docs.find(d => d.meta.id === id);
          if (feature) scope.set(id, feature);
        }
        for (const document of state.docs.filter(
          d => d.meta.parent === work.meta.id && ['plan', 'analysis'].includes(d.meta.type),
        ))
          scope.set(document.meta.id, document);
      }
    }
    const reviews = state.docs.filter(
      d => d.meta.type === 'review' && d.meta.status === 'open' && scope.has(String(d.meta.target_id)),
    );
    const selected = focus.meta.type === 'snapshot' ? focus : primary;
    const applicationRepository =
      selected.meta.source_repository ??
      [...scope.values()].find(d => typeof d.meta.source_repository === 'string')?.meta.source_repository;
    const parts = [
      `# Agent briefing: ${selected.meta.title}`,
      `Documentation workspace: ${this.repo}\n${applicationRepository ? `Application/source repository: ${applicationRepository}\n` : ''}Selected document: .reduct/${selected.path}\nRecord ID: ${selected.meta.id}\nSelected file hash: ${selected.hash}\n${selected.meta.source_revision ? `Inspected source revision: ${selected.meta.source_revision}\n` : ''}`,
      briefingOwnerInstruction,
      '## Documents to read\n\n' +
        [
          selected,
          ...[...scope.values()].filter(
            d => d.meta.id !== selected.meta.id && !(focus.meta.type === 'snapshot' && d.meta.id === primary.meta.id),
          ),
        ]
          .map(d => `- ${d.meta.title}: ${path.join(this.root, d.path)} (ID ${d.meta.id})`)
          .join('\n'),
      `## Selected document\n\n${selected.body}`,
    ];
    if (focus.meta.type === 'snapshot') parts.push(briefingRevisionNote);
    parts.push(
      '## Open review threads\n\n' +
        (reviews.length
          ? reviews
              .map(
                r =>
                  `### ${r.meta.id}\nFile: ${path.join(this.root, r.path)}\nTarget: ${r.meta.target_id}\nReviewed hash: ${r.meta.target_hash}\nThread hash: ${r.hash}\nOriginal passage: ${String(r.meta.quote || '(document-level comment)')}\n\n${messages(
                    r,
                  )
                    .map(
                      m =>
                        `${m.kind.toUpperCase()} — ${m.actor_kind === 'agent' ? m.agent_name : m.author.name}\n${m.body}`,
                    )
                    .join('\n\n')}`,
              )
              .join('\n\n')
          : 'No open threads in the selected context.'),
    );
    parts.push(briefingReporting);
    return { text: parts.join('\n\n'), hash: focus.hash, openThreads: reviews.length };
  }
  async shortBriefing(id: string, expected?: string) {
    const doc = await this.get(id);
    if (expected && expected !== doc.hash)
      throw new Problem('This document changed. Refresh before copying its briefing.', 409);
    if (doc.meta.type === 'implementation') {
      const docs = (await this.load()).docs;
      const assessment = inspectBrief(doc, docs);
      const ready = briefPrepared(doc) && assessment.drift === 'current';
      const versions = docs.filter(d => d.meta.type === 'snapshot' && d.meta.parent === id);
      const evidenceMetadata = (meta: Meta) =>
        Object.fromEntries(
          Object.entries(meta).filter(
            ([key]) =>
              ![
                'id',
                'type',
                'parent',
                'source_type',
                'source_path',
                'source_hash',
                'snapshot_reason',
                'retained_at',
                'updated_by',
                'updated_at',
                'update_reason',
              ].includes(key),
          ),
        );
      const revision = ready
        ? (versions.find(d => d.meta.source_hash === doc.hash) ??
          versions.find(
            d =>
              d.meta.source_type === doc.meta.type &&
              d.body === doc.body &&
              (!d.meta.source_path || d.meta.source_path === doc.path) &&
              isDeepStrictEqual(evidenceMetadata(d.meta), evidenceMetadata(doc.meta)),
          ))
        : undefined;
      return {
        hash: doc.hash,
        openThreads: 0,
        text: [
          ready
            ? `Implement ${doc.meta.title} when the owner manually hands you this brief for implementation. No separate approval record is required.`
            : `Review the draft implementation brief for ${doc.meta.title}. Do not execute this draft.`,
          `Documentation workspace: ${this.root}`,
          `Read the application AGENTS.md and ${path.join(this.root, 'agent/README.md')}.`,
          `Brief: ${path.join(this.root, doc.path)} (${doc.meta.id})`,
          ...(revision ? [`Saved version: ${path.join(this.root, revision.path)} (${revision.meta.id})`] : []),
          `Brief hash: ${doc.hash}`,
          ready
            ? 'Update the work outcome, verification results, and affected feature records when finished.'
            : '[Add your review request here.]',
        ].join('\n'),
      };
    }
    const detailed = await this.briefing(id, expected);
    return {
      hash: doc.hash,
      openThreads: detailed.openThreads,
      text: [
        '[Add your request here.]',
        `Planning workspace: ${this.root}`,
        `Read ${path.join(this.root, 'AGENTS.md')}.`,
        `Target: ${path.join(this.root, doc.path)} (${doc.meta.id})`,
        `Version viewed: ${doc.hash}`,
        `Use context ${doc.meta.id} --current for intent and related records; retrieve relevant sections and discussions on demand. There are ${detailed.openThreads} open discussion${detailed.openThreads === 1 ? '' : 's'}; update relevant records and answer addressed comments with review resolve in one message. Use review reply only for discussion that remains open.`,
      ].join('\n'),
    };
  }
  async contextRecords(id: string, expanded = false) {
    const { docs } = await this.load();
    const matches = docs.filter(d => d.meta.id === id);
    if (matches.length !== 1)
      throw new Problem(matches.length ? 'Duplicate record ID' : 'Record not found', matches.length ? 409 : 404);
    const doc = matches[0],
      selected = new Map([[id, doc]]);
    const primary =
      expanded && doc.meta.type === 'snapshot' ? (docs.find(d => d.meta.id === doc.meta.parent) ?? doc) : doc;
    if (primary !== doc) selected.set(primary.meta.id, primary);
    let cursor = primary;
    while (cursor.meta.parent && !selected.has(cursor.meta.parent)) {
      const parent = docs.find(d => d.meta.id === cursor.meta.parent);
      if (!parent) break;
      selected.set(parent.meta.id, parent);
      cursor = parent;
    }
    for (const d of [...selected.values()])
      for (const related of d.meta.related ?? []) {
        const r = docs.find(x => x.meta.id === related);
        if (r) selected.set(related, r);
      }
    if (expanded && primary.meta.type === 'plan')
      for (const sibling of docs.filter(d => d.meta.parent === primary.meta.parent && d.meta.type === 'analysis'))
        selected.set(sibling.meta.id, sibling);
    if (expanded && ['work', 'bug', 'feature', 'module'].includes(primary.meta.type)) {
      let frontier = [primary.meta.id];
      for (let depth = 0; depth < 3; depth++) {
        const children = docs.filter(
          d =>
            frontier.includes(d.meta.parent ?? '') &&
            ['feature', 'bug', 'bug_document', 'work', 'plan', 'analysis'].includes(d.meta.type),
        );
        children.forEach(d => selected.set(d.meta.id, d));
        frontier = children.map(d => d.meta.id);
      }
    }
    const featureIds = new Set([...selected.values()].filter(d => d.meta.type === 'feature').map(d => d.meta.id));
    for (const work of docs.filter(
      d => ['work', 'bug'].includes(d.meta.type) && !closedWorkStatuses.includes(String(d.meta.status)),
    )) {
      const summary = summarizeWork(work, docs);
      if (
        work.meta.id === id ||
        summary.affectedFeatureIds.includes(id) ||
        (expanded && (selected.has(work.meta.id) || summary.affectedFeatureIds.some(id => featureIds.has(id))))
      ) {
        selected.set(work.meta.id, work);
        for (const featureId of summary.affectedFeatureIds) {
          const feature = docs.find(d => d.meta.id === featureId);
          if (feature) selected.set(featureId, feature);
        }
        for (const child of docs.filter(
          d => d.meta.parent === work.meta.id && ['plan', 'analysis'].includes(d.meta.type),
        ))
          selected.set(child.meta.id, child);
      }
    }
    for (const d of docs)
      if (
        (d.meta.parent === id && ['bug', 'bug_document', 'plan', 'analysis', 'task'].includes(d.meta.type)) ||
        (d.meta.type === 'review' && selected.has(String(d.meta.target_id)) && d.meta.status === 'open')
      )
        selected.set(d.meta.id, d);
    return [...selected.values()];
  }
  async compactContext(id: string, known: Record<string, string> = {}, current = false) {
    const records = await this.contextRecords(id, true);
    const target = records.find(d => d.meta.id === id)!;
    return [
      '# Context manifest',
      'All related records are listed with current hashes. Supporting bodies are not included. Retrieve applicable constraints, relevant feature sections, active intent, and task-relevant open discussions. History and investigation are available on demand. Body size estimates use characters / 4, not a model tokenizer. Unchanged records may be reused only if their exact content is already available in this session.',
      JSON.stringify(
        records.map(d => ({
          ...recordIndex(d),
          body_size: contextSize(d.body),
          available: known[d.meta.id] === d.hash ? 'unchanged' : d.meta.id === id ? 'included' : 'read_on_demand',
        })),
      ),
      ...(known[id] === target.hash ? [] : [current ? currentRecord(target) : readableRecord(target)]),
    ].join('\n\n');
  }
  async context(id: string, full = false) {
    const records = await this.contextRecords(id);
    const content = records
      .map(d => `# ${d.meta.title}\nID: ${d.meta.id}\nFile: .reduct/${d.path}\nHash: ${d.hash}\n\n${d.body}`)
      .join('\n\n---\n\n');
    return !full && content.length > 35000
      ? content.slice(0, 35000) +
          '\n\n[Context truncated at 35,000 characters. The final body may be partial. Read individual records or use context --full for complete content.]\n\nComplete record manifest:\n' +
          JSON.stringify(records.map(recordIndex))
      : content;
  }
}
