# BunnyDesk JWT Tester

A simple browser-based tool for manually testing a JWT-gated HTTP endpoint — no Postman, no CLI, no JWT knowledge required.

---

## Prerequisites

- **Node.js 18+** (uses native `fetch`)

---

## Setup

```bash
# 1. Copy the environment template and fill in your values
cp .env.example .env
```

Open `.env` in any text editor and set:

| Variable     | Description |
|--------------|-------------|
| `JWT_SECRET` | The HS256 secret from the BunnyDesk dashboard |
| `TARGET_URL` | The full URL of the endpoint you want to test (e.g. an ngrok URL) |
| `PORT`       | *(optional)* Port the local server listens on (default: `3000`) |

```bash
# 2. Install dependencies
npm install

# 3. Start the server
npm start
```

---

## Usage

1. Open **http://localhost:3000** in your browser.
2. Enter an **email address** (required).
3. Optionally enter a **User ID / sub** claim.
4. Optionally enter an **expiration** in seconds (e.g. `3600` for 1 hour; leave blank for a non-expiring token).
5. Click **Send Request**.
6. The result panel shows:
   - A colour-coded status badge (green = 2xx, red = 4xx/5xx, gray = other)
   - The HTTP status code and text
   - The response body length
   - A preview of the first 500 characters of the response body
   - A collapsible section showing the raw generated JWT

---

## Project structure

```
jwt-tester/
├── package.json      — dependencies & scripts
├── server.js         — Express server: signs JWTs, proxies fetch
├── .env.example      — environment variable template
├── .env              — your local secrets (git-ignored)
├── README.md
└── public/
    └── index.html    — single-page frontend (served by Express)
```

---

## How it works

1. You submit the form → your browser POSTs to `/api/test` on the local Express server.
2. The server signs an **HS256 JWT** using your `JWT_SECRET` and the payload you entered.
3. It then calls `fetch(TARGET_URL)` with the token in an `Authorization: Bearer …` header.
4. The raw HTTP status, status text, and first 500 characters of the response body are returned to your browser.

All secrets stay on your machine — nothing leaves except the signed token to the target URL.
