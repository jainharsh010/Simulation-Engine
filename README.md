# PARSE by Harsh

Predictive Analysis, Reporting & Simulation Engine


- `server.js`: backend server and secure chat proxy route
- `public/index.html`: UI markup
- `public/css/styles.css`: extracted styling
- `public/js/app.js`: extracted client logic

## Run

1. Use Node.js 18 or newer.
2. Optional: copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`.
3. Start the app:

```bash
npm start
```

Then open [http://localhost:3000](http://localhost:3000).

## Notes

- If you do not set `ANTHROPIC_API_KEY` on the server, you can still enter a key in the UI and it will be proxied through the backend.
- Existing calculations, charts, sessions, notes, exports, and simulator behavior are preserved from the original single-file build.
