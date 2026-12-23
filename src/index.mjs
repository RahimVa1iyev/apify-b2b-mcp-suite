#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

const APIFY_API_BASE = 'https://api.apify.com/v2';
const MAX_MCP_RESPONSE_BYTES = 240_000;

const SERVER_INSTRUCTIONS = [
    'B2B & E-Commerce Lead Intelligence MCP Suite powered by 4 read-only Apify Actors.',
    'Tool selection guide:',
    '- Use `yc_startup_leads` when searching or filtering Y Combinator startups (6,400+ directory) by batch, industry, hiring status, or keyword.',
    '- Use `b2b_site_analyzer` when you already have general B2B company URLs or domains and want ranked emails, DNS MX verification, tech stack, and ATS open job counts (do NOT use for Shopify/WooCommerce store catalogs or YC directory discovery).',
    '- Use `ats_career_jobs` when extracting live job postings, salaries, remote status, or hiring signals from Greenhouse, Ashby, Lever, or SmartRecruiters boards (or the 372+ built-in AI/YC/tech boards).',
    '- Use `shopify_woocommerce_leads` when qualifying e-commerce/DTC store domains or discovering Shopify & WooCommerce stores by niche/keyword, installed apps/ad pixels, and live catalog pricing.',
    'Behavioral notes: All tools are strictly read-only, idempotent, and make live external HTTP/DNS requests (typically 2-10s). `tools/list` requires no credentials; `tools/call` requires `APIFY_TOKEN` and uses Pay-Per-Event billing (unreachable or filtered-out items are never charged). Responses are capped cleanly to stay within MCP client context limits.',
].join('\n');

function buildOutputSchema(itemDescription) {
    return {
        type: 'object',
        properties: {
            count: {
                type: 'integer',
                description: 'Number of records returned in `items`.',
            },
            totalFetched: {
                type: 'integer',
                description: 'Total matching records returned by the Apify run before any MCP payload cap.',
            },
            truncated: {
                type: 'boolean',
                description: 'True if `items` was capped to stay within safe MCP payload size limits.',
            },
            note: {
                type: 'string',
                description: 'Status note explaining results, truncation, or how to broaden filters on 0 matches.',
            },
            items: {
                type: 'array',
                items: { type: 'object' },
                description: itemDescription,
            },
        },
        required: ['count', 'totalFetched', 'truncated', 'note', 'items'],
    };
}

