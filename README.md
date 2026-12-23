# apify-b2b-mcp-suite — Model Context Protocol (MCP) Server

A standalone **Model Context Protocol (MCP) server** implemented in Node.js (ESM) using `@modelcontextprotocol/sdk` and `StdioServerTransport`. The server runs locally or inside Docker from this repository and exposes **4 B2B & E-Commerce lead intelligence tools** (`initialize`, `tools/list`, and `tools/call`).

* **`tools/list` works without credentials** (no API key required to inspect tool definitions and JSON schemas).
* **`tools/call`** executes the requested live data enrichment job against the Apify API using the caller's `APIFY_TOKEN` and returns structured JSON results.

---

## Architecture & Repository Layout

| Path | Role |
| :--- | :--- |
| [`src/index.mjs`](./src/index.mjs) | **MCP server implementation** (`@modelcontextprotocol/sdk`, `StdioServerTransport`, `ListToolsRequestSchema`, `CallToolRequestSchema`) |
| [`package.json`](./package.json) | Node.js manifest (`"main": "src/index.mjs"`, `"bin"`, `@modelcontextprotocol/sdk` dependency) |
| [`Dockerfile`](./Dockerfile) | Container build definition (`node:22-alpine`, entrypoint `node src/index.mjs`) |
| [`scripts/test-mcp-list.mjs`](./scripts/test-mcp-list.mjs) | Automated smoke test verifying tokenless JSON-RPC `initialize` + `tools/list` handshake |
| [`glama.json`](./glama.json) | Glama ownership & maintainer manifest |
| [`server.json`](./server.json) | Official MCP Registry manifest |
| [`LICENSE`](./LICENSE) | MIT License |

*(Optional extras in this repository: [`n8n-workflows/`](./n8n-workflows/) contains sample automation JSONs, and [`scripts/cloud-watchdog.mjs`](./scripts/cloud-watchdog.mjs) is an unrelated GitHub Actions uptime monitor.)*

---

## Implemented MCP Tools

| Tool Name | Purpose | Key Parameters |
| :--- | :--- | :--- |
| **`yc_startup_leads`** | Search 6,400+ Y Combinator startups and enrich them with founder LinkedIn URLs, DNS MX-verified emails, tech stack signals, and open jobs | `batches`, `industries`, `searchQuery`, `onlyHiring`, `onlyWithEmails`, `maxItems` |
| **`b2b_site_analyzer`** | Crawl company domains (`/contact`, `/about`, `/careers`, `/legal`) to extract ranked emails, DNS MX mail provider, phones, socials, 40+ tech tools & ATS job counts | `urls`, `maxSubpagesPerSite`, `verifyMxRecords`, `detectTechAndAts`, `onlyWithContacts` |
| **`ats_career_jobs`** | Extract live job postings, disclosed salary ranges, remote/hybrid status & optional company contacts from Greenhouse, Ashby, Lever & SmartRecruiters (+372 built-in boards) | `targets`, `includeBuiltInSeedBoards`, `titleKeywords`, `remoteOnly`, `onlyWithSalary`, `maxTotalJobs` |
| **`shopify_woocommerce_leads`** | Enrich store domains (or discover by niche/keyword) with platform info, policy emails, DNS MX check, 55+ apps & ad pixels, WooCommerce plugins & live catalog pricing | `urls`, `niches`, `searchKeywords`, `platformFilter`, `requiredApps`, `excludeApps`, `maxStores` |

---

## Running the MCP Server From Source

### Prerequisites
* Node.js `>= 20` (or Docker)
* An `APIFY_TOKEN` environment variable **only** when invoking `tools/call` (a free tier token is available at [console.apify.com](https://console.apify.com/settings/integrations?createApiToken=true&for=MCP))

### Local Node.js
```bash
git clone https://github.com/RahimVa1iyev/apify-b2b-mcp-suite.git
cd apify-b2b-mcp-suite
npm install

# Verify JSON-RPC handshake and tools/list (works without APIFY_TOKEN)
npm run test:list

# Start the Stdio MCP server
APIFY_TOKEN="YOUR_APIFY_TOKEN" npm start
```

### Docker
```bash
docker build -t apify-b2b-mcp-suite .
docker run -i --rm -e APIFY_TOKEN="YOUR_APIFY_TOKEN" apify-b2b-mcp-suite
```

---

## MCP Client Configuration

### Run from this repository (`npx` / Stdio)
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

### Run locally from cloned source
```json
{
  "mcpServers": {
    "apify-b2b-mcp-suite": {
      "command": "node",
      "args": ["/absolute/path/to/apify-b2b-mcp-suite/src/index.mjs"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

---

## Environment Variables

| Variable | Required | Description |
| :--- | :--- | :--- |
| `APIFY_TOKEN` | Only for `tools/call` | Apify API token used to authenticate live tool executions. Not required for `initialize` or `tools/list`. |

---

## Underlying Data Actors & Examples
Each MCP tool delegates live extraction to its corresponding production Apify Actor maintained by [Rahim Valiyev](https://apify.com/rahim_valiyev):
* `yc_startup_leads` → [`yc-startup-leads-enricher`](https://apify.com/rahim_valiyev/yc-startup-leads-enricher)
* `b2b_site_analyzer` → [`b2b-site-analyzer`](https://apify.com/rahim_valiyev/b2b-site-analyzer)
* `ats_career_jobs` → [`ats-career-jobs-enricher`](https://apify.com/rahim_valiyev/ats-career-jobs-enricher)
* `shopify_woocommerce_leads` → [`shopify-woocommerce-leads`](https://apify.com/rahim_valiyev/shopify-woocommerce-leads)

## License
Released under the [MIT License](./LICENSE).
