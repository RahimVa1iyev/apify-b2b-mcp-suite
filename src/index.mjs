#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

const APIFY_API_BASE = 'https://api.apify.com/v2';

const TOOL_DEFINITIONS = [
    {
        name: 'yc_startup_leads',
        actorId: 'rahim_valiyev~yc-startup-leads-enricher',
        description:
            'Extract Y Combinator startups (6,400+ companies) by batch, industry, hiring status, or keyword — enriched live with founder names, personal LinkedIn URLs, MX-verified company emails, 40+ B2B tech stack signals, and open jobs with salary ranges.',
        inputSchema: {
            type: 'object',
            properties: {
                batches: {
                    type: 'array',
                    items: { type: 'string' },
                    description: "YC batch names or codes (e.g., ['Fall 2026', 'S26', 'W26', '2026']). Empty = all batches.",
                },
                industries: {
                    type: 'array',
                    items: { type: 'string' },
                    description: "Industries or tags (e.g., ['B2B', 'AI', 'Fintech', 'Healthcare', 'SaaS']).",
                },
                searchQuery: {
                    type: 'string',
                    description: "Optional keyword or location filter (e.g., 'agent', 'security', 'San Francisco').",
                },
                companySlugsOrUrls: {
                    type: 'array',
                    items: { type: 'string' },
                    description: "Specific YC slugs (e.g., ['stripe', 'linear']) or YC company URLs.",
                },
                status: {
                    type: 'string',
                    enum: ['Active', 'All', 'Acquired', 'Public', 'Inactive'],
                    description: 'Company operating status (default: Active).',
                },
                onlyHiring: { type: 'boolean', description: 'Return only actively hiring startups.' },
                onlyWithEmails: { type: 'boolean', description: 'Return only startups with extracted public emails.' },
                minTeamSize: { type: 'integer', description: 'Minimum team size (0 = no minimum).' },
                maxTeamSize: { type: 'integer', description: 'Maximum team size (0 = no maximum).' },
                enrichYcFoundersAndJobs: { type: 'boolean', description: 'Include founder LinkedIns and YC jobs (default: true).' },
                enrichWebsiteContactsAndTech: { type: 'boolean', description: 'Include website emails, DNS MX, tech stack & ATS (default: true).' },
                maxItems: { type: 'integer', description: 'Max startups to output (default: 10, max: 5000).' },
            },
        },
    },
    {
        name: 'b2b_site_analyzer',
        actorId: 'rahim_valiyev~b2b-site-analyzer',
        description:
            'Analyze any list of B2B company websites or bare domains to extract ranked business emails, free DNS MX verification (Google Workspace / Microsoft 365), phones, social profiles, 40+ B2B tech stack tools, contact/pricing page flags, and live ATS open job counts.',
        inputSchema: {
            type: 'object',
            properties: {
                urls: {
                    type: 'array',
                    items: { type: 'string' },
                    description: "List of company URLs or bare domains (e.g., ['apify.com', 'https://linear.app', 'posthog.com']).",
                },
                maxSubpagesPerSite: { type: 'integer', description: 'Max internal pages (/contact, /about, /careers, /legal) per site (0-8, default: 4).' },
                verifyMxRecords: { type: 'boolean', description: 'Verify domain DNS MX and email provider (default: true).' },
                detectTechAndAts: { type: 'boolean', description: 'Detect 40+ B2B tech tools and live ATS open job counts (default: true).' },
                onlyWithContacts: { type: 'boolean', description: 'Omit websites without extracted public emails or phones.' },
                deduplicateDomains: { type: 'boolean', description: 'Automatically deduplicate root domains (default: true).' },
            },
        },
    },
    {
        name: 'ats_career_jobs',
        actorId: 'rahim_valiyev~ats-career-jobs-enricher',
        description:
            'Extract live first-party job postings, structured salary ranges, remote/hybrid status, seniority, and optional B2B company contacts directly from Greenhouse, Ashby, Lever, and SmartRecruiters career boards — supports domains, ATS URLs, slugs, or 372+ built-in top AI/YC/tech boards.',
        inputSchema: {
            type: 'object',
            properties: {
                targets: {
                    type: 'array',
                    items: { type: 'string' },
                    description: "Company domains ('supabase.com'), ATS URLs, 'provider:slug', or bare slugs ('anthropic', 'linear', 'palantir'). Leave empty when using includeBuiltInSeedBoards.",
                },
                includeBuiltInSeedBoards: {
                    type: 'boolean',
                    description: 'Scan 372+ verified top AI, YC & tech career boards across Greenhouse, Ashby, Lever & SmartRecruiters.',
                },
                titleKeywords: { type: 'array', items: { type: 'string' }, description: "Match any keyword in job title (e.g., ['Engineer', 'AI', 'Sales'])." },
                excludeTitleKeywords: { type: 'array', items: { type: 'string' }, description: "Exclude job titles containing these keywords (e.g., ['Intern'])." },
                keywords: { type: 'array', items: { type: 'string' }, description: 'Match keywords across title, department, or job description.' },
                departments: { type: 'array', items: { type: 'string' }, description: "Department filter (e.g., ['Engineering', 'Sales'])." },
                locations: { type: 'array', items: { type: 'string' }, description: "Location filter (e.g., ['San Francisco', 'Europe', 'Remote'])." },
                remoteOnly: { type: 'boolean', description: 'Only return remote-eligible job postings.' },
                onlyWithSalary: { type: 'boolean', description: 'Only return job postings disclosing a salary/compensation range.' },
                postedWithinDays: { type: 'integer', description: 'Only return jobs posted within the last N days (0 = any time).' },
                maxJobsPerCompany: { type: 'integer', description: 'Max matching jobs per company board (default: 5, max: 1000).' },
                maxTotalJobs: { type: 'integer', description: 'Hard cap on total jobs returned (default: 25, max: 10000).' },
                enrichCompanyContacts: { type: 'boolean', description: 'Attach verified B2B emails, DNS MX, LinkedIn & tech stack for each hiring company.' },
                maxDescriptionLength: { type: 'integer', description: 'Trim plain-text job description length (default: 1200).' },
            },
        },
    },
    {
        name: 'shopify_woocommerce_leads',
        actorId: 'rahim_valiyev~shopify-woocommerce-leads',
        description:
            'Turn store domains — or built-in DTC niches and keywords — into live Shopify & WooCommerce leads: policy/contact emails with free DNS MX check, phones, TikTok/Instagram socials, 55+ installed apps & ad pixels (Klaviyo, Judge.me, Gorgias, Meta/TikTok Pixel), WooCommerce plugins, and live catalog pricing.',
        inputSchema: {
            type: 'object',
            properties: {
                urls: {
                    type: 'array',
                    items: { type: 'string' },
                    description: "Store URLs or domains (e.g., ['allbirds.com', 'nalgene.com']). Leave empty when using niches or searchKeywords.",
                },
                niches: {
                    type: 'array',
                    items: { type: 'string' },
                    description: "Built-in DTC niches: 'beauty', 'coffee_drinks', 'food_snacks', 'apparel', 'footwear', 'home_kitchen', 'personal_care', 'fitness_wellness', 'pet', 'jewelry_accessories', 'outdoor_gear', 'tech_gadgets'.",
                },
                searchKeywords: {
                    type: 'array',
                    items: { type: 'string' },
                    description: "Built-in DTC keyword discovery (e.g., ['skincare', 'coffee', 'cookware', 'pet']).",
                },
                includeSampleStores: { type: 'boolean', description: 'Scan full 65+ verified live Shopify & WooCommerce DTC catalog.' },
                platformFilter: {
                    type: 'string',
                    enum: ['shopify_or_woocommerce', 'shopify', 'woocommerce', 'any'],
                    description: 'Filter by detected storefront platform (default: shopify_or_woocommerce).',
                },
                shopifyPlusOnly: { type: 'boolean', description: 'Return only enterprise Shopify Plus stores.' },
                onlyWithEmail: { type: 'boolean', description: 'Skip stores without an extracted public email.' },
                onlyWithPhone: { type: 'boolean', description: 'Skip stores without an extracted phone number.' },
                requiredApps: { type: 'array', items: { type: 'string' }, description: "Only keep stores using at least one of these apps/pixels (e.g., ['Klaviyo', 'Meta Pixel'])." },
                excludeApps: { type: 'array', items: { type: 'string' }, description: "Skip stores already using these apps (e.g., ['Klaviyo'] for competitor displacement)." },
                countries: { type: 'array', items: { type: 'string' }, description: "2-letter ISO country codes (e.g., ['US', 'GB', 'CA'])." },
                minAvgPrice: { type: 'integer', description: 'Minimum average product price (0 = no limit).' },
                maxAvgPrice: { type: 'integer', description: 'Maximum average product price (0 = no limit).' },
                extractCatalogPricing: { type: 'boolean', description: 'Extract live catalog pricing metrics (default: true).' },
                verifyMxRecords: { type: 'boolean', description: 'Verify domain DNS MX and email provider (default: true).' },
                maxStores: { type: 'integer', description: 'Max store leads per run (default: 25, max: 10000).' },
            },
        },
    },
];

const TOOL_MAP = new Map(TOOL_DEFINITIONS.map((t) => [t.name, t]));

const server = new Server(
    {
        name: 'apify-b2b-mcp-suite',
        version: '1.0.0',
    },
    {
        capabilities: {
            tools: {},
        },
    }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOL_DEFINITIONS.map(({ name, description, inputSchema }) => ({
        name,
        description,
        inputSchema,
    })),
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const toolName = request.params?.name;
    const tool = TOOL_MAP.get(toolName);
    if (!tool) {
        return {
            isError: true,
            content: [{ type: 'text', text: `Unknown tool: ${toolName}` }],
        };
    }

    const token = process.env.APIFY_TOKEN?.trim();
    if (!token) {
        return {
            isError: true,
            content: [
                {
                    type: 'text',
                    text: 'Missing APIFY_TOKEN environment variable. Create a free Apify API token ($5/mo free credit) at https://console.apify.com/settings/integrations?createApiToken=true&for=MCP and set APIFY_TOKEN in your MCP server env.',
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

        return {
            content: [
                {
                    type: 'text',
                    text,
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
