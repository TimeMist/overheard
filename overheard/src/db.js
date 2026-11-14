import { sql, migrationRunner } from '@forge/sql';

const MIGRATIONS = [
  ['v001_settings', `CREATE TABLE IF NOT EXISTS settings (k VARCHAR(64) PRIMARY KEY, v TEXT)`],
  ['v002_reviews', `CREATE TABLE IF NOT EXISTS reviews (
    id VARCHAR(32) PRIMARY KEY,
    app_id INT NOT NULL,
    voted_up BOOLEAN NOT NULL,
    text TEXT NOT NULL,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL,
    playtime_min INT NOT NULL,
    language VARCHAR(32) NOT NULL,
    INDEX idx_app_updated (app_id, updated_at)
  )`],
  ['v003_reviews_extracted_at', `ALTER TABLE reviews ADD COLUMN extracted_at BIGINT NULL`],
  ['v004_review_issues', `CREATE TABLE IF NOT EXISTS review_issues (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    review_id VARCHAR(32) NOT NULL,
    app_id INT NOT NULL,
    summary VARCHAR(255) NOT NULL,
    category VARCHAR(16) NOT NULL,
    INDEX idx_review (review_id),
    INDEX idx_app (app_id)
  )`],
  ['v005_llm_usage', `CREATE TABLE IF NOT EXISTS llm_usage (
    day CHAR(10) PRIMARY KEY,
    input_tokens BIGINT NOT NULL,
    output_tokens BIGINT NOT NULL
  )`],
  ['v006_clusters', `CREATE TABLE IF NOT EXISTS clusters (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    app_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(16) NOT NULL,
    INDEX idx_app (app_id)
  )`],
  ['v007_issue_cluster', `ALTER TABLE review_issues ADD COLUMN cluster_id BIGINT NULL`],
  ['v008_issue_cluster_index', `CREATE INDEX idx_cluster ON review_issues (cluster_id)`],
  ['v009_tickets', `CREATE TABLE IF NOT EXISTS tickets (
    ticket_key VARCHAR(32) PRIMARY KEY,
    project_key VARCHAR(32) NOT NULL,
    summary VARCHAR(512) NOT NULL,
    done BOOLEAN NOT NULL,
    fix_versions TEXT NOT NULL,
    INDEX idx_project (project_key)
  )`],
  ['v010_cluster_matches', `CREATE TABLE IF NOT EXISTS cluster_matches (
    cluster_id BIGINT PRIMARY KEY,
    app_id INT NOT NULL,
    ticket_key VARCHAR(32) NULL,
    relation VARCHAR(16) NULL,
    confidence DOUBLE NULL,
    INDEX idx_app (app_id)
  )`],
  ['v011_manual_matches', `ALTER TABLE cluster_matches ADD COLUMN manual BOOLEAN NOT NULL DEFAULT FALSE`],
];

// The runner skips migrations already applied, so calling this on every entry point is safe.
export async function migrate() {
  let runner = migrationRunner;
  for (const [name, ddl] of MIGRATIONS) runner = runner.enqueue(name, ddl);
  await runner.run();
}

const placeholders = (n) => Array(n).fill('?').join(', ');

export async function getSetting(k) {
  const res = await sql.prepare('SELECT v FROM settings WHERE k = ?').bindParams(k).execute();
  return res.rows[0]?.v ?? null;
}

export async function setSetting(k, v) {
  await sql.prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)')
    .bindParams(k, String(v)).execute();
}

export async function upsertReviews(reviews) {
  for (const r of reviews) {
    // extracted_at is reset before text is overwritten, so an edited review is extracted again.
    await sql.prepare(`INSERT INTO reviews (id, app_id, voted_up, text, created_at, updated_at, playtime_min, language)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE extracted_at = IF(text = VALUES(text), extracted_at, NULL),
        voted_up = VALUES(voted_up), text = VALUES(text), updated_at = VALUES(updated_at)`)
      .bindParams(r.id, r.appId, r.votedUp, r.text, r.createdAt, r.updatedAt, r.playtimeMin, r.language)
      .execute();
  }
}

