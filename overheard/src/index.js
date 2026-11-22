import Resolver from '@forge/resolver';
import { fetch } from '@forge/api';
import { Queue } from '@forge/events';
import { chat } from '@forge/llm';
import {
  migrate, getSetting, setSetting, upsertReviews, latestReviews, unextractedReviews, saveIssues,
  extractionProgress, addUsage, usageOn, deleteAppData, clusterList, unclusteredIssues, createCluster, assignIssue,
  unclusteredCount, topClusters, resetClusters, clusterSummaries, mergeClusters,
  replaceTickets, ticketsFor, clearMatches, unmatchedGroups, saveMatch, groupForFiling, upsertTicket,
} from './db';
import { listProjects, fetchBacklog, loadDemoBacklog, fileBug } from './jira';
import { matchUntilDone } from './match';
import { playerStatus } from './status';
import { draftReply } from './reply';
import { findIssues, ticketImpact } from './agent';
import { fetchReviewsSince } from './steam';
import { extractUntilDone, DAILY_TOKEN_CAP } from './extract';
import { clusterUntilDone, buildMergePrompt, parseMerges, MERGE_TOKEN_ESTIMATE } from './cluster';
import { DEMO_APP_ID, DEMO_GAMES, demoReviews } from './demo-games';

const FIRST_RUN_DAYS = 30;
const EXTRACT_RUN_MS = 9 * 60_000; // consumer timeout is 10 minutes; leave room to save and re-queue
const LOCK_MS = 11 * 60_000;
const extractQueue = new Queue({ key: 'extract-queue' });

const today = () => new Date().toISOString().slice(0, 10);
const isDemo = (source) => String(source ?? '').startsWith('demo:');
// Steam games are stored under their app id; the demo game under DEMO_APP_ID.
const appKey = (source) => (isDemo(source) ? DEMO_APP_ID : Number(source));
const dateOf = (sec) => new Date(Number(sec) * 1000).toISOString().slice(0, 10);

async function refreshBacklog() {
  const project = await getSetting('jiraProjectKey');
  if (!project) return null;
  const tickets = await fetchBacklog(project);
  await replaceTickets(project, tickets);
  return { project, tickets };
}

// What a community manager can say about each group, computed by code from the match and the cached ticket.
async function withStatuses(clusters) {
  const project = await getSetting('jiraProjectKey');
  const tickets = new Map((project ? await ticketsFor(project) : []).map((t) => [t.key, t]));
  return clusters.map((c) => {
    const checked = c.matched !== null && c.matched !== undefined; // a match row exists, even if it says "no ticket"
    const ticket = c.ticket_key ? tickets.get(c.ticket_key) : null;
    // Linked to a ticket the cache can't see yet (just created, or not synced): never fall back to "New".
    if (c.ticket_key && !ticket) {
      return { ...c, manual: Boolean(Number(c.manual)), ticket: { key: c.ticket_key, summary: 'Syncing from Jira…' }, status: 'checking', reply: null };
    }
    const match = ticket ? { relation: c.relation, confidence: Number(c.confidence) } : null;
    const status = !project ? 'no project' : (ticket || checked) ? playerStatus(match, ticket, dateOf(c.latest)) : 'checking';
    return { ...c, manual: Boolean(Number(c.manual)), ticket: ticket ? { key: ticket.key, summary: ticket.summary } : null, status, reply: draftReply(status, ticket) };
  });
}

