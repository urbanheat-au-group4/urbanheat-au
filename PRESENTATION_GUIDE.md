# Assessment presentation

8 minutes of presentation and live demonstration, followed by 4 minutes of Q&A. Open the browser deck at `presentation.html` on GitHub Pages, or `/static/presentation.html` when using `server.py`.

Next/Previous, arrow keys (when focus is outside the dashboard), Cues, Fullscreen and Start timer are built in. The deck automatically selects the relevant dashboard view. No timed auto-advance. If the live demo fails, use the manual dashboard link or discuss recorded values.

Optional terminal-controlled Playwright driver:

```bash
npm install
npx playwright install chromium
npm run present
```

For local dashboard and presentation: `URBANHEAT_URL=http://127.0.0.1:8000/ npm run present`. Start the local server first. Enter advances, b goes back, r repeats and q closes. Override `URBANHEAT_PRESENTATION_URL` for a different deployment.
