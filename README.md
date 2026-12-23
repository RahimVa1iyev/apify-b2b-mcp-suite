<div align="center">

# apify-b2b-mcp-suite — B2B & E-Commerce MCP Server

**Give Claude Desktop, Cursor, and n8n real-time access to Y Combinator startups, MX-verified B2B emails, direct ATS job salaries, and Shopify/WooCommerce tech stacks — 100% pure HTTP, zero headless browsers.**

[![Glama MCP Server](https://glama.ai/mcp/servers/RahimVa1iyev/apify-b2b-mcp-suite/badges/score.svg)](https://glama.ai/mcp/servers/RahimVa1iyev/apify-b2b-mcp-suite)
[![TDQS Grade A](https://img.shields.io/badge/Glama%20TDQS-4.6%2F5%20(Grade%20A)-10b981?style=flat-square)](https://glama.ai/mcp/servers/RahimVa1iyev/apify-b2b-mcp-suite)
[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8?style=flat-square)](./LICENSE)
[![Apify Store](https://img.shields.io/badge/Apify%20Actors-4%20Live-f97316?style=flat-square)](https://apify.com/rahim_valiyev)
[![Interactive Playground](https://img.shields.io/badge/Live%20Playground-Try%20Samples-818cf8?style=flat-square)](https://rahimva1iyev.github.io/apify-b2b-mcp-suite/)

<br/>

<img src="./assets/mcp-demo-banner.svg" alt="Apify B2B MCP Suite Animated Live Demo" width="100%" />

**[🚀 Try Interactive Playground](https://rahimva1iyev.github.io/apify-b2b-mcp-suite/)** &nbsp;·&nbsp; **[📂 Browse Real Sample CSVs](./samples/)** &nbsp;·&nbsp; **[⚡ 4 Free n8n Workflows](./n8n-workflows/)** &nbsp;·&nbsp; **[⭐ Glama Directory](https://glama.ai/mcp/servers/RahimVa1iyev/apify-b2b-mcp-suite)**

</div>

---

A standalone **Model Context Protocol (MCP) server** implemented in Node.js (ESM) using `@modelcontextprotocol/sdk` and `StdioServerTransport`. The server runs locally or inside Docker from this repository and exposes **4 production B2B & E-Commerce lead intelligence tools** (`initialize`, `tools/list`, and `tools/call`).

* **`tools/list` works without credentials** (no API key required to inspect tool definitions and JSON schemas).
* **`tools/call`** executes live data enrichment against the Apify API using the caller's `APIFY_TOKEN` and returns structured JSON + `structuredContent` outputs.

<details>
<summary><b>🎬 Watch Full 12.5s Motion Demo (GIF Preview)</b></summary>
<br/>
<p align="center">
  <img src="./assets/mcp-motion-demo.gif" alt="Apify B2B MCP Suite Motion Walkthrough" width="860" />
</p>
<p align="center">
  <sub>Need the 1280×720 30fps MP4 for sharing? Download <a href="./assets/mcp-motion-demo.mp4"><code>assets/mcp-motion-demo.mp4</code></a>.</sub>
</p>
</details>

---

## Implemented MCP Tools

| Tool Name | Purpose | Avg Cost / 1k | Real Sample Data |
| :--- | :--- | :---: | :--- |
| **`yc_startup_leads`** | Search 6,400+ Y Combinator startups and enrich with founder LinkedIn URLs, DNS MX-verified emails, tech stack signals & open jobs | `$3.50` | [CSV](./samples/yc-startup-leads-enricher-sample.csv) · [JSON](./samples/yc-startup-leads-enricher-sample.json) |
| **`b2b_site_analyzer`** | Crawl company domains (`/contact`, `/about`, `/careers`, `/legal`) for ranked emails, DNS MX mail provider, phones, socials, 40+ tech tools & ATS job counts | `$1.50` | [CSV](./samples/b2b-site-analyzer-sample.csv) · [JSON](./samples/b2b-site-analyzer-sample.json) |
| **`ats_career_jobs`** | Extract live job postings, disclosed salary bands, remote/hybrid status & company contacts from Greenhouse, Ashby, Lever & SmartRecruiters (**372+ built-in boards**) | `$3.90` | [CSV](./samples/ats-career-jobs-enricher-sample.csv) · [JSON](./samples/ats-career-jobs-enricher-sample.json) |
| **`shopify_woocommerce_leads`** | Enrich store domains (or discover by niche/keyword) with platform info, policy emails, DNS MX check, 55+ apps & ad pixels, WooCommerce plugins & live SKU pricing | `$3.50` | [CSV](./samples/shopify-woocommerce-leads-sample.csv) · [JSON](./samples/shopify-woocommerce-leads-sample.json) |

---

## Quick Start (60 Seconds)

### Option A — Run directly via `npx` (Claude Desktop / Cursor / Windsurf)
```json
{
  "mcpServers": {
    "apify-b2b-mcp-suite": {
      "command": "npx",
      "args": ["-y", "github:RahimVa1iyev/apify-b2b-mcp-suite"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

### Option B — Hosted Streamable HTTP (Zero Local Install)
```json
{
  "mcpServers": {
    "apify-b2b-suite": {
      "url": "https://mcp.apify.com/?actors=rahim_valiyev/yc-startup-leads-enricher,rahim_valiyev/b2b-site-analyzer,rahim_valiyev/ats-career-jobs-enricher,rahim_valiyev/shopify-woocommerce-leads",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

### Option C — Run Locally From Source or Docker
```bash
git clone https://github.com/RahimVa1iyev/apify-b2b-mcp-suite.git
cd apify-b2b-mcp-suite
npm install

# Verify tokenless JSON-RPC handshake and tools/list
npm run test:list

# Start Stdio MCP server
APIFY_TOKEN="YOUR_APIFY_TOKEN" npm start
```

```bash
# Or via Docker
docker build -t apify-b2b-mcp-suite .
docker run -i --rm -e APIFY_TOKEN="YOUR_APIFY_TOKEN" apify-b2b-mcp-suite
```

---

## Ready-to-Import n8n Automation Templates (`n8n-workflows/`)

All 4 templates use standard built-in n8n HTTP Request nodes (**zero custom community nodes required**) with deduplication, MX quality routing, Google Sheets sync, and Slack/Gmail outreach:

1. [`1-yc-startups-to-google-sheets.json`](./n8n-workflows/1-yc-startups-to-google-sheets.json) — Weekly YC AI Startup Discovery → MX Verify → Google Sheets + Slack Digest
2. [`2-b2b-domain-enrichment-crm.json`](./n8n-workflows/2-b2b-domain-enrichment-crm.json) — Webhook / Sheet B2B Domain Audit → Tech Stack + MX Routing → CRM
3. [`3-ats-hiring-signal-slack-alert.json`](./n8n-workflows/3-ats-hiring-signal-slack-alert.json) — Direct Greenhouse/Ashby/Lever Job & Salary Monitor → Buying Signal Alerts
4. [`4-shopify-dtc-agency-lead-pipeline.json`](./n8n-workflows/4-shopify-dtc-agency-lead-pipeline.json) — Shopify & WooCommerce Store App/Pixel Qualifier → Agency Outreach Drafts

---

## Architecture & Repository Layout

| Path | Role |
| :--- | :--- |
| [`src/index.mjs`](./src/index.mjs) | **MCP server implementation** (`@modelcontextprotocol/sdk`, `StdioServerTransport`, `outputSchema`, `annotations`, `structuredContent`) |
| [`docs/index.html`](./docs/index.html) | **Interactive Web Playground** (GitHub Pages — test real samples, filter records, export CSV, copy configs) |
| [`samples/`](./samples/) | **Real Sample Datasets** (live CSV & JSON outputs from all 4 Apify Actors) |
| [`n8n-workflows/`](./n8n-workflows/) | **4 Production n8n Workflow JSONs** (14–17 nodes each, ready to import) |
| [`assets/`](./assets/) | Animated SVG hero banner, 1280×720 MP4 motion trailer & GIF preview |
| [`media-studio/`](./media-studio/) | Zero-cost Motion-as-Code HTML/CSS animation engine (`npm run render:media`) |
| [`Dockerfile`](./Dockerfile) | Lightweight container build (`node:22-alpine`, entrypoint `node src/index.mjs`) |
| [`glama.json`](./glama.json) / [`server.json`](./server.json) | Glama ownership & official MCP Registry manifests |
| [`scripts/test-mcp-list.mjs`](./scripts/test-mcp-list.mjs) | Automated smoke test verifying tokenless `initialize` + `tools/list` |

---

## Environment Variables

| Variable | Required | Description |
| :--- | :--- | :--- |
| `APIFY_TOKEN` | Only for `tools/call` | Apify API token used to authenticate live tool executions. Get a free-tier token at [console.apify.com](https://console.apify.com/settings/integrations?createApiToken=true&for=MCP). Not required for `initialize` or `tools/list`. |

---

## Underlying Production Apify Actors
Each MCP tool delegates live extraction to its corresponding production Apify Actor maintained by [Rahim Valiyev](https://apify.com/rahim_valiyev):
* `yc_startup_leads` → [`rahim_valiyev/yc-startup-leads-enricher`](https://apify.com/rahim_valiyev/yc-startup-leads-enricher)
* `b2b_site_analyzer` → [`rahim_valiyev/b2b-site-analyzer`](https://apify.com/rahim_valiyev/b2b-site-analyzer)
* `ats_career_jobs` → [`rahim_valiyev/ats-career-jobs-enricher`](https://apify.com/rahim_valiyev/ats-career-jobs-enricher)
* `shopify_woocommerce_leads` → [`rahim_valiyev/shopify-woocommerce-leads`](https://apify.com/rahim_valiyev/shopify-woocommerce-leads)

## License
Released under the [MIT License](./LICENSE).
