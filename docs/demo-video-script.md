# Overheard demo video script

**Length:** about 3 minutes 45 seconds. The whole story lands by 3:00, because judges may stop there. The last minute is depth.
**Game:** Hollow Courier, the fictional demo game, in the HOLC space on the dev site. Show no real game, Steam logo or real player text.
**Voice:** short sentences, about 2.3 words a second. Narration is said just before the matching action on screen.

## Before recording

1. Delete any bug filed by an earlier recording (HOLC-11 and up) in the HOLC space, so the voice chat problem starts as **New**.
2. On the Overheard page's **Setup** tab, select **Hollow Courier** and let it finish (the spinner stops), so all six problems show.
3. Rename the app to "Overheard" in the developer console, so the capital O shows everywhere.
4. Close other tabs and notifications. Use the light theme and a 1920×1080 window.
5. Open the Player reports panel on HOLC-5 once, so it's already added when you go there.

## Part 1: the story (0:00–3:00)

The video opens on a silent 3-second title: "Overheard" and "What players say, matched to what your team knows." Times below don't count it.

### 1. Hook (0:00–0:15)
**Screen:** a single negative review, large: "The falling parcel bug is back."
**Narration (33 words):**
> A player writes: the falling parcel bug is back. You run the community. Is it back? Was it ever fixed? The answer is in Jira. But you can't search Jira for a review.

### 2. What Overheard does (0:15–0:35)
**Screen:** the Overheard page: the problems table, then the source line (game, review count, when loaded) and the summary tiles.
**Narration (38 words):**
> Overheard is a Jira app. It reads a game's Steam reviews, groups the problems players describe, and matches each one to a ticket in your Jira space. This is Hollow Courier, a made-up co-op game, with twenty reviews.

### 3. A fix players can get today (0:35–1:05)
**Screen:** zoom on the train crash row: quotes, HOLC-2, the **In beta** status, the suggested reply.
**Narration (64 words):**
> Three players say the game crashes when a parcel lands on a train. Overheard found the ticket. It's done, and its fix version is a beta. So the status is In beta. And here's a reply you can post. It names the beta and its release date. Those come from Jira, not from the AI. So the reply can't promise something Jira doesn't say.

### 4. The regression (1:05–1:30)
**Screen:** the parcel row: **Regression?** in red, then the reply.
**Narration (50 words):**
> Now that first review. Jira says the parcel bug was fixed in 1.1. Players say it's back. So Overheard flags a possible regression. The reply admits it was meant to be fixed, and says you're looking into it. That's a message for the team, before it's a message for players.

### 5. Something nobody filed (1:30–2:00)
**Screen:** the voice chat row, status **New**, select **File as bug**. Then open the new ticket and show the description: review count and quotes.
**Narration (51 words):**
> Voice chat drops for controller players. Nobody has filed it. One click files it as a bug, with the player quotes already in it. The status changes from New to Known. And the reply changes with it. Every status here comes from Jira, so when Jira changes, the answers do too.

### 6. Inside the ticket (2:00–2:25)
**Screen:** open HOLC-5, scroll to the **Player reports** panel.
**Narration (41 words):**
> Developers get the other side. On any ticket, the Player reports panel shows how many players hit this problem, and what they said. Three reviews, all negative, on a ticket marked done. That's the context a developer needs to reopen it.

### 7. Ask in plain words (2:25–2:50)
**Screen:** **Ask Rovo**, pick the Overheard agent, type "Is the train crash known?" Show the answer.
**Narration (46 words):**
> And anyone can just ask. The Overheard agent in Rovo answers from the same data. Is the train crash known? Yes. It's in beta, here's the ticket, and here's the reply. Ask about something players never mentioned, and it says so. It doesn't invent an answer.

### 8. Close of the story (2:50–3:00)
**Screen:** back to the problems table.
**Narration (22 words):**
> Overheard: what players say, matched to what your team knows. So every reply is true, and every ticket knows who it hurts.

## Part 2: depth (3:00–4:10)

### 9. How it works (about 41 seconds)
**Screen:** an animated diagram, timed to the narration: player reviews arrive through the connector (public review feed, no key, no login, no player IDs stored), with "App stores" and "Other review sites" as possible future connectors → Forge LLMs (extract, group, match) → plain code sets status and reply → page, panel, Rovo agent. The unsure match turns amber and drafts no reply.
**Narration:**
> Under the hood, it runs entirely on Atlassian Forge. Every hour, it reads new and updated reviews from Steam's public review feed. No key, no login, and no player IDs are stored. That connector is the only part that knows about Steam, so other review sites, like app stores, could plug in the same way. Forge LLMs pull out each problem, group similar ones, and match them to tickets. Then plain code decides the status and writes the reply, from the ticket's status, versions and release dates. When a match is unsure, Overheard says "possible match, check it", and drafts nothing.

### 10. Does it work? (3:30–3:50)
**Screen:** animated counters and bars: 59 of 60 reviews read correctly, 52 of 53 problems grouped correctly, 18 of 18 matched correctly, across three demo games.
**Narration (42 words):**
> We tested it on three made-up games, each with a backlog full of decoy tickets. It read 59 of 60 reviews correctly. It grouped 52 of 53 problems correctly. And it matched all 18 groups to the right ticket, or to none.

### 11. Your call (3:50–4:00)
**Screen:** the ticket picker on a row, linking a group by hand, then "(linked by you)".
**Narration (24 words):**
> You stay in charge. Link a group to a different ticket, or clear it. Overheard keeps your choice, and never posts anything for you.

### 12. Close (about 17 seconds)
**Screen:** end card: Overheard, "Built on Atlassian Forge for Codegeist 2026", "Install link in the description".
**Narration:**
> Overheard. Games are just the start. Any team with public reviews, from mobile apps to hardware, has the same gap between what customers say and what Jira knows. Try it on a demo game, or point it at your own game's reviews. The install link is in the description.

## Not shown, on purpose

- Real Steam games, reviews or the Steam logo (the rules ban third-party material).
- Waiting for processing. Cut it, or load the game before recording.
