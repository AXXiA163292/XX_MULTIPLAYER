import type { SiteConfig } from './lobby.ts'
import { SERVER_DESCRIPTION, SERVER_TITLE, TOURNAMENT_HOST_HANDLE } from './config.ts'
import { PP_SETTINGS } from './pp.ts'

export const DEFAULT_SITE_CONFIG: SiteConfig = {
    title: SERVER_TITLE,
    description: SERVER_DESCRIPTION,
}

export function normalizeSiteConfig(raw: unknown): SiteConfig {
    const obj = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
    const title = String(obj.title ?? '').trim().slice(0, 80) || DEFAULT_SITE_CONFIG.title
    const description = String(obj.description ?? '').trim().slice(0, 240) || DEFAULT_SITE_CONFIG.description
    return { title, description }
}

const CANONICAL_URL = 'https://xx.axxia163292.workers.dev'
const SITE_IMAGE_KEYS = ['server/XX!.png']

export async function handleSiteRoute(
    path: string,
    method: string,
    ctx: {
        base: string
        readConfig: () => Promise<SiteConfig>
        getImage: (keys: string[]) => Promise<R2ObjectBody | null>
    },
): Promise<Response | null> {
    if (method !== 'GET') return null

    if (path === '/site/icon.png' || path === '/site/social-card.png') {
        const object = await ctx.getImage(SITE_IMAGE_KEYS)
        if (!object) return new Response(null, { status: 404 })
        return new Response(object.body, {
            headers: {
                'Content-Type': object.httpMetadata?.contentType ?? 'image/png',
                'Cache-Control': 'public, max-age=3600',
            },
        })
    }

    if (
        path === '/' ||
        path === '/championship' ||
        path.startsWith('/championship/') ||
        path === '/pp' ||
        path === '/admin'
    ) {
        const [cfg, image] = await Promise.all([
            ctx.readConfig().catch(() => DEFAULT_SITE_CONFIG),
            ctx.getImage(SITE_IMAGE_KEYS).catch(() => null),
        ])
        const ogTitle = SERVER_TITLE
        const ogDesc = cfg.description || SERVER_DESCRIPTION
        const pageTitle = path === '/' ? cfg.title : `${cfg.title} · ${path.slice(1)}`

        return new Response(
            renderHtml({
                base: ctx.base,
                pageTitle,
                ogTitle,
                ogDescription: ogDesc,
                canonicalUrl: CANONICAL_URL,
                initialPath: path,
                hasIcon: Boolean(image),
            }),
            {
                headers: {
                    'Content-Type': 'text/html; charset=UTF-8',
                    'Cache-Control': 'no-cache',
                    'X-Content-Type-Options': 'nosniff',
                },
            },
        )
    }

    return null
}

