// Express server: serves the screen-capture page and receives captured frames.
const express = require('express');
const path = require('path');
const { verifyToken } = require('./auth');
const { runAnalysis } = require('./bot');

function startServer() {
  const app = express();

  // The capture page is only served with a valid, unexpired link from the bot.
  app.get('/', (req, res) => {
    if (!verifyToken(req.query.t)) {
      return res.status(403).send('Link expired or invalid. Press "Share Screen" in the bot again.');
    }
    res.sendFile(path.join(__dirname, '..', 'public', 'capture.html'));
  });

  // The page posts a captured frame here (JSON: { image: "data:image/jpeg;base64,...", note })
  app.post('/api/analyze', express.json({ limit: '15mb' }), (req, res) => {
    if (!verifyToken(req.get('x-token'))) return res.status(403).json({ ok: false, error: 'Unauthorized' });

    const match = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(req.body.image || '');
    if (!match) return res.status(400).json({ ok: false, error: 'Invalid image' });

    // Answer the page right away; the analysis arrives in your Telegram chat.
    res.json({ ok: true });
    runAnalysis({
      base64: match[2],
      mediaType: match[1],
      note: String(req.body.note || '').slice(0, 300),
    });
  });

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => console.log(`Web server on http://localhost:${port}`));
}

module.exports = { startServer };
