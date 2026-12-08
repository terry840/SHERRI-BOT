# SHERRI Admin & Welcome Bot

## Features
- /start, /help, /id, /rules, /admins
- Welcome and goodbye messages
- Admin-only /setwelcome, /setgoodbye, /setrules
- Optional anti-link filter with /locklinks and /unlocklinks

## Run locally
1. Install Node.js 18 or newer.
2. Run `npm install`.
3. Set environment variable `BOT_TOKEN` to your BotFather token.
4. Run `npm start`.

## Render deployment
- Create a new **Background Worker**.
- Connect this GitHub repository.
- Build command: `npm install`
- Start command: `npm start`
- Add environment variable: `BOT_TOKEN` = your BotFather token.

## Important
- Add the bot to your group and promote it to admin.
- Enable permission to delete messages if you want anti-link filtering.
- Settings are kept in memory and reset when the process restarts. For permanent settings, add a database.
- Never put your bot token in source code or commit it to GitHub.