async function runIngest() {
  await migrate();
  const source = await getSetting('steamAppId');
  if (!source) return { ingested: 0, reason: 'No Steam app ID set yet' };
  await setSetting('lastCheckedAt', Math.floor(Date.now() / 1000));
  let reviews;
  if (isDemo(source)) {
    // Dated once, when the demo is loaded: re-dating every hour would drift reviews past the Jira release dates.
    const loaded = Number(await getSetting('lastUpdatedAt'));
    reviews = loaded ? [] : demoReviews(source.slice(5));
    if (!loaded) await setSetting('lastUpdatedAt', Math.floor(Date.now() / 1000));
  } else {
    const since = Number(await getSetting('lastUpdatedAt')) || Math.floor(Date.now() / 1000) - FIRST_RUN_DAYS * 86400;
    reviews = await fetchReviewsSince(fetch, source, since);
    if (reviews.length) await setSetting('lastUpdatedAt', Math.max(...reviews.map((r) => r.updatedAt)));
  }
  await upsertReviews(reviews);
  if (await getSetting('jiraProjectKey')) await refreshBacklog(); // keeps Fixed / Planned statuses current
  const extraction = reviews.length ? await startExtraction() : 'nothing new';
  return { ingested: reviews.length, extraction };
}

// Queues a background extraction unless one is already running.
async function startExtraction() {
  if (Number(await getSetting('extractLockUntil')) > Date.now()) return 'already running';
  await setSetting('extractLockUntil', Date.now() + LOCK_MS);
  await extractQueue.push({ body: {} });
  return 'started';
}

const resolver = new Resolver();

resolver.define('getState', async () => {
  await migrate();
  const source = await getSetting('steamAppId');
  const usage = await usageOn(today());
  return {
    appId: source,
    demoGames: Object.entries(DEMO_GAMES).map(([slug, g]) => ({ slug, name: g.game.name })),
    reviews: source ? await latestReviews(appKey(source)) : [],
    progress: source ? await extractionProgress(appKey(source)) : { total: 0, done: 0 },
    unclustered: source ? await unclusteredCount(appKey(source)) : 0,
    unmatched: source && (await getSetting('jiraProjectKey')) ? (await unmatchedGroups(appKey(source), 1)).length : 0,
    clusters: source ? await withStatuses(await topClusters(appKey(source))) : [],
    project: await getSetting('jiraProjectKey'),
    tickets: await (async () => { const k = await getSetting('jiraProjectKey'); return k ? (await ticketsFor(k)).map((t) => ({ key: t.key, summary: t.summary })) : []; })(),
    extracting: Number(await getSetting('extractLockUntil')) > Date.now(),
    tokensToday: usage.input + usage.output,
    tokenCap: DAILY_TOKEN_CAP,
    lastCheckedAt: Number(await getSetting('lastCheckedAt')) || null,
    // A demo's reviews are dated once, when it's loaded.
    loadedAt: isDemo(source) ? Number(await getSetting('lastUpdatedAt')) || null : null,
  };
});

resolver.define('setAppId', async ({ payload }) => {
  const appId = String(payload.appId ?? '').trim();
  const demo = isDemo(appId) && DEMO_GAMES[appId.slice(5)];
  if (!demo && !/^\d{1,10}$/.test(appId)) throw new Error('Steam app ID must be a number, e.g. 2868840');
  await migrate();
  const previous = await getSetting('steamAppId');
  if (appId !== previous) {
    await setSetting('lastUpdatedAt', 0); // new game: start fresh
    await setSetting('lastCheckedAt', 0);
    if (demo) await deleteAppData(DEMO_APP_ID); // one demo game at a time
  }
  await setSetting('steamAppId', appId);
  return { appId };
});

resolver.define('ingestNow', async () => runIngest());
// Issue panel: the player groups linked to the ticket being viewed. The key comes from Jira's context, not the browser.
resolver.define('getTicketImpact', async ({ context }) => {
  const key = context?.extension?.issue?.key;
  const { game, groups } = await agentGroups();
  const linked = groups.filter((g) => key && g.ticket?.key === key);
  return {
    game,
    reviews: linked.reduce((n, g) => n + g.reviews, 0),
    groups: linked.map((g) => ({ id: String(g.id), title: g.title, reviews: g.reviews, negative: g.negative,
      status: g.status, quotes: g.quotes.slice(0, 2), reply: g.reply })),
  };
});

