'use strict';

require('dotenv').config();

const express = require('express');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET;
const TARGET_URL = process.env.TARGET_URL;

// Serve static frontend files from /public
app.use(express.static(path.join(__dirname, 'public')));

// Parse JSON request bodies
app.use(express.json());

/**
 * POST /api/test
 * Body: { email: string, sub?: string, expSeconds?: number | null }
 *
 * Signs an HS256 JWT with the given payload and forwards a GET request
 * to TARGET_URL using the token as a Bearer token in the Authorization header.
 * Returns the token, response status, and a preview of the response body.
 */
app.post('/api/test', async (req, res) => {
  const { email, sub, expSeconds } = req.body;

  // --- Input validation ---
  if (!email || typeof email !== 'string' || email.trim() === '') {
    return res.status(400).json({ error: 'email is required' });
  }

  if (!JWT_SECRET) {
    return res.status(500).json({ error: 'Server misconfiguration: JWT_SECRET is not set' });
  }

  if (!TARGET_URL) {
    return res.status(500).json({ error: 'Server misconfiguration: TARGET_URL is not set' });
  }

  // --- Build JWT payload ---
  const payload = {
    email: email.trim(),
    ...(sub && typeof sub === 'string' && sub.trim() !== '' ? { sub: sub.trim() } : {}),
    ...(expSeconds != null && Number.isFinite(Number(expSeconds))
      ? { exp: Math.floor(Date.now() / 1000) + Number(expSeconds) }
      : {}),
  };

  // --- Sign the token ---
  let token;
  try {
    token = jwt.sign(payload, JWT_SECRET, { algorithm: 'HS256' });
  } catch (signErr) {
    return res.status(500).json({ error: `JWT signing failed: ${signErr.message}` });
  }

  // --- Forward request to TARGET_URL ---
  console.log(`\n[→] Fetching: ${TARGET_URL}`);
  try {
    const response = await fetch(TARGET_URL, {
      headers: {
        Authorization: `Bearer ${token}`,
        'ngrok-skip-browser-warning': 'true',
      },
    });

    const bodyText = await response.text();
    console.log(`[✓] Response: ${response.status} ${response.statusText} (${bodyText.length} chars)`);

    return res.json({
      token,
      status: response.status,
      statusText: response.statusText,
      body: bodyText,
      bodyLength: bodyText.length,
    });
  } catch (fetchErr) {
    // Log the full error details to the terminal for debugging
    console.error(`\n[✗] Fetch failed!`);
    console.error(`    Error type    : ${fetchErr.constructor.name}`);
    console.error(`    Error message : ${fetchErr.message}`);
    if (fetchErr.cause) {
      console.error(`    Error cause   : ${fetchErr.cause}`);
    }
    console.error(fetchErr.stack);

    return res.json({ error: `fetch failed: ${fetchErr.message}` });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`JWT Tester running → http://localhost:${PORT}`);
  console.log(`  TARGET_URL : ${TARGET_URL || '(not set — edit .env)'}`);
  console.log(`  JWT_SECRET : ${JWT_SECRET ? '(set)' : '(not set — edit .env)'}`);
});
