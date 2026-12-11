import {
    SERVER_DESCRIPTION,
    SERVER_TITLE,
} from './config.ts'

export type SiteConfig = {
    title: string
    description: string
    tagline: string
    discordUrl: string
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
    title: SERVER_TITLE,
    description: SERVER_DESCRIPTION,
    tagline: "AXX!A's server",
    discordUrl: 'https://discord.gg/9zgRFWaeU',
}

export function normalizeSiteConfig(value: unknown): SiteConfig {
    const raw = value && typeof value === 'object'
        ? value as Record<string, unknown>
        : {}

    const read = (key: string, fallback: string, maxLength: number) =>
        String(raw[key] ?? fallback).trim().slice(0, maxLength)

    let discordUrl = read('discordUrl', DEFAULT_SITE_CONFIG.discordUrl, 300)

    try {
        const parsed = new URL(discordUrl)
        if (parsed.protocol !== 'https:') discordUrl = DEFAULT_SITE_CONFIG.discordUrl
        else if (parsed.hostname.toLowerCase() === 'discord.gg' && parsed.pathname.replace(/^\/+|\/+$/g, '') === ['xxsr', 'G9G6f'].join('')) discordUrl = DEFAULT_SITE_CONFIG.discordUrl
    } catch {
        discordUrl = DEFAULT_SITE_CONFIG.discordUrl
    }

    return {
        title: read('title', DEFAULT_SITE_CONFIG.title, 60) || DEFAULT_SITE_CONFIG.title,
        description: read('description', DEFAULT_SITE_CONFIG.description, 500),
        tagline: read('tagline', DEFAULT_SITE_CONFIG.tagline, 100),
        discordUrl,
    }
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

export function renderSitePage(args: {
    base: string
    config: SiteConfig
    hasSocialCard: boolean
    hasIcon: boolean
}): string {
    const base = args.base.replace(/\/+$/, '')
    const config = normalizeSiteConfig(args.config)
    const iconUrl = `${base}/site/icon.png`
    const bannerUrl = `${base}/sonolus/server/banner`
    const sonolusHost = base.replace(/^https?:\/\//, '')
    const sonolusUrl = `https://open.sonolus.com/${sonolusHost}/`
    const embedTitle = "AXX!A's Server"
    const embedDescription = 'XX!'

    const favicon = args.hasIcon
        ? `<link rel="icon" type="image/png" href="${escapeHtml(iconUrl)}">`
        : ''

    return `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>XX!</title>
<meta name="application-name" content="XX!">
<meta name="apple-mobile-web-app-title" content="XX!">
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#a34e79">
<link rel="canonical" href="https://xx.axxia163292.workers.dev/">
<meta property="og:type" content="website">
<meta property="og:url" content="https://xx.axxia163292.workers.dev/">
<meta property="og:title" content="${escapeHtml(embedTitle)}">
<meta property="og:description" content="${escapeHtml(embedDescription)}">
<meta property="og:image" content="${escapeHtml(iconUrl)}">
<meta property="og:image:secure_url" content="${escapeHtml(iconUrl)}">
<meta property="og:image:alt" content="XX! server icon">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(embedTitle)}">
<meta name="twitter:description" content="${escapeHtml(embedDescription)}">
<meta name="twitter:image" content="${escapeHtml(iconUrl)}">
${favicon}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@400;500;600;700&family=Red+Hat+Display:wght@400;500;600;700;800;900&family=Roboto+Condensed:wght@400;500;600;700;800;900&family=Archivo+Black&display=swap"rel="stylesheet">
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
.header-actions{display:flex;align-items:center;gap:8px}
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
.page-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:21px}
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
.panel-heading{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:16px}
.panel-heading h2{margin:0;font-family:var(--display);font-size:16px}
.panel-heading p{margin:4px 0 0;color:var(--muted);font-size:11px}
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
.rank-tabs{display:flex;gap:5px;margin-bottom:16px;padding:4px;border:1px solid var(--line);border-radius:7px;background:var(--surface)}
.rank-tab{flex:1;min-height:35px;border:0;border-radius:5px;background:transparent;color:var(--muted);font-size:11px;font-weight:700;cursor:pointer}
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
grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;
padding:8px max(12px,env(safe-area-inset-left)) calc(8px + env(safe-area-inset-bottom));
border-top:1px solid #a34e79;background:#a34e79;box-shadow:0 -5px 20px #0000000a
}
.bottom-tab{min-height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;border-radius:6px;background:transparent;color:#ffffffb8;font-size:10px;font-weight:700;cursor:pointer}.bottom-tab span:last-child{white-space:nowrap;font-size:clamp(8px,2.4vw,10px)}.bottom-tab .tab-icon{flex:0 0 18px}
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
.championship-chart{display:flex;align-items:stretch;position:relative;width:100%;min-width:0;min-height:0;overflow:hidden;border:0;border-radius:4px;background:#f0d9e7;color:#55233f;cursor:pointer;text-transform:uppercase;transition:filter .12s}.championship-type-spotlight{background:#f5edbd;color:#4b3b0a}.championship-type-spotlight .championship-chart-source{background:#d8aa20;color:#fff}.championship-type-official{background:#d5edf0;color:#174e57}.championship-type-official .championship-chart-source{background:#176c78;color:#fff}.championship-type-custom{background:#f0d9e7;color:#55233f}.championship-type-custom .championship-chart-source{background:#9e4777;color:#fff}.championship-chart:hover{filter:brightness(.97)}.championship-chart:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.championship-jacket{display:block;position:relative;z-index:1;width:104px;height:104px;flex:0 0 104px;object-fit:cover}.championship-song-details{display:flex;flex:1;flex-direction:column;justify-content:center;gap:3px;min-width:0;padding:7px 9px}.championship-chart-source{align-self:flex-start;display:block;padding:3px 6px;border-radius:2px;font-family:'Red Hat Display',sans-serif;font-size:9px;font-weight:900;letter-spacing:.04em}.championship-song-title{display:-webkit-box;position:relative;z-index:2;margin:0;padding:0;font-family:'FOT-Rodin Pro','FOT-Rodin','Rodin','Roboto Condensed',sans-serif;font-size:clamp(15px,2.4vw,21px);font-weight:900;line-height:1.06;overflow:hidden;overflow-wrap:anywhere;-webkit-box-orient:vertical;-webkit-line-clamp:2}.championship-song-meta{display:grid;gap:1px;padding:0;color:inherit;font-family:'Red Hat Display',sans-serif;font-size:10px;font-weight:700;overflow-wrap:anywhere}.championship-song-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:8px 0 14px}.championship-song-dialog{width:min(560px,calc(100% - 20px));padding:0;overflow:hidden}.championship-song-dialog .dialog-inner{padding:0}.championship-song-dialog .dialog-top{position:absolute;z-index:3;top:0;left:0;right:0;padding:10px 12px;background:linear-gradient(#0008,transparent);color:white;border:0}.championship-song-dialog .dialog-content{padding:0}.champ-song-modal-jacket{display:block;width:100%;height:auto;max-height:58vh;aspect-ratio:1/1;object-fit:cover;background:#d4dce0}.champ-song-modal-info{padding:15px 17px 8px}.champ-song-modal-info h2{margin:0 0 7px;font-family:'FOT-Rodin Pro','FOT-Rodin','Rodin','Roboto Condensed',sans-serif;font-size:clamp(24px,6vw,36px);line-height:1.02;text-transform:uppercase}.champ-song-modal-info div{margin-top:3px;color:var(--muted);font-family:'Red Hat Display',sans-serif;font-size:12px;font-weight:700}.champ-song-difficulty-buttons{display:flex;flex-wrap:nowrap;gap:5px;padding:8px 17px 17px;overflow:hidden;white-space:nowrap;width:100%}.champ-song-difficulty-button{display:inline-flex;flex:1 1 0;min-width:0;align-items:center;justify-content:center;min-height:30px;white-space:nowrap;padding:5px 4px;border-radius:3px;background:inherit;color:inherit;font-family:'Red Hat Display',sans-serif;font-size:clamp(8px,2.4vw,11px);font-weight:900;text-decoration:none;overflow:hidden;text-overflow:ellipsis}.championship-type-spotlight .champ-song-difficulty-button{background:#d8aa20;color:#fff}.championship-type-official .champ-song-difficulty-button{background:#176c78;color:#fff}.championship-type-custom .champ-song-difficulty-button{background:#9e4777;color:#fff}@media(max-width:760px){.championship-jacket{width:88px;height:88px;flex-basis:88px}.championship-song-grid{grid-template-columns:1fr;gap:6px}}@media(max-width:420px){.championship-jacket{width:76px;height:76px;flex-basis:76px}.championship-song-title{font-size:15px}.championship-song-meta{font-size:9px}}
.championship-slot-entry{display:block;padding:3px 6px;gap:3px}.championship-slot-entry .field{margin:0}.championship-slot-entry .field label{margin-bottom:3px;font-size:10px}.championship-slot-entry input{height:24px;min-height:24px;padding:2px 6px;font-size:10px;line-height:1.1}.championship-slot-entry .admin-editor-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-top:3px}.championship-song-dialog{width:min(560px,calc(100% - 20px))}.champ-song-modal-head{display:flex;align-items:center;gap:15px;margin-bottom:18px}.champ-song-modal-head img{width:132px;height:132px;flex:0 0 132px;object-fit:cover;border-radius:4px;background:#d4dce0}.champ-song-modal-head h2{margin:0 0 8px;font-family:var(--display);font-size:clamp(22px,5vw,32px);line-height:1.08;text-transform:uppercase}.champ-song-modal-head div div{margin-top:4px;color:var(--muted);font-size:11px}.championship-song-dialog .field label{font-size:10px;font-weight:900}.championship-song-dialog .form-actions{margin-top:15px}.championship-song-dialog .button{text-decoration:none;text-align:center}@media(max-width:760px){.championship-song-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.championship-jacket{width:64px;height:64px;flex-basis:64px}.championship-chart-top{min-height:64px}.championship-card-side{max-width:78px;padding:3px 5px}.champ-song-modal-head img{width:112px;height:112px;flex-basis:112px}}@media(max-width:420px){.championship-song-grid{grid-template-columns:1fr}.championship-slot-entry .admin-editor-grid{grid-template-columns:1fr}.champ-song-modal-head img{width:92px;height:92px;flex-basis:92px}}
.championship-song-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:10px 0 18px}.championship-meta{color:var(--muted);font-size:13px}@media(max-width:760px){.championship-song-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.championship-jacket{width:68px;height:68px;flex-basis:68px}.championship-chart-top{min-height:68px}}@media(max-width:420px){.championship-song-grid{grid-template-columns:1fr}}.championship-group,.championship-phase{padding:12px 0;border-top:1px solid var(--line)}.championship-participant{display:flex;justify-content:space-between;gap:12px;padding:6px 0}.admin-json{width:100%;min-height:300px;font:12px/1.5 ui-monospace,monospace}.pp-grid{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:6px}.pp-grid .field label{font-size:10px}.pp-grid .field input,.pp-grid .field select{min-height:32px;padding:5px 7px;font-size:11px}.pp-grid .field.full{grid-column:auto}.pp-grid .field.full label input{width:auto}.admin-editor-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.admin-editor-grid .field.full{grid-column:1/-1}.admin-entry-list{display:grid;gap:7px;margin-top:10px}.admin-entry{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px;border:1px solid var(--line);border-radius:5px;background:var(--surface2)}.admin-entry-info{min-width:0;display:grid;gap:3px}.admin-entry-info strong{font-size:11px;overflow-wrap:anywhere}.admin-entry-info span{font-size:10px;color:var(--muted);overflow-wrap:anywhere}.admin-entry-actions{display:flex;gap:5px;flex-shrink:0}.admin-editor-block{margin-top:14px;padding-top:14px;border-top:1px solid var(--line)}.admin-editor-block h4{margin:0 0 10px;font-size:12px}.admin-editor-block:not(.editing):not(.always-open)>.admin-editor-grid,.admin-editor-block:not(.editing):not(.always-open)>.form-actions,.admin-editor-block:not(.editing):not(.always-open)>button{display:none!important}pp-input-judgments{grid-column:1/-1;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:7px}.pp-input-judgments .field{min-width:0;padding:8px;border:1px solid var(--line);border-radius:7px;background:var(--surface2)}.pp-input-judgments .field label{font-size:10px;text-align:center}.pp-input-judgments .field input{min-width:0;text-align:center;padding:5px 3px}.pp-result{font-family:var(--display);font-size:28px;font-weight:800;color:var(--accent)}.pp-result-card{margin-top:8px;padding:10px;border:1px solid var(--line);border-radius:7px;display:grid;gap:7px;color:var(--ink)}.pp-result-metrics{display:flex;align-items:center;justify-content:space-between;gap:8px}.pp-result-metrics div{display:flex;flex-wrap:wrap;gap:12px}.pp-result-metrics strong,.pp-result-score{font-size:11px;font-weight:700}.pp-result-metrics>strong{font-family:var(--display);font-size:17px}.pp-result-grade{font-size:11px;font-weight:800;letter-spacing:.06em}.pp-result-rates{display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:10px;font-weight:700}.pp-result-rates span{padding:0;border:0;background:transparent;text-align:left}.admin-editor-block.collapsible>h4{cursor:pointer;user-select:none}.admin-editor-block:not(.editing):not(.always-open)>.admin-editor-grid,.admin-editor-block:not(.editing):not(.always-open)>.form-actions,.admin-editor-block:not(.editing):not(.always-open)>button{display:none!important}.admin-editor-block.collapsible>h4{position:relative;z-index:2;pointer-events:auto}.admin-window-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.admin-window-tabs .active{border-color:var(--accent);color:var(--accent)}.admin-window{display:block}.admin-window.hidden{display:none}.admin-editor-block h4{user-select:none}.admin-editor-block.collapsible>h4{cursor:pointer}.admin-editor-block:not(.editing):not(.always-open)>.admin-editor-grid,.admin-editor-block:not(.editing):not(.always-open)>.form-actions,.admin-editor-block:not(.editing):not(.always-open)>button{display:none!important}@media(max-width:600px){.pp-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.pp-input-judgments{grid-template-columns:repeat(6,minmax(0,1fr));gap:3px}.pp-input-judgments .field{padding:5px 2px}.pp-input-judgments .field label{font-size:8px}.pp-input-judgments .field input{font-size:10px;padding:4px 1px}.pp-result-rates{gap:8px;font-size:9px}.admin-editor-grid{grid-template-columns:1fr}.admin-editor-grid .field.full{grid-column:auto}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*:before,*:after{transition:none!important}}

.championship-edit-grid{display:none;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:8px 0 14px}.championship-edit-slot{display:flex;align-items:center;gap:8px;min-width:0;padding:7px;border:1px solid var(--line);border-radius:5px;background:var(--surface2)}.championship-edit-slot img{width:54px;height:54px;flex:0 0 54px;object-fit:cover;border-radius:3px}.championship-edit-slot.loading{visibility:hidden}.championship-edit-slot.loaded{visibility:visible}.championship-edit-fields{display:grid;grid-template-columns:1fr;gap:4px;min-width:0;flex:1}.championship-edit-slot[data-phase="groupStage"],.championship-edit-slot[data-phase="finalsStandard"]{grid-column:1/-1}.championship-edit-slot[data-phase="groupStage"] .championship-edit-fields,.championship-edit-slot[data-phase="finalsStandard"] .championship-edit-fields{grid-template-columns:minmax(0,1fr)}.championship-edit-fields .field{margin:0}.championship-edit-fields label{font-size:9px;margin-bottom:2px}.championship-edit-fields input{min-height:27px;height:27px;padding:3px 6px;font-size:10px}.championship-edit-heading{grid-column:1/-1;font-size:11px;font-weight:800;margin:3px 0}.championship-chart-editor{margin-top:14px;padding-top:12px;border-top:1px solid var(--line)}.championship-chart-editor>h4{margin:0 0 8px;font-size:13px;font-weight:800}.championship-chart-set-actions{grid-column:1/-1;justify-content:flex-end;margin-top:8px}.champ-group-edit-fields{display:grid;grid-template-columns:80px minmax(0,1fr);gap:8px;width:100%}.champ-group-edit-fields .field{margin:0}.champ-group-edit-fields input{width:100%;min-width:0;min-height:32px;height:32px;padding:4px 7px;font-size:11px}.championship-participant-form{grid-template-columns:repeat(2,minmax(0,1fr))}.championship-tabs{display:flex;gap:5px;margin:0 0 16px;padding:4px;border:1px solid var(--line);border-radius:7px;background:var(--surface)}.championship-tabs .rank-tab{flex:1}.championship-results-heading{margin:16px 0 10px;font-family:var(--display);font-size:14px}.championship-skill-row{display:grid;grid-template-columns:42px minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 12px;border-bottom:1px solid var(--line)}.championship-skill-rank,.championship-skill-value{font-family:var(--display);font-weight:800}.championship-skill-value{color:var(--accent)}.championship-result-performance{display:flex;align-items:center;gap:10px;padding:8px;border:1px solid var(--line);border-radius:6px;background:var(--surface)}.championship-result-performance-info{display:grid;gap:4px;min-width:0}.championship-result-performance-info strong{overflow-wrap:anywhere;font-size:12px}.championship-result-performance-info span{color:var(--muted);font-size:10px}.championship-results-user{display:block;padding:10px 0;border-bottom:1px solid var(--line)}.championship-results-user summary{font-size:12px;font-weight:700;cursor:pointer}.qualification-skill-editor{max-width:180px;margin-top:10px}.qualification-result-song{display:flex;align-items:center;gap:8px;min-width:0}.qualification-result-song strong{font-size:11px;line-height:1.2;min-height:2.4em;overflow-wrap:anywhere}.qualification-result-song .performance-jacket{width:34px;height:34px;flex-basis:34px}.qualification-score-list{display:grid;gap:8px;margin-top:12px}#adminCompetitionManagement>.admin-editor-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#adminCompetitionManagement>.admin-editor-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.qualification-score-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--line)} .qualification-score-fields{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}.qualification-score-row{padding:4px 0;gap:5px}.qualification-score-list{gap:4px;margin-top:6px}.qualification-score-field{gap:1px;font-size:7px}.participant-inline-edit{font-size:10px;min-height:24px;height:24px;padding:2px 5px;margin:3px 4px 0 0}.admin-management-dialog{width:min(760px,calc(100% - 18px))}.admin-management-dialog .dialog-content{padding:10px}.admin-management-dialog .admin-subsection{margin:0}.admin-management-dialog .admin-entry{padding:6px}.admin-management-dialog .registered-user-row{padding:6px}.qualification-score-field{display:grid;gap:3px;color:var(--muted);font-size:8px;font-weight:800} .qualification-score-field input{width:100%;min-width:0;min-height:22px;height:22px;padding:2px 3px;border:1px solid var(--line);border-radius:4px;background:var(--surface);color:var(--ink);font-size:11px}@media(max-width:520px){.qualification-score-row{grid-template-columns:1fr}}.qualification-score-row{grid-template-columns:minmax(0,1.35fr) minmax(0,1.6fr) 54px!important;align-items:center}.qualification-user-results{display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:8px;width:100%;min-width:0}.qualification-user-heading{display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:2px;width:100%;padding-bottom:7px}.qualification-user-name{font-size:12px;font-weight:800;overflow-wrap:anywhere}.qualification-user-skill{flex-shrink:0;font-size:11px;font-weight:900;color:var(--accent)}.qualification-result-song{min-height:40px}.qualification-result-song-info{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;align-self:stretch;gap:4px;min-width:0}.qualification-difficulty-picker,.qualification-difficulty-label{appearance:none;-webkit-appearance:none;display:inline-block;width:auto;max-width:100%;height:19px;min-height:19px;padding:1px 5px;border:0;border-radius:3px;background:#888;color:#fff;font-family:'Red Hat Display',sans-serif;font-size:8px;font-weight:900;line-height:1;text-align:center;text-align-last:center;cursor:pointer;box-shadow:none}.qualification-difficulty-picker option{background:var(--surface);color:var(--ink)}.qualification-difficulty-label{cursor:default}.qualification-perfect-value{display:block;min-height:20px;padding:3px 2px;color:var(--ink);font-size:10px;font-weight:900;font-variant-numeric:tabular-nums}.qualification-score-pp{min-width:48px;text-align:right;font-family:var(--display);font-size:10px;font-weight:900;color:var(--accent);font-variant-numeric:tabular-nums}.qualification-score-fields{grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}.qualification-score-field{font-size:7px}.qualification-score-field input{font-size:10px;min-height:20px;height:20px}.qualification-score-field input::placeholder{color:var(--muted);opacity:.8}@media(max-width:520px){.qualification-score-row{grid-template-columns:minmax(0,1fr) minmax(0,1.2fr) 46px!important}.qualification-result-song strong{font-size:10px}.qualification-score-pp{font-size:9px}}.championship-management-save{display:flex;justify-content:flex-end;align-items:center;gap:10px;padding-top:14px;margin-top:16px;border-top:1px solid var(--line)}.championship-schedule-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.championship-schedule-grid .field input{font-size:10px;min-height:28px;height:28px;padding:3px 5px}.championship-schedule-grid .field{margin:0}.championship-schedule-grid label{font-size:9px;margin-bottom:2px}.championship-schedule-grid input{min-height:30px;height:30px;padding:4px 6px;font-size:10px}@media(max-width:520px){.championship-edit-grid{grid-template-columns:1fr}.championship-schedule-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.championship-edit-slot img{width:46px;height:46px;flex-basis:46px}}body.championship-url-editing .championship-edit-grid{display:grid!important}.championship-edit-grid{display:grid!important}.championship-edit-fields{grid-template-columns:repeat(3,minmax(0,1fr))}.championship-edit-fields .field{min-width:0}.championship-edit-fields input{width:100%;min-width:0}
/* Championship card alignment and label placement */
.championship-chart{height:104px;min-height:104px;max-height:104px;align-items:stretch;}
.championship-jacket{width:104px;height:104px;flex:0 0 104px;}
@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@700;800;900&display=swap');
.championship-song-details{height:104px;min-height:0;justify-content:flex-start;padding:7px 9px;}
.championship-chart-source{position:absolute;top:6px;right:7px;z-index:3;align-self:auto;}
.championship-song-title{font-family:'Montserrat',sans-serif;font-weight:800;text-transform:uppercase}.champ-song-modal-info h2{font-family:'Montserrat',sans-serif;font-weight:800}.championship-song-meta{ text-transform:none!important;font-weight:500}.championship-song-details{position:relative;justify-content:flex-start;padding:7px 9px 27px}.championship-song-title{font-family:'Montserrat',sans-serif;font-weight:900;text-transform:uppercase;letter-spacing:-.025em}.champ-song-modal-info h2{font-family:'Montserrat',sans-serif;font-weight:900;letter-spacing:-.025em}.championship-song-meta{ text-transform:none!important;font-weight:500}.championship-song-difficulty{position:absolute;right:9px;bottom:7px;margin:0;padding:0;font-family:'Red Hat Display',sans-serif;font-size:13px;font-weight:900;line-height:1;text-transform:none;white-space:nowrap}.championship-chart-static{cursor:default!important}.championship-chart-static:hover{filter:none}.championship-song-dialog .dialog-top{justify-content:flex-end}.championship-song-dialog #champSongDialogClose{font-size:0;background:transparent;color:transparent;width:31px;height:31px;padding:0}.championship-song-dialog #champSongDialogClose::before{content:''}
@media(max-width:760px){.championship-chart{height:88px;min-height:88px;max-height:88px}.championship-jacket{width:88px;height:88px;flex-basis:88px}.championship-song-details{height:88px;padding:7px 7px}}
@media(max-width:420px){.championship-chart{height:76px;min-height:76px;max-height:76px}.championship-jacket{width:76px;height:76px;flex-basis:76px}.championship-song-details{height:76px;padding:6px}.championship-chart-source{top:4px;right:5px;font-size:8px}}

/* Championship typography refinement */
.championship-song-title{font-family:'Red Hat Display',sans-serif;font-size:clamp(16px,2.55vw,23px);font-weight:800;line-height:1.04;letter-spacing:-.025em}
.champ-song-modal-info h2{font-family:'Red Hat Display',sans-serif;font-size:clamp(25px,6.2vw,38px);font-weight:800;line-height:1.02;letter-spacing:-.025em}
.championship-song-meta{font-size:11.5px;font-weight:600;line-height:1.18;gap:2px}
.championship-chart-source{font-size:10px;font-weight:900;padding:3px 7px}
.championship-song-difficulty{font-family:'Red Hat Display',sans-serif;font-size:12px;font-weight:800}
.championship-song-title{font-family:'Montserrat',sans-serif;font-size:clamp(16px,2.55vw,23px);font-weight:900;line-height:1.04;letter-spacing:-.025em}.champ-song-modal-info h2{font-family:'Montserrat',sans-serif;font-size:clamp(25px,6.2vw,38px);font-weight:900;line-height:1.02;letter-spacing:-.025em}.championship-song-meta{font-size:12px;font-weight:700;line-height:1.2}.championship-chart-source{font-size:10px;font-weight:900;letter-spacing:.055em}.champ-song-modal-info div{font-size:13px;font-weight:700}.champ-song-difficulty-buttons{gap:5px;overflow:hidden}.champ-song-difficulty-button{font-size:clamp(8px,2.4vw,11px);font-weight:900;min-height:30px;padding:4px 3px}
.champ-song-modal-info div{font-size:13px;font-weight:700;line-height:1.3}
.champ-song-difficulty-button{font-size:13px;font-weight:900}

#champEditionWorkspace>.admin-editor-block.always-open>.admin-editor-grid{display:grid!important}#champEditionWorkspace>.admin-editor-block.always-open>.form-actions{display:flex!important}.championship-song-difficulty{text-transform:none!important}
.championship-season-card{padding:clamp(16px,3vw,28px);border:1px solid var(--season-border);background:var(--season-sheet);color:var(--season-ink);--season-sheet:#e5effb;--season-border:#b4cde8;--season-ink:#17385f;--season-accent:#2869ad}.championship-season-winter{--season-sheet:#e5effb;--season-border:#b4cde8;--season-ink:#17385f;--season-accent:#2869ad}.championship-season-spring{--season-sheet:#e7f3e5;--season-border:#b9d8b3;--season-ink:#24512d;--season-accent:#43874c}.championship-season-fall{--season-sheet:#f1e4df;--season-border:#d5b5a8;--season-ink:#5c3027;--season-accent:#8f4938}.championship-season-summer{--season-sheet:#faebd8;--season-border:#e9c79d;--season-ink:#75431c;--season-accent:#bd742b}.championship-season-title{margin:0;color:var(--season-accent);font-family:var(--display);font-size:clamp(30px,5vw,46px);font-weight:900;line-height:1.05;letter-spacing:-.04em}.championship-season-theme{margin-top:5px;color:var(--season-ink);font-size:13px;font-weight:700}.championship-phase-section{margin-top:22px;padding-top:16px;border-top:1px solid var(--season-border)}.championship-phase-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.championship-phase-heading h3,.championship-spotlight h3{margin:0;color:var(--season-accent);font-family:var(--display);font-size:19px;font-weight:800}.championship-countdown{font-family:var(--display);font-size:16px;font-weight:800;color:var(--season-accent);font-variant-numeric:tabular-nums}.championship-setlist-toggle{margin-top:12px;border-color:var(--season-border);background:transparent;color:var(--season-accent)}.championship-public-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}.championship-public-type{padding:10px 7px;border:1px solid var(--season-border);border-radius:5px;background:#ffffff55;color:var(--season-accent);font-size:10px;font-weight:900;text-align:center;letter-spacing:.03em}.championship-spotlight{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:18px;padding:0;border:0;border-radius:0;background:transparent}.championship-spotlight h3{margin:0;color:var(--season-accent);font-family:var(--display);font-size:19px;font-weight:800}.championship-spotlight .button{flex-shrink:0}.championship-discord-channel{margin-top:8px;color:var(--season-ink);font-size:11px;font-weight:700}.championship-season-card .championship-song-grid{margin-top:12px}.championship-season-card .championship-chart{border:1px solid var(--season-border)}.championship-season-card .championship-phase-section .championship-song-grid{grid-template-columns:repeat(2,minmax(0,1fr))}@media(max-width:600px){.championship-public-list{grid-template-columns:repeat(2,minmax(0,1fr))}.championship-season-card .championship-phase-section .championship-song-grid{grid-template-columns:1fr}}
</style>
</head>
<body>
<header class="topbar" id="topbar" data-user-watermark="">
<div class="topbar-inner">
<a class="brand" href="/" aria-label="XX! home"><img class="brand-icon" src="${escapeHtml(iconUrl)}" alt="" onerror="this.style.display='none'"><span>XX!</span></a>
<div class="header-actions" id="headerActions">
<button class="header-login" id="headerLogin" type="button">Log in</button>
<a class="header-link discord" id="discordNav" href="${escapeHtml(config.discordUrl)}" target="_blank" rel="noopener">Discord</a>
<a class="header-link sonolus" href="${escapeHtml(sonolusUrl)}" target="_blank" rel="noopener">Sonolus</a>
</div>
</div>
</header>
<section class="hero">
<div class="hero-banner"><img src="${escapeHtml(bannerUrl)}" alt="XX! banner" onerror="this.parentElement.parentElement.style.display='none'"></div>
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
<section class="join-section"><div><h2>XX! Community</h2><p>Join the community and play through Sonolus.</p></div><div class="join-actions"><a class="button discord" id="discordButton" href="${escapeHtml(config.discordUrl)}" target="_blank" rel="noopener">Discord ↗</a><a class="button sonolus" href="${escapeHtml(sonolusUrl)}" target="_blank" rel="noopener">Sonolus ↗</a></div></section>
</section>
<section class="page hidden" id="rankedPage">
<div class="page-heading"><div class="ranked-header-row"><div><h1>Ranked Match</h1><p>Season rankings and ranked performances.</p></div><select id="rankSeason" class="season-inline-select" aria-label="Ranked season"><option value="">Loading...</option></select></div></div>
<div class="rank-tabs" id="rankTabs"><button class="rank-tab active" type="button" data-rank-tab="leaderboard">Standings</button><button class="rank-tab" type="button" data-rank-tab="performances">Top performances</button><button class="rank-tab" type="button" data-rank-tab="calculator">PP calculator</button></div>
<section class="panel">
<div class="panel-heading"><div><h2 id="rankPanelTitle">Standings</h2><p id="rankPanelSubtitle">Season leaderboard.</p></div><div class="rank-controls"><select id="rankSort" class="hidden" aria-label="Sort performances"><option value="pp">Sort: PP</option><option value="date">Sort: Date</option></select></div></div>
<div id="rankContent"><div class="empty-state"><strong>Loading ranking</strong></div></div>
</section>
<section class="panel hidden" id="ppCalculatorPanel"><div class="panel-heading"><div><h2>PP calculator</h2></div></div>
<form id="ppCalculatorForm"><div class="pp-grid">
<div class="field"><label for="ppRating">Constant</label><input id="ppRating" type="number" min="1" max="60" step="0.1" value="31" required></div>
<div class="field"><label for="ppNoteCount">Note count</label><input id="ppNoteCount" type="number" min="1" step="1" value="1000" required></div>
<div class="field"><label for="ppDifficulty">Difficulty</label><select id="ppDifficulty"><option>MASTER</option><option>APPEND</option><option>EXPERT</option><option>HARD</option><option>NORMAL</option><option>EASY</option></select></div>

<div class="pp-input-judgments"><div class="field"><label for="ppPerfect">Perfect</label><input id="ppPerfect" type="number" min="0" step="1" value="1000" required></div><div class="field"><label for="ppGreat">Great</label><input id="ppGreat" type="number" min="0" step="1" value="0" required></div><div class="field"><label for="ppGood">Good</label><input id="ppGood" type="number" min="0" step="1" value="0" required></div><div class="field"><label for="ppBad">Bad</label><input id="ppBad" type="number" min="0" step="1" value="0" required></div><div class="field"><label for="ppMiss">Miss</label><input id="ppMiss" type="number" min="0" step="1" value="0" required></div><div class="field"><label for="ppCombo">Combo</label><input id="ppCombo" type="number" min="0" step="1" value="1000" required></div></div>

</div><div class="form-actions"><button class="button primary" type="submit">Calculate PP</button><span class="status" id="ppStatus" role="status"></span></div></form>
<div class="panel hidden" id="ppResultPanel" style="margin-top:14px"><div class="pp-result" id="ppResultValue">0.0 pp</div><div class="muted" id="ppResultDetails"></div></div></section>
<section class="panel player-summary hidden" id="myPlayerPanel"><div id="myPlayerContent"></div></section>
</section>
<section class="page hidden" id="championshipPage"><div class="page-heading"><div><h1>Championship</h1></div><button class="button primary hidden" id="championshipEditOpen" type="button">Edit</button></div><div class="championship-tabs"><button class="rank-tab active" type="button" data-champ-tab="overview">Overview</button><button class="rank-tab" type="button" data-champ-tab="results">Results</button></div><div id="championshipOverviewTab"><div id="championshipContent"><div class="empty-state">Loading Championship...</div></div></div><div id="championshipResultsTab" class="hidden"><div id="championshipResultsContent"><div class="empty-state">Loading results...</div></div><section class="panel hidden" id="championshipResultsAdmin"><div class="panel-heading"><div><h2>Results Management</h2><p>Enter qualification results and SK!LL values.</p></div></div><div class="field"><label for="champResultsEdition">Edition</label><select id="champResultsEdition"></select></div><div id="champResultsList" class="admin-entry-list"></div><div class="form-actions"><span class="status" id="champResultsSaveStatus" role="status"></span><button class="button primary" id="champResultsSave" type="button">Save results</button></div></section></div><section class="panel hidden" id="championshipManagement"><div class="panel-heading"><div><h2>Championship Management</h2><p>Manage editions, set lists, song pools, groups and participants.</p></div></div><div id="championshipAdminMount"></div><div class="championship-management-save"><span class="status" id="championshipAdminSaveStatus" role="status"></span><button class="button primary" id="championshipSaveAll" type="button">Save</button></div></section></section>
<section class="page hidden" id="settingsPage">
<div class="page-heading"><div><h1>Settings</h1><p>Account and display preferences.</p></div></div>
<section class="panel"><div class="panel-heading"><div><h2>Appearance</h2><p>Choose the website theme.</p></div></div><div class="field"><label for="themeSelect">Theme</label><select id="themeSelect" class="theme-select"><option value="light">Light</option><option value="dark">Dark</option><option value="system" selected>System</option></select></div></section>
<section class="panel" id="playerLoginPanel">
<div class="panel-heading"><div><h2>Player login</h2><p>Enter your handle to load your ranked profile.</p></div></div>
<form id="playerLoginForm"><div class="settings-grid"><div class="field"><label for="playerHandle">Sonolus handle</label><input id="playerHandle" type="text" inputmode="numeric" autocomplete="username" maxlength="24" placeholder="Player handle" required></div><div class="field hidden" id="adminPasswordField"><label for="adminPassword">Administrator password</label><input id="adminPassword" type="password" autocomplete="current-password"></div></div>
<div class="form-actions"><button class="button primary" id="playerLoginButton" type="submit">Log in</button><span class="status" id="playerLoginStatus" role="status"></span></div></form>
</section>
<section class="panel admin-panel hidden" id="adminPanel">
<div class="panel-heading"><div><h2>Administrator Panel</h2><p>Website and ranked data.</p></div><span class="admin-heading-status"><span class="admin-dot"></span> Authenticated</span></div>
<div class="admin-stats" id="adminStats"><div class="admin-stat"><span>Rooms</span><strong>—</strong></div><div class="admin-stat"><span>Posts</span><strong>—</strong></div><div class="admin-stat"><span>Ranked match users</span><strong>—</strong></div><div class="admin-stat"><span>Performances</span><strong>—</strong></div></div>
<div class="form-actions"><span class="status" id="adminStatus" role="status"></span></div>
<div class="admin-subsection"><div class="panel-heading"><div><h3>Active rooms</h3><p id="adminRoomsTotal"></p></div></div><div class="admin-room-list" id="adminRooms"></div></div><div class="admin-window" id="adminChampionshipWindow"><div class="admin-subsection"><div class="admin-editor-grid"><div class="field"><label for="champEditionSelect">Edition</label><select id="champEditionSelect"></select></div></div><div class="form-actions"><button class="button" id="champEditionNew" type="button">New edition</button><button class="button" id="champEditionEdit" type="button">Edit edition details</button><button class="button danger" id="champEditionDelete" type="button">Delete edition</button><span class="status" id="championshipAdminStatus" role="status"></span></div><div id="champEditionWorkspace" class="hidden"><div class="admin-editor-grid" id="champEditionDetails"><div class="field"><label for="champEditionName">Edition name</label><input id="champEditionName" maxlength="80" placeholder="WINTER 2027"></div><div class="field"><label for="champEditionTheme">Theme</label><input id="champEditionTheme" maxlength="120"></div></div><div class="admin-editor-block always-open"><h4>Schedule</h4><div class="admin-editor-grid championship-schedule-grid"><div class="field"><label for="champSpotStart">Spotlight start</label><input id="champSpotStart" type="datetime-local"></div><div class="field"><label for="champSpotEnd">Spotlight end</label><input id="champSpotEnd" type="datetime-local"></div><div class="field"><label for="champQualStart">Qualification start</label><input id="champQualStart" type="datetime-local"></div><div class="field"><label for="champQualEnd">Qualification end</label><input id="champQualEnd" type="datetime-local"></div><div class="field"><label for="champGroupPhaseStart">Group Phase start</label><input id="champGroupPhaseStart" type="datetime-local"></div><div class="field"><label for="champFinalDate">Final</label><input id="champFinalDate" type="datetime-local"></div></div></div><div class="admin-editor-block always-open"><h4>Group Phase</h4><div class="admin-editor-grid championship-schedule-grid"><div class="field"><label for="champGroupId">Group</label><input id="champGroupId" maxlength="2" placeholder="A" required></div><div class="field"><label for="champGroupDate">Date</label><input id="champGroupDate" type="datetime-local" required></div></div><div class="form-actions"><button class="button" id="champGroupAdd" type="button">Add group</button></div><div id="champGroupList" class="admin-entry-list"></div></div><div class="admin-editor-block always-open championship-chart-editor"><h4>Qualifications</h4><div id="champChartQualification" class="championship-edit-grid"></div></div><div class="admin-editor-block always-open championship-chart-editor"><h4>Group Stage</h4><div id="champChartGroupStage" class="championship-edit-grid"></div></div><div class="admin-editor-block always-open championship-chart-editor"><h4>Finals</h4><div id="champChartFinals" class="championship-edit-grid"></div></div></div></div></div><button class="button small" id="participantsOpen" type="button">Participants</button><dialog class="dialog admin-management-dialog" id="participantsDialog"><div class="dialog-inner"><div class="dialog-top"><strong>Participants</strong><button class="dialog-close" type="button" data-close-dialog="participantsDialog">×</button></div><div class="dialog-content"><div class="admin-subsection" id="adminCompetitionManagement"><div class="admin-editor-grid championship-participant-form"><div class="field"><label for="champParticipantEdition">Edition</label><select id="champParticipantEdition"></select></div><div class="field"><label for="champParticipantUser">Select user from User list</label><select id="champParticipantUser"></select></div><div class="field"><label for="champParticipantGroup">Group</label><select id="champParticipantGroup"></select></div><div class="field"><label for="champParticipantBracket">Finals bracket</label><select id="champParticipantBracket"><option value="">Not qualified</option><option value="upper">Upper Bracket</option><option value="lower">Lower Bracket</option></select></div></div><div class="form-actions"><button class="button" id="champParticipantAdd" type="button">Add participant</button></div><div id="champParticipantList" class="admin-entry-list"></div></div></div></div></dialog><button class="button small" id="userManagementOpen" type="button">User Management</button><dialog class="dialog admin-management-dialog" id="userManagementDialog"><div class="dialog-inner"><div class="dialog-top"><strong>User Management</strong><button class="dialog-close" type="button" data-close-dialog="userManagementDialog">×</button></div><div class="dialog-content"><div class="admin-subsection" id="adminUserManagement"><button class="button small" id="userEntryOpen" type="button">Add user</button><form id="userEntryForm" class="hidden"><div class="admin-editor-grid"><div class="field"><label for="userEntryHandle">Sonolus handle</label><input id="userEntryHandle" inputmode="numeric" maxlength="24" required></div><div class="field"><label for="userEntryName">Display name</label><input id="userEntryName" maxlength="48"></div><div class="field"><label for="userEntryDiscord">Discord UID</label><input id="userEntryDiscord" inputmode="numeric" maxlength="32" placeholder="Optional"></div><div class="field full"><label><input id="userEntryRankedMatch" type="checkbox" checked style="width:auto;min-height:auto;margin-right:6px"> Ranked Match</label></div></div><div class="form-actions"><button class="button primary" id="userEntrySave" type="submit">Add user</button><button class="button hidden" id="userEntryCancel" type="button">Cancel edit</button><span class="status" id="userDirectoryStatus" role="status"></span></div></form><p id="userDirectoryTotal" class="muted"></p><div id="userDirectoryList" class="registered-user-list"></div></div></div></div></dialog></section>
<section class="panel hidden" id="logoutSection">
<div class="form-actions" style="margin-top:0"><button class="button danger" id="playerLogout" type="button">Log out</button><span class="status" id="logoutStatus" role="status"></span></div>
</section>
</section>
</main>
<nav class="bottom-nav" aria-label="Main navigation">
<button class="bottom-tab active" type="button" data-page="home"><span class="tab-icon">⌂</span><span>Home</span></button>
<button class="bottom-tab" type="button" data-page="ranked"><span class="tab-icon"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg></span><span>Ranked</span></button>
<button class="bottom-tab" type="button" data-page="championship"><span class="tab-icon">✦</span><span>Championship</span></button>
<button class="bottom-tab" type="button" data-page="settings"><span class="tab-icon">⚙</span><span>Settings</span></button>
</nav>
<dialog class="dialog championship-song-dialog" id="champSongDialog"><div class="dialog-inner"><div class="dialog-top"><span class="dialog-category"></span><button class="dialog-close" id="champSongDialogClose" type="button">×</button></div><div class="dialog-content"><img class="champ-song-modal-jacket" id="champSongDialogJacket" alt=""><div class="champ-song-modal-info"><h2 id="champSongDialogTitle"></h2><div id="champSongDialogArtist"></div><div id="champSongDialogAuthor"></div></div><div class="champ-song-difficulty-buttons" id="champSongDialogDifficulty"></div></div></div></dialog><dialog class="dialog" id="loginDialog"><div class="dialog-inner"><div class="dialog-top"><span class="dialog-category">Player login</span><button class="dialog-close" id="loginDialogClose" type="button">×</button></div><div class="dialog-content"><form id="headerLoginForm"><div class="field"><label for="headerHandle">Sonolus handle</label><input id="headerHandle" type="text" inputmode="numeric" maxlength="24" required></div><div class="field hidden" id="headerPasswordField" style="margin-top:13px"><label for="headerPassword">Administrator password</label><input id="headerPassword" type="password" autocomplete="current-password"></div><div class="form-actions"><button class="button primary" id="headerLoginSubmit" type="submit">Log in</button><span class="status" id="headerLoginStatus" role="status"></span></div></form></div></div></dialog>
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
var SITE_BASE=${JSON.stringify(base)};
var UNKNOWN_JACKET='https://static.wikia.nocookie.net/projectsekai/images/d/d5/Unknownalbumart.png/revision/latest';
var PLACEHOLDER_JACKET="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23888' fill-opacity='.25'/%3E%3Ctext x='32' y='43' font-size='30' text-anchor='middle' fill='%23888'%3E%3F%3C/text%3E%3C/svg%3E";
var state={
posts:[],rooms:[],filter:'all',page:'home',rankTab:'leaderboard',championships:[],
rankData:null,handle:'',playerName:'',
playerData:null,adminToken:'',admin:false,theme:'system',
registeredUsers:[],playerNames:{},perfSort:'pp',
editingRegisteredHandle:'',seasons:[],expandedPerformance:''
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
var h=String((p&&(p.handle||p.playerHandle||p.userHandle||(p.player&&p.player.handle)||(p.user&&p.user.handle)))||fallbackHandle||'').trim();
return h;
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

var champAdminWindow=$('adminChampionshipWindow');if(champAdminWindow){champAdminWindow.classList.remove('admin-window','hidden');$('championshipAdminMount').appendChild(champAdminWindow);}function setPage(page){
if(!['home','ranked','championship','settings'].includes(page))page='home';
state.page=page;
$('homePage').classList.toggle('hidden',page!=='home');
$('rankedPage').classList.toggle('hidden',page!=='ranked');
$('championshipPage').classList.toggle('hidden',page!=='championship');
$('settingsPage').classList.toggle('hidden',page!=='settings');$('adminPanel').classList.toggle('hidden',!state.admin||page!=='settings');$('championshipManagement').classList.add('hidden');$('championshipEditOpen').classList.toggle('hidden',!state.admin||page!=='championship');
document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.getAttribute('data-page')===page));
if(page==='ranked'){
loadSeasons().then(()=>loadRanking());
if(state.handle)loadPlayerProfile();
}
if(page==='championship')loadChampionship();
if(page==='settings'&&state.admin)loadAdminDashboard();if(page==='championship'&&state.admin)loadChampionshipAdmin();
history.replaceState(null,'','#'+page);
}
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>{
setPage(b.getAttribute('data-page'));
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
$('adminPanel').classList.toggle('hidden',!state.admin||state.page!=='settings');$('championshipManagement').classList.add('hidden');$('championshipEditOpen').classList.toggle('hidden',!state.admin||state.page!=='championship');
$('createPostOpen').classList.toggle('hidden',!state.admin);
}
function updateAdminPasswordVisibility(inputId,fieldId){
var input=$(inputId);
var field=$(fieldId);
if(!input||!field)return;
var isAdmin=input.value.trim()==='163292';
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
if(handle==='163292'){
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
loadSeasons().then(()=>loadRanking());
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
if(!state.adminToken||state.handle!=='163292'){
state.admin=false;
updateHeader();
return Promise.resolve(false);
}
return api('/api/admin/session').then(data=>{
state.admin=data.handle==='163292';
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
if(n)n.href=url||'#';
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
setHref('discordNav',data.settings.discordUrl);
setHref('discordButton',data.settings.discordUrl);
if($('siteTitle'))$('siteTitle').value=data.settings.title||'';
if($('siteTagline'))$('siteTagline').value=data.settings.tagline||'';
if($('siteDescription'))$('siteDescription').value=data.settings.description||'';
if($('siteDiscord'))$('siteDiscord').value=data.settings.discordUrl||'';
}
renderPosts();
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
console.warn('Jacket failed to load:',url);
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
loadRanking();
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
function loadRanking(){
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
$('ppCalculatorPanel').classList.toggle('hidden',tab!=='calculator');
$('rankContent').classList.toggle('hidden',tab==='calculator');
$('rankPanelTitle').textContent=tab==='leaderboard'?'Standings':tab==='performances'?'Top performances':'PP calculator';
$('rankPanelSubtitle').textContent=tab==='leaderboard'?'Season leaderboard.':tab==='performances'?'Top ranked performances for the selected season.':'';
$('rankSort').classList.toggle('hidden',tab!=='performances');$('rankPanelTitle').parentElement.parentElement.classList.toggle('hidden',tab==='calculator');
if(tab!=='calculator')loadRanking();
}
$('rankTabs').addEventListener('click',e=>{
var b=e.target.closest('[data-rank-tab]');
if(b)setRankTab(b.getAttribute('data-rank-tab'));
});


function updatePPPerfect(){var nc=Number($('ppNoteCount').value),other=Number($('ppGreat').value)+Number($('ppGood').value)+Number($('ppBad').value)+Number($('ppMiss').value);if(document.activeElement!==$('ppPerfect'))$('ppPerfect').value=Math.max(0,nc-other);}
['ppNoteCount','ppGreat','ppGood','ppBad','ppMiss'].forEach(id=>$(id).addEventListener('input',updatePPPerfect));
$('ppCalculatorForm').addEventListener('submit',function(e){
e.preventDefault();
var payload={rating:Number($('ppRating').value),noteCount:Number($('ppNoteCount').value),perfect:Number($('ppPerfect').value),great:Number($('ppGreat').value),good:Number($('ppGood').value),bad:0,miss:Number($('ppBad').value)+Number($('ppMiss').value),combo:Number($('ppCombo').value),difficulty:$('ppDifficulty').value};
setStatus($('ppStatus'),'Calculating...',null,0);
api('/api/pp/calculate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).then(result=>{
$('ppResultPanel').classList.remove('hidden');
$('ppResultValue').textContent=numberText(result.pp,1)+' pp';
var totalPerfect=Number($('ppPerfect').value),totalGreat=Number($('ppGreat').value),totalGood=Number($('ppGood').value),missed=Number($('ppBad').value)+Number($('ppMiss').value),rawScore=totalPerfect*3+totalGreat*2+totalGood;
$('ppResultDetails').innerHTML='<div class="pp-result-card"><div class="pp-result-grade">'+(totalPerfect===Number($('ppNoteCount').value)&&missed===0?'ALL PERFECT':missed===0?'FULL COMBO':'CLEAR')+'</div><div class="pp-result-metrics"><div><strong>Constant Value • '+numberText(Number($('ppRating').value),2)+'</strong><strong>Chart Weight • '+numberText(result.chartWeight,1)+'pp</strong></div><strong>'+numberText(result.chartWeight,2)+'</strong></div><div class="pp-result-rates"><span>AIM • '+numberText(result.aim*100,1)+'%</span><span>ARC • '+numberText(result.arc*100,1)+'%</span><span>SKILL • '+numberText(result.skill*100,1)+'%</span></div><div class="pp-result-score">Ranked Match • '+intText(rawScore)+'</div></div>';
setStatus($('ppStatus'),'Calculated.','success');
}).catch(err=>setStatus($('ppStatus'),err.message||'Could not calculate PP.','error'));
});
var championshipPreviewAudios=[];
function fadeChampionshipPreviews(){
championshipPreviewAudios=championshipPreviewAudios.filter(function(audio){
if(audio.paused||audio.ended){audio.pause();return false;}
if(audio._champFadeTimer)return true;
var start=audio.volume,steps=20,current=0,interval=setInterval(function(){current++;audio.volume=Math.max(0,start*(1-current/steps));if(current>=steps){clearInterval(interval);audio._champFadeTimer=null;audio.pause();audio.removeAttribute('src');audio.load();championshipPreviewAudios=championshipPreviewAudios.filter(function(item){return item!==audio;});}},50);audio._champFadeTimer=interval;
return true;
});
}
function formatChampionshipDifficultyLabel(difficulty,rating){var name=String(difficulty||'').replace(/^#/,'').trim().toUpperCase();if(!name)return '';var hasRating=rating!==null&&rating!==undefined&&String(rating).trim()!=='';var level=hasRating?Number(rating):NaN;return name+(Number.isFinite(level)?' Lvl.'+String(level):'');}
function openChampionshipSong(chart,phase,slot,type){
var dialog=$('champSongDialog'),jacket=$('champSongDialogJacket'),title=$('champSongDialogTitle'),artist=$('champSongDialogArtist'),author=$('champSongDialogAuthor'),buttons=$('champSongDialogDifficulty');
var choices=[chart].concat(chart.alternateCharts||[]).filter(x=>x&&x.url);
fadeChampionshipPreviews();
dialog.className='dialog championship-song-dialog championship-type-'+(type||'custom');buttons.textContent='';jacket.src=chart.jacketUrl||'https://static.wikia.nocookie.net/projectsekai/images/d/d5/Unknownalbumart.png/revision/latest?cb=20260205100138';title.textContent=chart.title||'';artist.textContent=chart.artists||'';author.textContent=chart.author||'';
choices.forEach(function(item){var label=formatChampionshipDifficultyLabel(item.difficulty||'DIFFICULTY',item.rating),button=make('a','champ-song-difficulty-button',label);button.href=item.url;button.target='_blank';button.rel='noopener';buttons.appendChild(button);});
var preview=chart.previewUrl||'';if(preview){var audio=new Audio(preview);audio.preload='auto';audio.volume=1;championshipPreviewAudios.push(audio);audio.play().catch(function(){championshipPreviewAudios=championshipPreviewAudios.filter(function(item){return item!==audio;});});}
dialog.showModal();
}
$('champSongDialog').addEventListener('close',fadeChampionshipPreviews);
$('champSongDialog').addEventListener('click',function(event){if(event.target===this)this.close();});
function renderChampionshipChart(chart,phase,index){
var type=phase==='qualification'?(index<2?'spotlight':index===2?'official':'custom'):'custom',clickable=Boolean(chart&&String(chart.url||'').trim());
var row=make('div','championship-chart championship-type-'+type),img=make('img','championship-jacket'),body=make('div','championship-song-details'),source=make('span','championship-chart-source'),title=make('strong','championship-song-title',chart.title||''),meta=make('div','championship-song-meta'),difficultyLabel=formatChampionshipDifficultyLabel(chart.difficulty,chart.rating);
if(clickable){row.tabIndex=0;row.setAttribute('role','button');row.setAttribute('aria-label','View song details');row.addEventListener('click',function(){openChampionshipSong(chart,phase,'',type);});row.addEventListener('keydown',function(event){if(event.key==='Enter'||event.key===' '){event.preventDefault();openChampionshipSong(chart,phase,'',type);}});}else{row.classList.add('championship-chart-static');row.removeAttribute('role');}
source.textContent=type==='spotlight'?'SPOTLIGHT':type==='official'?'OFFICIAL CHART':'CUSTOM CHART';img.src=chart.jacketUrl||'https://static.wikia.nocookie.net/projectsekai/images/d/d5/Unknownalbumart.png/revision/latest?cb=20260205100138';img.alt='';img.loading='lazy';
if(chart.artists)meta.appendChild(make('span','',chart.artists));if(chart.author&&type!=='official')meta.appendChild(make('span','',chart.author));body.append(source,title);if(meta.childNodes.length)body.appendChild(meta);if(difficultyLabel)body.appendChild(make('div','championship-song-difficulty',difficultyLabel));row.append(img,body);return row;
}
function renderChampionshipGrid(charts,phase,startIndex){var grid=make('div','championship-song-grid');charts.forEach((chart,index)=>grid.appendChild(renderChampionshipChart(chart,phase,(startIndex||0)+index)));return grid;}
function formatChampionshipDate(value){if(!value)return 'Date to be announced';var d=new Date(value);if(!Number.isFinite(d.getTime()))return 'Date to be announced';return d.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});}
$('champSongDialogClose').addEventListener('click',function(){$('champSongDialog').close();});
$('champSongDialog').addEventListener('close',fadeChampionshipPreviews);
function championshipSeasonKey(name){var n=String(name||'').toUpperCase();return n.indexOf('WINTER')===0?'winter':n.indexOf('SPRING')===0?'spring':n.indexOf('SUMMER')===0?'summer':n.indexOf('FALL')===0||n.indexOf('AUTUMN')===0?'fall':'default';}
function championshipCountdown(period){var start=Date.parse(period&&period.startsAt||'');if(!Number.isFinite(start)||start<=Date.now())return null;var el=make('div','championship-countdown');el.dataset.countdown=String(start);return el;}
function updateChampionshipCountdowns(){document.querySelectorAll('[data-countdown]').forEach(function(el){var ms=Number(el.dataset.countdown)-Date.now();if(ms<=0){el.textContent='Starting now';return;}var d=Math.floor(ms/86400000),h=Math.floor(ms%86400000/3600000),m=Math.floor(ms%3600000/60000),sec=Math.floor(ms%60000/1000);el.textContent=(d?d+'d ':'')+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0');});}
if(!window.championshipCountdownTimer)window.championshipCountdownTimer=setInterval(updateChampionshipCountdowns,1000);
function championshipPublicSetList(charts,phase,startIndex){var list=make('div','championship-public-list');charts.forEach(function(chart,index){var type=phase==='qualification'?(index+(startIndex||0)<2?'SPOTLIGHT':index+(startIndex||0)===2?'OFFICIAL CHART':'CUSTOM CHART'):'CUSTOM CHART';list.appendChild(make('div','championship-public-type',type));});return list;}
function championshipPhaseSection(card,title,sets,phase,showDetails,countdownPeriod){var section=make('section','championship-phase-section'),head=make('div','championship-phase-heading');head.appendChild(make('h3','',title));var countdown=championshipCountdown(countdownPeriod);if(countdown){countdown.textContent='';head.appendChild(countdown);}section.appendChild(head);var visibleSets=(sets||[]).filter(set=>set.charts&&set.charts.length);if(visibleSets.length>1)visibleSets.forEach(set=>section.appendChild(make('h4','',set.title)));visibleSets.forEach(set=>{var charts=showDetails?set.charts:set.charts.map(function(chart){return Object.assign({},chart,{url:'',title:'',artists:'',author:'',difficulty:'',rating:null,jacketUrl:UNKNOWN_JACKET,previewUrl:'',alternateUrls:[]});});section.appendChild(renderChampionshipGrid(charts,phase,set.startIndex||0));});card.appendChild(section);}
function renderChampionship(){
var root=$('championshipContent');root.textContent='';$('championshipEditOpen').classList.toggle('hidden',!state.admin);
if(!state.championships.length){root.appendChild(make('div','empty-state','No active Championship editions have been published yet.'));return;}
state.championships.forEach(function(edition){
var card=make('section','panel championship-season-card'),periods=edition.periods||{},season=championshipSeasonKey(edition.name),q=edition.qualification||{},gs=edition.groupStage||{},fs=edition.finalsCharts||{},participants=edition.participants||[],participant=participants.find(p=>String(p.handle)===String(state.handle)),groups=edition.groups||[],myGroup=participant&&groups.find(g=>String(g.id)===String(participant.groupId)),myGroupPeriod=myGroup&&(myGroup.period||periods.groups&&periods.groups[myGroup.id])||null,visibility=edition.chartVisibility||{};
card.classList.add('championship-season-'+season);
var spotlightStart=Date.parse(periods.spotlight&&periods.spotlight.startsAt||''),spotlightEnd=Date.parse(periods.spotlight&&periods.spotlight.endsAt||''),spotlightLive=Number.isFinite(spotlightStart)&&Number.isFinite(spotlightEnd)&&Date.now()>=spotlightStart&&Date.now()<=spotlightEnd;
card.append(make('h2','championship-season-title',edition.name),make('div','championship-meta championship-season-theme',edition.theme||''));
if(spotlightLive){var spotlight=make('div','championship-spotlight');spotlight.appendChild(make('h3','','Spotlight Submission'));var browse=make('a','button primary','Browse');browse.href='https://discord.gg/9zgRFWaeU';browse.target='_blank';browse.rel='noopener';spotlight.appendChild(browse);card.appendChild(spotlight);}
var qA=q.A||[],qB=q.B||[],qSets=[{title:'Set A',charts:qA,startIndex:0},{title:'Set B',charts:qB,startIndex:qA.length}];
var qualificationStarted=Date.parse(periods.qualification&&periods.qualification.startsAt||'');if(qA.length||qB.length)championshipPhaseSection(card,'Qualification Phase',qSets,'qualification',state.admin||(Number.isFinite(qualificationStarted)&&Date.now()>=qualificationStarted),periods.qualification);
var groupA=gs.A||[],groupB=gs.B||[],groupSets=[{title:'Set A',charts:groupA},{title:'Set B',charts:groupB}],groupEnded=Date.parse(myGroupPeriod&&myGroupPeriod.endsAt||'');
if(groupA.length||groupB.length)championshipPhaseSection(card,myGroup?'Group '+myGroup.id:'Group Phase',groupSets,'group',state.admin||(Boolean(myGroup)&&Number.isFinite(groupEnded)&&Date.now()>=groupEnded),participant&&myGroup?myGroupPeriod:periods.groupPhase||null);
var standard=fs.standard||[],legacyLower=fs.lower||[],finalA=standard.length||legacyLower.length?Array.from({length:4},function(_,i){var configured=standard[i],legacy=legacyLower[i];return configured&&String(configured.url||'').trim()?configured:legacy||configured||{id:'F'+(i+1),url:'',title:'',jacketUrl:''};}):[],finalB=fs.upper||[],finalSets=[];
if(finalA.length)finalSets.push({title:finalB.length?'Set A · Lower Bracket':'Set A',charts:finalA});
if(finalB.length)finalSets.push({title:finalA.length?'Set B · Upper Bracket':'Set B',charts:finalB});
var finalsEnded=Date.parse(periods.finals&&periods.finals.endsAt||'');if(finalSets.length)championshipPhaseSection(card,'Finals',finalSets,'finals',state.admin||(Number.isFinite(finalsEnded)&&Date.now()>=finalsEnded),periods.finals);
root.appendChild(card);
});updateChampionshipCountdowns();
}
function qualificationSkill(participant){var performances=(participant.qualificationScores||[]).map(function(x){return Number(x.pp);}).filter(function(x){return Number.isFinite(x)&&x>=0;}).sort(function(x,y){return y-x;}).slice(0,6);return performances.reduce(function(total,value,index){return total+Math.pow(0.6,index)*value;},0);}\nfunction renderPublicChampResults(){var root=$('championshipResultsContent');if(!root)return;root.textContent='';(state.championships||[]).forEach(function(ed){var period=ed.periods&&ed.periods.qualification||{},end=Date.parse(period.endsAt||''),start=Date.parse(period.startsAt||''),over=Number.isFinite(end)&&Date.now()>=end,started=Number.isFinite(start)&&Date.now()>=start,users=ed.participants||[],charts=[...(ed.qualification&&ed.qualification.A||[]),...(ed.qualification&&ed.qualification.B||[])],card=make('section','panel championship-season-card');card.appendChild(make('h2','championship-season-title',ed.name));if(!started&&!state.admin){card.appendChild(make('div','empty-state','Qualification results will appear when the round starts.'));root.appendChild(card);return;}if(state.admin||over){var sorted=users.slice().sort((a,b)=>qualificationSkill(b)-qualificationSkill(a)),ranking=make('div','championship-skill-ranking');ranking.appendChild(make('h3','championship-results-heading','SK!LL'));sorted.forEach(function(p,i){var row=make('div','championship-skill-row');row.append(make('strong','championship-skill-rank','#'+(i+1)),make('span','championship-skill-user',(p.displayName||p.handle)),make('strong','championship-skill-value',qualificationSkill(p)>0?Math.round(qualificationSkill(p)):'—'));ranking.appendChild(row);});card.appendChild(ranking);}if(!over&&!state.admin){var own=users.find(p=>String(p.handle)===String(state.handle));if(own){card.appendChild(make('h3','championship-results-heading','Your qualification performances'));card.appendChild(renderQualificationPerformanceCard(own,charts));}else card.appendChild(make('div','empty-state','Your participant entry has not been added yet.'));}var groupEnd=Math.max(0,...(ed.groups||[]).map(g=>Date.parse((g.period||ed.periods&&ed.periods.groups&&ed.periods.groups[g.id]||{}).endsAt||'')).filter(Number.isFinite)),groupOver=groupEnd>0&&Date.now()>=groupEnd+30*60*1000,finalEnd=Date.parse(ed.periods&&ed.periods.finals&&ed.periods.finals.endsAt||''),finalOver=Number.isFinite(finalEnd)&&Date.now()>=finalEnd;[['group','Group Stage',groupOver],['finals','Finals',finalOver]].forEach(function(phase){if(!phase[2]&&!state.admin)return;var records=[];users.forEach(function(p){(p.results||[]).filter(r=>r.phase===phase[0]).forEach(function(r){records.push({participant:p,result:r});});});if(!records.length)return;var section=make('section','championship-round-results');section.appendChild(make('h3','championship-results-heading',phase[1]+' Results'));records.forEach(function(entry){var row=make('div','championship-round-result');row.append(make('strong','',entry.result.label||'Untitled song'),make('span','',(entry.participant.displayName||entry.participant.handle)+' · '+entry.result.value+(entry.result.note?' · '+entry.result.note:'')));section.appendChild(row);});card.appendChild(section);});if(state.admin){var all=make('div','championship-results-users');all.appendChild(make('h3','championship-results-heading','Qualification results'));users.forEach(function(p){var details=make('details','championship-results-user');details.appendChild(make('summary','',(p.displayName||p.handle)+' · '+p.handle));details.appendChild(renderQualificationPerformanceCard(p,charts));all.appendChild(details);});card.appendChild(all);}root.appendChild(card);});if(!(state.championships||[]).length)root.appendChild(make('div','empty-state','No active Championship editions have been published yet.'));}function renderQualificationPerformanceCard(p,charts){var box=make('div','championship-performance-list'),visibleCharts=(charts||[]).filter(function(song){var title=String(song&&song.title||'').trim();return title&&title.toLowerCase()!=='untitled song';}),shown=0,diffColors={easy:'#58a85a',normal:'#4b9bd8',hard:'#e6b83f',expert:'#e45b58',master:'#9b62c9',append:'#c05ca8'};visibleCharts.forEach(function(song){var score=(p.qualificationScores||[]).find(x=>x.chartId===song.id);if(!score)return;var fields=['great','good','miss','combo'],hasResult=fields.some(function(key){return score[key]!==null&&score[key]!==undefined&&score[key]!=='';});if(!hasResult)return;var difficulty=String(score.difficulty||song.difficulty||'').toLowerCase(),color=diffColors[difficulty]||'#888',noteCount=Number(score.noteCount||song.noteCount),hasCombo=score.combo!==null&&score.combo!==undefined&&score.combo!=='',perfect=hasCombo&&noteCount>0?Math.max(0,noteCount-Number(score.great||0)-Number(score.good||0)-Number(score.miss||0)):null,row=make('div','championship-result-performance'),img=make('img'),info=make('div','championship-result-performance-info');row.style.borderColor=color;row.style.borderLeft='4px solid '+color;row.style.background='linear-gradient(90deg,'+color+'18, var(--surface) 42%)';img.className='performance-jacket';img.alt='';img.loading='lazy';img.src=song.jacketUrl||'https://static.wikia.nocookie.net/projectsekai/images/d/d5/Unknownalbumart.png/revision/latest?cb=20260205100138';info.append(make('strong','',song.title));if(difficulty){var tag=make('span','qualification-difficulty-label',difficulty.toUpperCase());tag.style.background=color;tag.style.color='#fff';tag.style.justifySelf='start';info.append(tag);}var parts=[];if(perfect!==null)parts.push(perfect+' Perfect');parts.push(Number(score.great||0)+' Great',Number(score.good||0)+' Good',Number(score.miss||0)+' Miss');if(hasCombo)parts.push(Number(score.combo||0)+' Combo');info.append(make('span','',parts.join(' · ')));row.append(img,info);box.appendChild(row);shown++;});if(!shown)box.appendChild(make('div','empty-state','No qualification results recorded yet.'));return box;}
function loadChampionship(){
$('championshipContent').textContent='Loading Championship...';
return api('/api/championship').then(data=>{state.championships=Array.isArray(data.editions)?data.editions:[];renderChampionship();renderPublicChampResults();if(state.admin)renderChampResults();}).catch(err=>{$('championshipContent').textContent=err.message||'Could not load Championship.';});
}
var adminUsers=[],champStore={editions:[]},editingUserHandle='';state.champUrlEditMode=false;
function selectedEdition(){return (champStore.editions||[]).find(e=>e.code===$('champEditionSelect').value)||null;}
function blankPeriod(){return {startsAt:'',endsAt:''};}
function seasonDefaultPeriods(name){var m=String(name||'').trim().match(/^(WINTER|SPRING|SUMMER|FALL|AUTUMN)\\s+(20\\d{2})$/i);if(!m)return {spotlight:blankPeriod(),qualification:blankPeriod()};var y=Number(m[2]),first=({WINTER:12,SPRING:3,SUMMER:6,FALL:9,AUTUMN:9})[m[1].toUpperCase()],fy=first===12?y-1:y;function dt(month,day,time){var year=first===12&&month<=2?y:fy,d=new Date(Date.UTC(year,month-1,day));return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'-'+String(d.getUTCDate()).padStart(2,'0')+'T'+time+'Z';}function period(a,b){return {startsAt:new Date(a).toISOString(),endsAt:new Date(b).toISOString()};}return {spotlight:period(dt(first,1,'12:00'),dt(first,26,'23:59')),qualification:period(dt(first===12?1:first+1,1,'01:00'),dt(first===12?2:first+2,6,'23:59'))};}function blankEdition(code,name){var defaults=seasonDefaultPeriods(name);return {code:code,name:name,theme:'',active:true,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),periods:{spotlight:defaults.spotlight,qualification:defaults.qualification,groupPhase:blankPeriod(),groups:{},finals:blankPeriod()},qualification:{enabled:false,A:[],B:[]},groupStage:{enabled:false,A:[],B:[]},finalsCharts:{separateBrackets:false,standard:[],upper:[],lower:[]},groups:[],participants:[]};}
function localDateValue(v){if(!v)return '';var d=new Date(v);if(isNaN(d.getTime()))return '';return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'-'+String(d.getUTCDate()).padStart(2,'0')+'T'+String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0');}
function isoDateValue(v){return v?new Date(v+'Z').toISOString():'';}
function syncEditionSelect(){var sel=$('champEditionSelect'),old=sel.value;sel.textContent='';var none=make('option','','Select edition');none.value='';sel.appendChild(none);champStore.editions.forEach(ed=>{var o=make('option','',ed.name);o.value=ed.code;sel.appendChild(o);});if(old&&champStore.editions.some(ed=>ed.code===old))sel.value=old;else{var latest=champStore.editions.slice().sort((a,b)=>Date.parse(b.createdAt||b.updatedAt||0)-Date.parse(a.createdAt||a.updatedAt||0))[0];sel.value=latest?latest.code:'';}syncParticipantEditionSelect();fillEditionFields();syncUserSelects();syncChampResultsEdition();renderChampResults();}
function syncParticipantEditionSelect(){var sel=$('champParticipantEdition');if(!sel)return;var old=sel.value,main=selectedEdition(),target=(champStore.editions||[]).find(e=>e.code===old)||main;sel.textContent='';(champStore.editions||[]).forEach(ed=>{var o=make('option','',ed.name);o.value=ed.code;sel.appendChild(o);});sel.value=target?target.code:'';}function fillEditionFields(){var ed=selectedEdition();$('champEditionWorkspace').classList.toggle('hidden',!ed);var ids=['champEditionName','champEditionTheme','champSpotStart','champSpotEnd','champQualStart','champQualEnd','champGroupPhaseStart','champFinalDate','champGroupId','champGroupDate','champParticipantUser','champParticipantGroup','champParticipantEdition','champParticipantBracket'];ids.forEach(id=>{var el=$(id);if(el)el.disabled=!ed;});['champEditionDelete','champGroupAdd'].forEach(id=>$(id).disabled=!ed);if(!ed){ids.forEach(id=>{var el=$(id);if(el)el.value='';});$('champChartQualification').textContent='';$('champChartGroupStage').textContent='';$('champChartFinals').textContent='';$('champGroupList').textContent='';$('champParticipantList').textContent='';$('champResultsList').textContent='';syncUserSelects();return;}$('champEditionName').value=ed.name;$('champEditionTheme').value=ed.theme||'';$('champSpotStart').value=localDateValue(ed.periods&&ed.periods.spotlight&&ed.periods.spotlight.startsAt);$('champSpotEnd').value=localDateValue(ed.periods&&ed.periods.spotlight&&ed.periods.spotlight.endsAt);$('champQualStart').value=localDateValue(ed.periods&&ed.periods.qualification&&ed.periods.qualification.startsAt);$('champQualEnd').value=localDateValue(ed.periods&&ed.periods.qualification&&ed.periods.qualification.endsAt);$('champGroupPhaseStart').value=localDateValue(ed.periods&&ed.periods.groupPhase&&ed.periods.groupPhase.startsAt);$('champFinalDate').value=localDateValue(ed.periods&&ed.periods.finals&&ed.periods.finals.startsAt);renderChampCharts();renderChampGroups();renderChampParticipants();renderChampResults();}
function syncUserSelects(){syncParticipantEditionSelect();var target=participantEdition(),user=$('champParticipantUser'),old=user.value;user.textContent='';adminUsers.forEach(u=>{var o=make('option','',(u.displayName||u.handle)+' · '+u.handle);o.value=u.handle;user.appendChild(o);});if(old)user.value=old;var group=$('champParticipantGroup'),gOld=group.value;group.textContent='';var none=make('option','','Unassigned');none.value='';group.appendChild(none);(target&&target.groups||[]).forEach(g=>{var o=make('option','',g.name||('Group '+g.id));o.value=g.id;group.appendChild(o);});var bracket=$('champParticipantBracket'),selected=target&&(target.participants||[]).find(p=>p.handle===user.value);group.value=selected?selected.groupId||'':'';if(bracket)bracket.value=selected?selected.finalsBracket||'':'';}
function championshipJacketForUrl(url){if(!url)return '';for(var edition of state.championships||[]){var pools=[...(edition.qualification&&edition.qualification.A||[]),...(edition.qualification&&edition.qualification.B||[]),...(edition.groupStage&&edition.groupStage.A||[]),...(edition.groupStage&&edition.groupStage.B||[]),...(edition.finalsCharts&&edition.finalsCharts.standard||[]),...(edition.finalsCharts&&edition.finalsCharts.upper||[]),...(edition.finalsCharts&&edition.finalsCharts.lower||[])];var match=pools.find(chart=>chart&&chart.url===url);if(match&&match.jacketUrl)return match.jacketUrl;}return '';}
function chartArray(ed,phase,set){if(phase==='qualification'||phase==='groupStage'){ed[phase]=ed[phase]||{enabled:false,A:[],B:[]};ed[phase].A=ed[phase].A||[];ed[phase].B=ed[phase].B||[];return ed[phase][set];}ed.finalsCharts=ed.finalsCharts||{separateBrackets:false,standard:[],upper:[],lower:[]};ed.finalsCharts.standard=ed.finalsCharts.standard||[];ed.finalsCharts.upper=ed.finalsCharts.upper||[];return set==='B'?ed.finalsCharts.upper:ed.finalsCharts.standard;}
function hasChartSetB(ed,phase){return phase==='finalsStandard'?(ed.finalsCharts&&ed.finalsCharts.upper||[]).length>0:(ed[phase]&&ed[phase].B||[]).length>0;}
function renderChampCharts(){var ed=selectedEdition();if(!ed)return;var phases=[{key:'qualification',root:$('champChartQualification')},{key:'groupStage',root:$('champChartGroupStage')},{key:'finalsStandard',root:$('champChartFinals')}];phases.forEach(function(item){var root=item.root;root.textContent='';var setB=hasChartSetB(ed,item.key),count=item.key==='finalsStandard'?4:6,sets=['A'].concat(setB?['B']:[]);sets.forEach(function(set){if(setB)root.appendChild(make('div','championship-edit-heading',item.key==='finalsStandard'?(set==='A'?'Set A · Lower Bracket':'Set B · Upper Bracket'):'Set '+set));var arr=chartArray(ed,item.key,set);for(var i=0;i<count;i++){var chart=arr[i]||{},slot=make('div','championship-edit-slot'),img=make('img'),fields=make('div','championship-edit-fields'),prefix=item.key==='qualification'?'Q':item.key==='groupStage'?'G':'F',slotName=prefix+(i+1),urlField=make('div','field'),urlLabel=make('label','',slotName),urlInput=make('input');slot.dataset.phase=item.key;slot.classList.add('loading');img.alt=slotName+' jacket';img.decoding='async';img.loading='eager';var fallback='https://static.wikia.nocookie.net/projectsekai/images/d/d5/Unknownalbumart.png/revision/latest?cb=20260205100138',jacket=chart.jacketUrl||championshipJacketForUrl(chart.url)||fallback;img.onload=function(target){return function(){target.classList.remove('loading');target.classList.add('loaded');};}(slot);img.onerror=function(target){return function(){if(this.dataset.fallbackApplied!=='1'&&this.src!==fallback){this.dataset.fallbackApplied='1';this.src=fallback;}else{target.classList.remove('loading');target.classList.add('loaded');}};}(slot);img.src=jacket;urlInput.type='url';urlInput.placeholder='Sonolus URL';urlInput.value=chart.url||'';urlInput.addEventListener('change',function(index,chartSet,phase,targetImage,targetSlot){return function(){var a=chartArray(selectedEdition(),phase,chartSet),entry=a[index]||{id:'chart-'+chartSet+'-'+(index+1),url:'',title:'',jacketUrl:''};entry.url=this.value.trim();a[index]=entry;targetSlot.classList.add('loading');targetSlot.classList.remove('loaded');targetImage.dataset.fallbackApplied='0';targetImage.src=championshipJacketForUrl(entry.url)||fallback;saveChampStore('Chart URL changed.');};}(i,set,item.key,img,slot));urlField.append(urlLabel,urlInput);fields.appendChild(urlField);if(item.key==='qualification'){var alt=Array.isArray(chart.alternateUrls)?chart.alternateUrls:[];for(var n=0;n<2;n++){var altField=make('div','field'),altLabel=make('label','',slotName+'.'+(n+2)),altInput=make('input');altInput.type='url';altInput.placeholder='Sonolus URL';altInput.value=alt[n]||'';altInput.addEventListener('change',function(index,chartSet,altIndex){return function(){var a=chartArray(selectedEdition(),'qualification',chartSet),entry=a[index]||{id:'chart-'+chartSet+'-'+(index+1),url:'',title:'',jacketUrl:''},urls=Array.isArray(entry.alternateUrls)?entry.alternateUrls.slice(0,2):[];urls[altIndex]=this.value.trim();entry.alternateUrls=urls;a[index]=entry;saveChampStore('Alternate difficulty URL changed.');};}(i,set,n));altField.append(altLabel,altInput);fields.appendChild(altField);}}slot.append(img,fields);root.appendChild(slot);}});var controls=make('div','form-actions championship-chart-set-actions'),add=make('button','button small','Add Set'),remove=make('button','button small danger','Remove Set');add.type=remove.type='button';add.classList.toggle('hidden',setB);remove.classList.toggle('hidden',!setB);add.addEventListener('click',function(){var target=chartArray(ed,item.key,'B');for(var i=0;i<count;i++)if(!target[i])target[i]={id:'chart-B-'+(i+1),url:'',title:'',jacketUrl:''};if(item.key==='finalsStandard')ed.finalsCharts.separateBrackets=true;else ed[item.key].enabled=true;renderChampCharts();saveChampStore('Set added.');});remove.addEventListener('click',function(){if(item.key==='finalsStandard'){ed.finalsCharts.upper=[];ed.finalsCharts.separateBrackets=false;}else{ed[item.key].B=[];ed[item.key].enabled=false;}renderChampCharts();saveChampStore('Set removed.');});controls.append(add,remove);root.appendChild(controls);});}
function renderChampGroups(){var ed=selectedEdition(),root=$('champGroupList');root.textContent='';if(!ed)return;(ed.groups||[]).forEach(function(g,i){var row=make('div','admin-entry'),info=make('div','admin-entry-info'),actions=make('div','admin-entry-actions'),fields=make('div','champ-group-edit-fields'),idField=make('div','field'),idLabel=make('label','','Group '+g.id),idInput=make('input'),dateField=make('div','field'),dateLabel=make('label','','Date'),dateInput=make('input');idInput.type='text';idInput.maxLength=1;idInput.value=g.id;idInput.addEventListener('change',function(){var next=this.value.trim().toUpperCase();if(!/^[A-Z]$/.test(next)||ed.groups.some(other=>other!==g&&other.id===next)){this.value=g.id;setStatus($('championshipAdminStatus'),'Group letter must be unique A–Z.','error');return;}var old=g.id;g.id=next;g.name='Group '+next;ed.participants.forEach(p=>{if(p.groupId===old)p.groupId=next;});ed.periods.groups=ed.periods.groups||{};ed.periods.groups[next]=ed.periods.groups[old]||g.period;delete ed.periods.groups[old];g.period=ed.periods.groups[next];renderChampGroups();syncUserSelects();renderChampParticipants();renderChampResults();saveChampStore('Group updated.');});dateInput.type='datetime-local';dateInput.value=localDateValue(g.period&&g.period.startsAt);dateInput.addEventListener('change',function(){var value=isoDateValue(this.value);g.period={startsAt:value,endsAt:value};ed.periods.groups=ed.periods.groups||{};ed.periods.groups[g.id]=g.period;saveChampStore('Group schedule saved.');});idField.append(idLabel,idInput);dateField.append(dateLabel,dateInput);fields.append(idField,dateField);info.appendChild(fields);var del=make('button','button small danger','Remove');del.type='button';del.addEventListener('click',function(){if(!confirm('Remove Group '+g.id+'?'))return;ed.groups.splice(i,1);delete ed.periods.groups[g.id];ed.participants.forEach(p=>{if(p.groupId===g.id)p.groupId='';});syncUserSelects();renderChampGroups();renderChampParticipants();renderChampResults();saveChampStore('Group removed.');});actions.appendChild(del);row.append(info,actions);root.appendChild(row);});if(!ed.groups.length)root.appendChild(make('div','muted','No groups created yet.'));}
function syncChampResultsEdition(){var sel=$('champResultsEdition');if(!sel)return;var old=sel.value;sel.textContent='';(champStore.editions||[]).forEach(function(ed){var option=make('option','',ed.name);option.value=ed.code;sel.appendChild(option);});var target=(champStore.editions||[]).find(e=>e.code===old)||selectedEdition()||(champStore.editions||[])[0];if(target)sel.value=target.code;}
function participantEdition(){var code=$('champParticipantEdition')&&$('champParticipantEdition').value;return (champStore.editions||[]).find(e=>e.code===code)||selectedEdition();}function resultsEdition(){var code=$('champResultsEdition')&&$('champResultsEdition').value;return (champStore.editions||[]).find(e=>e.code===code)||selectedEdition();}
function renderChampParticipants(){var ed=participantEdition(),root=$('champParticipantList');root.textContent='';if(!ed)return;(ed.participants||[]).forEach(function(p,i){var row=make('div','admin-entry'),info=make('div','admin-entry-info'),actions=make('div','admin-entry-actions'),groupSelect=make('select','participant-inline-edit'),bracketSelect=make('select','participant-inline-edit'),groupNone=make('option','','Unassigned'),bracketNone=make('option','','Not qualified');groupNone.value='';bracketNone.value='';groupSelect.appendChild(groupNone);(ed.groups||[]).forEach(function(g){var o=make('option','',g.name||('Group '+g.id));o.value=g.id;groupSelect.appendChild(o);});bracketSelect.append(bracketNone);[['upper','Upper Bracket'],['lower','Lower Bracket']].forEach(function(x){var o=make('option','',x[1]);o.value=x[0];bracketSelect.appendChild(o);});groupSelect.value=p.groupId||'';bracketSelect.value=p.finalsBracket||'';info.append(make('strong','',p.displayName||p.handle),make('span','',p.handle));groupSelect.addEventListener('change',function(){p.groupId=this.value;renderChampParticipants();renderChampResults();saveChampStore('Participant group updated.');});bracketSelect.addEventListener('change',function(){p.finalsBracket=this.value;renderChampParticipants();renderChampResults();saveChampStore('Participant bracket updated.');});info.append(groupSelect,bracketSelect);var del=make('button','button small danger','Remove');del.type='button';del.addEventListener('click',function(){ed.participants.splice(i,1);renderChampParticipants();renderChampResults();saveChampStore('Participant removed.');});actions.appendChild(del);row.append(info,actions);root.appendChild(row);});if(!ed.participants.length)root.appendChild(make('div','muted','No participants assigned yet.'))}
function qualificationChartEntries(ed){var published=(state.championships||[]).find(x=>x.code===ed.code)||ed,storedQ=ed.qualification||{},publicQ=published.qualification||{},all=[];[storedQ.A||[],storedQ.B||[]].forEach(function(list,setIndex){var pub=setIndex===0?publicQ.A||[]:publicQ.B||[];list.forEach(function(chart,index){var metadata=pub[index]||{},url=chart&&chart.url||metadata.url||'',title=String(metadata.title||(chart&&chart.title)||'').trim();if(!url||!title||title.toLowerCase()==='untitled song')return;all.push({id:String(chart&&chart.id||url||metadata.id||'chart-'+(all.length+1)),title:title,jacketUrl:metadata.jacketUrl||(chart&&chart.jacketUrl)||'',url:url,rating:metadata.rating,noteCount:metadata.noteCount,difficulty:metadata.difficulty,alternateCharts:Array.isArray(metadata.alternateCharts)?metadata.alternateCharts:[]});});});return all;}
function ensureParticipant(ed,user){ed.participants=ed.participants||[];return ed.participants.find(x=>x.handle===user.handle)||null;}
function renderChampResults(){var ed=resultsEdition(),root=$('champResultsList');if(!root)return;root.textContent='';if(!ed)return;var songs=qualificationChartEntries(ed),users=(ed.participants||[]).map(function(p){var user=adminUsers.find(u=>u.handle===p.handle);return user?{handle:p.handle,displayName:user.displayName||p.displayName||p.handle}:p;});users.forEach(function(user){var p=ensureParticipant(ed,user);if(!p)return;p.qualificationScores=Array.isArray(p.qualificationScores)?p.qualificationScores:[];var section=make('section','admin-entry qualification-user-results'),userHead=make('div','qualification-user-heading'),head=make('strong','qualification-user-name',(user.displayName||user.handle)),skill=make('strong','qualification-user-skill','SK!LL · '+qualificationSkill(p).toFixed(2));userHead.append(head,skill);section.appendChild(userHead);var list=make('div','qualification-score-list');songs.forEach(function(song){var saved=p.qualificationScores.find(x=>x.chartId===song.id)||{pp:0,great:0,good:0,miss:0,combo:0},row=make('div','qualification-score-row'),songCell=make('div','qualification-result-song'),img=make('img'),songInfo=make('div','qualification-result-song-info'),name=make('strong','',song.title),fields=make('div','qualification-score-fields'),diffSelect=make('select','qualification-difficulty-picker');img.className='performance-jacket';img.alt='';img.loading='lazy';img.src=song.jacketUrl||'https://static.wikia.nocookie.net/projectsekai/images/d/d5/Unknownalbumart.png/revision/latest?cb=20260205100138';songInfo.append(name);var variants=[{url:song.url,rating:song.rating,noteCount:song.noteCount,difficulty:song.difficulty,jacketUrl:song.jacketUrl}].concat(song.alternateCharts||[]).filter(function(v){return v&&v.url;});var diffColors={easy:'#58a85a',normal:'#4b9bd8',hard:'#e6b83f',expert:'#e45b58',master:'#9b62c9',append:'#c05ca8'};function paintDifficultyPicker(){var v=variants[Number(diffSelect.value)]||variants[0],key=String(v&&v.difficulty||'master').toLowerCase();diffSelect.style.background=diffColors[key]||'#777';diffSelect.style.color='#fff';}variants.forEach(function(v,index){var difficulty=String(v.difficulty||'MASTER').toUpperCase(),opt=make('option','',difficulty+' '+String(v.rating||'?'));opt.value=String(index);opt.style.background=diffColors[difficulty.toLowerCase()]||'#777';opt.style.color='#fff';diffSelect.appendChild(opt);});diffSelect.value='0';paintDifficultyPicker();var comboInput=null;function applyVariant(selected){if(!selected)return;song.rating=selected.rating;song.noteCount=selected.noteCount;song.difficulty=selected.difficulty;song.url=selected.url;paintDifficultyPicker();if(comboInput)comboInput.placeholder=String(Number(selected.noteCount)||'');if(selected.jacketUrl)img.src=selected.jacketUrl;var existing=p.qualificationScores.find(x=>x.chartId===song.id);if(existing){existing.difficulty=selected.difficulty;existing.noteCount=selected.noteCount;}}if(variants.length>1){diffSelect.addEventListener('change',function(){applyVariant(variants[Number(this.value)]||variants[0]);saveChampStore('Difficulty updated.');});songInfo.append(diffSelect);}else if(variants.length===1){var only=variants[0],singleDiff=make('span','qualification-difficulty-label',String(only.difficulty||'MASTER').toUpperCase()+' '+String(only.rating||'?'));singleDiff.style.background=diffColors[String(only.difficulty||'master').toLowerCase()]||'#777';singleDiff.style.color='#fff';singleDiff.style.alignSelf='flex-start';singleDiff.style.whiteSpace='nowrap';singleDiff.style.marginTop='0';singleDiff.style.marginBottom='0';songInfo.append(singleDiff);}songCell.append(img,songInfo);['great','good','miss','combo'].forEach(function(key){var field=make('label','qualification-score-field',key.toUpperCase()),input=make('input');input.type='number';input.min='0';input.step='1';input.inputMode='numeric';input.value=Number(saved[key]||0)>0?String(Number(saved[key]||0)):'';input.placeholder=key==='combo'?String(Number(song.noteCount)||''):'0';if(key==='combo')comboInput=input;input.addEventListener('change',function(){var entry=p.qualificationScores.find(x=>x.chartId===song.id);if(!entry){entry={chartId:song.id,pp:0,great:null,good:null,miss:null,combo:null};p.qualificationScores.push(entry);}entry[key]=this.value.trim()===''?null:Math.max(0,Math.floor(Number(this.value)||0));saved=entry;this.value=entry[key]?String(entry[key]):'';entry.difficulty=song.difficulty;entry.noteCount=Number(song.noteCount)||null;var rating=Number(song.rating),noteCount=Number(song.noteCount);if(entry.combo===null||entry.combo===undefined){entry.pp=0;pp.textContent='0.0pp';p.skill=qualificationSkill(p);skill.textContent='SK!LL · '+p.skill.toFixed(2);saveChampStore('Combo cleared. PP reset.');}else if(noteCount>0&&Number.isFinite(rating)){var great=Number(entry.great||0),good=Number(entry.good||0),miss=Number(entry.miss||0),perfect=Math.max(0,noteCount-great-good-miss);api('/api/pp/calculate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({rating:rating,noteCount:noteCount,perfect:perfect,great:great,good:good,bad:0,miss:miss,combo:Number(entry.combo),difficulty:String(song.difficulty||'MASTER')})}).then(function(result){entry.pp=Number(result.pp)||0;pp.textContent=entry.pp.toFixed(1)+'pp';p.skill=qualificationSkill(p);skill.textContent='SK!LL · '+p.skill.toFixed(2);saveChampStore('PP calculated.');}).catch(function(){saveChampStore('Score saved. PP calculation failed.');});}else saveChampStore('Score saved. Chart note count or rating unavailable.');});field.appendChild(input);fields.appendChild(field);});var pp=make('strong','qualification-score-pp',(Number(saved.pp||0)).toFixed(1)+'pp');row.append(songCell,fields,pp);list.appendChild(row);});if(!songs.length)list.appendChild(make('div','muted','No qualification songs found for this edition.'));section.appendChild(list);root.appendChild(section);});if(!users.length)root.appendChild(make('div','muted','No participants added yet. Add them from the Participants popup using the User list.'));}var champSaveQueue=Promise.resolve();function saveChampStore(msg){if(!state.admin)return Promise.reject(new Error('Administrator access required.'));var snapshot=JSON.stringify(champStore);setStatus($('championshipAdminSaveStatus'),'Saving...'+(msg?' · '+msg:''),null);champSaveQueue=champSaveQueue.catch(function(){}).then(function(){return api('/api/admin/championship',{method:'PUT',headers:{'Content-Type':'application/json'},body:snapshot});}).then(function(data){setStatus($('championshipAdminSaveStatus'),msg?'Saved · '+msg:'Saved.','success');return data;}).catch(function(err){setStatus($('championshipAdminSaveStatus'),err.message||'Could not save Championship.','error');throw err;});return champSaveQueue;}function saveChampionshipAll(){if(!state.admin)return Promise.reject(new Error('Administrator access required.'));var ed=selectedEdition();if(ed){ed.name=$('champEditionName').value.trim()||ed.name;ed.theme=$('champEditionTheme').value.trim();ed.periods=ed.periods||{};ed.periods.spotlight={startsAt:isoDateValue($('champSpotStart').value),endsAt:isoDateValue($('champSpotEnd').value)};ed.periods.qualification={startsAt:isoDateValue($('champQualStart').value),endsAt:isoDateValue($('champQualEnd').value)};ed.periods.groupPhase={startsAt:isoDateValue($('champGroupPhaseStart').value),endsAt:''};ed.periods.finals={startsAt:isoDateValue($('champFinalDate').value),endsAt:$('champFinalDate').value?new Date(new Date($('champFinalDate').value).getTime()+30*60000).toISOString():''};}return saveChampStore('Championship saved.').then(data=>{syncEditionSelect();loadChampionship();state.champUrlEditMode=false;document.body.classList.remove('championship-url-editing');$('championshipManagement').classList.add('hidden');$('championshipEditOpen').textContent='Edit';setStatus($('championshipAdminSaveStatus'),'Saved.','success');return data;}).catch(err=>{setStatus($('championshipAdminSaveStatus'),err.message||'Could not save Championship.','error');throw err;});}
function loadChampionshipAdmin(){if(!state.admin)return Promise.resolve();return api('/api/admin/championship').then(data=>{champStore=data&&Array.isArray(data.editions)?data:{editions:[]};syncEditionSelect();syncChampResultsEdition();renderChampResults();setStatus($('championshipAdminStatus'),'Editions loaded.','success');}).catch(err=>setStatus($('championshipAdminStatus'),err.message||'Could not load editions.','error'));}
$('championshipEditOpen').addEventListener('click',function(){$('championshipManagement').classList.remove('hidden');this.textContent='Editing';$('championshipManagement').scrollIntoView({behavior:'smooth',block:'start'});});
$('champEditionWorkspace').addEventListener('click',function(e){var heading=e.target.closest('.admin-editor-block.collapsible > h4');if(!heading||!this.contains(heading))return;e.preventDefault();e.stopPropagation();heading.parentElement.classList.toggle('editing');});
$('champEditionSelect').addEventListener('change',function(){syncParticipantEditionSelect();fillEditionFields();syncUserSelects();renderChampParticipants();renderChampResults();document.querySelectorAll('#champEditionWorkspace .admin-editor-block.editing').forEach(x=>x.classList.remove('editing'));});$('champParticipantEdition').addEventListener('change',function(){syncUserSelects();renderChampParticipants();renderChampResults();});$('champResultsEdition').addEventListener('change',function(){var ed=resultsEdition();if(ed)$('champEditionSelect').value=ed.code;renderChampResults();});$('champResultsSave').addEventListener('click',function(){var ed=resultsEdition();if(ed)$('champEditionSelect').value=ed.code;setStatus($('champResultsSaveStatus'),'Saving...',null);saveChampStore('Results saved.').then(function(){syncChampResultsEdition();renderChampResults();loadChampionship();setStatus($('champResultsSaveStatus'),'Results saved.','success');}).catch(err=>setStatus($('champResultsSaveStatus'),err.message||'Could not save results.','error'));});document.querySelectorAll('[data-champ-tab]').forEach(function(button){button.addEventListener('click',function(){var tab=this.dataset.champTab;document.querySelectorAll('[data-champ-tab]').forEach(x=>x.classList.toggle('active',x===this));$('championshipOverviewTab').classList.toggle('hidden',tab!=='overview');$('championshipResultsTab').classList.toggle('hidden',tab!=='results');if(tab==='results'&&state.admin){$('championshipResultsAdmin').classList.remove('hidden');syncChampResultsEdition();renderChampResults();}});});$('champParticipantUser').addEventListener('change',function(){var ed=participantEdition(),p=ed&&(ed.participants||[]).find(x=>x.handle===this.value);$('champParticipantGroup').value=p?p.groupId||'':'';$('champParticipantBracket').value=p?p.finalsBracket||'':'';});$('champEditionEdit').classList.add('hidden');
$('champEditionNew').addEventListener('click',function(){var name=prompt('Edition name, for example WINTER 2027');if(!name)return;name=name.trim();var match=name.match(/^(WINTER|SPRING|SUMMER|FALL|AUTUMN)\s+(20\d{2})$/i),prefix=match?({WINTER:'W',SPRING:'S',SUMMER:'U',FALL:'F',AUTUMN:'F'}[match[1].toUpperCase()]+match[2].slice(-2)):('E'+Date.now().toString(36).toUpperCase().slice(-7));var code=prefix;while(champStore.editions.some(e=>e.code===code))code='E'+Math.random().toString(36).slice(2,8).toUpperCase();champStore.editions.push(blankEdition(code,name));syncEditionSelect();$('champEditionSelect').value=code;fillEditionFields();$('champEditionName').focus();setStatus($('championshipAdminStatus'),'Edition created. Save changes to publish.','success');});
$('champEditionName').addEventListener('change',function(){var ed=selectedEdition();if(ed&&this.value.trim())ed.name=this.value.trim();});$('champEditionTheme').addEventListener('change',function(){var ed=selectedEdition();if(ed)ed.theme=this.value.trim();});$('championshipSaveAll').addEventListener('click',function(){saveChampionshipAll();});
$('champEditionDelete').addEventListener('click',function(){var ed=selectedEdition();if(!ed||!confirm('Delete '+ed.name+' and all its data?'))return;champStore.editions=champStore.editions.filter(x=>x!==ed);syncEditionSelect();saveChampStore('Edition deleted.');});
$('champGroupAdd').addEventListener('click',function(){var ed=selectedEdition(),id=$('champGroupId').value.trim().toUpperCase(),date=$('champGroupDate').value;if(!ed||!/^[A-Z]$/.test(id)||!date){setStatus($('championshipAdminStatus'),'Enter a group letter, date and time.','error');return;}ed.groups=ed.groups||[];if(ed.groups.some(g=>g.id===id)){setStatus($('championshipAdminStatus'),'Group letter already exists.','error');return;}var startsAt=isoDateValue(date),period={startsAt:startsAt,endsAt:startsAt};ed.groups.push({id:id,name:'Group '+id,set:'A',period:period});ed.periods.groups=ed.periods.groups||{};ed.periods.groups[id]=period;$('champGroupId').value='';$('champGroupDate').value='';syncUserSelects();renderChampGroups();saveChampStore('Group added.');});
$('champParticipantAdd').addEventListener('click',function(){var ed=participantEdition(),u=adminUsers.find(x=>x.handle===$('champParticipantUser').value);if(!ed||!u){setStatus($('championshipAdminStatus'),'Select edition and user.','error');return;}var p=ed.participants.find(x=>x.handle===u.handle),n={handle:u.handle,displayName:u.displayName||u.handle,groupId:$('champParticipantGroup').value,finalsBracket:$('champParticipantBracket').value,skill:null,results:p&&p.results||[],qualificationScores:p&&p.qualificationScores||[]};ed.participants=ed.participants||[];if(p)Object.assign(p,n);else ed.participants.push(n);renderChampParticipants();renderChampResults();saveChampStore('Participant added.');});


$('participantsOpen').addEventListener('click',function(){$('participantsDialog').showModal();});$('userManagementOpen').addEventListener('click',function(){$('userManagementDialog').showModal();});document.querySelectorAll('[data-close-dialog]').forEach(function(btn){btn.addEventListener('click',function(){$(this.getAttribute('data-close-dialog')).close();});});function loadUserDirectory(){if(!state.admin)return Promise.resolve();return api('/api/admin/users').then(d=>{adminUsers=Array.isArray(d.users)?d.users:[];renderUserDirectory();syncUserSelects();renderChampParticipants();renderChampResults();setStatus($('userDirectoryStatus'),'User list loaded.','success');}).catch(e=>setStatus($('userDirectoryStatus'),e.message||'Could not load user list.','error'));}
function renderUserDirectory(){var root=$('userDirectoryList');root.textContent='';$('userDirectoryTotal').textContent=adminUsers.length+' users · '+adminUsers.filter(u=>u.rankedMatch!==false).length+' Ranked Match registered';adminUsers.forEach((u,i)=>{var row=make('div','registered-user-row'),info=make('div','registered-user-details'),actions=make('div','registered-user-actions');info.append(make('strong','',(u.displayName||u.handle)+' · '+u.handle),make('span','',(u.discordId?'Discord UID '+u.discordId:'No Discord UID')+' · '+(u.rankedMatch!==false?'Ranked Match registered':'Not in Ranked Match')));var edit=make('button','button small','Edit'),del=make('button','button small danger','Delete');edit.type=del.type='button';edit.addEventListener('click',function(){editingUserHandle=u.handle;$('userEntryForm').classList.remove('hidden');$('userEntryOpen').classList.add('hidden');$('userEntryForm').scrollIntoView({behavior:'smooth',block:'center'});$('userEntryHandle').focus({preventScroll:true});$('userEntryHandle').value=u.handle;$('userEntryName').value=u.displayName||'';$('userEntryDiscord').value=u.discordId||'';$('userEntryRankedMatch').checked=u.rankedMatch!==false;$('userEntrySave').textContent='Save user';$('userEntryCancel').classList.remove('hidden');});del.addEventListener('click',function(){if(!confirm('Delete '+(u.displayName||u.handle)+'?'))return;adminUsers.splice(i,1);saveUserDirectory('User deleted.');});actions.append(edit,del);row.append(info,actions);root.appendChild(row);});if(!adminUsers.length)root.appendChild(make('div','empty-state','No users yet. Add one above.'));}
function resetUserEntry(){editingUserHandle='';$('userEntryForm').reset();$('userEntryRankedMatch').checked=true;$('userEntrySave').textContent='Add user';$('userEntryCancel').classList.add('hidden');$('userEntryForm').classList.add('hidden');$('userEntryOpen').classList.remove('hidden');}
function saveUserDirectory(msg){return api('/api/admin/users',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({users:adminUsers})}).then(d=>{adminUsers=Array.isArray(d.users)?d.users:adminUsers;renderUserDirectory();syncUserSelects();setStatus($('userDirectoryStatus'),msg||'User list saved. Ranked Match registrations synchronized.','success');}).catch(e=>setStatus($('userDirectoryStatus'),e.message||'Could not save users.','error'));}
$('userEntryForm').addEventListener('submit',function(e){e.preventDefault();var h=$('userEntryHandle').value.trim(),d=$('userEntryDiscord').value.trim();if(!/^[0-9]{1,24}$/.test(h)){setStatus($('userDirectoryStatus'),'Sonolus handle must be digits only.','error');return;}if(d&&!/^[0-9]{1,32}$/.test(d)){setStatus($('userDirectoryStatus'),'Discord UID must be digits only.','error');return;}if(adminUsers.some(u=>u.handle!==editingUserHandle&&(u.handle===h||(d&&u.discordId===d)))){setStatus($('userDirectoryStatus'),'Handle or Discord UID already exists.','error');return;}var n={handle:h,displayName:$('userEntryName').value.trim(),discordId:d,active:true,rankedMatch:$('userEntryRankedMatch').checked};if(editingUserHandle){var i=adminUsers.findIndex(u=>u.handle===editingUserHandle);if(i>=0)adminUsers[i]=n;}else adminUsers.push(n);saveUserDirectory(editingUserHandle?'User updated.':'User added.').then(resetUserEntry);});
$('userEntryOpen').addEventListener('click',function(){editingUserHandle='';$('userEntryForm').reset();$('userEntryRankedMatch').checked=true;$('userEntrySave').textContent='Add user';$('userEntryForm').classList.remove('hidden');this.classList.add('hidden');$('userEntryHandle').focus();});$('userEntryCancel').addEventListener('click',resetUserEntry);$('registeredUsersRefresh').addEventListener('click',loadUserDirectory);$('championshipAdminLoad').addEventListener('click',loadChampionshipAdmin);
$('rankSort').addEventListener('change',function(){
state.perfSort=this.value==='date'?'date':'pp';
state.expandedPerformance='';
if(state.rankTab==='performances'&&state.rankData)renderTopPerformances(state.rankData);
});

function formatRegisteredPlayerLabel(user){
var h=String(user.handle||'').trim();
var knownName=user.name||user.playerName||state.playerNames[h]||'';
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
state.registeredUsers.forEach(u=>{if(u.handle&&(u.name||u.playerName))state.playerNames[String(u.handle)]=u.name||u.playerName;});
$('registeredUsersTotal').textContent=state.registeredUsers.length+' registered players';
var list=$('registeredUsersList');list.textContent='';
if(!state.registeredUsers.length){list.appendChild(make('div','empty-state','No registered players.'));return;}
state.registeredUsers.forEach(user=>{
var row=make('div','registered-user-row'),details=make('div','registered-user-details');
details.append(make('strong','',formatRegisteredPlayerLabel(user)),make('span','',user.discordId||'No Discord ID linked'));
row.appendChild(details);list.appendChild(row);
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

function renderAdminStats(siteData,rankData,performanceData){
var stats=[
['Rooms',Array.isArray(siteData.rooms)?siteData.rooms.length:0],
['Posts',Array.isArray(siteData.posts)?siteData.posts.length:0],
['Ranked match users',rankData.total||0],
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
loadChampionshipAdmin();
loadUserDirectory();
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
$('siteDiscord').value=site.settings.discordUrl||'';
}
setStatus($('adminStatus'),'Dashboard updated.','success');
}).catch(err=>setStatus($('adminStatus'),err.message||'Could not load dashboard.','error'));
}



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
setHref('discordNav',s.discordUrl);
setHref('discordButton',s.discordUrl);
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
var initialPage=String(location.hash||'').replace('#','');
if(['home','ranked','championship','settings'].indexOf(initialPage)===-1)initialPage='home';
setPage(initialPage);
});
safeRun('init-posts',loadPosts);
safeRun('init-admin',function(){
if(state.adminToken&&state.handle==='163292')return checkAdminSession();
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

const SITE_IMAGE_KEYS = ['server/XX!.png']

export type SiteRouteDeps = {
    base: string
    readConfig: () => Promise<SiteConfig>
    getImage: (keys: string[]) => Promise<R2ObjectBody | null>
}

export async function handleSiteRoute(
    path: string,
    method: string,
    deps: SiteRouteDeps,
): Promise<Response | null> {
    if (method !== 'GET') return null

    if (path === '/site/icon.png' || path === '/site/social-card.png') {
        const object = await deps.getImage(SITE_IMAGE_KEYS)
        if (!object) return new Response(null,{status:404})
        return new Response(object.body,{
            headers:{
                'Content-Type':object.httpMetadata?.contentType??'image/png',
                'Cache-Control':'public, max-age=3600',
            },
        })
    }

    if (path === '/') {
        const [config,image] = await Promise.all([
            deps.readConfig(),
            deps.getImage(SITE_IMAGE_KEYS),
        ])
        return new Response(
            renderSitePage({
                base:deps.base,
                config,
                hasSocialCard:Boolean(image),
                hasIcon:Boolean(image),
            }),
            {
                headers:{
                    'Content-Type':'text/html; charset=UTF-8',
                    'Cache-Control':'no-cache',
                },
            },
        )
    }

    return null
}