// Steam reviews via IUserReviewsService/GetAppReviews (no key needed; anonymous calls share a lower rate limit).
const API = 'https://api.steampowered.com/IUserReviewsService/GetAppReviews/v1/';
const FILTER_UPDATED = 2; // newest updated first: players edit reviews after later patches

export function reviewsUrl(appId, cursor = '*') {
  const input = {
    appid: Number(appId),
    filter: FILTER_UPDATED,
    num_per_page: 100,
    purchase_type: 1, // all purchases, not only Steam
    languages: ['english'],
    cursor,
  };
  return `${API}?input_json=${encodeURIComponent(JSON.stringify(input))}`;
}

// Keep only what the product needs; the author's Steam ID is deliberately not stored.
export function parseReview(r, appId) {
  return {
    id: String(r.recommendationid),
    appId: Number(appId),
    votedUp: Boolean(r.voted_up),
    text: r.review ?? '',
    createdAt: r.timestamp_created,
    updatedAt: r.timestamp_updated ?? r.timestamp_created,
    playtimeMin: r.author?.playtime_at_review ?? 0,
    language: r.language ?? 'english',
  };
}

// Pages newest-updated first until reaching reviews already seen (updatedAt <= since) or maxPages.
export async function fetchReviewsSince(fetchFn, appId, since = 0, maxPages = 5) {
  const out = [];
  let cursor = '*';
  for (let page = 0; page < maxPages; page++) {
    const res = await fetchFn(reviewsUrl(appId, cursor));
    if (res.status === 429) break; // rate limited: keep what we have, next hourly run continues
    if (!res.ok) throw new Error(`Steam reviews request failed: HTTP ${res.status}`);
    const body = (await res.json()).response ?? {};
    const reviews = (body.reviews ?? []).map((r) => parseReview(r, appId));
    const fresh = reviews.filter((r) => r.updatedAt > since);
    out.push(...fresh);
    if (fresh.length < reviews.length || !body.cursor || body.cursor === cursor || !reviews.length) break;
    cursor = body.cursor;
  }
  return out;
}
