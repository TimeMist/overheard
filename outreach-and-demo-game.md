# Overheard: outreach drafts and demo game options

*Drafted Nov 8, 2026. You send the messages yourself; edit them so they sound like you.*

## 1. Community manager outreach

**Goal:** test the riskiest assumption in the spec: that community managers (or whoever answers players) can see Jira, and lose time finding out whether a complaint is known. You need answers, not interest, so keep it short and don't pitch.

**Where to find people:**
- **LinkedIn:** search "community manager" with "games" or "game studio". Mid-size studios are the target.
- **Discord:** game-dev servers with a community or marketing channel. Read each server's rules first; many ban unsolicited DMs, so ask in the channel instead.
- **Reddit:** r/gamedev and r/IndieDev. Read the subreddit rules before posting; some ban surveys or anything that looks like promotion.

### Direct message (LinkedIn or Discord)

> Hi [name], I'm building a small tool for game studios and I'd love 2 minutes of your experience. No pitch, I'm just trying to check I'm solving a real problem.
>
> 1. When a player reports a bug or complains in a Steam review, how do you find out whether the team already knows about it, is fixing it, or has fixed it?
> 2. Do you have access to the dev team's tracker (Jira or similar)? If yes, do you actually use it for this?
> 3. Roughly how often a day or week do you have to ask a developer "is this known?"
>
> Short answers are perfect. Thanks!

### Forum post (r/gamedev or a Discord channel)

> **Community managers and producers: how do you check whether a player complaint is already known?**
>
> When a Steam review or Discord post says "the save bug is still there", how do you find out whether it's known, planned or already fixed? Do you search the team's tracker yourself, ask a developer, or keep your own list?
>
> I'm researching this for a side project and would love to hear how different studios handle it, including "we don't, it's chaos".

### What to record from each answer
| Question | Why it matters |
|---|---|
| Do they have Jira access, and do they use it? | If most say no, the main user becomes the producer or QA lead, and the Rovo agent becomes the main entry point. |
| How they find out today (ask a dev, search, own list) | Shows the pain the demo should open with. |
| How often | Gives the "Potential impact" number for the pitch. |
| Tracker used (Jira, other) | If few use Jira, lean on the "transfers to any team that hears customers" story. |

Five answers is enough to decide. Two or three "we ask devs on Slack several times a day" answers make a strong opening line for the video.

## 2. Fictional demo game options

The demo needs one game whose reviews hit every status the app can show. Each option below has the same six bug patterns found in the spikes, so the script stays the same whichever you pick.

| Status in the app | Bug pattern (from the spikes) |
|---|---|
| **Fixed** | A save or progress bug fixed in a release after the reviews |
| **In beta** | A crash fixed only on the beta branch |
| **Planned** | A balance complaint with an open ticket in the next version |
| **Known** | A performance complaint with an open ticket but no version |
| **Regression?** | A bug marked fixed that players still report after the fix shipped |
| **New** | A crash nobody has filed yet, which the app files in one click |

### Option A: *Lanternfall* (roguelike deckbuilder)
Lighthouse keepers fight the fog with cards that burn oil.
- Fixed: run progress lost when quitting during a boss fight.
- In beta: crash when an "Ember" card is played with a full hand.
- Planned: "the Tidecaller boss is unfair on ascension 5".
- Known: frame drops when 20+ fog tokens are on screen.
- Regression?: "the oil counter goes negative again", after it was fixed in 1.2.
- New: crash on Steam Deck when the map opens.

*Why it works:* deckbuilders get detailed, specific reviews, much like the spike data, so matching looks impressive.

### Option B: *Tidebound Outpost* (colony builder)
Build a fishing village on an island that drifts between seasons.
- Fixed: save corruption after the winter drift.
- In beta: crash when demolishing a dock with boats moored.
- Planned: "fish prices are broken late game".
- Known: autosave stutter on large maps.
- Regression?: "villagers walk into the sea again".
- New: workers get stuck on bridges after an update.

*Why it works:* it's the most understandable for non-gamer judges (a village, fish, seasons), and builder players write long reviews.

### Option C: *Hollow Courier* (co-op delivery action game)
Two to four couriers deliver parcels across a crumbling city.
- Fixed: lobby disconnects when the host changes level.
- In beta: crash when a parcel lands on a moving train.
- Planned: "solo mode is too hard".
- Known: input lag in four-player matches.
- Regression?: "parcels fall through the floor again".
- New: voice chat cuts out on controllers.

*Why it works:* multiplayer bugs are dramatic and easy to film, but co-op reviews are often vaguer, which makes matching less clean.

**My pick: Option B, *Tidebound Outpost*.** Judges who don't play games will follow "fish prices are broken" and "villagers walk into the sea" instantly, and builder reviews give the matcher detailed text to work with. Option A is the closest to the spike data if you'd rather have the safest matching.

**Before you commit:** search Steam, itch.io and Google for the name. I haven't checked whether any of these names is taken.