const TOOL_DEFINITIONS = [
    {
        name: 'yc_startup_leads',
        actorId: 'rahim_valiyev~yc-startup-leads-enricher',
        description:
            'Extract and live-enrich Y Combinator startups (6,400+ companies) by batch, industry, hiring status, team size, or keyword — returning founder names, personal LinkedIn URLs, MX-verified company emails, 40+ B2B tech stack signals, and open jobs with salary ranges. Use this tool specifically for Y Combinator startup discovery and founder research; do NOT use it for non-YC domains (use `b2b_site_analyzer`) or standalone job board searches (use `ats_career_jobs`). Read-only and idempotent; requires `APIFY_TOKEN` in env, completes in ~3-9s for default `maxItems=10`, and charges Pay-Per-Event only for matched outputs (skipped/filtered startups are free). Returns a structured JSON object with `count`, `truncated`, `note`, and `items[]`.',
        annotations: {
            title: 'YC Startup Leads & Founder Intelligence',
            readOnlyHint: true,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: true,
        },
        inputSchema: {
            type: 'object',
            additionalProperties: false,
            properties: {
                batches: {
                    type: 'array',
                    items: { type: 'string' },
                    default: ['Fall 2026', 'Summer 2026'],
                    description: "YC batch names, shorthand codes ('F26', 'S26', 'W26', 'SP26'), or 4-digit year ('2026'). Pass empty array [] to search all 6,400+ startups.",
                },
                industries: {
                    type: 'array',
                    items: { type: 'string' },
                    default: [],
                    description: "Match startups in any of these industries or tags (e.g., ['B2B', 'AI', 'Fintech', 'Healthcare', 'SaaS']).",
                },
                searchQuery: {
                    type: 'string',
                    default: '',
                    description: "Optional case-insensitive keyword or location filter (e.g., 'agent', 'security', 'San Francisco', 'London').",
                },
                companySlugsOrUrls: {
                    type: 'array',
                    items: { type: 'string' },
                    default: [],
                    description: "Specific YC slugs (e.g., ['stripe', 'linear']) or YC URLs. Overrides batch/industry filters when provided.",
                },
                status: {
                    type: 'string',
                    enum: ['Active', 'All', 'Acquired', 'Public', 'Inactive'],
                    default: 'Active',
                    description: 'Filter by current company operating status (default: Active).',
                },
                onlyHiring: {
                    type: 'boolean',
                    default: false,
                    description: 'When true, return only startups flagged as hiring or with active job postings.',
                },
                onlyWithEmails: {
                    type: 'boolean',
                    default: false,
                    description: 'When true, skip startups without a public website email (skipped startups are never billed).',
                },
                minTeamSize: {
                    type: 'integer',
                    minimum: 0,
                    default: 0,
                    description: 'Minimum employee count (0 = no lower limit).',
                },
                maxTeamSize: {
                    type: 'integer',
                    minimum: 0,
                    default: 0,
                    description: 'Maximum employee count (0 = no upper limit).',
                },
                enrichYcFoundersAndJobs: {
                    type: 'boolean',
                    default: true,
                    description: 'Fetch live YC profile for founder LinkedIns, titles, bios, and YC salary job postings (default: true).',
                },
                enrichWebsiteContactsAndTech: {
                    type: 'boolean',
                    default: true,
                    description: 'Crawl live startup website + DNS MX check + 40+ tech stack + external ATS boards (default: true).',
                },
                maxItems: {
                    type: 'integer',
                    minimum: 1,
                    maximum: 5000,
                    default: 10,
                    description: 'Maximum enriched startup leads to output (default: 10 for fast <10s MCP calls; max: 5000).',
                },
            },
        },
        outputSchema: buildOutputSchema('Enriched Y Combinator startup objects with founders, emails, mxValid, tech stack, and openJobs.'),
    },
    {
        name: 'b2b_site_analyzer',
        actorId: 'rahim_valiyev~b2b-site-analyzer',
        description:
            'Analyze any list of B2B company websites or bare domains to extract ranked business emails, live DNS MX verification (Google Workspace / Microsoft 365 / ProtonMail / Zoho), phone numbers, social links, 40+ B2B tech stack signals, contact/pricing page flags, and linked ATS open job counts. Use this tool for general B2B company URLs or CRM domain lists; do NOT use it for Shopify/WooCommerce app stacks and product pricing (use `shopify_woocommerce_leads`) or Y Combinator directory filtering (use `yc_startup_leads`). Read-only and idempotent; requires `APIFY_TOKEN` in env, completes in ~3-8s for 4-10 domains, deduplicates root domains automatically, and never bills unreachable domains. Returns a structured JSON object with `count`, `truncated`, `note`, and `items[]`.',
        annotations: {
            title: 'B2B Website Contact, MX & Tech Stack Analyzer',
            readOnlyHint: true,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: true,
        },
        inputSchema: {
            type: 'object',
            additionalProperties: false,
            properties: {
                urls: {
                    type: 'array',
                    items: { type: 'string' },
                    description: "List of company URLs or bare domains (e.g., ['apify.com', 'https://linear.app', 'posthog.com']). Automatically normalized and deduplicated by registrable root domain.",
                },
                maxSubpagesPerSite: {
                    type: 'integer',
                    minimum: 0,
                    maximum: 8,
                    default: 4,
                    description: 'Max high-signal internal pages (/contact, /about, /team, /careers, /legal) crawled per site (0-8, default: 4).',
                },
                verifyMxRecords: {
                    type: 'boolean',
                    default: true,
                    description: 'Perform zero-cost live DNS MX lookup on the root domain and classify mail provider (default: true).',
                },
                detectTechAndAts: {
                    type: 'boolean',
                    default: true,
                    description: 'Detect 40+ B2B software tools and query linked Greenhouse, Ashby, Lever, or SmartRecruiters boards for open job counts (default: true).',
                },
                onlyWithContacts: {
                    type: 'boolean',
                    default: false,
                    description: 'When true, omit websites without at least one extracted public email or phone number.',
                },
                deduplicateDomains: {
                    type: 'boolean',
                    default: true,
                    description: 'Automatically deduplicate root domains so no company is crawled or billed twice (default: true).',
                },
            },
        },
        outputSchema: buildOutputSchema('Normalized B2B website dossiers with primaryEmail, emails, mxValid, emailProvider, detectedTechStack, socials, and openJobsCount.'),
    },
    {
        name: 'ats_career_jobs',
        actorId: 'rahim_valiyev~ats-career-jobs-enricher',
        description:
            'Extract live first-party job postings, disclosed salary ranges, remote/hybrid status, seniority levels, and optional B2B company contacts directly from Greenhouse, Ashby, Lever, and SmartRecruiters career boards. Accepts company domains, ATS URLs, `provider:slug` pairs, bare slugs, or `includeBuiltInSeedBoards: true` to scan 372+ verified top AI, YC, and tech boards. Use this tool for job discovery, compensation research, and hiring-signal triggers; do NOT use it when you only need a website contact/tech audit (use `b2b_site_analyzer`). Read-only and idempotent; requires `APIFY_TOKEN` in env, completes in ~2-6s for default caps (`maxJobsPerCompany=5`, `maxTotalJobs=25`), and charges Pay-Per-Event only for jobs passing your filters. Returns a structured JSON object with `count`, `truncated`, `note`, and `items[]`.',
        annotations: {
            title: 'Direct ATS Jobs & Hiring Signals Extractor',
            readOnlyHint: true,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: true,
        },
        inputSchema: {
            type: 'object',
            additionalProperties: false,
            properties: {
                targets: {
                    type: 'array',
                    items: { type: 'string' },
                    description: "Company domains ('supabase.com'), direct ATS URLs, 'provider:slug' ('greenhouse:stripe'), or bare slugs ('anthropic', 'linear', 'palantir'). Omit or pass [] when using `includeBuiltInSeedBoards: true`.",
                },
                includeBuiltInSeedBoards: {
                    type: 'boolean',
                    default: false,
                    description: 'When true, scan all 372+ live-verified top AI, YC & tech career boards across Greenhouse, Ashby, Lever & SmartRecruiters.',
                },
                titleKeywords: {
                    type: 'array',
                    items: { type: 'string' },
                    default: [],
                    description: "Case-insensitive keywords that must match job title (e.g., ['Engineer', 'AI', 'Account Executive']).",
                },
                excludeTitleKeywords: {
                    type: 'array',
                    items: { type: 'string' },
                    default: [],
                    description: "Exclude jobs whose title contains any of these keywords (e.g., ['Intern', 'Legal']).",
                },
                keywords: {
                    type: 'array',
                    items: { type: 'string' },
                    default: [],
                    description: 'Optional keywords matched across full description, title, or department.',
                },
                departments: {
                    type: 'array',
                    items: { type: 'string' },
                    default: [],
                    description: "Filter by department or team name (e.g., ['Engineering', 'Sales', 'Research']).",
                },
                locations: {
                    type: 'array',
                    items: { type: 'string' },
                    default: [],
                    description: "Location substring filter (e.g., ['San Francisco', 'New York', 'London', 'Europe', 'Remote']).",
                },
                remoteOnly: {
                    type: 'boolean',
                    default: false,
                    description: 'When true, return only remote-eligible job postings.',
                },
                onlyWithSalary: {
                    type: 'boolean',
                    default: false,
                    description: 'When true, return only job postings disclosing a structured or parsed salary range.',
                },
                postedWithinDays: {
                    type: 'integer',
                    minimum: 0,
                    maximum: 365,
                    default: 0,
                    description: 'Only return jobs published within the last N days (0 = any time).',
                },
                maxJobsPerCompany: {
                    type: 'integer',
                    minimum: 1,
                    maximum: 1000,
                    default: 5,
                    description: 'Maximum matching jobs per company board, sorted newest first (default: 5).',
                },
                maxTotalJobs: {
                    type: 'integer',
                    minimum: 1,
                    maximum: 10000,
                    default: 25,
                    description: 'Hard cap on total jobs returned per run (default: 25 for fast MCP responses).',
                },
                enrichCompanyContacts: {
                    type: 'boolean',
                    default: false,
                    description: 'When true, crawl each hiring company website once to append verified emails, DNS MX, LinkedIn & tech stack.',
                },
                maxDescriptionLength: {
                    type: 'integer',
                    minimum: 200,
                    maximum: 20000,
                    default: 1200,
                    description: 'Trim plain-text job description length to keep LLM context clean (default: 1200).',
                },
            },
        },
        outputSchema: buildOutputSchema('Normalized ATS job postings with title, company, atsProvider, location, isRemote, salaryMin/Max/Summary, jobUrl, and optional company contacts.'),
    },
    {
        name: 'shopify_woocommerce_leads',
        actorId: 'rahim_valiyev~shopify-woocommerce-leads',
        description:
            'Qualify e-commerce store domains — or discover verified DTC stores by `niches` or `searchKeywords` — returning live Shopify & WooCommerce platform metadata, `/policies/contact-information` emails with DNS MX verification, phones, Instagram/TikTok socials, 55+ installed apps & ad pixels (Klaviyo, Judge.me, Gorgias, ReCharge, Meta/TikTok Pixel), WooCommerce plugins, and live catalog pricing. Use this tool for e-commerce / DTC store prospecting and reverse app lookup (`requiredApps` / `excludeApps`); do NOT use it for general SaaS/B2B websites (use `b2b_site_analyzer`). Read-only and idempotent; requires `APIFY_TOKEN` in env, completes in ~4-9s per batch with automatic Smart Proxy Fallback on 403/429, and never charges for unreachable or filtered-out stores. Returns a structured JSON object with `count`, `truncated`, `note`, and `items[]`.',
        annotations: {
            title: 'Shopify & WooCommerce Store Leads & App Stack',
            readOnlyHint: true,
            destructiveHint: false,
            idempotentHint: true,
            openWorldHint: true,
        },
        inputSchema: {
            type: 'object',
            additionalProperties: false,
            properties: {
                urls: {
                    type: 'array',
                    items: { type: 'string' },
                    description: "Store URLs or domains (e.g., ['allbirds.com', 'nalgene.com']). Omit or pass [] when discovering stores via `niches`, `searchKeywords`, or `includeSampleStores`.",
                },
                niches: {
                    type: 'array',
                    items: {
                        type: 'string',
                        enum: [
                            'beauty',
                            'coffee_drinks',
                            'food_snacks',
                            'apparel',
                            'footwear',
                            'home_kitchen',
                            'personal_care',
                            'fitness_wellness',
                            'pet',
                            'jewelry_accessories',
                            'outdoor_gear',
                            'tech_gadgets',
                        ],
                    },
                    default: [],
                    description: 'Discover verified live Shopify & WooCommerce stores from the built-in DTC catalog by niche.',
                },
                searchKeywords: {
                    type: 'array',
                    items: { type: 'string' },
                    default: [],
                    description: "Built-in DTC keyword discovery (e.g., ['skincare', 'coffee', 'cookware', 'pet', 'woocommerce']).",
                },
                includeSampleStores: {
                    type: 'boolean',
                    default: false,
                    description: 'When true, scan the full 70+ verified live Shopify & WooCommerce DTC catalog across 12 niches.',
                },
                platformFilter: {
                    type: 'string',
                    enum: ['shopify_or_woocommerce', 'shopify', 'woocommerce', 'any'],
                    default: 'shopify_or_woocommerce',
                    description: 'Filter leads by storefront platform before billing (default: shopify_or_woocommerce).',
                },
                shopifyPlusOnly: {
                    type: 'boolean',
                    default: false,
                    description: 'When true, return only stores exhibiting enterprise Shopify Plus indicators.',
                },
                onlyWithEmail: {
                    type: 'boolean',
                    default: false,
                    description: 'When true, skip stores where no valid merchant/support email was extracted.',
                },
                onlyWithPhone: {
                    type: 'boolean',
                    default: false,
                    description: 'When true, skip stores without an extracted phone number.',
                },
                requiredApps: {
                    type: 'array',
                    items: { type: 'string' },
                    default: [],
                    description: "Reverse app lookup: keep only stores using at least one listed app/pixel (e.g., ['Klaviyo', 'Meta Pixel', 'Gorgias']).",
                },
                excludeApps: {
                    type: 'array',
                    items: { type: 'string' },
                    default: [],
                    description: "Competitor displacement: skip stores already using any listed app (e.g., ['Klaviyo']).",
                },
                countries: {
                    type: 'array',
                    items: { type: 'string' },
                    default: [],
                    description: "Optional 2-letter ISO store country filter (e.g., ['US', 'GB', 'CA', 'AU', 'DE']).",
                },
                minAvgPrice: {
                    type: 'integer',
                    minimum: 0,
                    maximum: 100000,
                    default: 0,
                    description: 'Minimum sampled average product price (0 = no limit).',
                },
                maxAvgPrice: {
                    type: 'integer',
                    minimum: 0,
                    maximum: 100000,
                    default: 0,
                    description: 'Maximum sampled average product price (0 = no upper bound).',
                },
                extractCatalogPricing: {
                    type: 'boolean',
                    default: true,
                    description: 'Fetch lightweight catalog sample (/products.json or WooCommerce Store API) for min/avg/median/max pricing (default: true).',
                },
                verifyMxRecords: {
                    type: 'boolean',
                    default: true,
                    description: 'Verify root domain DNS MX records and classify mail provider (default: true).',
                },
                maxStores: {
                    type: 'integer',
                    minimum: 1,
                    maximum: 10000,
                    default: 25,
                    description: 'Maximum qualified store leads to output per run (default: 25 for fast MCP responses).',
                },
            },
        },
        outputSchema: buildOutputSchema('Qualified Shopify & WooCommerce store leads with platform, primaryEmail, mxValid, detectedApps, adPixels, socials, and catalog pricing stats.'),
    },
];

