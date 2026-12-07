
# XX! Championship

XX! Championship is a community-driven Project SEKAI: Colorful Stage! multiplayer server for Sonolus.

It brings together competitive matches, seasonal tournaments, custom rooms, ranked play, player rankings, community announcements, and championship results in one place.

## Links

- Sonolus Server: https://xx.axxia163292.workers.dev
- Server Website: https://xx.axxia163292.workers.dev
- Discord Community: https://discord.gg/xxsrG9G6f

## Features

### Multiplayer

Play with other Sonolus players in real-time multiplayer rooms.

- Custom Rooms for casual play and private sessions.
- Ranked Match rooms for competitive battles.
- Tournament Rooms for organized championship rounds.
- Live room status, player lists, selected charts, and results.
- PP-based or Ranked Match scoring, depending on the room mode.

### Ranked Match

Compete in ranked battles and build your seasonal ranking.

- Ranked tiers from Master to Beginner.
- Official and custom chart pools.
- Chart difficulties from Hard to Append.
- Chart constants and rating information.
- Match outcomes, wins, losses, and player performance records.
- Seasonal player rankings and performance leaderboards.

Ranked Match scoring uses chart PP and match results. Battle points are calculated from Perfect, Great, and Good judgments, with Perfect count and combo used as tiebreakers.

### XX! Championship

The server supports organized championship formats.

- Group Stage rooms.
- Final rooms with Upper and Lower Brackets.
- Tournament rounds and warmups.
- Rewinds and freeplay rounds.
- Preconfigured championship chart pools.
- Round history and accumulated tournament scores.

### Community

The server also provides a community hub outside Sonolus.

- Announcements and news.
- Community posts.
- Published tournament results.
- Post likes and comments.
- A dedicated community website.
- Staff Chat for authorized staff members.
- Discord community access.

### Charts and Content

Chart information and custom content are managed through Google Sheets and cached in Cloudflare R2.

- Custom level catalog.
- Playlists and chart metadata.
- Ranked Match chart pools.
- Chart constants, difficulty, and note count.
- Championship editions and chart selections.

## Technology

XX! Championship runs on Cloudflare Workers.

- TypeScript server.
- Cloudflare Durable Objects for multiplayer rooms, lobby, chat, and ranking data.
- Cloudflare R2 for community content and cached server assets.
- Sonolus server API integration.
- Google Sheets content synchronization.
- Cloudflare observability, invocation logs, and traces.

## Project Structure

- `src/index.ts` — Worker entry point, Sonolus API, website routes, community posts, server catalog, and refresh endpoints.
- `src/room.ts` — Multiplayer room state, tournament rounds, match results, and scoring.
- `src/lobby.ts` — Lobby state, community posts, and shared server data.
- `src/chat.ts` — Staff Chat persistence and messaging.
- `src/rankma-index.ts` — Ranked Match data storage and player ranking records.
- `src/ranking.ts` — Ranked Match PP, seasonal ranking, battle outcomes, and performance calculations.
- `src/pp.ts` — PP calculation.
- `src/scoring.ts` — Match scoring, result comparison, and tournament score rules.
- `src/sheets.ts` — Google Sheets import, chart metadata, custom levels, playlists, and ranked chart pools.
- `src/forms.ts` — Sonolus room creation forms and settings.
- `src/config.ts` — Server settings, scoring modes, tiers, staff handles, and championship configuration.
- `src/crypto.ts` — Sonolus signature verification and session token handling.
- `src/types.ts` — Shared TypeScript types.
- `src/site.ts` — Community website rendering and configuration.

## Setup

Requirements:

- Node.js
- npm
- A Cloudflare account
- Cloudflare Workers and Durable Objects
- Cloudflare R2 buckets named `community` and `sonolus-assets`

Install dependencies:

    npm install

Log in to Cloudflare:

    npx wrangler login

Configure the session secret:

    npx wrangler secret put SESSION_SECRET

Run locally:

    npm run dev

Check TypeScript:

    npm run check

Deploy:

    npm run deploy

## Ranked Asset Refresh

Ranked chart pools and related assets are refreshed through the protected `/refresh` endpoint.

The GitHub Actions workflow refreshes custom charts, official chart pools for each tier, and lobby assets on a scheduled basis.

Configure the `RANKING_ADMIN_KEY` GitHub Actions secret before running the refresh workflow.

## Community

XX! Championship is built for the Sonolus and Project SEKAI community.

Join the Discord to follow announcements, participate in events, share results, and connect with other players.

https://discord.gg/xxsrG9G6f