export async function latestReviews(appId, limit = 50) {
  const res = await sql.prepare(`SELECT id, voted_up, text, updated_at, extracted_at FROM reviews
    WHERE app_id = ? ORDER BY updated_at DESC LIMIT ${Number(limit)}`).bindParams(Number(appId)).execute();
  const reviews = res.rows;
  if (!reviews.length) return reviews;
  const ids = reviews.map((r) => r.id);
  const issues = await sql.prepare(`SELECT review_id, summary, category FROM review_issues
    WHERE review_id IN (${placeholders(ids.length)}) ORDER BY id`).bindParams(...ids).execute();
  const byReview = new Map();
  for (const i of issues.rows) byReview.set(i.review_id, [...(byReview.get(i.review_id) ?? []), i]);
  return reviews.map((r) => ({ ...r, issues: byReview.get(r.id) ?? [] }));
}

export async function unextractedReviews(appId, limit) {
  const res = await sql.prepare(`SELECT id, text FROM reviews
    WHERE app_id = ? AND extracted_at IS NULL ORDER BY updated_at DESC LIMIT ${Number(limit)}`)
    .bindParams(Number(appId)).execute();
  return res.rows;
}

// Replaces a review's issues, so re-running a batch never duplicates them.
export async function saveIssues(appId, batchIds, issuesById, now = Math.floor(Date.now() / 1000)) {
  for (const id of batchIds) {
    await sql.prepare('DELETE FROM review_issues WHERE review_id = ?').bindParams(id).execute();
    for (const i of issuesById.get(id) ?? []) {
      await sql.prepare('INSERT INTO review_issues (review_id, app_id, summary, category) VALUES (?, ?, ?, ?)')
        .bindParams(id, Number(appId), i.summary, i.category).execute();
    }
    // shortcut: ids the model skipped are marked done with no issues; retry them once skips show up in practice.
    await sql.prepare('UPDATE reviews SET extracted_at = ? WHERE id = ?').bindParams(now, id).execute();
  }
}

export async function extractionProgress(appId) {
  const res = await sql.prepare(`SELECT COUNT(*) AS total, COUNT(extracted_at) AS done FROM reviews WHERE app_id = ?`)
    .bindParams(Number(appId)).execute();
  return { total: Number(res.rows[0]?.total ?? 0), done: Number(res.rows[0]?.done ?? 0) };
}

export async function addUsage(day, input, output) {
  await sql.prepare(`INSERT INTO llm_usage (day, input_tokens, output_tokens) VALUES (?, ?, ?)
    ON DUPLICATE KEY UPDATE input_tokens = input_tokens + VALUES(input_tokens), output_tokens = output_tokens + VALUES(output_tokens)`)
    .bindParams(day, input, output).execute();
}

export async function usageOn(day) {
  const res = await sql.prepare('SELECT input_tokens, output_tokens FROM llm_usage WHERE day = ?').bindParams(day).execute();
  return { input: Number(res.rows[0]?.input_tokens ?? 0), output: Number(res.rows[0]?.output_tokens ?? 0) };
}

export async function deleteAppData(appId) {
  await clearMatches(appId);
  await sql.prepare('DELETE FROM clusters WHERE app_id = ?').bindParams(Number(appId)).execute();
  await sql.prepare('DELETE FROM review_issues WHERE app_id = ?').bindParams(Number(appId)).execute();
  await sql.prepare('DELETE FROM reviews WHERE app_id = ?').bindParams(Number(appId)).execute();
}

// shortcut: the prompt sees at most 300 groups, the biggest first; revisit if a game ever has more distinct problems.
export async function clusterList(appId) {
  const res = await sql.prepare(`SELECT c.id, c.title FROM clusters c
    LEFT JOIN review_issues i ON i.cluster_id = c.id
    WHERE c.app_id = ? GROUP BY c.id, c.title ORDER BY COUNT(i.id) DESC LIMIT 300`).bindParams(Number(appId)).execute();
  return res.rows;
}

export async function unclusteredIssues(appId, limit) {
  const res = await sql.prepare(`SELECT id, summary, category FROM review_issues
    WHERE app_id = ? AND cluster_id IS NULL ORDER BY id LIMIT ${Number(limit)}`).bindParams(Number(appId)).execute();
  return res.rows;
}

export async function createCluster(appId, { title, category }) {
  const res = await sql.prepare('INSERT INTO clusters (app_id, title, category) VALUES (?, ?, ?)')
    .bindParams(Number(appId), title, category).execute();
  return res.rows.insertId;
}

