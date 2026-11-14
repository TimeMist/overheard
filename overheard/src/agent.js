// What the Rovo agent's actions return. Pure functions over the groups the page already computes,
// so the agent can only repeat statuses and replies that code worked out from Jira.
export const STATUS_LABELS = {
  fixed: 'Fixed',
  in_beta: 'In beta',
  planned: 'Planned',
  known: 'Known',
  'regression?': 'Possible regression',
  caused: 'Caused by a change (check before replying)',
  possible: 'Possible match (check before replying)',
  new: 'New (no Jira ticket yet)',
  checking: 'Still being checked',
  'no project': 'No Jira space chosen',
};

export function toAgentIssue(g) {
  return {
    issue: g.title,
    category: g.category,
    reviews: g.reviews,
    negativeReviews: g.negative,
    status: STATUS_LABELS[g.status] ?? g.status,
    jiraTicket: g.ticket ? `${g.ticket.key}: ${g.ticket.summary}` : null,
    whatPlayersSay: (g.quotes ?? []).slice(0, 2),
    suggestedReply: g.reply ?? null,
  };
}

// Filler words a question carries that would match almost every group.
const FILLER = new Set(['the', 'and', 'are', 'any', 'for', 'with', 'what', 'about', 'this', 'that', 'there', 'players', 'player',
  'saying', 'say', 'says', 'known', 'bug', 'bugs', 'issue', 'issues', 'problem', 'problems', 'game', 'still', 'fixed', 'have', 'has']);
const words = (text) => String(text ?? '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !FILLER.has(w));

// Groups mentioning any of the query's words. With no query, or no hits, every group is returned and
// `matchedQuery` says so, so the agent can tell "nothing about that" from "here is everything".
export function findIssues(groups, query) {
  const want = new Set(words(query));
  const hits = want.size
    ? groups.filter((g) => words([g.title, g.ticket?.summary, g.ticket?.key, ...(g.quotes ?? [])].join(' ')).some((w) => want.has(w)))
    : [];
  return { matchedQuery: hits.length > 0, issues: (hits.length ? hits : groups).map(toAgentIssue) };
}

export function ticketImpact(groups, ticketKey) {
  const key = String(ticketKey ?? '').trim().toUpperCase();
  const linked = groups.filter((g) => g.ticket?.key === key);
  return {
    ticketKey: key,
    playerReviews: linked.reduce((n, g) => n + g.reviews, 0),
    groups: linked.map(toAgentIssue),
  };
}
