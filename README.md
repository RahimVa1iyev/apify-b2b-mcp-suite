# B2B & E-Commerce Intelligence MCP Suite (Apify + Claude + Cursor + n8n)

Production-ready **B2B Lead Intelligence, Direct ATS Hiring Signals, and Shopify/WooCommerce Store Enrichment** tools built on Apify — ready to plug into **Claude Desktop, Cursor, Antigravity, Windsurf (`mcp.apify.com`)**, and **`n8n` / `Make` / `Clay`** in under 60 seconds.

> **Pure HTTP + Official Public APIs:** Ultra-fast execution (`~0.05 USD` platform footprint), **99%+ reliability**, zero-cost **DNS MX mail-server verification** (`Google Workspace`, `Microsoft 365`, `ProtonMail`, `Zoho`), and **fair Pay-Per-Event billing** (unreachable domains and filtered-out rows are never charged).

---

## Included Tools (4 Production Actors)

| Tool | What It Extracts | Ideal Buyers & Use Cases | Apify Store |
| :--- | :--- | :--- | :--- |
| **1. YC Startup Leads & Company Intelligence Enricher** | 6,400+ YC startups by batch/industry + founder LinkedIn URLs, MX-verified emails, open jobs with salaries, 40+ B2B tech stack signals | Agencies, dev shops, recruiters, B2B SaaS outbound, VC analysts | [Open on Apify](https://apify.com/rahim_valiyev/yc-startup-leads-enricher) |
| **2. B2B Website Contact, MX Email & Tech Stack Extractor** | Multi-page (`/contact`, `/about`, `/careers`, `/legal`) ranked emails, free DNS MX check, phones, socials, 40+ tech tools & live ATS job counts | Enriching Google Maps, Clay, CRM & directory domain lists | [Open on Apify](https://apify.com/rahim_valiyev/b2b-site-analyzer) |
| **3. ATS Jobs & Hiring Signals Scraper** | Live postings, disclosed salary ranges, remote/hybrid status & optional company contacts from **Greenhouse, Ashby, Lever & SmartRecruiters** (+48 built-in top AI/tech boards) | Recruiting agencies, AI job-search agents, hiring-intent B2B sales | [Open on Apify](https://apify.com/rahim_valiyev/ats-career-jobs-enricher) |
| **4. Shopify & WooCommerce Store Leads Enricher** | Storefront platform, `.myshopify.com`, Shopify `/policies/contact-information` emails, DNS MX, TikTok/Instagram, 55+ apps (`Klaviyo`, `Judge.me`, `Gorgias`, `Meta/TikTok Pixel`), WooCommerce plugins & live catalog pricing | Performance marketing agencies, Shopify/Woo app vendors, DTC sales | [Open on Apify](https://apify.com/rahim_valiyev/shopify-woocommerce-leads) |

---

## 1-Minute MCP Setup (Claude Desktop / Cursor / Antigravity)

Add the following block to your MCP configuration (`claude_desktop_config.json`, `.cursor/mcp.json`, or `~/.gemini/config/mcp_config.json`) using your free [Apify API Token](https://console.apify.com/settings/integrations?createApiToken=true&for=MCP):

```json
{
  "mcpServers": {
    "apify-b2b-suite": {
      "command": "npx",
      "args": [
        "-y",
        "@apify/actors-mcp-server",
        "--tools",
        "rahim_valiyev/yc-startup-leads-enricher,rahim_valiyev/b2b-site-analyzer,rahim_valiyev/ats-career-jobs-enricher,rahim_valiyev/shopify-woocommerce-leads"
      ],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_API_TOKEN"
      }
    }
  }
}
```

### Example Prompts You Can Run Immediately
* *"Find 20 Fall 2026 Y Combinator AI startups that are actively hiring and return their founder LinkedIn URLs, MX-verified emails, and tech stacks."*
* *"Find remote Senior AI or Full-Stack Engineer jobs with disclosed salary ranges at OpenAI, Anthropic, Linear, and Palantir."*
* *"Analyze `allbirds.com`, `brooklinen.com`, `beardbrand.com`, and `nalgene.com` — show their email provider, TikTok handle, installed marketing apps, and average product price."*

---

## Ready-to-Import `n8n` Workflows (Zero Custom Nodes Required)

Import any workflow JSON from [`n8n-workflows/`](./n8n-workflows/) directly into **n8n Cloud** or self-hosted **n8n** (`Workflows -> Import from File`), paste your `APIFY_TOKEN` in the HTTP Request header (`Authorization: Bearer YOUR_TOKEN`), and hit **Execute**:

1. [`1-yc-startups-to-google-sheets.json`](./n8n-workflows/1-yc-startups-to-google-sheets.json) — Weekly YC startup discovery + founder & email enrichment straight into Google Sheets.
2. [`2-b2b-domain-enrichment-pipeline.json`](./n8n-workflows/2-b2b-domain-enrichment-pipeline.json) — Enrich any list of domains with MX-verified emails, social links, 40+ B2B tech stack signals & open jobs.
3. [`3-ats-hiring-signals-to-slack-sheets.json`](./n8n-workflows/3-ats-hiring-signals-to-slack-sheets.json) — Daily monitor for newly opened roles with disclosed salaries across Greenhouse, Ashby, Lever & SmartRecruiters.
4. [`4-shopify-woocommerce-lead-qualifier.json`](./n8n-workflows/4-shopify-woocommerce-lead-qualifier.json) — Qualify DTC Shopify & WooCommerce stores by installed apps (`Klaviyo`, `Meta Pixel`, `TikTok Pixel`) and average product price.

---

## Author & Support
Built and actively maintained by **Rahim Valiyev** — [Apify Developer Profile](https://apify.com/rahim_valiyev).
For feature requests or custom B2B data pipelines, open an Issue on any Actor page on Apify Store.