export async function assignIssue(issueId, clusterId) {
  await sql.prepare('UPDATE review_issues SET cluster_id = ? WHERE id = ?').bindParams(Number(clusterId), Number(issueId)).execute();
}

export async function unclusteredCount(appId) {
  const res = await sql.prepare('SELECT COUNT(*) AS n FROM review_issues WHERE app_id = ? AND cluster_id IS NULL')
    .bindParams(Number(appId)).execute();
  return Number(res.rows[0]?.n ?? 0);
}

// The biggest problems first: how many reviews mention each, how many of those are negative, and up to 3 quotes.
export async function topClusters(appId, limit = 30) {
  const res = await sql.prepare(`SELECT c.id, c.title, c.category, m.cluster_id AS matched, m.ticket_key, m.relation, m.confidence, m.manual,
      COUNT(DISTINCT i.review_id) AS reviews,
      COUNT(DISTINCT CASE WHEN r.voted_up = 0 THEN r.id END) AS negative,
      MAX(r.updated_at) AS latest
    FROM clusters c
    JOIN review_issues i ON i.cluster_id = c.id
    JOIN reviews r ON r.id = i.review_id
    LEFT JOIN cluster_matches m ON m.cluster_id = c.id
    WHERE c.app_id = ?
    GROUP BY c.id, c.title, c.category, m.cluster_id, m.ticket_key, m.relation, m.confidence, m.manual
    ORDER BY reviews DESC, latest DESC LIMIT ${Number(limit)}`).bindParams(Number(appId)).execute();
  const clusters = res.rows.map((c) => ({ ...c, reviews: Number(c.reviews), negative: Number(c.negative), quotes: [] }));
  if (!clusters.length) return clusters;
  const ids = clusters.map((c) => c.id);
  const quotes = await sql.prepare(`SELECT i.cluster_id, r.text FROM review_issues i JOIN reviews r ON r.id = i.review_id
    WHERE i.cluster_id IN (${placeholders(ids.length)}) ORDER BY r.updated_at DESC`).bindParams(...ids).execute();
  const byId = new Map(clusters.map((c) => [String(c.id), c]));
  for (const q of quotes.rows) {
    const c = byId.get(String(q.cluster_id));
    if (c && c.quotes.length < 3) c.quotes.push(q.text.length > 200 ? `${q.text.slice(0, 200)}…` : q.text);
  }
  return clusters;
}

// Throws away an app's groups so every issue gets grouped again.
export async function resetClusters(appId) {
  await clearMatches(appId);
  await sql.prepare('UPDATE review_issues SET cluster_id = NULL WHERE app_id = ?').bindParams(Number(appId)).execute();
  await sql.prepare('DELETE FROM clusters WHERE app_id = ?').bindParams(Number(appId)).execute();
}

// Every group with its size and up to 3 example issue summaries, for the merge pass.
// shortcut: capped at 300 groups like clusterList; revisit if a game ever has more distinct problems.
export async function clusterSummaries(appId) {
  const res = await sql.prepare(`SELECT c.id, c.title, c.category, COUNT(i.id) AS size FROM clusters c
    JOIN review_issues i ON i.cluster_id = c.id
    WHERE c.app_id = ? GROUP BY c.id, c.title, c.category ORDER BY size DESC LIMIT 300`).bindParams(Number(appId)).execute();
  const groups = res.rows.map((g) => ({ ...g, size: Number(g.size), examples: [] }));
  if (!groups.length) return groups;
  const ids = groups.map((g) => g.id);
  const issues = await sql.prepare(`SELECT cluster_id, summary FROM review_issues WHERE cluster_id IN (${placeholders(ids.length)}) ORDER BY id`)
    .bindParams(...ids).execute();
  const byId = new Map(groups.map((g) => [String(g.id), g]));
  for (const i of issues.rows) {
    const g = byId.get(String(i.cluster_id));
    if (g && g.examples.length < 3) g.examples.push(i.summary);
  }
  return groups;
}

export async function mergeClusters(keep, mergeIds, title) {
  const ids = mergeIds.map(Number);
  await sql.prepare(`UPDATE review_issues SET cluster_id = ? WHERE cluster_id IN (${placeholders(ids.length)})`)
    .bindParams(Number(keep), ...ids).execute();
  await sql.prepare(`DELETE FROM clusters WHERE id IN (${placeholders(ids.length)})`).bindParams(...ids).execute();
  if (title) await sql.prepare('UPDATE clusters SET title = ? WHERE id = ?').bindParams(title, Number(keep)).execute();
}

