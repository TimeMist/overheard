// Jira access. Reads the studio's backlog; writes only when loading the fictional demo game's backlog.
import api, { route } from '@forge/api';

const jira = (path, options) => api.asApp().requestJira(path, options);

async function json(res, what) {
  if (!res.ok) throw new Error(`Jira ${what} failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
  return res.status === 204 ? null : res.json();
}

const post = (path, body, what) => jira(path, {
  method: 'POST',
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
}).then((r) => json(r, what));

const put = (path, body, what) => jira(path, {
  method: 'PUT',
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
}).then((r) => json(r, what));

const para = (text) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const heading = (text) => ({ type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text }] });
const list = (type, items) => ({ type, content: items.map((t) => ({ type: 'listItem', content: [para(t)] })) });

// Our own demo ticket text to ADF: "## " headings, "- " bullets, "1. " steps, blank lines between paragraphs.
export function textToAdf(text) {
  const content = [];
  let lines = [];
  let kind = null;
  const flush = () => {
    if (kind === 'p') content.push(para(lines.join(' ')));
    else if (kind) content.push(list(kind, lines));
    lines = []; kind = null;
  };
  for (const line of String(text).split('\n')) {
    const k = line.startsWith('## ') ? 'h' : /^- /.test(line) ? 'bulletList' : /^\d+\. /.test(line) ? 'orderedList' : line.trim() ? 'p' : null;
    if (k !== kind || k === 'h') flush();
    if (k === 'h') content.push(heading(line.slice(3)));
    else if (k) { kind = k; lines.push(k === 'p' ? line.trim() : line.replace(/^(- |\d+\. )/, '')); }
  }
  flush();
  return { type: 'doc', version: 1, content };
}

export async function listProjects() {
  const data = await json(await jira(route`/rest/api/3/project/search?maxResults=100&orderBy=name`), 'project list');
  return (data.values ?? []).map((p) => ({ id: p.id, key: p.key, name: p.name }));
}

export function toTicket(issue) {
  const f = issue.fields ?? {};
  return {
    key: issue.key,
    summary: f.summary ?? '',
    done: f.status?.statusCategory?.key === 'done',
    fixVersions: (f.fixVersions ?? []).map((v) => ({ name: v.name, released: Boolean(v.released), releaseDate: v.releaseDate ?? null })),
  };
}

// shortcut: reads at most 1,000 tickets, newest first; page further (or narrow the JQL) for bigger backlogs.
export async function fetchBacklog(projectKey, max = 1000) {
  const tickets = [];
  let nextPageToken;
  do {
    const data = await post(route`/rest/api/3/search/jql`, {
      jql: `project = "${projectKey.replace(/"/g, '')}" ORDER BY updated DESC`,
      fields: ['summary', 'status', 'fixVersions'],
      maxResults: 100,
      ...(nextPageToken ? { nextPageToken } : {}),
    }, 'backlog search');
    tickets.push(...(data.issues ?? []).map(toTicket));
    nextPageToken = data.isLast ? undefined : data.nextPageToken;
  } while (nextPageToken && tickets.length < max);
  return tickets.slice(0, max);
}

// Creates the demo game's versions and tickets in a project. Safe to run twice: existing versions and
// tickets with the same summary are reused, so nothing is duplicated.
export async function loadDemoBacklog(project, demo, now = Date.now()) {
  const day = (ago) => new Date(now - ago * 86400000).toISOString().slice(0, 10);

  const existingVersions = await json(await jira(route`/rest/api/3/project/${project.key}/versions`), 'version list');
  const versionIds = new Map(existingVersions.map((v) => [v.name, v.id]));
  for (const v of demo.versions) {
    if (versionIds.has(v.name)) continue;
    const created = await post(route`/rest/api/3/version`, {
      name: v.name, projectId: Number(project.id), released: v.released,
      ...(v.released ? { releaseDate: day(v.releasedDaysAgo) } : {}),
    }, `create version ${v.name}`);
    versionIds.set(v.name, created.id);
  }

  const meta = await json(await jira(route`/rest/api/3/issue/createmeta/${project.key}/issuetypes`), 'issue types');
  const types = (meta.issueTypes ?? meta.values ?? []).filter((t) => !t.subtask);
  const typeId = (name) => (types.find((t) => t.name === name) ?? types.find((t) => t.name === 'Task') ?? types[0])?.id;

  const existing = await fetchBacklog(project.key, 500);
  const bySummary = new Map(existing.map((t) => [t.summary, t]));
  let created = 0;
  for (const t of demo.tickets) {
    let key = bySummary.get(t.summary)?.key;
    if (!key) {
      const res = await post(route`/rest/api/3/issue`, { fields: {
        project: { key: project.key },
        summary: t.summary,
        issuetype: { id: typeId(t.type) },
        labels: ['overheard-demo'],
        fixVersions: t.fixVersions.map((name) => ({ id: versionIds.get(name) })),
        ...(t.description ? { description: textToAdf(t.description) } : {}),
      } }, `create ${t.summary}`);
      key = res.key;
      created += 1;
    } else if (t.description) {
      // Tickets from an older load had no description.
      await put(route`/rest/api/3/issue/${key}`, { fields: { description: textToAdf(t.description) } }, `describe ${key}`);
    }
    if (t.done && !bySummary.get(t.summary)?.done) {
      const { transitions } = await json(await jira(route`/rest/api/3/issue/${key}/transitions`), 'transitions');
      const toDone = transitions.find((x) => x.to?.statusCategory?.key === 'done');
      if (toDone) await post(route`/rest/api/3/issue/${key}/transitions`, { transition: { id: toDone.id } }, `close ${key}`);
    }
  }
  return { created, total: demo.tickets.length };
}

// Jira description (Atlassian Document Format) for a bug filed from a group of player reviews.
// Quotes are player text: inserted as plain text nodes only, never as markup.
export function bugDescription(group, game) {
  const quotes = (group.quotes ?? []).slice(0, 5);
  return {
    type: 'doc',
    version: 1,
    content: [
      para(`Reported by players in ${group.reviews} review${group.reviews === 1 ? '' : 's'} of ${game}, ${group.negative} of them negative. Filed from Overheard.`),
      ...(quotes.length ? [heading('What players say'), list('bulletList', quotes.map((q) => `“${q}”`))] : []),
      heading('Next steps'),
      list('orderedList', [
        'Reproduce the problem and add steps, expected and actual results.',
        'Set a fix version when it is scheduled. Overheard uses it to tell players when the fix ships.',
      ]),
    ],
  };
}

// Files a group as a Bug in the project and returns its key.
export async function fileBug(projectKey, group, game) {
  const meta = await json(await jira(route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes`), 'issue types');
  const types = (meta.issueTypes ?? meta.values ?? []).filter((t) => !t.subtask);
  const type = types.find((t) => t.name === 'Bug') ?? types.find((t) => t.name === 'Task') ?? types[0];
  if (!type) throw new Error(`No issue type available in ${projectKey}`);
  const res = await post(route`/rest/api/3/issue`, { fields: {
    project: { key: projectKey },
    summary: group.title.slice(0, 250),
    issuetype: { id: type.id },
    labels: ['overheard'],
    description: bugDescription(group, game),
  } }, 'file bug');
  return res.key;
}