const gameName = (source) => (isDemo(source) && DEMO_GAMES[source.slice(5)] ? `${DEMO_GAMES[source.slice(5)].game.name} (demo game)` : `Steam app ${source}`);

// File a group players report as a Jira bug. Refuses if the group already has a ticket, so it's never filed twice.
resolver.define('fileGroupAsBug', async ({ payload }) => {
  await migrate();
  const source = await getSetting('steamAppId');
  const project = await getSetting('jiraProjectKey');
  if (!source || !project) throw new Error('Choose a game and a Jira space first');
  const group = await groupForFiling(appKey(source), payload?.groupId);
  if (!group) throw new Error('That group no longer exists. Refresh the page.');
  if (group.ticket_key) throw new Error(`Already linked to ${group.ticket_key}`);
  const key = await fileBug(project, group, gameName(source));
  await saveMatch(appKey(source), group.id, { ticketKey: key, relation: 'addresses', confidence: 1 }, true);
  // Jira's search takes a few seconds to index a new ticket, so cache it directly instead of re-reading the backlog.
  await upsertTicket(project, { key, summary: group.title, done: false, fixVersions: [] });
  return { key };
});

// Link a group to an existing ticket by hand, or clear the link with ticketKey null. Kept through re-matching.
resolver.define('linkGroup', async ({ payload }) => {
  await migrate();
  const source = await getSetting('steamAppId');
  const project = await getSetting('jiraProjectKey');
  if (!source || !project) throw new Error('Choose a game and a Jira space first');
  const group = await groupForFiling(appKey(source), payload?.groupId);
  if (!group) throw new Error('That group no longer exists. Refresh the page.');
  const key = payload?.ticketKey ?? null;
  if (key && !(await ticketsFor(project)).some((t) => t.key === key)) throw new Error(`${key} isn't in the ${project} space`);
  await saveMatch(appKey(source), group.id, key ? { ticketKey: key, relation: 'addresses', confidence: 1 } : null, true);
  return { key };
});

resolver.define('extractNow', async () => ({ extraction: await startExtraction() }));
resolver.define('getProjects', async () => listProjects());

resolver.define('setProject', async ({ payload }) => {
  const project = (await listProjects()).find((p) => p.key === payload.key);
  if (!project) throw new Error('Pick a Jira space from the list');
  await migrate();
  await setSetting('jiraProjectKey', project.key);
  await setSetting('jiraProjectId', project.id);
  const source = await getSetting('steamAppId');
  if (source) await clearMatches(appKey(source));
  const { tickets } = await refreshBacklog();
  return { project: project.key, tickets: tickets.length, extraction: source ? await startExtraction() : 'no game set' };
});

resolver.define('loadDemoBacklog', async () => {
  const source = await getSetting('steamAppId');
  const key = await getSetting('jiraProjectKey');
  if (!isDemo(source)) throw new Error('Load a demo game first');
  if (!key) throw new Error('Pick a Jira space first');
  const result = await loadDemoBacklog({ key, id: await getSetting('jiraProjectId') }, DEMO_GAMES[source.slice(5)]);
  await clearMatches(DEMO_APP_ID);
  await refreshBacklog();
  return { ...result, extraction: await startExtraction() };
});

resolver.define('regroup', async () => {
  if (Number(await getSetting('extractLockUntil')) > Date.now()) return { extraction: 'already running, try again when it finishes' };
  const source = await getSetting('steamAppId');
  if (!source) return { extraction: 'no game set' };
  await resetClusters(appKey(source));
  return { extraction: await startExtraction() };
});

export const handler = resolver.getDefinitions();

// Scheduled hourly (manifest: ingest-reviews-hourly).
export const ingest = async () => {
  const result = await runIngest();
  console.log('Overheard ingest', result);
};