// Replaces the cached copy of a project's backlog.
export async function replaceTickets(projectKey, tickets) {
  await sql.prepare('DELETE FROM tickets WHERE project_key = ?').bindParams(projectKey).execute();
  for (let i = 0; i < tickets.length; i += 100) {
    const chunk = tickets.slice(i, i + 100);
    await sql.prepare(`INSERT INTO tickets (ticket_key, project_key, summary, done, fix_versions) VALUES
      ${chunk.map(() => '(?, ?, ?, ?, ?)').join(', ')}
      ON DUPLICATE KEY UPDATE project_key = VALUES(project_key), summary = VALUES(summary), done = VALUES(done), fix_versions = VALUES(fix_versions)`)
      .bindParams(...chunk.flatMap((t) => [t.key, projectKey, t.summary.slice(0, 512), t.done, JSON.stringify(t.fixVersions)]))
      .execute();
  }
}

export async function ticketsFor(projectKey) {
  const res = await sql.prepare('SELECT ticket_key, summary, done, fix_versions FROM tickets WHERE project_key = ?')
    .bindParams(projectKey).execute();
  return res.rows.map((t) => ({ key: t.ticket_key, summary: t.summary, done: Boolean(Number(t.done)), fixVersions: JSON.parse(t.fix_versions) }));
}

// keepManual: links a person made (or bugs they filed) survive routine re-matching.
export async function clearMatches(appId, { keepManual = false } = {}) {
  await sql.prepare(`DELETE FROM cluster_matches WHERE app_id = ?${keepManual ? ' AND manual = FALSE' : ''}`)
    .bindParams(Number(appId)).execute();
}

// Groups that have issues but no match decision yet, with up to 3 example issue summaries each.
export async function unmatchedGroups(appId, limit) {
  const res = await sql.prepare(`SELECT c.id, c.title FROM clusters c
    LEFT JOIN cluster_matches m ON m.cluster_id = c.id
    WHERE c.app_id = ? AND m.cluster_id IS NULL
      AND EXISTS (SELECT 1 FROM review_issues i WHERE i.cluster_id = c.id)
    ORDER BY c.id LIMIT ${Number(limit)}`).bindParams(Number(appId)).execute();
  const groups = res.rows.map((g) => ({ ...g, examples: [] }));
  if (!groups.length) return groups;
  const ids = groups.map((g) => g.id);
  const issues = await sql.prepare(`SELECT cluster_id, summary FROM review_issues WHERE cluster_id IN (${placeholders(ids.length)}) ORDER BY id`)
    .bindParams(...ids).execute();
  const byId = new Map(groups.map((g) => [String(g.id), g]));
  for (const i of issues.rows) {
    const g = byId.get(String(i.cluster_id));
    if (g && g.examples.length < 3) g.examples.push(i.summary);
  }
  return groups;
}

export async function saveMatch(appId, clusterId, match, manual = false) {
  await sql.prepare(`INSERT INTO cluster_matches (cluster_id, app_id, ticket_key, relation, confidence, manual) VALUES (?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE ticket_key = VALUES(ticket_key), relation = VALUES(relation), confidence = VALUES(confidence), manual = VALUES(manual)`)
    .bindParams(Number(clusterId), Number(appId), match?.ticketKey ?? null, match?.relation ?? null, match?.confidence ?? null, manual)
    .execute();
}

// One group's title, counts and quotes, for filing it as a bug.
export async function groupForFiling(appId, clusterId) {
  const groups = await topClusters(appId, 300);
  return groups.find((g) => String(g.id) === String(clusterId)) ?? null;
}

// Adds or updates one ticket in the cached backlog, e.g. one just created, before Jira's search has indexed it.
export async function upsertTicket(projectKey, t) {
  await sql.prepare(`INSERT INTO tickets (ticket_key, project_key, summary, done, fix_versions) VALUES (?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE summary = VALUES(summary), done = VALUES(done), fix_versions = VALUES(fix_versions)`)
    .bindParams(t.key, projectKey, t.summary.slice(0, 512), t.done, JSON.stringify(t.fixVersions)).execute();
}
