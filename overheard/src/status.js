// What a community manager can say about a review, decided by code from Jira data (never by the LLM).
// match: { relation: 'addresses' | 'caused' | 'same_topic', confidence: 0..1 } from the LLM judge
// ticket: { done: boolean, fixVersions: [{ name, released, releaseDate: 'YYYY-MM-DD' | null }] }
// reviewDate: 'YYYY-MM-DD' (the review's last-updated date)
export const POSSIBLE_BELOW = 0.6;

// shortcut: beta is detected from the version name; make it a per-project setting once a studio names versions differently.
export const isBeta = (v) => /beta/i.test(v.name);

export function playerStatus(match, ticket, reviewDate) {
  if (!match || !ticket) return 'new';
  // Low confidence, or a ticket that's only in the same area, is never stated to players as known or fixed.
  if (match.confidence < POSSIBLE_BELOW || match.relation === 'same_topic') return 'possible';
  if (match.relation === 'caused') return 'caused';

  const released = ticket.fixVersions.filter((v) => v.released);
  const main = released.filter((v) => !isBeta(v));
  if (ticket.done && main.length) {
    const shippedBefore = main.some((v) => v.releaseDate && v.releaseDate < reviewDate);
    return shippedBefore && match.relation === 'addresses' ? 'regression?' : 'fixed';
  }
  if (ticket.done && released.length) return 'in_beta';
  if (!ticket.done && ticket.fixVersions.some((v) => !v.released)) return 'planned';
  return 'known';
}