async function mergePass(app, { llm, tokensUsedToday, recordUsage }) {
  if ((await tokensUsedToday()) + MERGE_TOKEN_ESTIMATE > DAILY_TOKEN_CAP) return 'skipped: daily cap';
  const groups = await clusterSummaries(app);
  if (groups.length < 2) return 0;
  const response = await llm(buildMergePrompt(groups));
  await recordUsage(response.usage?.input_tokens ?? 0, response.usage?.output_tokens ?? 0);
  let merges;
  try {
    merges = parseMerges(response.choices?.[0]?.message?.content, groups);
  } catch (e) {
    return `skipped: ${e.message}`; // groups stay as they are, which is still a valid state
  }
  for (const m of merges) await mergeClusters(m.keep, m.merge, m.title);
  return merges.reduce((n, m) => n + m.merge.length, 0);
}

// Queue consumer (manifest: extract-queue). Runs for up to EXTRACT_RUN_MS, then re-queues itself if work is left.
export const extractWorker = async () => {
  const started = Date.now();
  await migrate();
  const source = await getSetting('steamAppId');
  let result = { reviews: 0, stoppedBy: 'done' };
  let clustering = { issues: 0, stoppedBy: 'skipped' };
  let matching = { groups: 0, stoppedBy: 'skipped' };
  try {
    if (source) {
      const app = appKey(source);
      const shared = {
        llm: (prompt) => chat(prompt),
        tokensUsedToday: async () => { const u = await usageOn(today()); return u.input + u.output; },
        recordUsage: (i, o) => addUsage(today(), i, o),
        timeLeftMs: () => EXTRACT_RUN_MS - (Date.now() - started),
      };
      result = await extractUntilDone({
        ...shared,
        nextBatch: (n) => unextractedReviews(app, n),
        save: (ids, issues) => saveIssues(app, ids, issues),
      });
      // Cluster only once every review is extracted, so groups are built from the full picture.
      if (result.stoppedBy === 'done') {
        clustering = await clusterUntilDone({
          ...shared,
          groups: () => clusterList(app),
          nextIssues: (n) => unclusteredIssues(app, n),
          createGroup: (g) => createCluster(app, g),
          assign: assignIssue,
        }, DAILY_TOKEN_CAP);
        // Once grouping is complete, combine groups that turned out to be the same topic.
        if (clustering.stoppedBy === 'done' && clustering.issues > 0) {
          clustering.merged = await mergePass(app, shared);
          await clearMatches(app, { keepManual: true }); // groups changed: judge again, but keep links a person made
        }
        if (clustering.stoppedBy === 'done' && (await getSetting('jiraProjectKey'))) {
          const { tickets } = await refreshBacklog();
          matching = await matchUntilDone({
            ...shared,
            tickets: async () => tickets,
            groups: (n) => unmatchedGroups(app, n),
            save: (id, m) => saveMatch(app, id, m),
          }, DAILY_TOKEN_CAP);
        }
      }
    }
  } finally {
    await setSetting('extractLockUntil', 0);
  }
  console.log('Overheard extraction', result, 'clustering', clustering, 'matching', matching);
  if ([result, clustering, matching].some((r) => r.stoppedBy === 'time')) await startExtraction();
};

// Rovo agent actions (manifest: find-player-issues, get-ticket-player-impact). Read-only.
async function agentGroups() {
  await migrate();
  const source = await getSetting('steamAppId');
  if (!source) return { game: null, groups: [] };
  const game = gameName(source);
  return { game, groups: await withStatuses(await topClusters(appKey(source), 100)) };
}

export const findPlayerIssues = async (payload) => {
  const { game, groups } = await agentGroups();
  if (!game) return { error: 'Overheard has no game set up yet. Open the Overheard page in Jira and choose a Steam game or a demo game.' };
  return { game, ...findIssues(groups, payload?.query) };
};

export const getTicketPlayerImpact = async (payload) => {
  const { game, groups } = await agentGroups();
  if (!game) return { error: 'Overheard has no game set up yet. Open the Overheard page in Jira and choose a Steam game or a demo game.' };
  return { game, ...ticketImpact(groups, payload?.ticketKey) };
};
