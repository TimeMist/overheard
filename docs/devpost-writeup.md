# Overheard: Devpost write-up (draft)

Paste each section into the matching Devpost field. The install link stays out of git.

- **Video:** https://youtu.be/97hze3Ta6L8
- **Installation link:** [from install-link.txt]
- **Category:** Specialized Industries (games)
- **Bonus prize:** Best Agents

## Elevator pitch (200 characters max)

> Overheard matches Steam player reviews to your Jira backlog, so the person answering players knows what's known, planned or fixed, and gets a reply that only says what Jira says.

## Inspiration

A player writes: "the save bug is back." The community manager who reads that has one question: is it known, planned or already fixed? The answer is in Jira. But community managers often don't work in Jira, and you can't search Jira for a review. So they ask a developer, or answer from memory.

Before building, I tested the idea on real data: 300 negative Steam reviews from two games, matched against backlogs built from their public patch notes. About 30% of the reviews matched a ticket. The biggest group was problems that had already been fixed after the player wrote the review. Each of those is a good reason to reply.

## What it does

Overheard is a Jira app. It reads a game's Steam reviews, groups the problems players describe, and matches each group to a ticket in your Jira space.

- **A status for every problem.** Each group gets a status computed from the ticket: **Fixed**, **In beta**, **Planned**, **Known**, **Regression?** (a fix shipped before the review, and players still report it) or **New** (no ticket). When a match is uncertain, Overheard shows "Possible match, check it" instead of a status.
- **A reply you can post.** Each status comes with a suggested reply for players. Code fills it in from the ticket's status, fix version and release date, so the reply can't promise a fix, version or date that Jira doesn't have. Overheard never posts anything for you.
- **File or link in one click.** A problem with no ticket becomes a Jira bug, with the review count and player quotes already in the description. The status changes from New to Known, and the reply changes with it. You can also link a group to any ticket, or clear the link. Overheard keeps your choice.
- **Player reports on every ticket.** Developers see the other side. An issue panel shows how many reviews mention this ticket, what players said, and the status. Three negative reviews on a ticket marked Done is the context a developer needs to reopen it.
- **Ask in plain words.** The Overheard agent in Rovo answers questions like "Is the train crash known?" from the same data. If players never mentioned something, it says so rather than making up an answer.

Overheard checks for new and updated reviews every hour. To try it on an empty site, load one of three fictional demo games. Each comes with 20 reviews and a 10-ticket backlog that includes decoy tickets.

## How I built it

Overheard runs entirely on Atlassian Forge:

- **Ingest:** a `scheduledTrigger` reads Steam's public review feed every hour, newest updates first, and stops at reviews it has already seen. It needs no API key and no login, and it doesn't store player IDs. Processing runs in a queue `consumer`.
- **Storage:** Forge SQL holds reviews, extracted issues, groups and matches.
- **AI:** Forge LLMs (Claude Haiku 4.5) do three jobs:
  - extract the specific problems in each review, in batches of 20 reviews
  - group similar problems, then run a merge pass that combines groups about the same topic
  - judge whether a candidate ticket addresses the problem, may have caused it, or is only on the same topic
- **Jira:** `read:jira-work` reads the backlog, statuses and fix versions. `write:jira-work` is used only to create the demo tickets and to file a bug when you click **File as bug**. `manage:jira-project` is used only to create the demo game's versions.
- **UI:** a `jira:globalPage` and a `jira:issuePanel`, built with UI Kit.
- **Agent:** a `rovo:agent` with two read-only actions, "find player issues" and "get ticket player impact".

The main design rule is where the AI stops. The LLM reads reviews and judges relations. Plain code computes every status, date, count and threshold, and writes the reply from a template. Each install has a hard daily token cap, and the page shows how much has been used. One demo game uses about 8,000 tokens.

## Challenges I ran into

- **Replies that never lie.** The first plan had the model write the reply. But a fluent reply can state a release date that doesn't exist. Moving the replies into templates filled by code removed that risk. Uncertain matches get no reply at all.
- **Grouping real reviews.** On real reviews, the first grouping pass split one theme into many small groups. A bigger model gave the same result at three times the price. What fixed it was a second pass that merges groups about the same topic. Code refuses any merge across categories, after the model once merged input lag with disconnects.
- **Regressions.** "It's back" only means something when you compare dates. Overheard flags **Regression?** only when the fix shipped before the review was written or last edited. Reviews are re-read when players edit them, because players often update a review after a patch.
- **A demo that judges can check.** The rules ban real games and real player text in the video. So I wrote three fictional games, each with reviews, a backlog full of decoys, and the expected answer for every review. That gave me a test set as well as a demo.

## Accomplishments that I'm proud of

Measured on the three demo games:

- 59 of 60 reviews read correctly
- 52 of 53 problems grouped correctly, with no wrong merges
- 18 of 18 groups matched to the right ticket, or correctly left unmatched; all 15 decoy tickets left alone

And no AI writes the replies, so each one says only what Jira says.

## What I learned

- Keep the LLM on the fuzzy parts (reading, grouping, judging) and give the facts to code. That is what makes the output safe to show to the public.
- A test set with known answers let me measure each step (reading, grouping, matching) instead of guessing.
- The hardest part of a support tool is the uncertain case. Saying "check this match" is more useful than a confident wrong answer.

## What's next for Overheard

- **More review sources.** The Steam connector is the only part that knows about Steam. App store reviews and other review sites can plug in the same way.
- **Beyond games.** Any team with public reviews, from mobile apps to hardware, has the same gap between what customers say and what Jira knows.
- **Teamwork Graph and Marketplace.** Publish player impact to Teamwork Graph, and list Overheard on the Atlassian Marketplace.
- **Trends.** Show whether a problem is growing or fading after each release.

## Built with

Atlassian Forge, Forge UI Kit, Forge SQL, Forge LLMs (Claude Haiku 4.5), Rovo agents, Jira REST API, Steam public review feed, JavaScript, React

## Testing instructions

Paste `docs/testing-instructions.md`, or link to it.

*Overheard isn't endorsed by or affiliated with Valve or Steam.*
