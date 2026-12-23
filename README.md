# B2B & E-Commerce Intelligence MCP Suite (Apify + Claude + Cursor + n8n)

Production-ready **Model Context Protocol (MCP) server** and **n8n automation templates** wrapping 4 high-speed B2B & E-Commerce Intelligence Actors on Apify — built for **Claude Desktop, Cursor, Antigravity, Windsurf, Glama**, and **`n8n` / `Make` / `Clay`**.

> **Pure HTTP + Official Public APIs:** Ultra-fast `<4–9s` synchronous MCP responses, **~0.05 USD** platform compute footprint (included free with Pay-Per-Event pricing), zero-cost **DNS MX mail-server verification** (`Google Workspace`, `Microsoft 365`, `ProtonMail`, `Zoho`), and **fair billing** (unreachable domains and filtered-out rows are never charged).

---

## Included Tools (4 Production MCP Tools / Apify Actors)

| MCP Tool | What It Extracts | Ideal Buyers & Use Cases | Apify Store |
| :--- | :--- | :--- | :--- |
| **`yc_startup_leads`** | 6,400+ YC startups by batch/industry + founder LinkedIn URLs, MX-verified emails, open jobs with salaries, 40+ B2B tech stack signals | Agencies, dev shops, recruiters, B2B SaaS outbound, VC analysts | [Open on Apify](https://apify.com/rahim_valiyev/yc-startup-leads-enricher) |
| **`b2b_site_analyzer`** | Multi-page (`/contact`, `/about`, `/careers`, `/legal`) ranked emails, free DNS MX check, phones, socials, 40+ tech tools & live ATS job counts | Enriching Google Maps, Clay, CRM & directory domain lists | [Open on Apify](https://apify.com/rahim_valiyev/b2b-site-analyzer) |
| **`ats_career_jobs`** | Live postings, disclosed salary ranges, remote/hybrid status & optional company contacts from **Greenhouse, Ashby, Lever & SmartRecruiters** (**+372 live-verified** top AI/YC/tech boards) | Recruiting agencies, AI job-search agents, hiring-intent B2B sales | [Open on Apify](https://apify.com/rahim_valiyev/ats-career-jobs-enricher) |
| **`shopify_woocommerce_leads`** | Storefront platform, `.myshopify.com`, Shopify `/policies/contact-information` emails, DNS MX, TikTok/Instagram, 55+ apps (`Klaviyo`, `Judge.me`, `Gorgias`, `Meta/TikTok Pixel`), WooCommerce plugins, built-in niche discovery & live catalog pricing | Performance marketing agencies, Shopify/Woo app vendors, DTC sales | [Open on Apify](https://apify.com/rahim_valiyev/shopify-woocommerce-leads) |

---

## Quick MCP Setup (Claude Desktop / Cursor / Antigravity / Glama)

Get a free [Apify API Token](https://console.apify.com/settings/integrations?createApiToken=true&for=MCP) (includes **$5.00/month free credit** = ~1,280–3,330 enriched leads).

### Option A: Standalone MCP Server (`npx` / Stdio — Recommended)

```json
{
  "mcpServers": {
    "apify-b2b-suite": {
      "command": "npx",
      "args": ["-y", "github:RahimVa1iyev/apify-b2b-mcp-suite"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_API_TOKEN"
      }
    }
  }
}
```

### Option B: Via Official Apify MCP Server (`@apify/actors-mcp-server`)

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
* *"Find 10 Fall 2026 Y Combinator AI startups that are actively hiring and return their founder LinkedIn URLs, MX-verified emails, and tech stacks."*
* *"Find remote Senior AI or Software Engineer jobs with disclosed salary ranges across the 372 built-in top AI & YC boards."*
* *"Discover 10 Shopify beauty & skincare stores and show their email provider, TikTok handle, installed marketing apps, and average product price."*
* *"Analyze `apify.com`, `linear.app`, `posthog.com`, and `cal.com` — show primary email, DNS MX mail provider, B2B tech stack, and open job counts."*

---

## Ready-to-Import `n8n` Workflows (Zero Custom Nodes Required)

Import any workflow JSON from [`n8n-workflows/`](./n8n-workflows/) directly into **n8n Cloud** or self-hosted **n8n** (`Workflows -> Import from File`), paste your `APIFY_TOKEN` in the HTTP Request header (`Authorization: Bearer YOUR_TOKEN`), and click **Execute**:

1. [`1-yc-startups-to-google-sheets.json`](./n8n-workflows/1-yc-startups-to-google-sheets.json) — Weekly YC startup discovery + founder & email enrichment straight into Google Sheets.
2. [`2-b2b-domain-enrichment-pipeline.json`](./n8n-workflows/2-b2b-domain-enrichment-pipeline.json) — Enrich any list of domains with MX-verified emails, social links, 40+ B2B tech stack signals & open jobs.
3. [`3-ats-hiring-signals-to-slack-sheets.json`](./n8n-workflows/3-ats-hiring-signals-to-slack-sheets.json) — Daily monitor for newly opened roles with disclosed salaries across Greenhouse, Ashby, Lever & SmartRecruiters.
4. [`4-shopify-woocommerce-lead-qualifier.json`](./n8n-workflows/4-shopify-woocommerce-lead-qualifier.json) — Qualify DTC Shopify & WooCommerce stores by installed apps (`Klaviyo`, `Meta Pixel`, `TikTok Pixel`) and average product price.

---

## 1-Click Ready-to-Run Public Apify Tasks

* [YC 2026 AI & B2B Hiring Startups with Emails](https://apify.com/rahim_valiyev/yc-2026-ai-hiring-startups-with-emails)
* [YC Fintech & SaaS Founders LinkedIn Finder](https://apify.com/rahim_valiyev/yc-fintech-saas-founders-linkedin-finder)
* [B2B Website Email, DNS MX & Tech Stack Audit](https://apify.com/rahim_valiyev/b2b-website-email-mx-tech-stack-audit)
* [Agency Lead Qualifier (Verified Contacts Only)](https://apify.com/rahim_valiyev/agency-lead-qualifier-contacts-only)
* [Remote AI & Software Engineer Jobs with Salary](https://apify.com/rahim_valiyev/remote-ai-engineer-jobs-with-salaries)
* [Top 372 AI & YC Startups Active Hiring Signals](https://apify.com/rahim_valiyev/top-tech-yc-startups-hiring-signals)
* [Shopify Beauty & Skincare Store Leads & Emails](https://apify.com/rahim_valiyev/shopify-beauty-skincare-stores-leads)
* [DTC Stores Running Meta Pixel & Klaviyo Audit](https://apify.com/rahim_valiyev/shopify-meta-pixel-stores-app-qualifier)

---

## Author & Support
Built and actively maintained by **Rahim Valiyev** — [Apify Developer Profile](https://apify.com/rahim_valiyev).
For feature requests or custom B2B data pipelines, open an Issue on this repository or any Actor page on Apify Store.
