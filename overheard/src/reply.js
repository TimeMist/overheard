// Suggested public replies, built by code from Jira facts only (status, version name, release date).
// No LLM: a public "fixed in 1.2" must be exactly what the ticket says. Nothing is ever posted automatically.
import { isBeta } from './status.js';

const day = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const released = (v) => (v.releaseDate ? `, released on ${day(v.releaseDate)}` : '');
const THANKS = 'Thanks for taking the time to tell us about this.';

// Returns the reply text, or null when a person should check the match before anything is said to players.
export function draftReply(status, ticket) {
  const versions = ticket?.fixVersions ?? [];
  const main = versions.find((v) => v.released && !isBeta(v));
  const beta = versions.find((v) => v.released && isBeta(v));
  const next = versions.find((v) => !v.released);
  switch (status) {
    case 'fixed':
      return !main ? null : `${THANKS} We fixed this in update ${main.name}${released(main)}. If you still run into it after updating, please let us know.`;
    case 'in_beta':
      return !beta ? null : `${THANKS} A fix is available now on the beta branch in ${beta.name}${released(beta)}, and it will come to the main game in a future update.`;
    case 'planned':
      return !next ? null : `${THANKS} We know about it, and a fix is planned for update ${next.name}.`;
    case 'known':
      return `${THANKS} We know about it and it's on our list. We'll share news as soon as a fix is scheduled.`;
    case 'regression?':
      return !main ? null : `${THANKS} We fixed this in ${main.name}, so it shouldn't be happening again. We're looking into it now.`;
    case 'new':
      return `${THANKS} We hadn't seen this one yet, and we're looking into it.`;
    default:
      return null; // possible, caused, checking: a person checks the match first
  }
}
