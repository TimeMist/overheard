# Overheard privacy policy

*Last updated: 15 November 2026. Contact: filipe@pennyforyourbots.com.*

Overheard is a Jira app, built on Atlassian Forge for Codegeist 2026, that reads public Steam reviews of a game and matches the problems players describe to tickets in a Jira space. This policy explains what it stores and where.

## What Overheard stores

For the site it's installed on, Overheard stores:

- **Steam reviews of the game you choose:** the review text, whether it's positive or negative, when it was written and last edited, the reviewer's playtime at the time, its language, and Steam's review ID.
- **What Overheard works out from them:** short issue summaries, the groups of similar issues, and which Jira ticket each group matches.
- **A copy of the chosen Jira space's tickets:** key, summary, whether it's done, and its fix versions, so statuses can be shown quickly.
- **Settings and usage:** the Steam app ID or demo game, the chosen Jira space, and how many AI tokens were used each day.

Overheard does **not** store Steam account IDs, Steam usernames or profile links, or any personal data about Atlassian users, such as names, emails or account IDs.

## Where it's stored and processed

- Everything is stored in Atlassian Forge's hosted storage (Forge SQL), which Atlassian runs. Overheard has no servers or databases of its own.
- Review text is processed by Forge LLMs, the AI models Atlassian hosts for Forge apps, to summarise and group player issues. It isn't sent to any other AI service.
- Overheard reads public reviews from the Steam Web API (`api.steampowered.com`). It doesn't send any of your data to Steam.

## What Overheard does with it

Only what you see in the app: showing player issues, matching them to Jira tickets, suggesting replies and, when a user chooses to, filing a Jira bug. Nothing is posted to Steam or anywhere else automatically. Data isn't sold, shared or used for marketing.

## Deleting data

Choosing another game or demo game replaces the stored reviews. Uninstalling Overheard removes the app, and Atlassian deletes its stored data under Forge's data-retention rules.

## Steam data

Steam review data is provided as is. Overheard isn't endorsed by or affiliated with Valve Corporation or Steam. Valve, Steam and the Steam logo are trademarks of Valve Corporation.

## Changes

If this policy changes, the new version will be published at the same address with a new date.
