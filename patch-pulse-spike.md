# Patch Pulse → Player Desk: spikes (Nov 7, 2026)

## Spike 3: Player Desk backlog matching (the broader idea)
**Question:** can Claude match player reviews to the studio's Jira backlog well enough to answer "is this known, planned or fixed?" for far more reviews than patch attribution (4–11%)? The kill criterion was a match for fewer than about 30% of reviews that aren't simply "development is too slow".

**Setup:**
- Each game got a stand-in backlog built from its 2026 public patch notes and announcements, one ticket per line:
  - 1,557 tickets for *Slay the Spire 2*, all Done, tagged beta or main.
  - 806 tickets for *Manor Lords*, 85 of them Planned (from "Development News" posts).
- The same 300 negative reviews as before, with their true dates.
- A separate Claude instance per game classified each review as concrete or generic and matched it to up to 3 tickets, blind.
- I hand-graded a random 25 matched reviews per game, looking at the top match.

| | Slay the Spire 2 | Manor Lords | Combined |
|---|---|---|---|
| Concrete (names a specific problem) | 55 (37%) | 81 (54%) | 136 (45%) |
| Reviews with ≥1 match | **37 (25%)** | **54 (36%)** | 91 (30%) |
| Share of concrete reviews matched | 67% | 67% | 67% |
| Top match graded **useful** (sample of 25) | 19 (76%) | 17 (68%) | **36/50 = 72%** |
| Top match on the right topic but not useful | 5 | 7 | 12 |
| Top match wrong | 1 | 1 | 2 |
| Useful matches, extrapolated to all negatives | ≈19% | ≈25% | **≈22%, vs 4–11% for patch attribution** |

**What a community manager could say for each matched review:**
- **A fix shipped after the review** (24 *StS2*, 21 *ML*): "fixed in vX". This is the biggest group and the clearest reply opportunity. Examples:
  - The Doormaker complaints, answered by Doormaker's replacement.
  - Corrupted saves, answered by a save fix.
  - "RNG feels clustered", answered by the PRNG replacement.
- **Planned** (9 *ML*): "it's on the roadmap", with the dev post as evidence.
- **A change caused it** (6 *StS2*, 4 *ML*): the Patch Pulse case.
- **A fix shipped before the review** (3 *StS2*, 9 *ML*): the complaint persists, so the fix may not have worked. That's a regression signal for developers.

**Verdict:**
- **It passes for *Manor Lords* (36% matched) and falls just short for *Slay the Spire 2* (25%).** There, most negatives are "too hard / RNG / like the first game", which no backlog can answer.
- **Useful coverage is 2–6× higher than patch attribution,** at about 72% precision on the top match.
- **The misses are mostly "near topic"** (a crash fix for a different crash, a tutorial for a different system). A "possible match, check it" tier in the UI handles that.

**Caveats:**
- The backlog comes from public patch notes, so it only contains what the studio shipped or announced. A real Jira backlog also holds open bugs that were never announced, which should raise the match rate.
- I graded with my own rubric, on 50 samples.

---

# Patch Pulse: accuracy spike (Nov 7, 2026)

**Question:** can Claude reliably say which patch change a negative Steam review is about? The bar for continuing was about 70% correct attribution.

**Verdict after two games: when it attributes, it's mostly right (19 of 22, about 86%). But how often there's anything to attribute depends heavily on the game:** about 1 in 9 negative reviews for *Slay the Spire 2*, and about 1 in 25 for *Manor Lords*. Changes also reach beta players before the public release, so "which release" is the wrong unit.

## Both games at a glance
| | Slay the Spire 2 (deckbuilder) | Manor Lords (city-builder) | Combined |
|---|---|---|---|
| Negative reviews sampled | 150 | 150 | 300 |
| Attributed to a specific change | 16 (11%) | 6 (4%) | 22 |
| Right change: clear | 12 (incl. 2 beta) | 2 | 14 (64%) |
| Right change: plausible | 2 | 3 | 5 |
| Wrong | 2 | 1 | 3 |
| **Precision, lenient / strict** | 88% / 75% | 83% / 33% | **86% / 64%** |
| Real false positives among 45 controls | 1 | 1 | 2 of 90 |
| Missed, though the review named a change | about 5 | about 2 | about 7 (recall about 75%) |
| Dominant complaint | difficulty / RNG / a boss change | **slow development: "nothing has changed in 2 years"** | |

*Manor Lords* shows the flip side. Its negative reviews mostly complain that patches are too *small*, not that a patch broke something. A truthful Patch Pulse answer there is "your patches aren't what's hurting you, your pace is". That is a real insight, but there's less here to build a demo around.

