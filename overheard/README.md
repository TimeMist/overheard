# Overheard (Forge app, Codegeist 2026)

Matches Steam player reviews to your Jira backlog, so community managers can answer "is this known, planned or fixed?" without pinging developers. The product spec is in `../overheard-spec.md`.

## What's here (week-1 skeleton)
| File | What it does |
|---|---|
| `manifest.yml` | Jira global page "Overheard", hourly review ingest, Forge SQL, and egress to `api.steampowered.com` |
| `src/steam.js` | Fetches reviews newest-updated-first and stops at reviews already seen. The author's Steam ID is not stored. |
| `src/status.js` | The code-owned status rules: new / possible / caused / fixed / regression? / in_beta / planned / known |
| `src/db.js` | Forge SQL migrations, settings, review upserts |
| `src/index.js` | Resolvers (`getState`, `setAppId`, `ingestNow`, `extractNow`), the scheduled `ingest`, and the `extractWorker` queue consumer |
| `src/frontend/index.jsx` | UI Kit page: set the Steam app ID, fetch, list the latest reviews |
| `src/extract.js` | Issue extraction: the Haiku prompt, a strict parser for its reply, and the batch loop with the daily token cap |
| `src/cluster.js` | Groups extracted issues into problems: the Haiku prompt, a strict parser with a fallback for anything it drops, the batch loop, and a merge pass that combines overlapping groups (never across categories) |
| `src/jira.js` | Lists spaces, reads a space's backlog (summary, done, fix versions), loads a demo game's tickets without duplicating them, and files a group as a Bug with its player quotes |
| `src/match.js` | Matches each group to a ticket: picks candidates, has Haiku judge the relation (addresses / caused / same topic), validates the answer |
| `src/reply.js` | Suggested public replies built by code from the Jira status, version name and release date only; no draft when a person must check the match first |
| `src/agent.js` | What the Rovo agent's two read-only actions return: problems matching a topic, or the player impact of one Jira ticket |
| `src/frontend/panel.jsx` | Jira issue panel "Player reports": how many player reviews mention the ticket, with status, quotes and suggested reply. In the ticket view it's added from the apps button under the title. |
| `src/frontend/status-lozenges.js` | Status colours and labels shared by the page and the panel |
| `src/demo-games.js` | Bundles the demo games and turns them into reviews the app can load |
| `src/demo.js` | Turns a demo-data file's "days ago" into real dates, so the demo always looks recent |
| `demo-data/` | Three fictional games (*Tidebound Outpost*, *Lanternfall*, *Hollow Courier*): versions, tickets, and 20 reviews each, with the expected match and status for every review |
| `test/` | Unit tests for the Steam client, the status rules, and the demo data (`npm test`) |

## Run it
```bash
npm install
npm test
npx forge login          # Atlassian account + API token (you do this; it stores credentials)
npx forge site provision # Codegeist dev site: Jira, Confluence, JSM, Rovo, demo data; 90 days, one per account
npx forge register       # creates the app and fills in app.id in manifest.yml
npx forge deploy
npx forge install --demo-site
```
`node_modules` wasn't copied when the project moved here, so run `npm install` first.
Then open Jira → Apps → **Overheard**, enter a Steam app ID (e.g. `2868840`), and click **Fetch reviews now**.

The Forge CLI needs Node `^24.22.1` (or `^22.23.4`, `>=26.12.1`). This Mac has Node 24.17.0, so upgrade Node first, or prefix each command with `npx -y -p node@24.22.1 -c '…'`.

## Week 1 checklist (Nov 9–15)
- [x] Confirm you're eligible: your country of residence isn't excluded (Brazil, Quebec and others are), and your employer isn't Atlassian, an affiliate, or a judge's employer.
- [x] Register for Codegeist 2026 on Devpost.
- [x] Upgrade Node to ≥ 24.22.1, then `npm install`.
- [x] `forge login`, `forge site provision`, `forge register`, `forge deploy`, `forge install --demo-site`. Confirm the page loads and fetching stores reviews. This is the first real check of the manifest; only the app-ID error was linted so far.
- [ ] Run `list()` from `@forge/llm` on the dev site. Record the model IDs and check pricing, which is billed to you per token with no free quota.
- [ ] Message 5 game community managers (r/gamedev, game-dev Discords): "Do you have Jira access? How often a day do you ask devs 'is this known?'"
- [ ] Sketch the fictional demo game. The video can't show a real game, players' review text or the Steam logo.
- [ ] Register for the live build session (Tue Nov 17, 12:00 ET). For help, post in the Atlassian Developer Community with the tag `codegeist-2026`.

## Next (week 2)
Issue extraction and clustering with Forge LLMs, a candidate search over Jira issues (JQL text search), LLM relation judging, and wiring `playerStatus()` to real Jira tickets and fixVersions.
