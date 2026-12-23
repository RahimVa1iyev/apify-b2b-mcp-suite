// 24/7 Cloud Watchdog executed by GitHub Actions (zero cost, runs even when MacBook is off)
const ACTORS = [
    { slug: 'yc-startup-leads-enricher', label: 'YC Startup Leads' },
    { slug: 'b2b-site-analyzer', label: 'B2B Site Analyzer' },
    { slug: 'ats-career-jobs-enricher', label: 'ATS Career Jobs' },
    { slug: 'shopify-woocommerce-leads', label: 'Shopify/Woo Leads' },
];

const UPSTREAMS = [
    { name: 'YC OSS JSON', url: 'https://yc-oss.github.io/api/companies/all.json', method: 'HEAD' },
    { name: 'Greenhouse API', url: 'https://boards-api.greenhouse.io/v1/boards/anthropic/jobs' },
    { name: 'Ashby API', url: 'https://api.ashbyhq.com/posting-api/job-board/linear?includeCompensation=true' },
    { name: 'Lever API', url: 'https://api.lever.co/v0/postings/palantir?mode=json&limit=1' },
    { name: 'SmartRecruiters API', url: 'https://api.smartrecruiters.com/v1/companies/BoschGroup/postings?limit=1' },
    { name: 'Shopify Catalog', url: 'https://allbirds.com/products.json?limit=2' },
    { name: 'WooCommerce Store API', url: 'https://nalgene.com/wp-json/wc/store/v1/products?per_page=2' },
];

async function checkActor(a) {
    const res = await fetch(`https://api.apify.com/v2/acts/rahim_valiyev~${a.slug}`, {
        signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return { ...a, ok: false, error: `HTTP ${res.status}` };
    const { data } = await res.json();
    const s = data?.stats || {};
    const categories = Array.isArray(data?.categories) ? data.categories : [];
    const notice = data?.notice || 'NONE';
    const defaultRunMem = data?.defaultRunOptions?.memoryMbytes ?? 0;
    const driftIssues = [];
    if (categories.length === 0) driftIssues.push('empty categories');
    if (notice !== 'NONE') driftIssues.push(`notice=${notice}`);
    if (defaultRunMem > 2048) driftIssues.push(`defaultMem=${defaultRunMem}MB`);
    return {
        ...a,
        ok: true,
        isListed: Boolean(data?.isListed),
        categoriesCount: categories.length,
        notice,
        driftIssues,
        users30d: s.totalUsers30Days ?? 0,
        totalUsers: s.totalUsers ?? 0,
        totalRuns: s.totalRuns ?? 0,
    };
}

async function checkUpstream(u) {
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const res = await fetch(u.url, {
                method: u.method || 'GET',
                headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CloudWatchdog/1.0)' },
                signal: AbortSignal.timeout(15000),
            });
            if (res.ok) return { name: u.name, ok: true, status: res.status };
        } catch {
            // retry once
        }
    }
    return { name: u.name, ok: false, status: 0 };
}

const [actorRes, upstreamRes] = await Promise.all([
    Promise.all(ACTORS.map(checkActor)),
    Promise.all(UPSTREAMS.map(checkUpstream)),
]);

const failedUpstreams = upstreamRes.filter((u) => !u.ok);
const delistedActors = actorRes.filter((a) => !a.ok || !a.isListed);
const driftActors = actorRes.filter((a) => a.driftIssues && a.driftIssues.length > 0);

console.log('Actors:', JSON.stringify(actorRes, null, 2));
console.log('Upstreams:', JSON.stringify(upstreamRes, null, 2));

const botToken = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;
const forceNotify = process.env.FORCE_NOTIFY === 'true';

if (botToken && chatId && (failedUpstreams.length > 0 || delistedActors.length > 0 || driftActors.length > 0 || forceNotify)) {
    const header =
        failedUpstreams.length > 0 || delistedActors.length > 0 || driftActors.length > 0
            ? '🚨 <b>7/24 Bulud Gözətçisi — Xəbərdarlıq!</b>'
            : '☁️ <b>7/24 Bulud Gözətçisi — Hamısı Qaydasındadır</b>';

    const lines = [
        header,
        '',
        ...actorRes.map(
            (a) =>
                `${a.isListed && (!a.driftIssues || a.driftIssues.length === 0) ? '🟢' : '🔴'} <b>${a.label}</b> — İstifadəçi: ${a.totalUsers} (30g: ${a.users30d}) | Runs: ${a.totalRuns}${a.driftIssues?.length ? ` | ⚠️ ${a.driftIssues.join(', ')}` : ''}`
        ),
        '',
        `API Sağlamlığı: <b>${upstreamRes.length - failedUpstreams.length}/${upstreamRes.length} OK</b>`,
    ];

    if (failedUpstreams.length > 0) {
        lines.push('Problemli mənbələr: ' + failedUpstreams.map((f) => f.name).join(', '));
    }

    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            chat_id: chatId,
            parse_mode: 'HTML',
            text: lines.join('\n'),
        }),
    });
}
