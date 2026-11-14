# Overheard: spec (Codegeist 2026)

*Draft of Nov 7, 2026, checked against the official rules on Nov 8. Deadline Dec 22, 2026, 12:00 PT (20:00 GMT). Solo build on Forge.*

## Hackathon rules check (Nov 8)
Sources: the Devpost official rules and resources pages, and the Steam Web API Terms of Use.

| Rule | What it means for Overheard |
|---|---|
| A submission can win **one Grand Prize and at most one Bonus Prize**. | Stacking bonuses doesn't add prizes. Target **one bonus: Best Agents** (`rovo:agent` + actions), which is in the core product anyway. `rovo:mcp` is a cheap stretch, since it reuses the same actions. Teamwork Graph and Marketplace move to "after the hackathon". |
| Category: Software, Business or Specialized Industries. The sponsor may reassign. | Enter **Specialized Industries** (games). Fallback: Software Teams ("issue triage that understands what matters"). |
| Stage One is pass/fail: does it fit the theme and use the platform? | "Context from Jira, put in front of the person answering players" fits "Build with context". |
| The video must be **under 5 minutes**; judges may stop at **3 minutes**; it must be public on YouTube. | The whole story (problem, match, reply, file, Rovo) must land in the first 3 minutes. Minutes 3–5 are for depth. |
| **No third-party trademarks or copyrighted material** in the video without permission. | Don't show a real game's name, art or players' review text, or the Steam logo. The video uses a **fictional demo game** with synthetic reviews and backlog. Live Steam ingest stays a real feature that judges can try. |
| Third-party APIs must be used within their terms. Steam Web API terms: privacy policy, say where data is stored, data provided "as is", **no implied Valve affiliation**, 100k calls a day. | Add a short privacy policy (what is stored: review text, dates, playtime; no Steam IDs; stored in Forge SQL in Atlassian's region), an "as is" note and "Not affiliated with Valve or Steam". The terms license data "for end users' personal use", which is ambiguous for studio use: fine for a hackathon, check before any commercial listing. |
| Judges install via an **installation link**, with detailed setup instructions. It must work as shown in the video. | Deploy to **production** for the share link. One-click "Load demo data" so an empty judge site works. Write step-by-step testing instructions. |
| Judging runs **Jan 5 – Feb 3, 2027**. | The app, its LLM budget and the Steam endpoint must keep working through Feb 3. Forge LLM tokens are billed to you, so judge usage counts against the per-install cap. |
| Eligibility: residents of Brazil (and other listed places), and anyone employed by a judge's employer or an Atlassian affiliate, can't enter. | Confirm your country of residence and employer are eligible before investing further. |
| New project, built after Oct 27, 2026, in English. | Met. |

## Problem
A game studio's community manager reads Steam reviews all day. For each complaint they need one answer: **is this known, planned, or already fixed?** That answer lives in Jira, which the community manager rarely sees. So they ping developers ("is the save bug fixed?") or answer from memory.

The cost shows in three places:
- slow or wrong public replies
- developer interruptions
- real new problems buried under noise

## Who it's for
- **Primary:** community managers and producers at mid-size studios that run on Jira (Ubisoft runs 70 Jira instances; Riot employs Jira staff). They'd use it several times a day.
- **Secondary:** developers who want to see what players say about a ticket they shipped.

## Evidence (spikes on real Steam data: 300 negative reviews, two games)
- Matching reviews against a backlog built from public patch notes:
  - **30%** of negative reviews matched at least one ticket.
  - **72%** of top matches were useful.
  - **Useful coverage was about 22%**, against 4–11% for "which patch caused this".
- The largest group was **"fixed after the review"** (45 reviews). Those are ready-made reply opportunities.
- Most misses were "near topic". A "possible match" tier covers them.
- Details: `patch-pulse-spike.md`.

## What it does (MVP)
1. **Ingest.** A schedule pulls new Steam reviews for the studio's app (all ratings) through `IUserReviewsService/GetAppReviews`, which needs no key and supports date filters. It stores `timestamp_updated`, because players edit reviews after later patches.
2. **Group into issues.** Claude extracts 1–3 specific issues per review, or tags it *general sentiment*. Similar issues across reviews merge into clusters. Each cluster shows a review count, a trend, and quotes from the reviews.
3. **Match to the backlog.**
   - A keyword search over Jira issue summaries picks candidate tickets.
   - Claude judges each candidate and returns the relation (`addresses`, `caused` or `same_topic`) and a confidence.
   - Code, not the LLM, then sets the status from the Jira data:
     - **Fixed:** the ticket is Done in a released fixVersion.
     - **In beta:** released only on the beta branch.
     - **Planned:** open, in an upcoming fixVersion.
     - **Known:** open, with no version.
     - **Regression?:** a fix shipped *before* the review and the complaint persists.
     - **New:** no match.
   - Low-confidence matches show as **"possible match, check it"**.
4. **Act.**
   - *File issue:* a new cluster becomes a Jira bug with the quotes and review links. It's deduplicated against existing matches.
   - *Link:* attach the cluster to an existing ticket, which increments a "players affected" count.
   - *Draft reply:* the text uses **only facts from Jira**: version name, and the release date only if the fixVersion has one. Nothing is posted automatically; the community manager copies it into Steam's developer response.
5. **Ask.** A Rovo agent answers questions like "Is the save corruption bug known?", "What are players saying about the Aeonglass boss?" and "Draft a reply to this review", citing tickets and reviews.
6. **In the ticket.** An issue panel on each Jira ticket shows the linked player reviews and the count. This is where developers see player impact.

**Patch Pulse becomes a badge:** when a review names a change, the matched ticket is marked *caused*.

## Forge architecture
| Need | Forge piece |
|---|---|
| Overheard dashboard: clusters, statuses, actions | `jira:globalPage`, built with UI Kit or Custom UI |
| Player reviews on a ticket | `jira:issuePanel` |
| Pull reviews every hour | `scheduledTrigger` → queue `consumer` (up to 900 s), with egress to `api.steampowered.com` declared |
| Extract issues, judge matches, draft replies | Forge LLMs (`@forge/llm`, Claude on Atlassian), with a hard per-install token budget |
| Reviews, clusters and matches | Forge SQL (or KVS/custom entities) |
| Read Jira issues and fixVersions | `api.asApp()` Jira REST (JQL search, project versions) |
| Rovo agent and tools | `rovo:agent` + `action` modules: `findKnownIssue`, `clusterSummary`, `draftReply` |
| MCP (stretch) | `rovo:mcp` exposing the same actions to customer-built agents. Only one bonus can be won, so this is optional. |
| After the hackathon | `graph:connector` for Teamwork Graph (gated access) and a Marketplace listing. Neither adds a prize once Best Agents is the target. |

**Where code draws the line:** Claude extracts issues, judges relations and writes reply text. Code computes every status, date, count and threshold, and nothing leaves the app without a human click.

## Demo (under 5 minutes), working on an empty judge site
- **Onboarding importer:**
  - "Paste a Steam app ID" pulls real public reviews.
  - Optionally "seed from public patch notes" creates Jira issues and fixVersions from the game's Steam announcements.
  - It's a real onboarding feature and makes the empty site honest.
- **Script:**
  1. Show a review complaining about corrupted saves.
  2. Overheard shows it as "Fixed in v0.105 (beta), main release pending". Show the drafted reply.
  3. Show a new cluster, "crash on Steam Deck when playing attack cards", and file it in one click.
  4. Open the issue panel on the Aeonglass ticket: "38 players mention this since 0.107.1".
  5. Ask Rovo "is the RNG clustering complaint addressed?" It answers with the PRNG-replacement ticket.
- **The video uses a fictional game** with synthetic reviews and a synthetic backlog, loaded by a "Load demo data" button. The rules ban third-party trademarks and copyrighted material in the video, which rules out a real game's name and players' review text. The script's bugs above are placeholders to rewrite for the fictional game.
- Judges can still paste any real Steam app ID to see live ingest on their own site.

## Out of scope (MVP)
Discord, forums, Reddit, App Store/Google Play, posting replies to Steam automatically, sentiment dashboards, multi-language (English only at first), Patch Preflight.

## Plan (6.5 weeks)
| Week | Goal |
|---|---|
| 1 (Nov 9) | Confirm eligibility. Register on Devpost. Provision the dev site (`forge site provision`). Forge hello-world, Steam ingest into Forge SQL. Confirm the Forge LLM model list and pricing. |
| 2 | Issue extraction and clustering. Backlog candidate search and LLM judging. Status rules in code, with unit tests. Join the live build session on Rovo and Forge (Tue Nov 17, 12:00 ET). |
| 3 | Global page UI: clusters, statuses, possible-match tier, file/link actions. |
| 4 | Issue panel, reply drafts, Rovo agent and actions (the bonus target). `rovo:mcp` if time allows. |
| 5 | Fictional demo game and "Load demo data", token budget, error states, privacy policy and Valve disclaimer. |
| 6 | Polish, accessibility, production deploy, install link, testing instructions. Test the install on a second, clean site. |
| 6.5 (by Dec 20) | Record and edit the demo video, write the Devpost write-up, final checks. |

## Success criteria
- **Accuracy:** at least 70% of top matches useful and at least 25% of negative reviews matched, on one new game not used in the spikes.
- **Speed:** a community manager can answer "is this known?" in under 10 seconds without asking a developer.
- **Demo:** runs end to end on a fresh dev site from the install link in under 5 minutes of setup.

## Risks (ranked) and mitigations
1. **Community managers may not use Jira.** Unverified. Ask 5 community managers this week (r/gamedev, game-dev Discords). The Rovo agent and drafted replies also work for whoever does have Jira access.
2. **Best Agents is likely the most crowded bonus** (6 winners). The agent must do something other agents can't: answer from live Jira status plus player evidence, with citations.
3. **Matching precision on real Jira backlogs** may differ from patch-note lines. Real tickets are terser but include unannounced bugs. The "possible match" tier and human-confirmed links contain this.
4. **Competitors could catch up.** AppFollow (Steam reviews, AI replies, no Jira) or ReviewRescue could add a Jira connection. The live Jira status, the issue panel and the Rovo agent are the moat.
5. **A wrong "fixed" in a public reply.** Replies use only Jira fields, show their sources, and are never auto-posted.
6. **Forge LLM cost** is billed to you per token, with no free allowance. Checked on the dev site on Nov 8:
   - **Models available:** `claude-haiku-4-5-20251001`, `claude-sonnet-4-5-20250929`, `claude-sonnet-4-6`, `claude-sonnet-5`, `claude-opus-4-6`, `claude-opus-4-7`, `claude-opus-4-8`, `claude-opus-5`.
   - **Published prices** per 1M input/output tokens: Haiku 4.5 $1/$5, Sonnet 4.5 $3/$15, Opus 4.6 $5/$25. Newer models aren't in the pricing table yet; check before using them.
   - **Plan:** use Haiku for per-review issue extraction, batched 20 reviews per call. **Measured Nov 8:** about 100 tokens per review, so roughly $0.30 per 1,000 reviews. Accuracy on the three demo games: 59 of 60 reviews handled correctly. **Clustering (Haiku), measured Nov 8:** 50 of 53 demo issues grouped correctly; every error was a vague report left in its own group, never two different problems merged. On 77 real issues the groups are too fine (biggest group 4 reviews; overlapping themes such as co-op scaling split in two). Sonnet 4.5 gave the same picture at 3x the price, so the fix is a merge pass or a theme level, not a bigger model. **Merge pass added (Nov 8):** after grouping, one Haiku call reviews all groups and combines those that are one topic; code refuses any merge across categories, after the model once merged input lag with disconnects. Result: demo games 52 of 53 issues grouped correctly with no wrong merges; on the real game the top themes now hold 5–7 reviews each (for example multiplayer scaling, 7). Grouping isn't perfectly repeatable run to run, even at temperature 0. **Jira matching, measured Nov 8 on Tidebound Outpost** (backlog loaded into a company-managed TIDE space, 10 tickets including 5 unrelated decoys): 6 of 6 groups linked to the right ticket or correctly left unlinked, and all six statuses came out right (Fixed, In beta, Planned, Known, Regression?, New). About 2,100 tokens. **Nov 10, all three demo games** (each in its own company-managed space, TIDE / LANT / HOLC): 18 of 18 groups linked correctly with the right status, 15 of 15 decoy tickets left alone. Both new games together, end to end, used about 13,000 tokens. Demo reviews are now dated once at load, so hourly runs can't drift them past the Jira release dates during judging. **Reply drafts (Nov 14):** templates filled by code from the ticket's status, version and release date, with no LLM, so a public reply can't state a fix, version or date Jira doesn't have. Possible and caused matches get no draft. Checked on Hollow Courier: all six drafts state the right versions and dates. **Rovo agent (Nov 14):** `rovo:agent` "Overheard" with two read-only actions (find-player-issues, get-ticket-player-impact) over the same code-computed statuses and replies. Tested in Rovo chat on Hollow Courier: a known problem (In beta, HOLC-2, exact reply), a ticket question (HOLC-5, possible regression) and an unreported topic (said it found nothing and invented no reply). **Issue panel (Nov 14):** `jira:issuePanel` "Player reports" on every ticket, using the same computed groups. Checked on HOLC-5 (3 reviews, Regression?, quotes, reply) and HOLC-6 (empty state). Jira's current ticket view adds app panels per ticket from the apps button, so the testing instructions must tell judges to click it. **File and link (Nov 14):** "File as bug" (only for groups with no ticket) creates a Bug with the review count and player quotes, labelled `overheard`; a ticket picker links a group to any ticket in the space, or clears the link. Both are kept through routine re-matching (manual flag); Regroup and switching game or space still clear them. A group linked to a ticket the app hasn't synced yet shows "Checking…" with no reply, never "New". Checked on Hollow Courier: filed HOLC-11, unlinked, relinked. A same-topic or low-confidence link always shows as "Possible match, check it", never as a status. Use Sonnet only to judge matches per *cluster*, not per review, which keeps the number of calls small. Cap tokens per install per day.
7. **First Forge app.** Week 1 is fully reserved for setup.

## Open questions
- Is there an official Steamworks API for posting developer responses, or is copy-paste the ceiling?
- What is the fictional demo game, and which of the spike's real bug patterns does it borrow (save corruption, beta-only fix, regression, new crash)?
