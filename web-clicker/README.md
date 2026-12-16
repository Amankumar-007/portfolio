# web-clicker

Multi-engine (**Playwright** + **Puppeteer**) browser automation and geo-testing runner with **US & India proxy rotation** (supporting up to 10,000+ distinct session IPs), bounded concurrency, and programmable workflows.

Designed for **authorized E2E testing, geo-verification, and synthetic monitoring** — stops cleanly on CAPTCHA/anti-bot gates instead of bypassing them.

## Features

- **Dual Browser Engines**: Run on `playwright` (`chromium`, `firefox`, `webkit`), `puppeteer`, or `mixed` (alternating across both).
- **10k+ US & India Proxy Sessions**:
  - **Gateway mode (`proxy.mode = "gateway"`)**: Generates up to 10,000+ unique `US` / `IN` session credentials (`{country}`, `{countryLower}`, `{session}`, `{index}`) for rotating residential/datacenter proxy gateways.
  - **List mode (`proxy.mode = "list"`)**: Loads `.txt` or `.json` proxy lists tagged with `#US` / `#IN`, tracks failures, and quarantines dead proxies automatically.
  - **Direct mode (`proxy.mode = "direct"`)**: Runs locally without a proxy for fast development and local tests.
- **Geo-Aligned Browser Contexts**: Automatically configures US (`en-US`, US timezones) and India (`en-IN`, `Asia/Kolkata`) locale, `Accept-Language`, and viewport per session.
- **Programmable Browser Control**:
  - **Declarative JSON workflows** (`workflows/*.json`): `goto`, `waitForSelector`, `wait`, `click`, `fill`, `type`, `press`, `select`, `hover`, `scroll`, `extract`, `assertText`, `assertUrl`, `screenshot`, `evaluate`.
  - **Custom JS task modules** (`tasks/*.js`): Full access to both the unified cross-engine `page` and native `rawPage` (Playwright/Puppeteer).
- **Bounded Concurrency & Reports**: Uses `p-queue` to cycle up to 10,000 sessions through a configurable number of parallel contexts/browsers and saves JSON summary metrics in `reports/`.

## Setup

```bash
cd web-clicker
npm install
cp .env.example .env
cp config.example.json config.json
```

Configure `.env` with your rotating proxy gateway credentials (for US/India 10k IP rotation):

```env
PROXY_GATEWAY_HOST=gate.your-provider.com
PROXY_GATEWAY_PORT=7777
PROXY_GATEWAY_PROTOCOL=http
PROXY_GATEWAY_USERNAME=user-YOUR_USER-country-{countryLower}-session-{session}
PROXY_GATEWAY_PASSWORD=YOUR_PASSWORD
```

## Usage

```bash
# Preview a 10,000-session US + India plan without launching browsers
node src/cli.js --dry-run --proxy-mode gateway --sessions 10000 --countries US,IN

# Verify sample proxy connectivity
node src/cli.js --check-proxies --proxy-mode gateway --sessions 10 --countries US,IN

# Run a declarative JSON workflow across Playwright & Puppeteer
node src/cli.js --engine mixed --concurrency 6 --sessions 100 --countries US,IN --workflow ./workflows/example-check.json --url https://example.com

# Run a custom JS task module
node src/cli.js --engine playwright --concurrency 8 --sessions 10000 --countries US,IN --task ./tasks/example-task.js --url https://example.com

# Run automated unit & end-to-end tests
npm test

# Launch the standalone React dashboard (serves UI + API at http://127.0.0.1:4310)
npm run dashboard
```

### Standalone Dashboard Development

```bash
# Terminal 1: start the local dashboard API server (port 4310)
npm run dashboard

# Terminal 2: start the Vite React dev server with HMR (port 5173 -> proxies /api to 4310)
npm --prefix dashboard run dev

# Rebuild the production React bundle into dashboard/dist
npm run dashboard:build
```
