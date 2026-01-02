# Uma Musume Mini-game Discord Bot

This project is a mini-game simulation of Uma Musume: Pretty Derby implemented as a Discord bot using Node.js, Discord.js v14, and SQLite (better-sqlite3).

## Features
- Register an Uma (`/register`)
- Train stats with random gains and events (`/train`)
- View Uma status (`/status`)
- Race 1v1 (`/race`)
- Race rooms: create/join/start (`/room create|join|start|leave`)

## Quick start

1. Copy `.env.example` to `.env` and fill your bot token and client id:

```
DISCORD_TOKEN=your-bot-token
CLIENT_ID=your-app-client-id
# Optional during development to register to a test guild faster
GUILD_ID=your-test-guild-id
```

2. Install dependencies:

```
npm install
```

3. Run the bot:

```
npm start
```

## Notes
- The database file is at `data/players.db` and will be created automatically on first run.
- Commands are registered on startup. If `GUILD_ID` is set, commands are registered to that guild (instant). Otherwise they are registered globally (can take up to an hour).
- This project is intentionally small and easy to extend (skills, items, events).

## Files
- `index.js` — bot entry point and command registration
- `commands/` — slash command handlers
- `game/` — game logic modules
- `lib/db.js` — sqlite helper and table initialization
