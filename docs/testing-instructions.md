# Testing Overheard

Overheard reads a game's Steam reviews, groups the problems players describe, and matches each group to a ticket in your Jira space. It then shows a player-facing status and a suggested reply, built only from what the Jira ticket says. Setup takes about 5 minutes.

## 1. Get a Jira site

Use a free **developer site** (go.atlassian.com/cloud-dev). Developer sites include Rovo, which the Overheard agent in step 6 needs. Everything else works on any Jira Cloud site.

In that site, create a **Software space** (any template). Overheard will add its demo tickets there, so an empty space is best.

## 2. Install Overheard

1. Open the installation link from the submission.
2. Select **Get app**, choose your site, then select **Install**.

## 3. Load a demo game

The demo games are fictional, with made-up reviews and backlogs, so you can check every answer.

1. In Jira, open **Apps** in the left sidebar, then **Overheard**.
2. Open the **Setup** tab. Next to **Try a demo game**, select **Hollow Courier**. Overheard loads 20 reviews and starts reading them.
3. Under **Jira space with the game's backlog**, choose the space you created.
4. Select **Load Hollow Courier backlog into** your space. This creates 10 tickets in that space, labelled `overheard-demo`, with releases 1.1, 1.2 and 1.3-beta.
5. Wait about a minute, then select **Refresh**.

## 4. Check the results

Open the **Player problems** tab. The tiles above it summarise the results, and the line under the page title shows the game, how many reviews were read, and when. The tab should list six groups of player problems:

| Problem players report | Matched ticket | Status |
|---|---|---|
| Disconnects when the host changes level | Clients disconnect when the host changes level | Fixed |
| Crash when a parcel lands on a train | Crash when a parcel lands on a moving train | In beta |
| Parcels falling through the floor | Parcels fall through collapsing floors | Regression? |
| Input lag in four-player games | Input lag in four-player matches | Known |
| Solo mode too hard | Solo mode difficulty scaling | Planned |
| Voice chat for controller players | None | New |

The other 5 tickets in the backlog are unrelated decoys, and Overheard should leave them unmatched.

Each status comes with a suggested reply for players, in the **Status and suggested reply** column. These replies are filled in by code from the ticket's status, release and release date, so they never promise a fix that Jira doesn't show. Group names and quotes can vary slightly between runs.

## 5. Try the Jira actions

- **File as bug:** on the voice chat group, select **File as bug**. Overheard creates a Bug in your space with the review count and player quotes, and the group's status changes to **Known**. The demo tickets have full descriptions (steps to reproduce, notes, acceptance criteria), like a real backlog.
- **Link a ticket:** on any group, use the ticket picker to link a different ticket or clear the link. Manual links are marked **(linked by you)**.
- **Player reports panel:** open one of the matched tickets, for example "Crash when a parcel lands on a moving train". Below the ticket title, select the **View app actions** icon, then **Player reports**. The panel shows how many reviews mention this ticket, the status, quotes and the suggested reply.

## 6. Ask the Overheard agent (optional, needs Rovo)

1. Select **Ask Rovo** in the top bar, then choose the **Overheard** agent.
2. Try a conversation starter, or ask:
   - "Is the train crash known?" The agent answers In beta, names the ticket, and gives the suggested reply.
   - "Which player problems have no Jira ticket yet?"
   - "What are players saying about the map?" Players haven't mentioned the map, so the agent should say it found nothing, not make up an answer.

If your site doesn't show **Ask Rovo**, skip this step. It means Rovo isn't available on that site.

## 7. Real Steam reviews (optional)

Enter any Steam app ID in **Steam app ID** (the number in a store page URL, for example `2868840`), then select **Save** and **Fetch reviews now** on the **Setup** tab. Overheard processes the reviews in the background, then checks for new ones every hour.

## Good to know

- Overheard uses Forge LLMs to read and group reviews. Each site has a cap of 400,000 tokens a day, and the page shows how much has been used. One demo game uses about 8,000.
- To start over, pick a demo game again. Your Jira tickets are not deleted.
- Overheard isn't endorsed by or affiliated with Valve or Steam.