function renderHtml(args: {
    base: string
    pageTitle: string
    ogTitle: string
    ogDescription: string
    canonicalUrl: string
    initialPath: string
    hasIcon: boolean
}): string {
    const base = args.base.replace(/\/+$/, '')
    const iconUrl = `${base}/site/icon.png`
    const bannerUrl = `${base}/sonolus/server/banner`
    const sonolusHost = base.replace(/^https?:\/\//, '')
    const sonolusUrl = `https://open.sonolus.com/${sonolusHost}/`

    const safeTitle = escapeHtml(args.pageTitle)
    const safeOgTitle = escapeHtml(args.ogTitle)
    const safeOgDesc = escapeHtml(args.ogDescription)
    const safeUrl = escapeHtml(args.canonicalUrl)
    const safeIconUrl = escapeHtml(iconUrl)
    const safeBannerUrl = escapeHtml(bannerUrl)
    const safeSonolusUrl = escapeHtml(sonolusUrl)
    const safeSiteBase = JSON.stringify(base)
    const safeInitialPath = JSON.stringify(args.initialPath)
    const safePpSettings = JSON.stringify(PP_SETTINGS)
    const safeHostHandle = JSON.stringify(TOURNAMENT_HOST_HANDLE)
    const favicon = args.hasIcon
        ? `<link rel="icon" type="image/png" href="${safeIconUrl}">`
        : ''

    return `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${safeTitle}</title>
<meta name="application-name" content="XX!">
<meta name="apple-mobile-web-app-title" content="XX!">
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#a34e79">
<link rel="canonical" href="${safeUrl}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${safeOgTitle}">
<meta property="og:title" content="${safeOgTitle}">
<meta property="og:description" content="${safeOgDesc}">
<meta property="og:url" content="${safeUrl}">
<meta property="og:image" content="${safeIconUrl}">
<meta property="og:image:secure_url" content="${safeIconUrl}">
<meta property="og:image:alt" content="XX! server icon">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${safeOgTitle}">
<meta name="twitter:description" content="${safeOgDesc}">
<meta name="twitter:url" content="${safeUrl}">
<meta name="twitter:image" content="${safeIconUrl}">
${favicon}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
:root{
color-scheme:light;
--bg:#f7f8fa;--surface:#fff;--surface2:#f0f2f5;--surface3:#e7eaf0;
--ink:#242832;--muted:#737b89;--line:#dfe3e9;
--accent:#a34e79;--accent-soft:#f5eaf0;--accent-light:#c878a1;
--pink:#a34e79;--discord:#5865f2;--sonolus:#343943;
--success:#238b5b;--danger:#c94c58;
--display:'Space Grotesk',sans-serif;--body:'DM Sans',sans-serif;
font-family:var(--body);color:var(--ink);background:var(--bg);
font-synthesis:none;text-rendering:optimizeLegibility
}
html[data-theme="dark"]{
color-scheme:dark;
--bg:#111318;--surface:#191c23;--surface2:#20242d;--surface3:#292e39;
--ink:#f1f2f5;--muted:#9299a8;--line:#303541;
--accent:#d9a5c1;--accent-soft:#382b35;--accent-light:#ebd0df;
--success:#55bd88;--danger:#e06d75
}
*{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:85px}
body{margin:0;min-height:100vh;background:var(--bg);padding-bottom:86px}
button,input,textarea,select{font:inherit}
button,a{-webkit-tap-highlight-color:transparent}
a{color:inherit;text-decoration:none}
button{color:inherit}
.shell{width:min(1120px,calc(100% - 44px));margin:0 auto}
.hidden{display:none!important}
.topbar{
position:sticky;top:0;z-index:1000;height:68px;padding:0 24px;
background:#a34e79;border-bottom:1px solid #a34e79;color:white;overflow:hidden
}
.topbar:after{
content:attr(data-user-watermark);position:absolute;left:0;right:0;top:0;bottom:0;
display:flex;align-items:center;font-family:var(--display);
font-size:66px;line-height:1;font-weight:800;letter-spacing:-0.01em;
color:#ffffff22;white-space:nowrap;pointer-events:none;overflow:hidden
}
.topbar-inner{
position:relative;z-index:1;width:100%;max-width:1120px;height:100%;
display:flex;align-items:center;justify-content:space-between;gap:18px;margin:auto
}
.brand{display:flex;align-items:center;gap:10px;min-width:0;font-family:var(--display);font-size:19px;font-weight:700;white-space:nowrap}
.brand-icon{width:38px;height:38px;flex:0 0 38px;object-fit:contain;border-radius:8px;background:#ffffff20}
.header-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.header-link,.header-login{
min-height:36px;display:inline-flex;align-items:center;justify-content:center;
padding:0 12px;border:0;border-radius:5px;font-size:11px;font-weight:800;cursor:pointer
}
.header-link.discord{background:#5865f2;color:white}
.header-link.sonolus{background:#343943;color:white}
.header-login{background:#ffffff24;color:white}
.hero{width:100%;margin:0;overflow:hidden;border-bottom:1px solid var(--line);background:var(--surface2)}
.hero-banner{width:100%;aspect-ratio:16/5;max-height:320px;overflow:hidden;background:var(--surface2)}
.hero-banner img{display:block;width:100%;height:100%;object-fit:cover;object-position:42% center}
main{min-height:65vh}
.page{padding:27px 0 55px}
.page-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:21px;flex-wrap:wrap}
.page-heading h1{margin:0;font-family:var(--display);font-size:26px;font-weight:700}
.page-heading p{margin:5px 0 0;color:var(--muted);font-size:12px}
.ranked-header-row{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%}
.season-inline-select{
appearance:none;-webkit-appearance:none;
min-height:34px;padding:0 28px 0 11px;border:1px solid var(--line);border-radius:6px;
background:var(--surface) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23737b89' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E") no-repeat right 9px center;
color:var(--ink);font-family:var(--body);font-size:12px;font-weight:600;cursor:pointer;margin-left:auto;flex-shrink:0
}
.season-inline-select:hover:not(:disabled){border-color:var(--accent)}
.season-inline-select:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.season-inline-select:disabled{opacity:.7;cursor:default}
.panel{padding:20px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}
.panel+.panel{margin-top:14px}
.panel-heading{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:16px;flex-wrap:wrap}
.panel-heading h2{margin:0;font-family:var(--display);font-size:16px}
.panel-heading p{margin:4px 0 0;color:var(--muted);font-size:11px}
.muted{color:var(--muted);font-size:11px}
.mono{font-family:var(--display);font-variant-numeric:tabular-nums}
.status{min-height:16px;color:var(--muted);font-size:11px}
.status.success{color:var(--success)}
.status.error{color:var(--danger)}
.filters{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:16px}
.filter{min-height:32px;padding:0 12px;border:1px solid var(--line);border-radius:5px;background:transparent;color:var(--muted);font-size:11px;font-weight:700;cursor:pointer}
.filter.active{border-color:var(--accent);background:var(--accent-soft);color:var(--accent)}
.post-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
.post-card{display:flex;flex-direction:column;min-width:0;min-height:185px;padding:18px;border:1px solid var(--line);border-radius:7px;background:var(--surface);cursor:pointer}
.post-card:hover{border-color:var(--accent);background:var(--surface2)}
.post-meta{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.category-label{color:var(--accent);font-size:10px;font-weight:800;letter-spacing:.7px;text-transform:uppercase}
.post-date{color:var(--muted);font-size:10px}
.post-title{margin:0 0 8px;font-family:var(--display);font-size:17px;line-height:1.4;overflow-wrap:anywhere}
.post-description{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;margin:0;color:var(--muted);font-size:12px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere}
.post-image{width:100%;max-height:220px;margin:0 0 13px;border-radius:5px;object-fit:cover;background:var(--surface2)}
.post-footer{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto;padding-top:15px}
.post-author{color:var(--muted);font-size:10px;font-weight:600}
.post-open{padding:0;border:0;background:transparent;color:var(--accent);font-size:11px;font-weight:800;cursor:pointer}
.post-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:11px}
.empty-state{grid-column:1/-1;padding:35px 20px;border:1px dashed var(--line);border-radius:7px;color:var(--muted);text-align:center;font-size:12px}
.empty-state strong{display:block;margin-bottom:5px;color:var(--ink);font-family:var(--display);font-size:14px}
.empty-state .button{margin-top:12px}
.button{min-height:35px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 12px;border:1px solid var(--line);border-radius:5px;background:var(--surface2);color:var(--ink);font-size:11px;font-weight:700;cursor:pointer}
.button:hover{background:var(--surface3)}
.button:disabled{opacity:.5;cursor:wait}
.button.primary{border-color:var(--accent);background:var(--accent);color:white}
.button.danger{border-color:#d58b91;background:#fae9ea;color:#9e303b}
.button.small{min-height:28px;padding:0 9px;font-size:10px}
.button.discord{border:0;background:#5865f2;color:white}
.button.sonolus{border:0;background:#343943;color:white}
.join-section{display:flex;align-items:center;justify-content:space-between;gap:18px;margin-top:22px;padding:19px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}
.join-section h2{margin:0;font-family:var(--display);font-size:15px}
.join-section p{margin:4px 0 0;color:var(--muted);font-size:11px}
.join-actions{display:flex;gap:8px;flex-wrap:wrap}
.rank-tabs{display:flex;gap:5px;margin-bottom:16px;padding:4px;border:1px solid var(--line);border-radius:7px;background:var(--surface);flex-wrap:wrap}
.rank-tab{flex:1;min-width:110px;min-height:35px;border:0;border-radius:5px;background:transparent;color:var(--muted);font-size:11px;font-weight:700;cursor:pointer}
.rank-tab.active{background:var(--surface3);color:var(--ink)}
.rank-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rank-controls input,.rank-controls select{min-height:28px;padding:0 8px;border:1px solid var(--line);border-radius:5px;background:var(--surface);color:var(--ink);font-size:10px;font-weight:700;cursor:pointer}
.table-wrap{width:100%;max-height:432px;overflow-x:auto;overflow-y:auto;overscroll-behavior:contain;border:1px solid var(--line);border-radius:6px}
.data-table{width:100%;border-collapse:collapse;white-space:nowrap}
.data-table th{position:sticky;top:0;z-index:2;height:36px;padding:0 11px;border-bottom:1px solid var(--line);background:var(--surface);color:var(--muted);text-align:left;font-size:9px;font-weight:800;text-transform:uppercase}
.data-table td{height:44px;padding:0 11px;border-bottom:1px solid var(--line);font-size:11px;vertical-align:middle}
.data-table tbody tr:last-child td{border-bottom:0}
.data-table tbody tr:hover{background:var(--surface2)}
.data-table tbody tr.is-me{background:var(--accent-soft)}
.data-table tbody tr.is-me td:first-child{box-shadow:inset 3px 0 0 var(--accent)}
.data-table tbody tr.is-me:hover{background:var(--surface3)}
.rank-number{color:var(--muted);font-family:var(--display);font-weight:700}
.cell-scroll{display:block;max-width:190px;overflow-x:auto;overflow-y:hidden;white-space:nowrap;-webkit-overflow-scrolling:touch;scrollbar-width:none;-ms-overflow-style:none}
.cell-scroll::-webkit-scrollbar{display:none}
.player-name{font-weight:700}
.player-handle{margin-left:5px;color:var(--muted);font-size:9px}
.stat{font-variant-numeric:tabular-nums}
.pp-stat{color:var(--accent);font-family:var(--display);font-weight:800;font-variant-numeric:tabular-nums}
.player-summary{margin-bottom:15px}
.player-summary-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-bottom:14px}
.summary-stat{padding:12px;border:1px solid var(--line);border-radius:6px;background:var(--surface2)}
.summary-stat span{display:block;color:var(--muted);font-size:9px;font-weight:700;text-transform:uppercase}
.summary-stat strong{display:block;margin-top:5px;font-family:var(--display);font-size:19px}
.player-summary-name{margin:0 0 13px;font-family:var(--display);font-size:21px;font-weight:800;color:var(--accent)}
.performance-scroll{max-height:432px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;border:1px solid var(--line);border-radius:6px}
.performance-table{width:100%;table-layout:fixed}
.performance-table th:nth-child(1),.performance-table td:nth-child(1){width:64px}
.performance-table th:nth-child(2),.performance-table td:nth-child(2){width:68px}
.performance-table.has-user th:nth-child(3),.performance-table.has-user td:nth-child(3){width:140px}
.performance-table.has-user th:nth-child(4),.performance-table.has-user td:nth-child(4){width:calc(100% - 272px)}
.performance-table:not(.has-user) th:nth-child(3),.performance-table:not(.has-user) td:nth-child(3){width:calc(100% - 132px)}
.performance-table tbody tr.performance-row{cursor:pointer}
.performance-table tbody tr.performance-row td{height:44px;padding:0 11px;vertical-align:middle}
.performance-user-cell{overflow:hidden}
.performance-song{display:flex;align-items:center;gap:9px;width:100%;min-width:0;height:44px;overflow:hidden}
.performance-jacket{width:30px;height:30px;flex:0 0 30px;border:1px solid var(--line);border-radius:4px;object-fit:cover;background:var(--surface3)}
.performance-song-title-scroll{min-width:0;flex:1;overflow-x:auto;overflow-y:hidden;white-space:nowrap;-webkit-overflow-scrolling:touch;scrollbar-width:none;-ms-overflow-style:none}
.performance-song-title-scroll::-webkit-scrollbar{display:none}
.performance-song-title{display:inline-block;font-weight:700;line-height:1.2;padding-right:14px}
.constant-badge{
display:inline-flex;align-items:center;justify-content:center;
min-width:44px;padding:3px 7px;border:1.5px solid var(--line);border-radius:999px;
background:var(--surface2);color:var(--ink);
font-family:var(--display);font-size:11px;font-weight:800;font-variant-numeric:tabular-nums
}
.constant-badge.diff-easy{border-color:#56a98e;background:#56a98e1f}
.constant-badge.diff-normal{border-color:#c4a52f;background:#c4a52f1f}
.constant-badge.diff-hard{border-color:#e28b42;background:#e28b421f}
.constant-badge.diff-expert{border-color:#e45b68;background:#e45b681f}
.constant-badge.diff-master{border-color:#a487dc;background:#a487dc1f}
.constant-badge.diff-append{border-color:#dc82b5;background:#dc82b51f}
.diff-easy{color:#56a98e}
.diff-normal{color:#c4a52f}
.diff-hard{color:#e28b42}
.diff-expert{color:#e45b68}
.diff-master{color:#a487dc}
.diff-append{color:#dc82b5}
.performance-detail-row td{height:auto!important;padding:15px!important;background:var(--surface2);white-space:normal}
.performance-detail{display:flex;align-items:flex-start;gap:16px;white-space:normal}
.performance-detail-jacket{width:104px;height:104px;flex:0 0 104px;border:1px solid var(--line);border-radius:7px;object-fit:cover;background:var(--surface3)}
.performance-detail-main{min-width:0;flex:1}
.performance-detail-header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:6px}
.performance-detail-title{margin:0;font-family:var(--display);font-size:15px;font-weight:700;overflow-wrap:anywhere}
.performance-grade{font-family:var(--display);font-size:20px;font-weight:800;line-height:1;flex-shrink:0}
.grade-fail{color:#283b7a}
html[data-theme="dark"] .grade-fail{color:#5a78d6}
.grade-clear{color:#f2a6cc}
.grade-fc{color:#f598c8}
.grade-ap{
background:linear-gradient(135deg,#ff80c8 0%,#9d8cff 50%,#5ce6ff 100%);
-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:#9d8cff
}
.performance-detail-level{font-family:var(--display);font-size:22px;font-weight:800;line-height:1.2}
.performance-detail-meta{margin-top:4px;color:var(--muted);font-size:10px}
.performance-judgments{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin-top:14px}
.judgment-stat{padding:9px 5px;border:1px solid var(--line);border-radius:5px;background:var(--surface);text-align:center}
.judgment-stat span{display:block;color:var(--muted);font-size:9px;text-transform:uppercase;text-align:center}
.judgment-stat strong{display:block;margin-top:4px;font-family:var(--display);font-size:16px;color:var(--ink);text-align:center}
.judgment-stat.is-combo{border-color:var(--accent);background:var(--accent-soft)}
.judgment-stat.is-combo span{color:var(--accent)}
.judgment-stat.is-combo strong{color:var(--accent)}
.settings-grid{display:grid;grid-template-columns:1fr 1fr;gap:13px}
.field{min-width:0}
.field.full{grid-column:1/-1}
.field label{display:block;margin-bottom:6px;color:var(--ink);font-size:11px;font-weight:700}
.field input,.field textarea,.field select{width:100%;min-height:38px;padding:9px 10px;border:1px solid var(--line);border-radius:5px;background:var(--surface);color:var(--ink);font-size:12px}
.field textarea{min-height:90px;resize:vertical}
.form-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:14px}
.theme-select{max-width:190px}
.admin-panel{border-color:var(--accent)}
.admin-heading-status{display:flex;align-items:center;gap:7px;color:var(--success);font-size:10px;font-weight:800}
.admin-dot{width:7px;height:7px;border-radius:50%;background:var(--success)}
.admin-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.admin-stat{padding:13px;border:1px solid var(--line);border-radius:6px;background:var(--surface2)}
.admin-stat span{display:block;color:var(--muted);font-size:9px;font-weight:700;text-transform:uppercase}
.admin-stat strong{display:block;margin-top:5px;font-family:var(--display);font-size:21px}
.admin-subsection{margin-top:21px;padding-top:18px;border-top:1px solid var(--line)}
.admin-subsection h3{margin:0 0 12px;font-family:var(--display);font-size:14px}
.admin-post-form{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.admin-post-form .field.full{grid-column:1/-1}
.image-preview{display:none;width:100%;max-height:180px;margin-top:8px;border-radius:5px;object-fit:contain;background:var(--surface2)}
.admin-room-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;max-height:440px;overflow-y:auto}
.admin-room{padding:11px;border:1px solid var(--line);border-radius:5px;background:var(--surface2);font-size:11px}
.admin-room strong{display:block;margin-bottom:4px}
.admin-room span{color:var(--muted);font-size:10px;overflow-wrap:anywhere}
.registered-user-list{display:grid;gap:7px;max-height:440px;overflow-y:auto}
.registered-user-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px;border:1px solid var(--line);border-radius:5px;background:var(--surface2)}
.registered-user-details{min-width:0;display:grid;gap:3px}
.registered-user-details strong{font-size:11px;overflow-wrap:anywhere}
.registered-user-details span{color:var(--muted);font-size:10px;overflow-wrap:anywhere}
.registered-user-actions{display:flex;gap:6px;flex-shrink:0}
.subgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:11px}
.subcard{padding:13px;border:1px solid var(--line);border-radius:6px;background:var(--surface2)}
.badge{display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;background:var(--surface3);color:var(--ink)}
.badge.pink{background:var(--accent-soft);color:var(--accent)}
.badge.blue{background:#38bdf822;color:#38bdf8}
.chart-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px;border:1px solid var(--line);border-radius:6px;background:var(--surface2)}
.dialog{width:min(720px,calc(100% - 24px));max-height:85vh;padding:0;overflow:hidden;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:var(--ink);box-shadow:0 25px 90px #0005}
.dialog::backdrop{background:#10131acc;backdrop-filter:blur(3px)}
.dialog-inner{display:flex;flex-direction:column;max-height:85vh}
.dialog-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 18px;border-bottom:1px solid var(--line);background:var(--surface2)}
.dialog-category{color:var(--accent);font-size:10px;font-weight:800;text-transform:uppercase}
.dialog-close{width:31px;height:31px;border:0;border-radius:5px;background:var(--surface3);color:var(--ink);font-size:20px;cursor:pointer}
.dialog-content{padding:21px;overflow-y:auto}
.dialog-title{margin:0 0 9px;font-family:var(--display);font-size:23px}
.dialog-meta{display:flex;flex-wrap:wrap;gap:8px 13px;margin-bottom:17px;color:var(--muted);font-size:10px}
.dialog-description{margin:0;color:var(--ink);font-size:13px;line-height:1.8;white-space:pre-wrap;overflow-wrap:anywhere}
.dialog-image{display:none;width:100%;max-height:400px;margin:0 0 16px;border-radius:6px;object-fit:contain;background:var(--surface2);cursor:zoom-in}
.image-lightbox{width:min(96vw,1200px);max-height:94vh;padding:0;overflow:hidden;border:0;border-radius:10px;background:#0d0f14;color:white;box-shadow:0 25px 90px #000a}
.image-lightbox::backdrop{background:#090b10e6;backdrop-filter:blur(4px)}
.image-lightbox-wrap{position:relative;display:flex;align-items:center;justify-content:center;max-height:94vh;overflow:auto;padding:14px}
.image-lightbox img{display:block;max-width:100%;max-height:calc(94vh - 28px);object-fit:contain;border-radius:6px}
.image-lightbox-close{position:fixed;top:16px;right:16px;z-index:10;width:36px;height:36px;border:0;border-radius:50%;background:#ffffff28;color:white;font-size:22px;cursor:pointer}
.bottom-nav{
position:fixed;right:0;bottom:0;left:0;z-index:1100;display:grid;
grid-template-columns:repeat(4,1fr);gap:5px;
padding:8px max(12px,env(safe-area-inset-left)) calc(8px + env(safe-area-inset-bottom));
border-top:1px solid #a34e79;background:#a34e79;box-shadow:0 -5px 20px #0000000a
}
.bottom-tab{min-height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;border-radius:6px;background:transparent;color:#ffffffb8;font-size:10px;font-weight:700;cursor:pointer}
.bottom-tab .tab-icon{display:inline-flex;align-items:center;justify-content:center;font-size:17px;line-height:1}
.bottom-tab.active{background:#ffffff24;color:white}
@media(max-width:760px){
.shell{width:calc(100% - 30px)}.post-list{grid-template-columns:1fr}
.join-section{align-items:flex-start;flex-direction:column}
.admin-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:540px){
.shell{width:calc(100% - 22px)}.topbar{height:61px;padding:0 11px}
.brand{gap:7px;font-size:17px}.brand-icon{width:32px;height:32px;flex-basis:32px}
.header-actions{gap:5px}.header-link,.header-login{min-height:32px;padding:0 8px;font-size:10px}
.topbar:after{font-size:59px}
.hero-banner{aspect-ratio:16/7}
.page{padding-top:21px}.page-heading h1{font-size:23px}.season-inline-select{font-size:12px}.panel{padding:14px}
.settings-grid,.admin-post-form{grid-template-columns:1fr}
.field.full,.admin-post-form .field.full{grid-column:auto}
.admin-room-list{grid-template-columns:1fr}.dialog-content{padding:17px}
.dialog-title{font-size:20px}
.performance-table.has-user th:nth-child(3),.performance-table.has-user td:nth-child(3){width:105px}
.performance-table.has-user th:nth-child(4),.performance-table.has-user td:nth-child(4){width:calc(100% - 237px)}
.performance-detail{align-items:flex-start;gap:11px}
.performance-detail-jacket{width:88px;height:88px;flex-basis:88px}
.performance-detail-level{font-size:19px}
.performance-judgments{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
.judgment-stat{padding:7px 3px}.judgment-stat strong{font-size:13px}
}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*:before,*:after{transition:none!important}}
</style>
</head>
<body>
<header class="topbar" id="topbar" data-user-watermark="">
<div class="topbar-inner">
<a class="brand" href="/" data-nav-page="home" aria-label="XX! home"><img class="brand-icon" src="${safeIconUrl}" alt="" onerror="this.style.display='none'"><span>${safeOgTitle}</span></a>
<div class="header-actions" id="headerActions">
<button class="header-login" id="headerLogin" type="button">Log in</button>
<a class="header-link discord" id="discordNav" href="https://discord.gg/xxsrG9G6f" target="_blank" rel="noopener">Discord</a>
<a class="header-link sonolus" href="${safeSonolusUrl}" target="_blank" rel="noopener">Sonolus</a>
</div>
</div>
</header>
<section class="hero">
<div class="hero-banner"><img src="${safeBannerUrl}" alt="XX! banner" onerror="this.parentElement.parentElement.style.display='none'"></div>
</section>
<main class="shell">
<section class="page" id="homePage">
<div class="page-heading"><div><h1>Latest updates</h1><p id="postTotal">Community updates</p></div><button class="button primary hidden" id="createPostOpen" type="button">＋ Create post</button></div>
<div class="filters" id="postFilters">
<button class="filter active" type="button" data-filter="all">All</button>
<button class="filter" type="button" data-filter="announcements">Announcements</button>
<button class="filter" type="button" data-filter="posts">Posts</button>
<button class="filter" type="button" data-filter="results">Results</button>
</div>
<div class="post-list" id="postList"><div class="empty-state"><strong>Loading updates</strong></div></div>
<section class="panel" style="margin-top:16px">
<div class="panel-heading"><div><h2>Active rooms</h2><p id="homeRoomsSubtitle">Live multiplayer rooms.</p></div></div>
<div id="homeRoomsList"><div class="empty-state">No active public rooms right now.</div></div>
</section>
<section class="join-section"><div><h2>XX! Community</h2><p>Join the community and play through Sonolus.</p></div><div class="join-actions"><a class="button discord" id="discordButton" href="https://discord.gg/xxsrG9G6f" target="_blank" rel="noopener">Discord ↗</a><a class="button sonolus" href="${safeSonolusUrl}" target="_blank" rel="noopener">Sonolus ↗</a></div></section>
</section>

<section class="page hidden" id="rankedPage">
<div class="page-heading"><div class="ranked-header-row"><div><h1>Ranked Match</h1><p>Season rankings, ranked performances, and championship editions.</p></div><select id="rankSeason" class="season-inline-select" aria-label="Ranked season"><option value="">Loading...</option></select></div></div>
<div class="rank-tabs" id="rankTabs">
<button class="rank-tab active" type="button" data-rank-tab="leaderboard">Standings</button>
<button class="rank-tab" type="button" data-rank-tab="performances">Top performances</button>
<button class="rank-tab" type="button" data-rank-tab="championship">Championship</button>
</div>
<section class="panel" id="rankMainPanel">
<div class="panel-heading"><div><h2 id="rankPanelTitle">Standings</h2><p id="rankPanelSubtitle">Season leaderboard.</p></div><div class="rank-controls"><select id="rankSort" class="hidden" aria-label="Sort performances"><option value="pp">Sort: PP</option><option value="date">Sort: Date</option></select><button class="button small" id="rankRefresh" type="button">↻ Refresh</button></div></div>
<div id="rankContent"><div class="empty-state"><strong>Loading ranking</strong></div></div>
</section>
<section class="panel player-summary hidden" id="myPlayerPanel"><div id="myPlayerContent"></div></section>
</section>

<section class="page hidden" id="ppPage">
<div class="page-heading"><div><h1>PP Calculator</h1><p>Live performance calculation matching the server PP formula.</p></div></div>
<section class="panel" id="ppCalculatorPanel"></section>
</section>

<section class="page hidden" id="settingsPage">
<div class="page-heading"><div><h1>Settings</h1><p>Account and display preferences.</p></div></div>
<section class="panel"><div class="panel-heading"><div><h2>Appearance</h2><p>Choose the website theme.</p></div></div><div class="field"><label for="themeSelect">Theme</label><select id="themeSelect" class="theme-select"><option value="light">Light</option><option value="dark">Dark</option><option value="system" selected>System</option></select></div></section>
<section class="panel" id="playerLoginPanel">
<div class="panel-heading"><div><h2>Player login</h2><p>Enter your Sonolus handle to load your ranked profile.</p></div></div>
<form id="playerLoginForm"><div class="settings-grid"><div class="field"><label for="playerHandle">Sonolus handle</label><input id="playerHandle" type="text" inputmode="numeric" autocomplete="username" maxlength="24" placeholder="Player handle" required></div><div class="field hidden" id="adminPasswordField"><label for="adminPassword">Administrator password</label><input id="adminPassword" type="password" autocomplete="current-password"></div></div>
<div class="form-actions"><button class="button primary" id="playerLoginButton" type="submit">Log in</button><span class="status" id="playerLoginStatus" role="status"></span></div></form>
</section>
<section class="panel admin-panel hidden" id="adminPanel">
<div class="panel-heading"><div><h2>Administrator</h2><p>Website, championship, and ranked data.</p></div><span class="admin-heading-status"><span class="admin-dot"></span> Authenticated</span></div>
<div class="admin-stats" id="adminStats"><div class="admin-stat"><span>Rooms</span><strong>—</strong></div><div class="admin-stat"><span>Posts</span><strong>—</strong></div><div class="admin-stat"><span>Ranked players</span><strong>—</strong></div><div class="admin-stat"><span>Performances</span><strong>—</strong></div></div>
<div class="form-actions"><button class="button" id="adminRefresh" type="button">Refresh dashboard</button><span class="status" id="adminStatus" role="status"></span></div>
<div class="admin-subsection"><h3>Registered players</h3><p class="muted" id="registeredUsersTotal">Loading registered handles...</p><div class="registered-user-list" id="registeredUsersList"></div>
<form id="registeredUserForm" style="margin-top:14px">
<div class="settings-grid">
<div class="field"><label for="registeredUserHandle">Sonolus handle</label><input id="registeredUserHandle" type="text" inputmode="numeric" maxlength="24" placeholder="Numeric handle" required></div>
<div class="field"><label for="registeredUserDiscord">Discord user ID</label><input id="registeredUserDiscord" type="text" inputmode="numeric" maxlength="32" placeholder="Optional Discord ID"></div>
</div>
<div class="form-actions"><button class="button primary" id="registeredUserSave" type="submit">Add registered player</button><button class="button hidden" id="registeredUserCancel" type="button">Cancel edit</button><button class="button small" id="registeredUsersRefresh" type="button">Refresh</button><span class="status" id="registeredUsersStatus" role="status"></span></div>
</form>
</div>
<div class="admin-subsection"><h3>Championship editions</h3><form id="newEditionForm"><div class="settings-grid">
<div class="field"><label for="edCode">Code</label><input id="edCode" value="W27" maxlength="16" required></div>
<div class="field"><label for="edName">Full name</label><input id="edName" value="WINTER 2027" maxlength="80" required></div>
<div class="field full"><label for="edTheme">Theme</label><input id="edTheme" maxlength="140" placeholder="Edition theme"></div>
<div class="field"><label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input id="edSets" type="checkbox" style="width:auto;min-height:auto"> Enable Sets A & B</label></div>
<div class="field"><label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input id="edBrackets" type="checkbox" style="width:auto;min-height:auto"> Enable Upper/Lower Finals</label></div>
</div><div class="form-actions"><button class="button primary" id="edCreateBtn" type="submit">Create edition</button><span class="status" id="edCreateStatus" role="status"></span></div></form></div>
<div class="admin-subsection"><div class="panel-heading"><div><h3>Active rooms</h3><p id="adminRoomsTotal"></p></div><button class="button small" id="adminRoomsRefresh" type="button">Refresh</button></div><div class="admin-room-list" id="adminRooms"></div></div>
<div class="admin-subsection"><h3>Public site information</h3><form id="siteSettingsForm"><div class="settings-grid">
<div class="field"><label for="siteTitle">Site title</label><input id="siteTitle" maxlength="80"></div>
<div class="field"><label for="siteTagline">Tagline</label><input id="siteTagline" maxlength="100"></div>
<div class="field full"><label for="siteDescription">Description</label><textarea id="siteDescription" maxlength="500"></textarea></div>
<div class="field full"><label for="siteDiscord">Discord invite URL</label><input id="siteDiscord" type="url" maxlength="300"></div>
</div><div class="form-actions"><button class="button primary" id="siteSettingsSave" type="submit">Save information</button><span class="status" id="siteSettingsStatus" role="status"></span></div></form></div>
</section>
<section class="panel hidden" id="logoutSection">
<div class="form-actions" style="margin-top:0"><button class="button danger" id="playerLogout" type="button">Log out</button><span class="status" id="logoutStatus" role="status"></span></div>
</section>
</section>
</main>

<nav class="bottom-nav" aria-label="Main navigation">
<button class="bottom-tab active" type="button" data-page="home"><span class="tab-icon">⌂</span><span>Home</span></button>
<button class="bottom-tab" type="button" data-page="ranked"><span class="tab-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg></span><span>Ranked</span></button>
<button class="bottom-tab" type="button" data-page="pp"><span class="tab-icon">Σ</span><span>PP</span></button>
<button class="bottom-tab" type="button" data-page="settings"><span class="tab-icon">⚙</span><span>Settings</span></button>
</nav>

<dialog class="dialog" id="loginDialog"><div class="dialog-inner"><div class="dialog-top"><span class="dialog-category">Player login</span><button class="dialog-close" id="loginDialogClose" type="button">×</button></div><div class="dialog-content"><form id="headerLoginForm"><div class="field"><label for="headerHandle">Sonolus handle</label><input id="headerHandle" type="text" inputmode="numeric" maxlength="24" required></div><div class="field hidden" id="headerPasswordField" style="margin-top:13px"><label for="headerPassword">Administrator password</label><input id="headerPassword" type="password" autocomplete="current-password"></div><div class="form-actions"><button class="button primary" id="headerLoginSubmit" type="submit">Log in</button><span class="status" id="headerLoginStatus" role="status"></span></div></form></div></div></dialog>
<dialog class="dialog" id="postDialog"><div class="dialog-inner"><div class="dialog-top"><span class="dialog-category" id="dialogCategory"></span><button class="dialog-close" id="dialogClose" type="button">×</button></div><div class="dialog-content"><img class="dialog-image" id="dialogImage" alt="" title="Click to view full image"><h2 class="dialog-title" id="dialogTitle"></h2><div class="dialog-meta" id="dialogMeta"></div><p class="dialog-description" id="dialogDescription"></p></div></div></dialog>
<dialog class="image-lightbox" id="imageLightbox"><button class="image-lightbox-close" id="imageLightboxClose" type="button" aria-label="Close image">×</button><div class="image-lightbox-wrap"><img id="imageLightboxImg" alt=""></div></dialog>
<dialog class="dialog" id="postEditorDialog"><div class="dialog-inner"><div class="dialog-top"><span class="dialog-category" id="postEditorHeading">Create post</span><button class="dialog-close" id="postEditorClose" type="button">×</button></div><div class="dialog-content"><form id="postEditorForm"><input id="postEditorId" type="hidden"><div class="admin-post-form">
<div class="field"><label for="postEditorCategory">Category</label><select id="postEditorCategory" required><option value="announcements">Announcement</option><option value="posts">Post</option><option value="results">Results</option></select></div>
<div class="field"><label for="postEditorTitle">Title</label><input id="postEditorTitle" maxlength="100" required></div>
<div class="field full"><label for="postEditorDescription">Description</label><textarea id="postEditorDescription" maxlength="2000" required></textarea></div>
<div class="field full"><label for="postEditorImage">Image</label><input id="postEditorImage" type="file" accept="image/png,image/jpeg,image/webp"><img class="image-preview" id="postEditorPreview" alt="Image preview"></div>
</div><div class="form-actions"><button class="button primary" id="postEditorSave" type="submit">Publish post</button><button class="button hidden" id="postImageRemove" type="button">Remove image</button><button class="button" id="postEditorCancel" type="button">Cancel</button><span class="status" id="postEditorStatus" role="status"></span></div></form></div></div></dialog>

<script>
(function(){
'use strict';
var $=function(id){var n=document.getElementById(id);if(n)return n;n=document.createElement('div');n.showModal=n.close=function(){};return n;};
var SITE_BASE=${safeSiteBase};
var INITIAL_PATH=${safeInitialPath};
var PP_CFG=${safePpSettings};
var HOST_HANDLE=String(${safeHostHandle}||'163292');
var UNKNOWN_JACKET='https://static.wikia.nocookie.net/projectsekai/images/d/d5/Unknownalbumart.png/revision/latest';
var PLACEHOLDER_JACKET="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23888' fill-opacity='.25'/%3E%3Ctext x='32' y='43' font-size='30' text-anchor='middle' fill='%23888'%3E%3F%3C/text%3E%3C/svg%3E";
var state={
posts:[],rooms:[],filter:'all',page:'home',rankTab:'leaderboard',
rankData:null,handle:'',playerName:'',
playerData:null,adminToken:'',admin:false,theme:'system',
registeredUsers:[],playerNames:{},perfSort:'pp',
editingRegisteredHandle:'',seasons:[],expandedPerformance:'',
editions:[],selectedEditionCode:'',selectedParticipantHandle:'',
pp:{rating:31.5,difficulty:'MASTER',playLevel:31,perfect:1100,great:25,good:2,bad:0,miss:1,combo:420,speed:1}
};
var LABELS={announcements:'Announcement',posts:'Post',results:'Results'};
var statusTimers=new WeakMap();
function make(tag,cls,text){
var n=document.createElement(tag);
if(cls)n.className=cls;
if(text!==undefined&&text!==null)n.textContent=String(text);
return n;
}
function setStatus(node,text,type,durationMs){
if(!node)return;
var prev=statusTimers.get(node);
if(prev){clearTimeout(prev);statusTimers.delete(node);}
var msg=text||'';
node.textContent=msg;
node.className='status'+(type?' '+type:'');
if(!msg||type==='error')return;
var delay=typeof durationMs==='number'?durationMs:3500;
if(delay>0){
var timer=setTimeout(function(){
if(node.textContent===msg){
node.textContent='';
node.className='status';
}
statusTimers.delete(node);
},delay);
statusTimers.set(node,timer);
}
}
function isNumericHandle(value){
var t=String(value||'').trim();
return !!t&&/^[0-9]+$/.test(t);
}
function dateText(value){
var d=new Date(Number(value));
return isNaN(d.getTime())?'':d.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'});
}
function longDateTimeText(value){
var d=new Date(Number(value));
if(isNaN(d.getTime()))return '';
var datePart=d.toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'});
var timePart=d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});
return timePart?datePart+' • '+timePart:datePart;
}
function numberText(value,digits){
var n=Number(value);
return Number.isFinite(n)?n.toFixed(digits===undefined?1:digits):'—';
}
function intText(value){
var n=Number(value);
return Number.isFinite(n)?String(Math.round(n)):'—';
}
function pickUrl(v){
if(!v)return '';
if(typeof v==='string')return v.trim();
if(typeof v==='object')return String(v.url||v.src||v.href||'').trim();
return '';
}
var JACKET_KEYS=['jacketUrl','coverUrl','jacket','cover','artworkUrl','thumbnailUrl','iconUrl','image'];
function resolveJacketUrl(p){
if(!p||typeof p!=='object')return '';
var sources=[p,p.level&&typeof p.level==='object'?p.level:null,p.song&&typeof p.song==='object'?p.song:null];
for(var s=0;s<sources.length;s++){
var src=sources[s];
if(!src)continue;
for(var k=0;k<JACKET_KEYS.length;k++){
var val=pickUrl(src[JACKET_KEYS[k]]);
if(!val)continue;
if(/^http:/i.test(val))return 'https:'+val.slice(5);
if(/^(https|data|blob):/i.test(val)||val.indexOf('//')===0)return val;
if(val.charAt(0)==='/')return SITE_BASE+val;
return SITE_BASE+'/'+val.replace(/^[/]+/,'');
}
}
return '';
}
function resolvePerfPlayerName(p,fallbackHandle){
var h=String((p&&(p.handle||p.playerHandle||p.userHandle))||fallbackHandle||'').trim();
var direct=p&&(p.playerName||p.username||p.userName||p.name||(p.player&&p.player.name)||(p.user&&p.user.name));
if(direct)return String(direct);
if(h&&state.playerNames[h])return state.playerNames[h];
if(h===state.handle&&state.playerName)return state.playerName;
return h?'Player':'Unknown';
}
function resolvePerfPlayerHandle(p,fallbackHandle){
return String((p&&(p.handle||p.playerHandle||p.userHandle||(p.player&&p.player.handle)||(p.user&&p.user.handle)))||fallbackHandle||'').trim();
}
function api(path,options){
options=Object.assign({},options||{});
var timeoutMs=Number(options.timeout)||0;
delete options.timeout;
var headers=new Headers(options.headers||{});
headers.set('Accept','application/json');
if(state.adminToken)headers.set('Authorization','Bearer '+state.adminToken);
options.headers=headers;
var timer=null;
if(timeoutMs>0&&typeof AbortController!=='undefined'){
var controller=new AbortController();
options.signal=controller.signal;
timer=setTimeout(function(){controller.abort();},timeoutMs);
}
return fetch(path,options).then(r=>r.json().catch(()=>({})).then(data=>{
if(!r.ok)throw new Error(data.message||('Request failed ('+r.status+')'));
return data;
})).catch(err=>{
if(err&&err.name==='AbortError')throw new Error('The request timed out. Please check your connection and retry.');
throw err;
}).finally(()=>{if(timer)clearTimeout(timer);});
}

function applyTheme(theme){
if(!['light','dark','system'].includes(theme))theme='system';
state.theme=theme;
var actual=theme;
if(theme==='system')actual=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
document.documentElement.setAttribute('data-theme',actual);
$('themeSelect').value=theme;
try{localStorage.setItem('xx_theme',theme);}catch(e){}
}
$('themeSelect').addEventListener('change',function(){applyTheme(this.value);});
if(window.matchMedia)window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){if(state.theme==='system')applyTheme('system');});

function syncPathForPage(page){
var target='/';
if(page==='pp')target='/pp';
else if(page==='settings'&&state.admin)target='/admin';
else if(page==='ranked'&&state.rankTab==='championship'){
target=state.selectedParticipantHandle&&state.selectedEditionCode
? '/championship/'+encodeURIComponent(state.selectedEditionCode)+'/player/'+encodeURIComponent(state.selectedParticipantHandle)
: state.selectedEditionCode
? '/championship/'+encodeURIComponent(state.selectedEditionCode)
: '/championship';
}
try{history.replaceState(null,'',target);}catch(e){}
}

function setPage(page){
if(!['home','ranked','pp','settings'].includes(page))page='home';
state.page=page;
$('homePage').classList.toggle('hidden',page!=='home');
$('rankedPage').classList.toggle('hidden',page!=='ranked');
$('ppPage').classList.toggle('hidden',page!=='pp');
$('settingsPage').classList.toggle('hidden',page!=='settings');
document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.getAttribute('data-page')===page));
if(page==='ranked'){
if(state.rankTab==='championship'){
loadChampionshipEditions().then(renderChampionshipTab);
}else{
loadSeasons().then(()=>loadRanking());
}
if(state.handle)loadPlayerProfile();
}
if(page==='pp')renderPPCalculator();
if(page==='settings'&&state.admin)loadAdminDashboard();
syncPathForPage(page);
}
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>{
setPage(b.getAttribute('data-page'));
window.scrollTo({top:0,behavior:'smooth'});
}));
document.querySelectorAll('[data-nav-page]').forEach(a=>a.addEventListener('click',e=>{
e.preventDefault();
setPage(a.getAttribute('data-nav-page')||'home');
window.scrollTo({top:0,behavior:'smooth'});
}));

function buildWatermarkText(label){
var base=String(label||'').trim();
if(!base)return '';
return base.repeat(12);
}
function updateHeader(){
var logged=!!state.handle;
$('headerLogin').classList.toggle('hidden',logged);
var effectiveName=(state.playerName&&state.playerName!=='Admin')?state.playerName:(state.playerNames[state.handle]||'Player');
var tag=logged?effectiveName+'#'+state.handle:'';
$('topbar').setAttribute('data-user-watermark',buildWatermarkText(tag));
$('playerLoginPanel').classList.toggle('hidden',logged);
$('logoutSection').classList.toggle('hidden',!logged);
$('adminPanel').classList.toggle('hidden',!state.admin);
$('createPostOpen').classList.toggle('hidden',!state.admin);
}
function updateAdminPasswordVisibility(inputId,fieldId){
var input=$(inputId);
var field=$(fieldId);
if(!input||!field)return;
var isAdmin=input.value.trim()===HOST_HANDLE;
field.classList.toggle('hidden',!isAdmin);
var password=field.querySelector('input');
if(password)password.required=isAdmin;
}
function openLoginDialog(){
$('headerHandle').value=state.handle||'';
$('headerPassword').value='';
updateAdminPasswordVisibility('headerHandle','headerPasswordField');
setStatus($('headerLoginStatus'),'');
$('loginDialog').showModal();
}
$('headerLogin').addEventListener('click',openLoginDialog);
$('loginDialogClose').addEventListener('click',()=>$('loginDialog').close());
$('headerHandle').addEventListener('input',()=>updateAdminPasswordVisibility('headerHandle','headerPasswordField'));
$('playerHandle').addEventListener('input',()=>updateAdminPasswordVisibility('playerHandle','adminPasswordField'));

function setPlayer(handle,name,data){
state.handle=handle;
var resolvedName=(name&&name!=='Admin')?name:(state.playerNames[String(handle)]||'Player');
state.playerName=resolvedName;
state.playerData=data||null;
if(handle&&resolvedName&&resolvedName!=='Player')state.playerNames[String(handle)]=resolvedName;
try{
localStorage.setItem('xx_player_handle',handle);
localStorage.setItem('xx_player_name',state.playerName);
}catch(e){}
updateHeader();
$('playerHandle').value=handle;
$('headerHandle').value=handle;
}
function clearPlayer(){
state.handle='';
state.playerName='';
state.playerData=null;
try{
localStorage.removeItem('xx_player_handle');
localStorage.removeItem('xx_player_name');
}catch(e){}
updateHeader();
$('playerHandle').value='';
$('headerHandle').value='';
$('myPlayerPanel').classList.add('hidden');
}
function loginWithHandle(handle,password){
handle=String(handle||'').trim();
if(!isNumericHandle(handle))return Promise.reject(new Error('Enter a numeric Sonolus handle.'));
if(handle===HOST_HANDLE){
if(!password)return Promise.reject(new Error('Enter the administrator password.'));
return fetch('/api/admin/login',{
method:'POST',
headers:{'Content-Type':'application/json','Accept':'application/json'},
body:JSON.stringify({handle,password})
}).then(r=>r.json().catch(()=>({})).then(data=>{
if(!r.ok)throw new Error(data.message||'Administrator login failed.');
if(!data.token)throw new Error('The server did not return a session token.');
state.adminToken=data.token;
state.admin=true;
try{localStorage.setItem('xx_admin_token',data.token);}catch(e){}
var known=state.playerNames[handle]||(state.playerName&&state.playerName!=='Admin'?state.playerName:'Player');
setPlayer(handle,known,null);
return fetch('/api/best-performances?handle='+encodeURIComponent(handle),{headers:{Accept:'application/json'}})
.then(pr=>pr.ok?pr.json().catch(()=>null):null)
.then(pData=>{
if(pData&&pData.name)setPlayer(handle,pData.name,pData);
return checkAdminSession().then(()=>({admin:true}));
});
}));
}
return fetch('/api/best-performances?handle='+encodeURIComponent(handle),{
headers:{Accept:'application/json'}
}).then(r=>r.json().catch(()=>({})).then(data=>{
if(r.status===503)throw new Error(data.message||'Player data is temporarily unavailable.');
setPlayer(handle,r.ok?(data.name||'Player'):'Player',r.ok?data:null);
state.admin=false;
state.adminToken='';
updateHeader();
return {admin:false,data};
}));
}
function finishLogin(){
if(state.admin)loadAdminDashboard();
if(state.page==='ranked'){
if(state.rankTab==='championship')loadChampionshipEditions().then(renderChampionshipTab);
else loadSeasons().then(()=>loadRanking());
loadPlayerProfile();
}
}
$('headerLoginForm').addEventListener('submit',function(e){
e.preventDefault();
var b=$('headerLoginSubmit');
b.disabled=true;
setStatus($('headerLoginStatus'),'Logging in...',null,0);
loginWithHandle($('headerHandle').value,$('headerPassword').value).then(()=>{
$('loginDialog').close();
if($('adminPassword'))$('adminPassword').value='';
setStatus($('playerLoginStatus'),'Logged in.','success');
finishLogin();
}).catch(err=>setStatus($('headerLoginStatus'),err.message||'Login failed.','error')).finally(()=>b.disabled=false);
});
$('playerLoginForm').addEventListener('submit',function(e){
e.preventDefault();
var b=$('playerLoginButton');
b.disabled=true;
setStatus($('playerLoginStatus'),'Logging in...',null,0);
loginWithHandle($('playerHandle').value,$('adminPassword')?$('adminPassword').value:'').then(()=>{
setStatus($('playerLoginStatus'),'Logged in.','success');
if($('adminPassword'))$('adminPassword').value='';
finishLogin();
}).catch(err=>setStatus($('playerLoginStatus'),err.message||'Login failed.','error')).finally(()=>b.disabled=false);
});
$('playerLogout').addEventListener('click',()=>{
state.adminToken='';
state.admin=false;
try{localStorage.removeItem('xx_admin_token');}catch(e){}
clearPlayer();
setStatus($('playerLoginStatus'),'Logged out.','success');
setStatus($('logoutStatus'),'Logged out.','success');
renderPosts();
});
function checkAdminSession(){
if(!state.adminToken||state.handle!==HOST_HANDLE){
state.admin=false;
updateHeader();
return Promise.resolve(false);
}
return api('/api/admin/session').then(data=>{
state.admin=data.handle===HOST_HANDLE;
updateHeader();
if(state.admin)loadAdminDashboard();
return state.admin;
}).catch(()=>{
state.adminToken='';
state.admin=false;
try{localStorage.removeItem('xx_admin_token');}catch(e){}
updateHeader();
return false;
});
}

function openImageLightbox(src){
if(!src)return;
$('imageLightboxImg').src=src;
$('imageLightbox').showModal();
}
$('imageLightboxClose').addEventListener('click',()=>$('imageLightbox').close());
$('imageLightbox').addEventListener('click',e=>{
if(e.target===$('imageLightbox')||e.target.classList.contains('image-lightbox-wrap'))$('imageLightbox').close();
});

function renderHomeRooms(rooms){
var list=$('homeRoomsList');
list.textContent='';
var items=Array.isArray(rooms)?rooms:[];
$('homeRoomsSubtitle').textContent=items.length?items.length+' active public rooms':'No active public rooms right now.';
if(!items.length){
list.appendChild(make('div','empty-state','No active public rooms right now.'));
return;
}
var grid=make('div','subgrid');
items.forEach(r=>{
var card=make('div','subcard');
card.appendChild(make('div','player-name',r.title||r.name||r.id||'Room'));
var meta=[r.subtitle,r.master?'Host: '+r.master:'',r.players!==undefined?'Players: '+r.players:''].filter(Boolean).join(' · ');
card.appendChild(make('div','muted',meta||r.name||'Room'));
grid.appendChild(card);
});
list.appendChild(grid);
}

function renderPosts(){
var list=$('postList');
var visible=state.posts.filter(p=>state.filter==='all'||p.category===state.filter);
list.textContent='';
$('postTotal').textContent=visible.length+(visible.length===1?' post':' posts');
if(!visible.length){
list.appendChild(make('div','empty-state','There are no posts in this category.'));
return;
}
visible.forEach(post=>{
var card=make('article','post-card');
var meta=make('div','post-meta');
meta.appendChild(make('span','category-label',LABELS[post.category]||'Post'));
meta.appendChild(make('span','post-date',post.pinned?'PINNED':dateText(post.time)));
card.appendChild(meta);
if(post.image){
var img=make('img','post-image');
img.src=post.image+(post.image.includes('?')?'&':'?')+'v='+encodeURIComponent(post.time||'');
img.alt='';
img.loading='lazy';
img.onerror=()=>img.remove();
card.appendChild(img);
}
card.appendChild(make('h2','post-title',post.title||'Untitled'));
card.appendChild(make('p','post-description',post.description||''));
var footer=make('div','post-footer');
footer.appendChild(make('span','post-author',post.author||'XX!'));
var open=make('button','post-open','Read more');
open.type='button';
open.addEventListener('click',e=>{e.stopPropagation();openPost(post);});
footer.appendChild(open);
card.appendChild(footer);
if(state.admin){
var actions=make('div','post-actions');
var edit=make('button','button small','Edit');
edit.type='button';
edit.addEventListener('click',e=>{e.stopPropagation();openPostEditor(post);});
var del=make('button','button danger small','Delete');
del.type='button';
del.addEventListener('click',e=>{e.stopPropagation();deletePost(post);});
actions.append(edit,del);
card.appendChild(actions);
}
card.addEventListener('click',e=>{
if(!e.target.closest('button'))openPost(post);
});
list.appendChild(card);
});
}
function setHref(id,url){
var n=document.getElementById(id);
if(n&&url)n.href=url;
}
function showPostsError(message){
var list=$('postList');
list.textContent='';
var box=make('div','empty-state');
box.appendChild(make('strong','','Could not load updates'));
box.appendChild(document.createTextNode(message||'Please try again.'));
var retry=make('button','button small','Retry');
retry.type='button';
retry.addEventListener('click',function(){retry.disabled=true;loadPosts();});
box.appendChild(retry);
list.appendChild(box);
}
function loadPosts(){
if(!state.posts.length){
var list=$('postList');
list.textContent='';
list.appendChild(make('div','empty-state','Loading updates...'));
}
return api('/api/site',{timeout:8000}).then(data=>{
state.posts=Array.isArray(data.posts)?data.posts:[];
state.rooms=Array.isArray(data.rooms)?data.rooms:[];
if(data.settings){
if(data.settings.discordUrl){
setHref('discordNav',data.settings.discordUrl);
setHref('discordButton',data.settings.discordUrl);
}
if($('siteTitle'))$('siteTitle').value=data.settings.title||'';
if($('siteTagline'))$('siteTagline').value=data.settings.tagline||'';
if($('siteDescription'))$('siteDescription').value=data.settings.description||'';
if($('siteDiscord'))$('siteDiscord').value=data.settings.discordUrl||'';
}
renderPosts();
renderHomeRooms(state.rooms);
return data;
}).catch(err=>{
showPostsError(err&&err.message);
});
}
$('postFilters').addEventListener('click',e=>{
var b=e.target.closest('[data-filter]');
if(!b)return;
state.filter=b.getAttribute('data-filter')||'all';
document.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('active',x===b));
renderPosts();
});
function openPost(post){
$('dialogCategory').textContent=LABELS[post.category]||'Post';
$('dialogTitle').textContent=post.title||'Untitled';
$('dialogDescription').textContent=post.description||'';
$('dialogMeta').textContent='';
if(post.author)$('dialogMeta').appendChild(make('span','',post.author));
var date=dateText(post.time);
if(date)$('dialogMeta').appendChild(make('span','',date));
var img=$('dialogImage');
if(post.image){
img.src=post.image+(post.image.includes('?')?'&':'?')+'v='+encodeURIComponent(post.time||'');
img.style.display='block';
}else{
img.removeAttribute('src');
img.style.display='none';
}
$('postDialog').showModal();
}
$('dialogImage').addEventListener('click',function(){
if(this.src)openImageLightbox(this.src);
});
$('dialogClose').addEventListener('click',()=>$('postDialog').close());
$('postDialog').addEventListener('click',e=>{if(e.target===$('postDialog'))$('postDialog').close();});

function openPostEditor(post){
if(!state.admin)return;
$('postEditorForm').reset();
$('postEditorId').value=post?post.id:'';
$('postEditorHeading').textContent=post?'Edit post':'Create post';
$('postEditorSave').textContent=post?'Save changes':'Publish post';
$('postEditorCategory').value=post?post.category:'announcements';
$('postEditorTitle').value=post?post.title:'';
$('postEditorDescription').value=post?post.description:'';
$('postEditorPreview').style.display='none';
$('postEditorPreview').removeAttribute('src');
$('postImageRemove').classList.toggle('hidden',!post||!post.image);
setStatus($('postEditorStatus'),'');
$('postEditorDialog').showModal();
}
$('createPostOpen').addEventListener('click',()=>openPostEditor(null));
$('postEditorClose').addEventListener('click',()=>$('postEditorDialog').close());
$('postEditorCancel').addEventListener('click',()=>$('postEditorDialog').close());
$('postEditorImage').addEventListener('change',function(){
var file=this.files&&this.files[0];
var preview=$('postEditorPreview');
if(!file){preview.style.display='none';return;}
if(!['image/png','image/jpeg','image/webp'].includes(file.type)){
setStatus($('postEditorStatus'),'Choose a PNG, JPEG or WebP image.','error');
this.value='';
preview.style.display='none';
return;
}
preview.src=URL.createObjectURL(file);
preview.style.display='block';
});
$('postEditorForm').addEventListener('submit',function(e){
e.preventDefault();
if(!state.admin)return;
var id=$('postEditorId').value;
var payload={
category:$('postEditorCategory').value,
title:$('postEditorTitle').value.trim(),
description:$('postEditorDescription').value.trim()
};
var b=$('postEditorSave');
b.disabled=true;
setStatus($('postEditorStatus'),id?'Saving changes...':'Publishing...',null,0);
var path=id?'/api/posts/'+encodeURIComponent(id):'/api/posts';
api(path,{
method:id?'PATCH':'POST',
headers:{'Content-Type':'application/json'},
body:JSON.stringify(payload)
}).then(data=>{
var post=data.post||{};
var postId=post.id||id;
var file=$('postEditorImage').files&&$('postEditorImage').files[0];
if(!file||!postId)return null;
return fetch('/api/posts/'+encodeURIComponent(postId)+'/image',{
method:'PUT',
headers:{Authorization:'Bearer '+state.adminToken,'Content-Type':file.type},
body:file
}).then(r=>r.json().catch(()=>({})).then(result=>{
if(!r.ok)throw new Error(result.message||'Image upload failed.');
}));
}).then(loadPosts).then(()=>{
setStatus($('postEditorStatus'),'Saved.','success');
setTimeout(()=>$('postEditorDialog').close(),300);
}).catch(err=>setStatus($('postEditorStatus'),err.message||'Could not save post.','error')).finally(()=>b.disabled=false);
});
$('postImageRemove').addEventListener('click',function(){
if(!state.admin)return;
var id=$('postEditorId').value;
if(!id)return;
var b=this;
b.disabled=true;
fetch('/api/posts/'+encodeURIComponent(id)+'/image',{
method:'DELETE',
headers:{Authorization:'Bearer '+state.adminToken,Accept:'application/json'}
}).then(r=>{
if(!r.ok)throw new Error('Could not remove image.');
return loadPosts();
}).then(()=>{
$('postEditorPreview').style.display='none';
$('postImageRemove').classList.add('hidden');
setStatus($('postEditorStatus'),'Image removed.','success');
}).catch(err=>setStatus($('postEditorStatus'),err.message,'error')).finally(()=>b.disabled=false);
});
function deletePost(post){
if(!state.admin||!confirm('Delete "'+(post.title||'this post')+'"?'))return;
api('/api/posts/'+encodeURIComponent(post.id),{method:'DELETE'}).then(loadPosts).catch(err=>alert(err.message||'Could not delete post.'));
}

function buildTable(headers,rows){
var wrap=make('div','table-wrap');
var table=make('table','data-table');
var thead=make('thead');
var hr=make('tr');
headers.forEach(h=>hr.appendChild(make('th','',h)));
thead.appendChild(hr);
table.appendChild(thead);
var body=make('tbody');
rows.forEach(r=>body.appendChild(r));
table.appendChild(body);
wrap.appendChild(table);
return wrap;
}
function difficultyClass(difficulty){
var value=String(difficulty||'').toUpperCase();
if(value==='EASY')return 'diff-easy';
if(value==='NORMAL')return 'diff-normal';
if(value==='HARD')return 'diff-hard';
if(value==='EXPERT')return 'diff-expert';
if(value==='MASTER')return 'diff-master';
if(value==='APPEND')return 'diff-append';
return '';
}
function gradeClass(grade){
var g=String(grade||'').toUpperCase().trim();
if(g==='AP'||g==='ALL PERFECT')return 'grade-ap';
if(g==='FC'||g==='FULL COMBO')return 'grade-fc';
if(g==='CLEAR'||g==='PASS'||g==='C'||g==='B'||g==='A'||g==='S')return 'grade-clear';
if(g==='FAIL'||g==='FAILED'||g==='D'||g==='F')return 'grade-fail';
return '';
}
function attachJacket(img,p){
var url=resolveJacketUrl(p)||UNKNOWN_JACKET;
var step=url===UNKNOWN_JACKET?1:0;
img.alt='';
img.loading='lazy';
img.referrerPolicy='no-referrer';
img.onerror=function(){
if(step===0){
step=1;
img.src=UNKNOWN_JACKET;
}else if(step===1){
step=2;
img.src=PLACEHOLDER_JACKET;
}else{
img.onerror=null;
img.remove();
}
};
img.src=url;
return true;
}
function addPerformanceDetails(body,p,colSpan){
var tr=make('tr','performance-detail-row');
var td=make('td');
td.colSpan=colSpan||3;
var wrap=make('div','performance-detail');
var img=make('img','performance-detail-jacket');
if(attachJacket(img,p))wrap.appendChild(img);
var main=make('div','performance-detail-main');
var header=make('div','performance-detail-header');
header.appendChild(make('h4','performance-detail-title',p.title||'Unknown song'));
if(p.grade!==null&&p.grade!==undefined&&String(p.grade).trim()!==''){
header.appendChild(make('div','performance-grade '+gradeClass(p.grade),String(p.grade)));
}
main.appendChild(header);
var diffText=String(p.difficulty||'').toUpperCase().trim()||'Unknown';
main.appendChild(make('div','performance-detail-level '+difficultyClass(p.difficulty),diffText));
var dtLabel=longDateTimeText(p.playedAt);
if(dtLabel){
main.appendChild(make('div','performance-detail-meta',dtLabel));
}
wrap.appendChild(main);
td.appendChild(wrap);

var stats=make('div','performance-judgments');
[
['Perfect',p.perfect,false],
['Great',p.great,false],
['Good',p.good,false],
['Miss',p.miss,false],
['Combo',p.combo,true]
].forEach(item=>{
var box=make('div','judgment-stat'+(item[2]?' is-combo':''));
var val=make('strong','',item[1]===null||item[1]===undefined?'—':item[1]);
box.append(make('span','',item[0]),val);
stats.appendChild(box);
});
td.appendChild(stats);
tr.appendChild(td);
body.appendChild(tr);
}
function buildPerformanceTable(perfs,options){
options=options||{};
var showUser=!!options.showUser;
var fallbackHandle=options.fallbackHandle||'';
var headers=showUser?['PP','Constant','User','Song']:['PP','Constant','Song'];
var colSpan=headers.length;
var rows=[];
perfs.forEach((p,i)=>{
var tr=make('tr','performance-row');
tr.tabIndex=0;
tr.setAttribute('role','button');
tr.setAttribute('aria-expanded','false');
var pHandle=resolvePerfPlayerHandle(p,fallbackHandle);
if(showUser&&state.handle&&pHandle===state.handle)tr.classList.add('is-me');
var id=String(p.id||p.rank||i);
tr.appendChild(make('td','pp-stat',numberText(p.pp,1)));
var constCell=make('td');
constCell.appendChild(make('span','constant-badge '+difficultyClass(p.difficulty),numberText(p.rating,1)));
tr.appendChild(constCell);
if(showUser){
var uCell=make('td','performance-user-cell');
var uScroll=make('div','cell-scroll');
var pName=resolvePerfPlayerName(p,fallbackHandle);
if(pHandle&&pName!=='Player'&&pName!=='Unknown')state.playerNames[pHandle]=pName;
uScroll.append(make('span','player-name',pName),make('span','player-handle',pHandle?'#'+pHandle:''));
uCell.appendChild(uScroll);
tr.appendChild(uCell);
}
var song=make('td');
var songWrap=make('div','performance-song');
var img=make('img','performance-jacket');
if(attachJacket(img,p))songWrap.appendChild(img);
var titleScroll=make('div','performance-song-title-scroll');
titleScroll.appendChild(make('span','performance-song-title',p.title||'Unknown song'));
songWrap.appendChild(titleScroll);
song.appendChild(songWrap);
tr.appendChild(song);
rows.push(tr);

var expanded=state.expandedPerformance===id;
if(expanded){
tr.setAttribute('aria-expanded','true');
var initTemp=make('tbody');
addPerformanceDetails(initTemp,p,colSpan);
if(initTemp.firstElementChild)rows.push(initTemp.firstElementChild);
}
tr.addEventListener('click',()=>{
state.expandedPerformance=state.expandedPerformance===id?'':id;
var next=tr.nextElementSibling;
if(next&&next.classList.contains('performance-detail-row'))next.remove();
if(state.expandedPerformance===id){
tr.setAttribute('aria-expanded','true');
var tempBody=make('tbody');
addPerformanceDetails(tempBody,p,colSpan);
if(tempBody.firstElementChild)tr.after(tempBody.firstElementChild);
}else{
tr.setAttribute('aria-expanded','false');
}
});
tr.addEventListener('keydown',e=>{
if(e.key==='Enter'||e.key===' '){e.preventDefault();tr.click();}
});
});
var wrap=make('div','performance-scroll');
var table=make('table','data-table performance-table'+(showUser?' has-user':''));
var thead=make('thead');
var hr=make('tr');
headers.forEach(h=>hr.appendChild(make('th','',h)));
thead.appendChild(hr);
table.appendChild(thead);
var body=make('tbody');
rows.forEach(r=>body.appendChild(r));
table.appendChild(body);
wrap.appendChild(table);
return wrap;
}
function renderPlayerProfile(data){
$('myPlayerPanel').classList.remove('hidden');
var c=$('myPlayerContent');
c.textContent='';
var resolvedName=(data.name&&data.name!=='Admin')?data.name:(state.playerName&&state.playerName!=='Admin'?state.playerName:'Player');
if(data.handle&&resolvedName!=='Player')state.playerNames[String(data.handle)]=resolvedName;
var h=make('h3','player-summary-name',resolvedName+'#'+data.handle);
c.appendChild(h);
var perfs=Array.isArray(data.performances)?data.performances:[];
var stats=make('div','player-summary-grid');
[['Rank','#'+(data.rank||'—')],['!NDEX',intText(data.index)]].forEach(x=>{
var box=make('div','summary-stat');
box.append(make('span','',x[0]),make('strong','',x[1]));
stats.appendChild(box);
});
c.appendChild(stats);
if(perfs.length){
c.appendChild(buildPerformanceTable(perfs,{showUser:false,fallbackHandle:data.handle}));
}else{
c.appendChild(make('p','muted','No saved ranked performances.'));
}
}
function loadPlayerProfile(){
if(!state.handle){
$('myPlayerPanel').classList.add('hidden');
return Promise.resolve();
}
var season=$('rankSeason').value;
var query='handle='+encodeURIComponent(state.handle)+(season?'&season='+encodeURIComponent(season):'');
return fetch('/api/best-performances?'+query,{headers:{Accept:'application/json'}}).then(r=>r.json().catch(()=>({})).then(data=>{
if(!r.ok){$('myPlayerPanel').classList.add('hidden');return null;}
state.playerData=data;
if(data.name)state.playerNames[String(state.handle)]=data.name;
if(data.name&&data.name!=='Admin')state.playerName=data.name;
updateHeader();
renderPlayerProfile(data);
return data;
})).catch(()=>$('myPlayerPanel').classList.add('hidden'));
}

function loadSeasons(){
return api('/api/ranked/seasons').then(data=>{
state.seasons=Array.isArray(data.seasons)?data.seasons:[];
var select=$('rankSeason');
var previous=select.value;
select.textContent='';
if(!state.seasons.length){
select.appendChild(make('option','','Season'));
select.disabled=true;
return [];
}
select.disabled=false;
state.seasons.forEach(season=>{
var option=make('option','',season.label||season.id);
option.value=season.id;
select.appendChild(option);
});
var selected=state.seasons.some(s=>s.id===previous)?previous:state.seasons[0].id;
select.value=selected;
return state.seasons;
}).catch(err=>{
$('rankSeason').textContent='';
$('rankSeason').appendChild(make('option','','Season'));
$('rankSeason').disabled=true;
$('rankContent').textContent='';
$('rankContent').appendChild(make('div','empty-state',err.message||'Could not load ranked seasons.'));
return [];
});
}
$('rankSeason').addEventListener('change',()=>{
state.expandedPerformance='';
if(state.rankTab==='championship')renderChampionshipTab();
else loadRanking();
if(state.handle)loadPlayerProfile();
});
function fetchAllPages(endpoint,listKey){
var season=$('rankSeason').value;
var buildUrl=page=>{
var p=new URLSearchParams();
if(season)p.set('season',season);
p.set('page',String(page));
return endpoint+'?'+p.toString();
};
return api(buildUrl(1)).then(first=>{
var items=Array.isArray(first[listKey])?first[listKey].slice():[];
var pageCount=Math.max(1,Number(first.pageCount)||1);
if(pageCount<=1){
var out=Object.assign({},first);
out[listKey]=items;
return out;
}
var rest=[];
for(var page=2;page<=pageCount;page++)rest.push(api(buildUrl(page)));
return Promise.all(rest).then(pages=>{
pages.forEach(pg=>{
if(Array.isArray(pg[listKey]))items.push.apply(items,pg[listKey]);
});
var out=Object.assign({},first);
out[listKey]=items;
return out;
});
});
}
function renderLeaderboard(data){
var players=Array.isArray(data.players)?data.players:[];
players.forEach(p=>{
if(p.handle&&p.name)state.playerNames[String(p.handle)]=p.name;
});
if(state.handle&&state.playerNames[state.handle]&&state.playerName==='Admin'){
state.playerName=state.playerNames[state.handle];
updateHeader();
}
if(!players.length){
$('rankContent').textContent='';
$('rankContent').appendChild(make('div','empty-state','No ranked players found for this season.'));
return;
}
var rows=players.map((p,idx)=>{
var tr=make('tr');
if(state.handle&&String(p.handle)===state.handle)tr.classList.add('is-me');
var posNum=Number(p.rank);
var posText=Number.isFinite(posNum)?String(Math.round(posNum)):String(idx+1);
tr.appendChild(make('td','rank-number',posText));
var n=make('td');
var nScroll=make('div','cell-scroll');
nScroll.append(make('span','player-name',p.name||'Unknown'),make('span','player-handle','#'+p.handle));
n.appendChild(nScroll);
tr.append(n,make('td','stat',intText(p.index)),make('td','stat',p.plays),make('td','stat',p.wins),make('td','stat',p.losses));
return tr;
});
$('rankContent').textContent='';
$('rankContent').appendChild(buildTable(['#','Player','!NDEX','Plays','Wins','Losses'],rows));
}
function sortPerformances(list){
var mode=state.perfSort;
return list.map(function(p,i){return {p:p,i:i};}).sort(function(a,b){
var pa=Number(a.p.pp)||0,pb=Number(b.p.pp)||0;
var da=Number(a.p.playedAt)||0,db=Number(b.p.playedAt)||0;
var diff=mode==='date'?(db-da)||(pb-pa):(pb-pa)||(db-da);
return diff||(a.i-b.i);
}).map(function(x){return x.p;});
}
function renderTopPerformances(data){
var perfs=Array.isArray(data.performances)?sortPerformances(data.performances):[];
if(!perfs.length){
$('rankContent').textContent='';
$('rankContent').appendChild(make('div','empty-state','No performances found for this season.'));
return;
}
$('rankContent').textContent='';
$('rankContent').appendChild(buildPerformanceTable(perfs,{showUser:true}));
}

function loadChampionshipEditions(){
return api('/api/championship').then(data=>{
state.editions=Array.isArray(data.editions)?data.editions:[];
return state.editions;
}).catch(()=>state.editions);
}
function renderChampionshipTab(){
var box=$('rankContent');
box.textContent='';
if(!state.editions.length){
box.appendChild(make('div','empty-state','No championship editions available yet.'));
return;
}
if(state.selectedParticipantHandle&&state.selectedEditionCode){
var ed=state.editions.find(e=>e.code===state.selectedEditionCode);
var p=ed&&Array.isArray(ed.participants)?ed.participants.find(x=>x.handle===state.selectedParticipantHandle):null;
if(ed&&p){
var back=make('button','button small','← Back to '+ed.name);
back.type='button';
back.style.marginBottom='12px';
back.addEventListener('click',()=>{state.selectedParticipantHandle='';syncPathForPage('ranked');renderChampionshipTab();});
box.appendChild(back);
var card=make('div','subcard');
card.appendChild(make('h3','player-summary-name',(p.displayName||p.handle)+' #'+(p.handle||'')));
card.appendChild(make('div','muted','Edition: '+ed.name+' ('+ed.code+') · Group: '+(p.group||'Unassigned')+' · SK!LL: '+(p.skill??'—')));
box.appendChild(card);
return;
}
}
if(state.selectedEditionCode){
var ed2=state.editions.find(e=>e.code===state.selectedEditionCode);
if(ed2){
var back2=make('button','button small','← All editions');
back2.type='button';
back2.style.marginBottom='12px';
back2.addEventListener('click',()=>{state.selectedEditionCode='';syncPathForPage('ranked');renderChampionshipTab();});
box.appendChild(back2);
var head=make('div','subcard');
head.style.marginBottom='12px';
head.appendChild(make('strong','',ed2.name+' ('+ed2.code+')'));
head.appendChild(make('div','muted',ed2.theme||''));
box.appendChild(head);
var parts=Array.isArray(ed2.participants)?ed2.participants:[];
if(parts.length){
var pRows=parts.map(pt=>{
var tr=make('tr');
tr.append(
make('td','stat',pt.handle||''),
make('td','player-name',pt.displayName||pt.handle||''),
make('td','stat',pt.group||'—'),
make('td','pp-stat',pt.skill??'—')
);
return tr;
});
box.appendChild(buildTable(['Handle','Player','Group','SK!LL'],pRows));
}
return;
}
}
var grid=make('div','subgrid');
state.editions.forEach(ed=>{
var item=make('div','subcard');
var top=make('div','post-meta');
top.append(make('span','category-label',ed.code||'EDITION'),make('span','badge pink',ed.status||'active'));
item.appendChild(top);
item.appendChild(make('h3','post-title',ed.name||ed.code));
if(ed.theme)item.appendChild(make('p','post-description',ed.theme));
var btn=make('button','button small primary','View edition');
btn.type='button';
btn.style.marginTop='10px';
btn.addEventListener('click',()=>{state.selectedEditionCode=ed.code;syncPathForPage('ranked');renderChampionshipTab();});
item.appendChild(btn);
grid.appendChild(item);
});
box.appendChild(grid);
}

function loadRanking(){
if(state.rankTab==='championship'){
$('rankPanelTitle').textContent='Championship';
$('rankPanelSubtitle').textContent='Tournament editions, groups, and participants.';
$('rankSort').classList.add('hidden');
return loadChampionshipEditions().then(renderChampionshipTab);
}
var isLeaderboard=state.rankTab==='leaderboard';
var endpoint=isLeaderboard?'/api/ranked':'/api/top-performance';
var listKey=isLeaderboard?'players':'performances';
$('rankContent').textContent='';
$('rankContent').appendChild(make('div','empty-state','Loading ranked data...'));
var season=$('rankSeason').value;
if(!season){
$('rankContent').textContent='';
$('rankContent').appendChild(make('div','empty-state','No ranked seasons with data.'));
return Promise.resolve();
}
return fetchAllPages(endpoint,listKey).then(data=>{
state.rankData=data;
if(isLeaderboard)renderLeaderboard(data);
else renderTopPerformances(data);
}).catch(err=>{
$('rankContent').textContent='';
var box=make('div','empty-state');
box.appendChild(make('strong','','Could not load ranked data'));
box.appendChild(document.createTextNode(err.message||'Please try again later.'));
$('rankContent').appendChild(box);
});
}
function setRankTab(tab){
state.rankTab=tab;
state.expandedPerformance='';
document.querySelectorAll('[data-rank-tab]').forEach(b=>b.classList.toggle('active',b.getAttribute('data-rank-tab')===tab));
if(tab==='championship'){
$('rankPanelTitle').textContent='Championship';
$('rankPanelSubtitle').textContent='Tournament editions, groups, and participants.';
$('rankSort').classList.add('hidden');
syncPathForPage('ranked');
loadChampionshipEditions().then(renderChampionshipTab);
return;
}
syncPathForPage('ranked');
$('rankPanelTitle').textContent=tab==='leaderboard'?'Standings':'Top performances';
$('rankPanelSubtitle').textContent=tab==='leaderboard'?'Season leaderboard.':'Top ranked performances for the selected season.';
$('rankSort').classList.toggle('hidden',tab!=='performances');
loadRanking();
}
$('rankTabs').addEventListener('click',e=>{
var b=e.target.closest('[data-rank-tab]');
if(b)setRankTab(b.getAttribute('data-rank-tab'));
});
$('rankRefresh').addEventListener('click',loadRanking);
$('rankSort').addEventListener('change',function(){
state.perfSort=this.value==='date'?'date':'pp';
state.expandedPerformance='';
if(state.rankTab==='performances'&&state.rankData)renderTopPerformances(state.rankData);
});

function calcLocalPP(){
var p=state.pp;
var rating=Number(p.rating);
var nc=Number(p.perfect)+Number(p.great)+Number(p.good)+Number(p.bad)+Number(p.miss);
var speed=Number(p.speed);
var diff=String(p.difficulty||'MASTER').toUpperCase();
if(!Number.isFinite(rating)||rating<=0||nc<=0||!Number.isFinite(speed)||speed<PP_CFG.minSpeed||speed>PP_CFG.maxSpeed){
return {pp:0,arc:0,aim:0,skill:0,chartWeight:0,chartRating:rating||0,noteCount:nc,error:'Check constant, judgment counts, and speed ('+PP_CFG.minSpeed+' - '+PP_CFG.maxSpeed+').'};
}
if(Number(p.combo)<0||Number(p.combo)>nc||[p.perfect,p.great,p.good,p.bad,p.miss].some(x=>Number(x)<0)){
return {pp:0,arc:0,aim:0,skill:0,chartWeight:0,chartRating:rating,noteCount:nc,error:'Counts must be non-negative and combo cannot exceed total notes.'};
}
var appendMult=diff==='APPEND'&&PP_CFG.append&&PP_CFG.append.enabled
? 1+Math.pow((PP_CFG.append.referenceRating-rating)/PP_CFG.append.divisor,2)
: 1;
var speedMult=Math.exp(PP_CFG.speed.multiplier*(Math.pow(speed,PP_CFG.speed.exponent)-1));
var chartRating=rating*Math.pow(Math.max(0,speedMult*appendMult),PP_CFG.speed.constantExponent);
var chartWeight=PP_CFG.chartWeightCoefficient*Math.pow(chartRating,PP_CFG.chartWeightExponent);
var grR=Number(p.great)/nc;
var gdR=Number(p.good)/nc;
var brR=(Number(p.bad)+Number(p.miss))/nc;
var grV=PP_CFG.arc.greatCoefficient/Math.pow(chartRating,PP_CFG.arc.ratingExponent);
var gdV=PP_CFG.arc.goodCoefficient/Math.pow(chartRating,PP_CFG.arc.ratingExponent);
var brV=PP_CFG.arc.badCoefficient/Math.pow(chartRating,PP_CFG.arc.ratingExponent);
var arc=Math.max(0,(Number(p.perfect)+nc*grV*Math.pow(grR,PP_CFG.arc.greatExponent)+nc*gdV*Math.pow(gdR,PP_CFG.arc.goodExponent)+nc*brV*Math.pow(brR,PP_CFG.arc.badExponent))/nc);
var ratio=Math.max(0,Math.min(1,Number(p.combo)/nc));
var aim=Math.max(0,Math.pow(ratio,PP_CFG.aim.exponent)*(PP_CFG.aim.multiplier-ratio));
var skill=1;
if(Number(p.great)>0){
if(Number(p.combo)===nc){
skill=Math.pow(Math.max(0,(chartRating-PP_CFG.skill.fullComboOffset)/PP_CFG.skill.fullComboDivisor),PP_CFG.skill.fullComboExponent);
}else if(Number(p.miss)<=PP_CFG.skill.failedMissThreshold){
skill=Math.pow(Math.max(0,(chartRating-PP_CFG.skill.clearOffset)/PP_CFG.skill.clearDivisor),PP_CFG.skill.clearExponent);
}else{
skill=Math.pow(Math.max(0,(chartRating-PP_CFG.skill.failedOffset)/PP_CFG.skill.failedDivisor),PP_CFG.skill.failedExponent);
}
}
var pp=chartWeight*arc*aim*aim*skill;
return {pp:pp,arc:arc,aim:aim,skill:skill,chartWeight:chartWeight,chartRating:chartRating,noteCount:nc,error:''};
}
function renderPPCalculator(){
var panel=$('ppCalculatorPanel');
var r=calcLocalPP();
panel.innerHTML=
'<div class="settings-grid">'+
'<div class="field"><label for="ppRating">Constant</label><input id="ppRating" type="number" step="0.1" value="'+escapeHtml(state.pp.rating)+'"></div>'+
'<div class="field"><label for="ppDiff">Difficulty</label><select id="ppDiff"><option value="MASTER"'+(state.pp.difficulty==='MASTER'?' selected':'')+'>MASTER</option><option value="APPEND"'+(state.pp.difficulty==='APPEND'?' selected':'')+'>APPEND</option></select></div>'+
'<div class="field"><label for="ppSpeed">Speed</label><input id="ppSpeed" type="number" step="0.05" min="'+escapeHtml(PP_CFG.minSpeed)+'" max="'+escapeHtml(PP_CFG.maxSpeed)+'" value="'+escapeHtml(state.pp.speed)+'"></div>'+
'<div class="field"><label for="ppCombo">Max Combo</label><input id="ppCombo" type="number" value="'+escapeHtml(state.pp.combo)+'"></div>'+
'<div class="field"><label for="ppPerfect">Perfect</label><input id="ppPerfect" type="number" value="'+escapeHtml(state.pp.perfect)+'"></div>'+
'<div class="field"><label for="ppGreat">Great</label><input id="ppGreat" type="number" value="'+escapeHtml(state.pp.great)+'"></div>'+
'<div class="field"><label for="ppGood">Good</label><input id="ppGood" type="number" value="'+escapeHtml(state.pp.good)+'"></div>'+
'<div class="field"><label for="ppBad">Bad</label><input id="ppBad" type="number" value="'+escapeHtml(state.pp.bad)+'"></div>'+
'<div class="field"><label for="ppMiss">Miss</label><input id="ppMiss" type="number" value="'+escapeHtml(state.pp.miss)+'"></div>'+
'</div>'+
(r.error
? '<div class="status error" style="margin-top:14px">'+escapeHtml(r.error)+'</div>'
: '<div class="admin-stats" style="margin-top:16px">'+
'<div class="admin-stat"><span>Final PP</span><strong class="pp-stat">'+r.pp.toFixed(1)+'pp</strong></div>'+
'<div class="admin-stat"><span>ARC</span><strong>'+r.arc.toFixed(4)+'</strong></div>'+
'<div class="admin-stat"><span>AIM</span><strong>'+r.aim.toFixed(4)+'</strong></div>'+
'<div class="admin-stat"><span>SKILL</span><strong>'+r.skill.toFixed(4)+'</strong></div>'+
'</div>');
var bindNum=function(id,key){
var el=$(id);
if(!el)return;
el.addEventListener('input',function(){
state.pp[key]=id==='ppDiff'?el.value:Number(el.value);
renderPPCalculator();
});
};
bindNum('ppRating','rating');
bindNum('ppDiff','difficulty');
bindNum('ppSpeed','speed');
bindNum('ppCombo','combo');
bindNum('ppPerfect','perfect');
bindNum('ppGreat','great');
bindNum('ppGood','good');
bindNum('ppBad','bad');
bindNum('ppMiss','miss');
}

function formatRegisteredPlayerLabel(user){
var h=String(user.handle||'').trim();
var knownName=user.name||user.playerName||user.displayName||state.playerNames[h]||'';
return knownName?knownName+'#'+h:h;
}
function resolveMissingPlayerNames(users){
var missing=(users||[]).map(u=>String(u.handle||'').trim()).filter(h=>h&&!state.playerNames[h]);
if(!missing.length)return Promise.resolve();
return Promise.all(missing.map(h=>
fetch('/api/best-performances?handle='+encodeURIComponent(h),{headers:{Accept:'application/json'}})
.then(r=>r.ok?r.json().catch(()=>null):null)
.then(data=>{
if(data&&data.name){
state.playerNames[h]=data.name;
if(h===state.handle&&state.playerName==='Admin'){
state.playerName=data.name;
updateHeader();
}
}
})
.catch(()=>{})
)).then(()=>{
if(state.registeredUsers.length)renderRegisteredUsers(state.registeredUsers);
});
}
function renderRegisteredUsers(users){
state.registeredUsers=Array.isArray(users)?users:[];
state.registeredUsers.forEach(u=>{
if(u.handle&&(u.name||u.playerName||u.displayName))state.playerNames[String(u.handle)]=u.name||u.playerName||u.displayName;
});
$('registeredUsersTotal').textContent=state.registeredUsers.length+' registered players';
var list=$('registeredUsersList');
list.textContent='';
if(!state.registeredUsers.length){
list.appendChild(make('div','empty-state','No registered players.'));
return;
}
state.registeredUsers.forEach(user=>{
var row=make('div','registered-user-row');
var details=make('div','registered-user-details');
var actions=make('div','registered-user-actions');
details.append(make('strong','',formatRegisteredPlayerLabel(user)),make('span','',user.discordId||'No Discord ID linked'));
var edit=make('button','button small','Edit');
edit.type='button';
edit.addEventListener('click',()=>{
if(!state.admin)return;
state.editingRegisteredHandle=String(user.handle);
$('registeredUserHandle').value=String(user.handle);
$('registeredUserDiscord').value=String(user.discordId||'');
$('registeredUserSave').textContent='Save changes';
$('registeredUserCancel').classList.remove('hidden');
setStatus($('registeredUsersStatus'),'Editing '+formatRegisteredPlayerLabel(user)+'.');
});
var remove=make('button','button danger small','Remove');
remove.type='button';
remove.disabled=String(user.handle)===HOST_HANDLE;
remove.title=remove.disabled?'Administrator account cannot be removed here.':'Remove registered player';
remove.addEventListener('click',()=>{
if(!state.admin||!confirm('Remove '+formatRegisteredPlayerLabel(user)+' from registered players?'))return;
saveRegisteredUsers(state.registeredUsers.filter(x=>String(x.handle)!==String(user.handle)));
});
actions.append(edit,remove);
row.append(details,actions);
list.appendChild(row);
});
}
function loadRegisteredUsers(){
if(!state.admin)return Promise.resolve();
return api('/api/admin/registered-users').then(data=>{
renderRegisteredUsers(data.users);
resolveMissingPlayerNames(data.users);
setStatus($('registeredUsersStatus'),'Registered players loaded.','success');
}).catch(err=>setStatus($('registeredUsersStatus'),err.message||'Could not load registered players.','error'));
}
function saveRegisteredUsers(users){
if(!state.admin)return Promise.reject(new Error('Administrator access required.'));
setStatus($('registeredUsersStatus'),'Saving registered players...',null,0);
$('registeredUserSave').disabled=true;
return api('/api/admin/registered-users',{
method:'PUT',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({users})
}).then(data=>{
renderRegisteredUsers(data.users||users);
resolveMissingPlayerNames(data.users||users);
setStatus($('registeredUsersStatus'),'Registered players saved.','success');
return data;
}).catch(err=>{
setStatus($('registeredUsersStatus'),err.message||'Could not save registered players.','error');
throw err;
}).finally(()=>$('registeredUserSave').disabled=false);
}
function resetRegisteredUserForm(){
state.editingRegisteredHandle='';
$('registeredUserForm').reset();
$('registeredUserSave').textContent='Add registered player';
$('registeredUserCancel').classList.add('hidden');
}
$('registeredUserForm').addEventListener('submit',function(e){
e.preventDefault();
if(!state.admin)return;
var handle=$('registeredUserHandle').value.trim();
var discordId=$('registeredUserDiscord').value.trim();
if(!isNumericHandle(handle)){
setStatus($('registeredUsersStatus'),'Enter a numeric Sonolus handle.','error');
return;
}
if(discordId&&!isNumericHandle(discordId)){
setStatus($('registeredUsersStatus'),'Discord ID must contain digits only.','error');
return;
}
var duplicate=state.registeredUsers.some(u=>
String(u.handle)!==state.editingRegisteredHandle&&
(String(u.handle)===handle||(discordId&&String(u.discordId||'')===discordId))
);
if(duplicate){
setStatus($('registeredUsersStatus'),'That handle or Discord ID is already registered.','error');
return;
}
var next=state.registeredUsers.filter(u=>String(u.handle)!==state.editingRegisteredHandle);
next.push({handle,discordId});
saveRegisteredUsers(next).then(resetRegisteredUserForm).catch(()=>{});
});
$('registeredUserCancel').addEventListener('click',()=>{
resetRegisteredUserForm();
setStatus($('registeredUsersStatus'),'');
});
$('registeredUsersRefresh').addEventListener('click',loadRegisteredUsers);

$('newEditionForm').addEventListener('submit',function(e){
e.preventDefault();
if(!state.admin)return;
var btn=$('edCreateBtn');
btn.disabled=true;
setStatus($('edCreateStatus'),'Creating edition...',null,0);
var payload={
code:$('edCode').value.trim().toUpperCase(),
name:$('edName').value.trim(),
theme:$('edTheme').value.trim(),
status:'active',
settings:{setsEnabled:$('edSets').checked,bracketEnabled:$('edBrackets').checked},
charts:{qualification:{A:[],B:[]},group:{A:[],B:[]},final:{standard:[],upper:[],lower:[]}},
groups:[
{id:'G1',name:'Group 1',set:$('edSets').checked?'A':''},
{id:'G2',name:'Group 2',set:$('edSets').checked?'B':''}
],
periods:{spotlight:{start:null,end:null},qualification:{start:null,end:null},groups:[],finals:{start:null,end:null}},
participants:[]
};
api('/api/admin/championship',{
method:'POST',
headers:{'Content-Type':'application/json'},
body:JSON.stringify(payload)
}).then(()=>{
setStatus($('edCreateStatus'),'Edition created.','success');
return loadChampionshipEditions();
}).catch(err=>setStatus($('edCreateStatus'),err.message||'Could not create edition.','error')).finally(()=>btn.disabled=false);
});

function renderAdminStats(siteData,rankData,performanceData){
var stats=[
['Rooms',Array.isArray(siteData.rooms)?siteData.rooms.length:0],
['Posts',Array.isArray(siteData.posts)?siteData.posts.length:0],
['Ranked players',rankData.total||0],
['Performances',performanceData.total||0]
];
$('adminStats').textContent='';
stats.forEach(x=>{
var box=make('div','admin-stat');
box.append(make('span','',x[0]),make('strong','',x[1]));
$('adminStats').appendChild(box);
});
}
function renderAdminRooms(rooms){
$('adminRoomsTotal').textContent=rooms.length+' rooms';
$('adminRooms').textContent='';
if(!rooms.length){
$('adminRooms').appendChild(make('div','empty-state','No active rooms.'));
return;
}
rooms.forEach(room=>{
var details=[];
if(room.subtitle)details.push(room.subtitle);
if(room.master)details.push('Host: '+room.master);
if(room.players!==undefined)details.push('Players: '+room.players);
if(room.status)details.push('Status: '+room.status);
var card=make('div','admin-room');
card.append(make('strong','',room.title||room.name||room.id||'Room'),make('span','',details.join(' · ')||room.name||'Room entry'));
$('adminRooms').appendChild(card);
});
}
function loadAdminDashboard(){
if(!state.admin||!state.adminToken)return Promise.resolve();
setStatus($('adminStatus'),'Loading dashboard...',null,0);
loadRegisteredUsers();
return Promise.all([
api('/api/site'),
api('/api/ranked?page=1'),
api('/api/top-performance?page=1')
]).then(results=>{
var site=results[0];
(results[1].players||[]).forEach(p=>{if(p.handle&&p.name)state.playerNames[String(p.handle)]=p.name;});
if(state.handle&&state.playerNames[state.handle]&&state.playerName==='Admin'){
state.playerName=state.playerNames[state.handle];
updateHeader();
}
if(state.registeredUsers.length)renderRegisteredUsers(state.registeredUsers);
renderAdminStats(site,results[1],results[2]);
renderAdminRooms(Array.isArray(site.rooms)?site.rooms:[]);
if(site.settings){
$('siteTitle').value=site.settings.title||'';
$('siteTagline').value=site.settings.tagline||'';
$('siteDescription').value=site.settings.description||'';
if(site.settings.discordUrl)$('siteDiscord').value=site.settings.discordUrl;
}
setStatus($('adminStatus'),'Dashboard updated.','success');
}).catch(err=>setStatus($('adminStatus'),err.message||'Could not load dashboard.','error'));
}
$('adminRefresh').addEventListener('click',loadAdminDashboard);
$('adminRoomsRefresh').addEventListener('click',()=>api('/api/site').then(data=>renderAdminRooms(Array.isArray(data.rooms)?data.rooms:[])).catch(err=>setStatus($('adminStatus'),err.message,'error')));

$('siteSettingsForm').addEventListener('submit',function(e){
e.preventDefault();
if(!state.admin)return;
var b=$('siteSettingsSave');
b.disabled=true;
setStatus($('siteSettingsStatus'),'Saving...',null,0);
var payload={
title:$('siteTitle').value,
tagline:$('siteTagline').value,
description:$('siteDescription').value,
discordUrl:$('siteDiscord').value
};
api('/api/site',{
method:'POST',
headers:{'Content-Type':'application/json'},
body:JSON.stringify(payload)
}).then(data=>{
var s=data.settings||payload;
if(s.discordUrl){
setHref('discordNav',s.discordUrl);
setHref('discordButton',s.discordUrl);
}
setStatus($('siteSettingsStatus'),'Saved.','success');
}).catch(err=>setStatus($('siteSettingsStatus'),err.message||'Could not save settings.','error')).finally(()=>b.disabled=false);
});

try{
state.adminToken=localStorage.getItem('xx_admin_token')||'';
state.handle=localStorage.getItem('xx_player_handle')||'';
state.playerName=localStorage.getItem('xx_player_name')||'';
if(state.playerName==='Admin')state.playerName='';
state.theme=localStorage.getItem('xx_theme')||'system';
}catch(e){}
function safeRun(label,fn){
try{
var r=fn();
if(r&&typeof r.catch==='function')r.catch(function(e){console.error(label,e);});
}catch(e){console.error(label,e);}
}
safeRun('theme',function(){applyTheme(state.theme);});
safeRun('init-ui',function(){
$('playerHandle').value=state.handle;
$('headerHandle').value=state.handle;
updateAdminPasswordVisibility('playerHandle','adminPasswordField');
updateAdminPasswordVisibility('headerHandle','headerPasswordField');
updateHeader();
});
safeRun('init-page',function(){
var initialPage='home';
var mPlayer=INITIAL_PATH.match(/^\\/championship\\/([^/]+)\\/player\\/([^/]+)$/i);
var mEd=INITIAL_PATH.match(/^\\/championship\\/([^/]+)$/i);
if(mPlayer){
initialPage='ranked';
state.rankTab='championship';
state.selectedEditionCode=decodeURIComponent(mPlayer[1]);
state.selectedParticipantHandle=decodeURIComponent(mPlayer[2]);
}else if(mEd){
initialPage='ranked';
state.rankTab='championship';
state.selectedEditionCode=decodeURIComponent(mEd[1]);
}else if(INITIAL_PATH==='/championship'){
initialPage='ranked';
state.rankTab='championship';
}else if(INITIAL_PATH==='/pp'){
initialPage='pp';
}else if(INITIAL_PATH==='/admin'){
initialPage='settings';
}
document.querySelectorAll('[data-rank-tab]').forEach(b=>b.classList.toggle('active',b.getAttribute('data-rank-tab')===state.rankTab));
setPage(initialPage);
});
safeRun('init-posts',loadPosts);
safeRun('init-admin',function(){
if(state.adminToken&&state.handle===HOST_HANDLE)return checkAdminSession();
state.admin=false;
updateHeader();
});
safeRun('init-profile',function(){
if(state.handle)return loadPlayerProfile();
});
})();
</script>
</body>
</html>`
}

function escapeHtml(value: unknown): string {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    })[char]!)
}