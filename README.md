<p align="center">
  <img src="public/assets/logo.svg" width="84" alt="Tuma logo" />
</p>

<h1 align="center">Tuma</h1>
<p align="center"><b>Money that moves like a message.</b><br/>
Send, request and receive money with a wallet address, a phone number or a link.<br/>
Cash in and out with M-Pesa and Airtel Money, at home or across borders.</p>

<p align="center">
  <img alt="Track" src="https://img.shields.io/badge/Track-Cloud%20·%20PrimeCloud-0E7C66" />
  <img alt="Wajenzi Hack 2.0" src="https://img.shields.io/badge/Wajenzi%20Hack-2.0-C6F432?labelColor=0B1F33" />
  <img alt="License" src="https://img.shields.io/badge/license-MIT-0B1F33" />
  <img alt="Node" src="https://img.shields.io/badge/node-%E2%89%A520-339933" />
</p>

<p align="center">
  <a href="#-try-it-in-60-seconds"><b>Try the demo</b></a> ·
  <a href="#-deploy-on-primecloud"><b>Deploy on PrimeCloud</b></a> ·
  <a href="#-run-it-locally"><b>Run locally</b></a> ·
  <a href="#-api"><b>API</b></a>
</p>

<p align="center"><img src="docs/screenshots/landing.png" alt="Tuma landing page" width="860" /></p>

---

## 💡 The problem

Sending money should be as easy as sending a message. In East Africa it mostly is, until the person is on a different network, in another country, or you don't have their number saved. Then it means paybill numbers, agent fees and screenshots of confirmation SMS.

**Tuma** gives everyone one wallet with three ways to be paid, and one new way to pay:

| You get | What it's for |
|---|---|
| **@tag** (e.g. `@amina`) | Easy to say out loud and type |
| **Unique wallet address** (`0x…`) | A unique address for processing payments, wallet-style |
| **Pay link + QR** (`/p/amina`) | Print it at your stall, share it on WhatsApp |
| **Cash link** (`/c/…`) | Put money *inside a link*. Whoever opens it claims it, even without an account |

