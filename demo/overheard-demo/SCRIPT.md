<!-- demoday:script -->
# Overheard — explainer video

Output: `out/overheard-demo.mp4` 3:46.1 1920x1080. rendered 2026-12-01. Tagline: What players say, matched to what your team knows. Voice: Filipe Alves. Cover: none (frame 0 is the real open).

## Narration — complete and in order (nothing else is spoken)

- **title** (0.0s, 3.0s, card, no narration): "Overheard" / "What players say, matched to what your team knows."
- **hook** (3.0s, 11.7s): [reading aloud, a little fed up] "The falling parcel bug is back." [pause] [thoughtful] You run the community. Is it back? Was it ever fixed? [pause] The answer is in Jira. [wryly] But you can't search Jira for a review.
- **what-it-does** (14.7s, 15.5s): [warmly] Overheard is a Jira app. It reads a game's Steam reviews, groups the problems players describe, and matches each one to a ticket in your Jira space. [pause] This is Hollow Courier... a made-up co-op game, with twenty reviews.
- **in-beta** (30.2s, 23.9s): Three players say the game crashes when a parcel lands on a train. Overheard found the ticket. It's done, and its fix version is a beta. So the status is: In beta. [pause] And here's a reply you can post. It names the beta, and its release date. [confident] Those come from Jira, not from the AI. So the reply can't promise something Jira doesn't say.
- **regression** (54.1s, 20.1s): Now, that first review. [pause] Jira says the parcel bug was fixed in one point one. Players say it's back. [concerned] So Overheard flags a possible regression. The reply admits it was meant to be fixed, and says you're looking into it. [pause] That's a message for the team... before it's a message for players.
- **file-bug** (1:14.2, 19.3s): Voice chat drops for controller players. [curious] Nobody has filed it. [pause] One click files it as a bug, with the player quotes already in it. The status changes from New, to Known. And the reply changes with it. [confident] Every status here comes from Jira. So when Jira changes, the answers do too.
- **issue-panel** (1:33.6, 17.0s): [warmly] Developers get the other side. On any ticket, the Player reports panel shows how many players hit this problem... and what they said. Three reviews. All negative. On a ticket marked done. [pause] That's the context a developer needs to reopen it.
- **rovo** (1:50.6, 18.9s): And anyone can just ask. The Overheard agent in Rovo answers from the same data. [curious] Is the train crash known? [pause] Yes. It's in beta. Here's the ticket, and here's the reply. Ask about something players never mentioned... and it says so. [firmly] It doesn't invent an answer.
- **story-close** (2:09.5, 10.2s): [warmly] Overheard. What players say, matched to what your team knows. [pause] So every reply is true... and every ticket knows who it hurts.
- **how-it-works** (2:19.7, 41.5s): Under the hood, it runs entirely on Atlassian Forge. Every hour, it reads new and updated reviews from Steam's public review feed. No key, no login, and no player IDs are stored. [pause] That connector is the only part that knows about Steam... so other review sites, like app stores, could plug in the same way. [pause] Forge LLMs pull out each problem, group similar ones, and match them to tickets. [pause] Then plain code decides the status, and writes the reply, from the ticket's status, versions and release dates. When a match is unsure, Overheard says: possible match, check it. And it drafts nothing.
- **results** (3:01.2, 18.1s): We tested it on three made-up games, each with a backlog full of decoy tickets. [pause] It read fifty-nine of sixty reviews correctly. It grouped fifty-two of fifty-three problems correctly. [proudly] And it matched all eighteen groups to the right ticket... or to none.
- **your-call** (3:19.3, 9.3s): You stay in charge. Link a group to a different ticket, or clear it. [reassuring] Overheard keeps your choice, and never posts anything for you.
- **outro** (3:28.6, 17.5s): [warmly] Overheard. Games are just the start. Any team with public reviews, from mobile apps to hardware, has the same gap between what customers say and what Jira knows. [pause] Try it on a demo game, or point it at your own game's reviews. The install link is in the description.

## Visuals

- title: card
- hook: card — Hook (0:00–0:15). Screen: a single negative review, large: "The falling parcel bug is back."
- what-it-does: demo — What Overheard does (0:15–0:35). Screen: the Overheard page, scroll slowly from "1. Choose a game" down to the problems table.
- in-beta: demo — A fix players can get today (0:35–1:05). Screen: zoom on the train crash row: quotes, HOLC-2, the **In beta** status, the suggested reply.
- regression: demo — The regression (1:05–1:30). Screen: the parcel row: **Regression?** in red, then the reply.
- file-bug: demo — Something nobody filed (1:30–2:00). Screen: the voice chat row, status **New**, select **File as bug**. Then open the new ticket and show the description: review count and quotes.
- issue-panel: demo — Inside the ticket (2:00–2:25). Screen: open HOLC-5, scroll to the **Player reports** panel.
- rovo: demo — Ask in plain words (2:25–2:50). Screen: **Ask Rovo**, pick the Overheard agent, type "Is the train crash known?" Show the answer.
- story-close: card — Close of the story (2:50–3:00). Screen: back to the problems table.
- how-it-works: card — How it works (3:00–3:30). Screen: a simple diagram: Steam reviews → Forge LLMs (extract, group, match) → statuses and replies in code → page, panel, Rovo agent.
- results: card — Does it work? (3:30–3:50). Screen: a card with three numbers: 59 of 60 reviews read correctly, 52 of 53 problems grouped correctly, 18 of 18 matched correctly, across three demo games.
- your-call: demo — Your call (3:50–4:00). Screen: the ticket picker on a row, linking a group by hand, then "(linked by you)".
- outro: card — Close (4:00–4:10). Screen: end card: Overheard, "What players say, matched to what your team knows", "Built on Atlassian Forge for Codegeist 2026".

## Key points

- Every player problem matched to its Jira ticket
- Replies built only from Jira facts
- Player impact inside each ticket

Anything not listed above is NOT in the video — do not describe earlier drafts.
<!-- /demoday:script -->