const TOOL_MAP = new Map(TOOL_DEFINITIONS.map((t) => [t.name, t]));

function packBoundedResponse(rawItems, toolName) {
    const items = Array.isArray(rawItems) ? rawItems : [];
    const totalFetched = items.length;

    if (totalFetched === 0) {
        return {
            count: 0,
            totalFetched: 0,
            truncated: false,
            note: `0 matching records returned by ${toolName}. Try broadening filters (batches, keywords, requiredApps, or platformFilter). No custom Pay-Per-Event charges apply to skipped records.`,
            items: [],
        };
    }

    const kept = [];
    let approxBytes = 256;
    let truncated = false;

    for (const item of items) {
        const itemBytes = Buffer.byteLength(JSON.stringify(item), 'utf8') + 2;
        if (kept.length > 0 && approxBytes + itemBytes > MAX_MCP_RESPONSE_BYTES) {
            truncated = true;
            break;
        }
        kept.push(item);
        approxBytes += itemBytes;
    }

    const note = truncated
        ? `Returned ${kept.length} of ${totalFetched} records (capped at ~${Math.round(MAX_MCP_RESPONSE_BYTES / 1024)}KB for safe MCP context). Lower maxItems/maxTotalJobs/maxStores or query Apify REST API for full bulk exports.`
        : `Returned ${kept.length} live-enriched record(s) from ${toolName}.`;

    return {
        count: kept.length,
        totalFetched,
        truncated,
        note,
        items: kept,
    };
}