## Game 1 setup
- **Game:** *Slay the Spire 2* (Early Access, app 2868840). It has frequent, detailed patch notes and about 150–400 negative reviews per two-week window.
- **Patches:** three public releases: v0.99.1 (Mar 17), Major Update #1 v0.103.2 (Apr 17) and Major Update #2 v0.107.1 (Jun 19). Patch notes come from Steam's news API.
- **Reviews:** a random sample of 150 English negative reviews, through Steam's new `IUserReviewsService/GetAppReviews` API. It needs no key and supports date ranges.
  - 105 were posted in the 14 days **after** each patch, 35 per patch.
  - 45 **controls** were posted in the 14 days **before** each patch. Their dates were shifted forward 14 days, so the model believed they came after the patch. If one is attributed to that patch, it is wrong by design, unless the reviewer had played the beta.
- **Attribution:** a separate Claude instance saw only the patch notes and the reviews, never the answer key. It was told to put precision first. It had to cite the line from the patch notes and the line from the review, both word for word.
- **Checking:** I checked every attribution by hand against the full review text, and searched the unattributed reviews for missed patch references.

## Results
| | Count |
|---|---|
| Reviews attributed to a specific change | 16 of 150 |
| Right change, right release | 12 |
| Right change, but it reached players through the **beta** before that release (2 controls) | 2 |
| Wrong: the review names no change, so the model guessed | 2 (one control, one post-patch) |
| **Change-level precision** | **14/16 ≈ 88%**. Strict grading (borderline cases counted wrong) gives 10–12/16, about 63–75%. |
| Missed: the review names a change, but it wasn't attributed | about 5, so recall is about 70% |
| Blame "the update" without naming anything | about 14 (9%) |
| General complaints (difficulty, RNG, "same as StS1", price, controversies) | about 115 (77%) |

One change dominated: the Act 3 boss (the Doormaker rework in v0.103.2, then Aeonglass replacing it in v0.107.1). It accounts for 12 of the 16 attributions.

## Game 2: Manor Lords (Nov 7, 2026)
- **Setup:** the same method, using Major Updates #6 (Mar 18), #7 (Jul 10) and #8 (Aug 27, 2026). The sample was 105 post-patch reviews plus 45 shifted controls, with about 45–100 negative reviews per 14-day window.
- **Clear hits:**
  - Livestock dying under the new winter animal-feed rule ("the new update came out yesterday").
  - The refactored HUD being hard to read.
- **Plausible hits:**
  - Complaints about monthly cow milking (cows arrived in #8).
  - Oxen stuck at the new cart-loading step.
  - Overpopulation from the burgage-plot "+1 living space" change.
- **Wrong:** a control review saying "the last update made this unplayable, villagers stand around". It came from before #6, and the model linked it to #6's idle-worker change.
- **Missed:** "enemy units are unbreakable now", which plausibly relates to #6's battlefield changes.
- **Not patch-related:** most reviews were about slow development, missing content, crashes and AI or pathfinding.

## What this means for the product
1. **The signal is concentrated, not broad.** A headline like "38% of negative reviews mention X" is not what real data looks like. A truthful output is "the boss change is the #1 named cause; 9 reviews; here they are", plus a count of "blamed the update, didn't say what". With 35 negative reviews per window, that is about 4 attributable reviews, so this works for mid-size games, not small indies.
2. **Track the change, not the version.** Players react when a change *first reaches them*, often in an opt-in beta weeks before the public release. Jira fixVersions probably match those beta builds, so the app needs a "branch" concept (beta vs. main).
3. **Players edit reviews after later patches.** One review dated April talks about a boss added in June. Use `timestamp_updated` and treat edited reviews separately.
4. **Precision-first works:** only 1 of 45 controls was a real false positive. Recall suffers, which is the right trade-off for a tool that files Jira bugs.

5. **How much signal there is varies by game, so show it up front.** The app should always report the split: "names a change / blames 'the update' / not patch-related". A games studio with almost no patch-related complaints still learns something, but a demo needs a game like *Slay the Spire 2*.

## Caveats
- n=22 attributions across two games, so the uncertainty is still wide: a 95% interval of roughly 65–97% for 19/22.
- I (Claude) graded attributions made by Claude, using my own rubric. A human pass over `spike-data/` would make this more trustworthy.
- Two games, both Early Access. Released games, and games whose patches mostly fix bugs, are untested.

## Files
`spike-data/slay-the-spire-2/` and `spike-data/manor-lords/` each hold the patch notes, the blind reviews, the attributions and the sealed answer key. To rebuild either set, run `python3 -I build.py <dir>` or `build_ml.py <dir>`; each needs `steam.py` alongside and that game's news JSON.