Inspired by [MiniPay](https://minipay.to/): phone-first, stablecoin-style dollar balance, cash links, and mobile money cash in and out.

## ✨ Features

- 💸 **Send** to a @tag, phone number or wallet address, with a live recipient preview before you confirm.
- 🌍 **Local and international**: balances are held in a dollar unit and shown in your currency. Send KES, the recipient gets UGX or GBP, and you see the conversion before you send. 10 currencies are supported.
- 🙋 **Request** money from a specific person (it shows up in their app) or as a shareable link anyone can pay.
- 📥 **Receive** with a QR pay link, your wallet address or your phone number.
- 🎁 **Cash links**: lock money into a link, share it anywhere, and the recipient claims it to a Tuma wallet **or straight to M-Pesa / Airtel Money with no account**. You can cancel unclaimed links, and expired links refund themselves.
- 📱 **M-Pesa & Airtel Money**: top up with a phone prompt (STK push) and withdraw back to mobile money. A real Safaricom Daraja STK push is built in; everything else runs in a clear sandbox mode.
- 🔐 PIN sign-in (scrypt-hashed), hashed session tokens, hashed link secrets, rate limiting on sign-in and claims.
- 🎨 Mobile-first UI with illustrations, icons on every action, bottom sheets, QR codes, WhatsApp sharing and success animations.

## 📸 Screens

| Home | Send abroad | Cash link | Claim (no account) |
|---|---|---|---|
| <img src="docs/screenshots/home.png" width="200"/> | <img src="docs/screenshots/send.png" width="200"/> | <img src="docs/screenshots/cashlink.png" width="200"/> | <img src="docs/screenshots/claim.png" width="200"/> |

| Add money | Phone prompt | Receive | Cashed out |
|---|---|---|---|
| <img src="docs/screenshots/deposit.png" width="200"/> | <img src="docs/screenshots/stk.png" width="200"/> | <img src="docs/screenshots/receive.png" width="200"/> | <img src="docs/screenshots/claimed.png" width="200"/> |

## 🚀 Try it in 60 seconds

**Live demo:** `https://<your-app>.primecloud.app` ← *replace with your PrimeCloud URL after deploying*

1. Open the demo and tap **Try the demo**. You are signed in as **Amina** (Kenya, KES).
2. Tap **Send** and type `@sarah` (UK) or `@daniel` (Uganda). Enter an amount and watch the conversion appear. Tap **Send**.
3. Tap **Cash link**, enter `1000`, tap **Create link**. Copy the link.
4. Open the link in a private window (you are now a stranger). Pick **M-Pesa**, enter any Kenyan number, tap **Send to mobile money**.
5. Back in Amina's wallet, tap **Add money** → **KSh 500** → **Send prompt to my phone**. In sandbox mode the prompt approves itself after about 3 seconds.

Demo wallets (PIN `1234` for all):

| Name | Phone | Country | Tag |
|---|---|---|---|
| Amina Wanjiru | `0712345678` | 🇰🇪 Kenya | `@amina` |
| Daniel Okello | `0772345678` | 🇺🇬 Uganda | `@daniel` |
| Sarah Mensah | `07700900123` | 🇬🇧 UK | `@sarah` |

## ☁️ How Tuma uses PrimeCloud

Tuma is built for PrimeCloud's **Dockerfile deploy**. Here is what it relies on:

| PrimeCloud feature | How Tuma uses it |
|---|---|
| **Build from a Dockerfile** (BuildKit) | [`Dockerfile`](Dockerfile) builds a small `node:22-alpine` image. Dependencies sit in their own layer so redeploys are fast. |
| **`$PORT` on `0.0.0.0`** | The server binds to `0.0.0.0:$PORT` ([`server/index.js`](server/index.js)). |
| **Health checks** | `GET /healthz` returns `200` within milliseconds, so deployments pass the health check before traffic switches over. |
| **Automatic TLS + custom domains** | Cash links and pay links are only safe to share over HTTPS. Tuma uses `PUBLIC_URL` to build share links on your PrimeCloud domain. |
| **Persistent disk** | The wallet database lives in `DATA_DIR`. Mount a PrimeCloud persistent disk there so balances survive restarts and redeploys. |
| **Environment tab (variables and secrets)** | M-Pesa Daraja keys and settings are passed as environment variables, never committed. |
| **Graceful stop (SIGTERM, 10s grace)** | On `SIGTERM` Tuma writes the database to disk and closes the server before the 10-second window ends. |
| **Real-time logs** | Startup prints the port, data folder and mobile money mode, and errors are logged for PrimeCloud's live log stream. |

## 🛠 Deploy on PrimeCloud

PrimeCloud docs: <https://primecloud.cloud/docs> · Quickstart: <https://primecloud.cloud/docs/quickstart>

### Option A: Console

1. Sign in at [primecloud.cloud](https://primecloud.cloud/signup) and create a new **Application**.
2. Connect this GitHub repository. Set the **root / build context** to `teams/tuma` so PrimeCloud finds the `Dockerfile`.
3. Set the **Target Port** to `8080` (or leave `$PORT` to PrimeCloud; the app reads it either way).
4. Set the **health check path** to `/healthz`.
5. Attach a **persistent disk** and mount it at `/data`.
6. In the **Environment** tab, add:
   ```
   DATA_DIR=/data
   PUBLIC_URL=https://<your-app-domain>
   DEMO_SEED=true
   MOMO_MODE=sandbox
   ```
7. Deploy. When the health check passes, open your URL and tap **Try the demo**.

### Option B: CLI

```bash
npm install -g primecloud
primecloud login
cd teams/tuma
primecloud init --name tuma
primecloud deploy --branch main --port 8080
primecloud status --app tuma --watch
```

> The CLI commands follow the examples in PrimeCloud's quickstart. Check `primecloud --help` for the flags in your CLI version.

## 💻 Run it locally

**Requirements:** Node.js 20 or newer.

```bash
cd teams/tuma
npm install
npm start
# open http://localhost:8080
```

**Or with Docker:**

```bash
cd teams/tuma
docker build -t tuma .
docker run -p 8080:8080 -v tuma-data:/data tuma
```

Demo wallets are created automatically the first time the app starts. To start clean, delete the `data/` folder (or the `tuma-data` volume).

## ⚙️ Configuration

Copy [`.env.example`](.env.example) and set what you need. All variables are optional.

| Variable | Default | What it does |
|---|---|---|
| `PORT` | `8080` | Port to listen on (PrimeCloud sets this) |
| `DATA_DIR` | `./data` (`/data` in Docker) | Folder for the database file. Mount a persistent disk here |
| `PUBLIC_URL` | request host | Base URL for shared links and the M-Pesa callback |
| `DEMO_SEED` | `true` | Creates the 3 demo wallets and shows **Try the demo**. Set `false` in production |
| `MOMO_MODE` | `sandbox` | `sandbox` simulates mobile money. `live` uses real Daraja for M-Pesa top ups |
| `MPESA_ENV` | `sandbox` | `sandbox` or `production` Daraja endpoint |
| `MPESA_CONSUMER_KEY` / `MPESA_CONSUMER_SECRET` | | Daraja app keys |
| `MPESA_SHORTCODE` / `MPESA_PASSKEY` | | Lipa Na M-Pesa Online shortcode and passkey |
| `FX_KES`, `FX_UGX`, … | built-in | Override a demo exchange rate (units per 1 USD) |

### Turning on real M-Pesa top ups

1. Create an app on the [Safaricom Daraja portal](https://developer.safaricom.co.ke/) with **Lipa Na M-Pesa Online**.
2. Set `MOMO_MODE=live`, the four `MPESA_*` keys and `PUBLIC_URL` in PrimeCloud's Environment tab.
3. Redeploy. Kenyan users topping up with M-Pesa now get a real STK push, and Safaricom confirms it at `POST /api/momo/mpesa/callback`.

Payouts (M-Pesa B2C) and Airtel Money stay simulated until partner keys are added. They plug into [`server/providers/mobileMoney.js`](server/providers/mobileMoney.js).

## 🧱 How it works

```mermaid
flowchart LR
  U[📱 Web app<br/>public/] -->|JSON API| S[Express server<br/>server/index.js]
  S --> DB[(Wallet DB<br/>DATA_DIR on PrimeCloud disk)]
  S --> FX[FX rates<br/>server/fx.js]
  S --> MM[Mobile money adapter<br/>server/providers/mobileMoney.js]
  MM -->|STK push| MP[M-Pesa Daraja]
  MM -.sandbox.-> SIM[Simulated M-Pesa / Airtel]
  MP -->|callback| S
  subgraph PrimeCloud
    S
    DB
  end
```

**Money model.** Every balance is stored as an integer number of micro-dollars (1 USD = 1,000,000 units), the way MiniPay holds dollar stablecoins. Users type and see amounts in their own currency, and conversion happens at the edge. Every movement writes a ledger entry for each side, so the activity feed always adds up to the balance.

**Cash links.** Creating a link moves the money out of your balance into the link. The link's secret is 18 random bytes. Only its SHA-256 hash is stored, so even someone who reads the database cannot claim a link. Claiming is checked and marked in one step, so a link can only be claimed once. Unclaimed links refund automatically when they expire.

### Project structure

```
teams/tuma/
├── Dockerfile               # PrimeCloud build
├── package.json
├── .env.example
├── server/
│   ├── index.js             # API, auth, ledger, links, requests, static web app
│   ├── db.js                # JSON file store with atomic writes
│   ├── fx.js                # currencies, countries, conversion
│   ├── seed.js              # demo wallets
│   └── providers/
│       └── mobileMoney.js   # M-Pesa Daraja STK push + sandbox simulator
├── public/
│   ├── index.html
│   ├── styles.css
│   ├── app.js               # single-page app, no build step
│   └── assets/              # logo and illustrations (SVG)
└── docs/screenshots/
```

## 📡 API

All endpoints return JSON. Send `Authorization: Bearer <token>` where marked 🔒.

| Method | Path | What it does |
|---|---|---|
| `GET` | `/healthz` | Health check for PrimeCloud |
| `GET` | `/api/config` | Currencies, countries, providers, mode |
| `POST` | `/api/auth/signup` | `{ name, phone, country, pin }` → token, wallet |
| `POST` | `/api/auth/login` | `{ phone, country, pin }` → token |
| `GET` 🔒 | `/api/me` | Profile, address, @tag, balance, pay link |
| `GET` | `/api/lookup?q=` | Find a wallet by @tag, phone or `0x` address |
| `POST` 🔒 | `/api/send` | `{ to, amount, currency, note }` |
| `GET` 🔒 | `/api/activity` | Ledger entries |
| `POST` 🔒 | `/api/requests` | `{ amount, currency, note, from? }` → pay link |
| `GET` | `/api/requests/:id` | Public request details |
| `POST` 🔒 | `/api/requests/:id/pay` · `/decline` | Pay or decline a request |
| `POST` 🔒 | `/api/links` | `{ amount, currency, note, expiresInHours }` → cash link URL |
| `GET` | `/api/links/:token` | Public link details |
| `POST` 🔒 | `/api/links/:token/claim` | Claim into your wallet |
| `POST` | `/api/links/:token/claim-momo` | `{ provider, phone, country }`, claim to mobile money with no account |
| `POST` 🔒 | `/api/links/:token/cancel` | Cancel and refund |
| `POST` 🔒 | `/api/momo/deposit` · `/withdraw` | `{ provider, phone, amount }` |
| `GET` | `/api/momo/:id` | Deposit or withdrawal status |
| `POST` | `/api/momo/mpesa/callback` | Safaricom Daraja STK callback |
| `GET` | `/api/qr?data=` | QR code as SVG |

Quick test with curl:

```bash
TOKEN=$(curl -s localhost:8080/api/auth/login -H 'content-type: application/json' \
  -d '{"phone":"0712345678","country":"KE","pin":"1234"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')

curl -s localhost:8080/api/send -H "authorization: Bearer $TOKEN" -H 'content-type: application/json' \
  -d '{"to":"@daniel","amount":500,"currency":"KES","note":"lunch"}'
```

## ⚠️ Honest limits

This is a hackathon prototype. **It does not move real money** unless you configure live Daraja keys, and even then only M-Pesa top ups are live.

- Exchange rates are fixed demo values (override with `FX_*`). A real version would pull live rates.
- The JSON database suits a demo running on one instance. Production would use Postgres (PrimeCloud can bind one with `DATABASE_URL`).
- The `0x` addresses are unique Tuma wallet IDs in the same format as Celo/EVM addresses. They are not yet on-chain.
- A licensed payments partner and KYC are required before handling real funds.

## 🗺 Roadmap

- Settle balances on-chain as cUSD/USDC on Celo, so `0x` addresses work with MiniPay and other wallets
- Live M-Pesa B2C payouts and the Airtel Money API
- Postgres through PrimeCloud's managed database binding
- SMS/USSD claim for cash links on feature phones
- Swahili translation

## 👥 Team

| Name | Role |
|---|---|
| *Your name* | *Product, design and frontend* |
| *Teammate* | *Backend and PrimeCloud deploy* |
| *Teammate* | *Payments and testing* |

## 📄 License

MIT. Copyright 2026 Salamander Tech Hub. Built in the open for **Wajenzi Hack 2.0**: *Build. Burn. Evolve.*