const server = new Server(
    {
        name: 'apify-b2b-mcp-suite',
        version: '1.1.0',
    },
    {
        capabilities: {
            tools: {},
        },
        instructions: SERVER_INSTRUCTIONS,
    }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOL_DEFINITIONS.map(({ name, description, annotations, inputSchema, outputSchema }) => ({
        name,
        description,
        annotations,
        inputSchema,
        outputSchema,
    })),
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const toolName = request.params?.name;
    const tool = TOOL_MAP.get(toolName);
    if (!tool) {
        return {
            isError: true,
            content: [{ type: 'text', text: `Unknown tool: ${toolName}. Valid tools: ${TOOL_DEFINITIONS.map((t) => t.name).join(', ')}` }],
        };
    }

    const token = process.env.APIFY_TOKEN?.trim();
    if (!token) {
        return {
            isError: true,
            content: [
                {
                    type: 'text',
                    text: 'Missing APIFY_TOKEN environment variable. Create a free Apify API token ($5/mo free credit) at https://console.apify.com/settings/integrations?createApiToken=true&for=MCP and set APIFY_TOKEN in your MCP server configuration.',
                },
            ],
        };
    }

    const args = request.params?.arguments && typeof request.params.arguments === 'object' ? request.params.arguments : {};
    const endpoint = `${APIFY_API_BASE}/acts/${encodeURIComponent(tool.actorId)}/run-sync-get-dataset-items?timeout=120&memory=512`;

    try {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
                Accept: 'application/json',
            },
            body: JSON.stringify(args),
            signal: AbortSignal.timeout(130000),
        });

        const text = await res.text();
        if (!res.ok) {
            return {
                isError: true,
                content: [
                    {
                        type: 'text',
                        text: `Apify API error (HTTP ${res.status}) calling ${tool.actorId}: ${text.slice(0, 1000)}`,
                    },
                ],
            };
        }

        let parsed;
        try {
            parsed = JSON.parse(text);
        } catch {
            return {
                isError: true,
                content: [{ type: 'text', text: `Unexpected non-JSON response from ${tool.actorId}: ${text.slice(0, 500)}` }],
            };
        }

        const structured = packBoundedResponse(parsed, toolName);
        return {
            structuredContent: structured,
            content: [
                {
                    type: 'text',
                    text: JSON.stringify(structured),
                },
            ],
        };
    } catch (err) {
        return {
            isError: true,
            content: [
                {
                    type: 'text',
                    text: `Failed calling ${tool.actorId}: ${err?.message || String(err)}`,
                },
            ],
        };
    }
});

const transport = new StdioServerTransport();
await server.connect(transport);
