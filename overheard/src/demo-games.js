// The fictional demo games, bundled with the app so an empty judge site has something to show.
import tidebound from '../demo-data/tidebound-outpost.json';
import lanternfall from '../demo-data/lanternfall.json';
import hollowCourier from '../demo-data/hollow-courier.json';

export const DEMO_APP_ID = 0; // demo reviews live under app id 0, one demo game at a time
export const DEMO_GAMES = { 'tidebound-outpost': tidebound, lanternfall, 'hollow-courier': hollowCourier };

export function demoReviews(slug, nowSec = Math.floor(Date.now() / 1000)) {
  const game = DEMO_GAMES[slug];
  if (!game) throw new Error(`Unknown demo game ${slug}`);
  return game.reviews.map((r) => {
    const at = nowSec - r.daysAgo * 86400;
    return { id: r.id, appId: DEMO_APP_ID, votedUp: r.votedUp, text: r.text, createdAt: at, updatedAt: at,
      playtimeMin: r.playtimeMin, language: 'english' };
  });
}
