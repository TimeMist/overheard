// Turns a demo-data file (dates stored as "days ago") into dated versions, tickets and reviews,
// so the demo always looks recent on whatever day it's loaded.
const DAY_MS = 86400000;
const isoDate = (now, daysAgo) => new Date(now - daysAgo * DAY_MS).toISOString().slice(0, 10);

export function resolveDemo(data, now = Date.now()) {
  const versions = Object.fromEntries(data.versions.map((v) => [v.name, {
    name: v.name,
    released: v.released,
    releaseDate: v.released ? isoDate(now, v.releasedDaysAgo) : null,
  }]));
  const tickets = data.tickets.map((t) => ({
    ...t,
    fixVersions: t.fixVersions.map((name) => {
      if (!versions[name]) throw new Error(`${t.key} uses unknown version ${name}`);
      return versions[name];
    }),
  }));
  const reviews = data.reviews.map(({ daysAgo, ...r }) => ({ ...r, date: isoDate(now, daysAgo) }));
  return { game: data.game, versions: Object.values(versions), tickets, reviews };
}
