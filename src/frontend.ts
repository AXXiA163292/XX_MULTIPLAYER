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
    discordUrl: 'https://discord.gg/xxsrG9G6f',
}

export function normalizeSiteConfig(value: unknown): SiteConfig {
    const raw = value && typeof value === 'object'
        ? value as Record<string, unknown>
        : {}

    const read = (key: string, fallback: string, maxLength: number) =>
        String(raw[key] ?? fallback).trim().slice(0, maxLength)

    let discordUrl = read('discordUrl', DEFAULT_SITE_CONFIG.discordUrl, 300)

    try {
        if (new URL(discordUrl).protocol !== 'https:') discordUrl = DEFAULT_SITE_CONFIG.discordUrl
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
    const canonicalBase = 'https://xx.axxia163292.workers.dev'
    const config = normalizeSiteConfig(args.config)
    const iconUrl = `${canonicalBase}/site/icon.png`
    const bannerUrl = `${canonicalBase}/sonolus/server/banner`
    const sonolusHost = args.base.replace(/\/+$/, '').replace(/^https?:\/\//, '')
    const sonolusUrl = `https://open.sonolus.com/${sonolusHost}/`
    const embedTitle = 'XX!'
    const embedDescription = config.description || config.tagline || "AXX!A's server"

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
<meta name="description" content="${escapeHtml(embedDescription)}">
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#a34e79">
<link rel="canonical" href="${escapeHtml(canonicalBase)}/">
<meta property="og:type" content="website">
<meta property="og:title" content="${escapeHtml(embedTitle)}">
<meta property="og:description" content="${escapeHtml(embedDescription)}">
<meta property="og:url" content="${escapeHtml(canonicalBase)}/">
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
.champ-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
.champ-card{display:flex;flex-direction:column;gap:8px;padding:16px;border:1px solid var(--line);border-radius:7px;background:var(--surface2);cursor:pointer}
.champ-card:hover{border-color:var(--accent)}
.champ-card-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.champ-code{color:var(--accent);font-family:var(--display);font-size:11px;font-weight:800}
.champ-song-card{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:6px;background:var(--surface2)}
.champ-song-left{display:flex;align-items:center;gap:10px;min-width:0;flex:1}
.champ-song-jacket{width:42px;height:42px;border-radius:5px;object-fit:cover;border:1px solid var(--line);background:var(--surface3);flex-shrink:0}
.champ-song-actions{display:flex;gap:6px;flex-shrink:0;flex-wrap:wrap}
.chart-slot-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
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
grid-template-columns:repeat(5,1fr);gap:4px;
padding:8px max(10px,env(safe-area-inset-left)) calc(8px + env(safe-area-inset-bottom));
border-top:1px solid #a34e79;background:#a34e79;box-shadow:0 -5px 20px #0000000a
}
.bottom-tab{min-height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;border-radius:6px;background:transparent;color:#ffffffb8;font-size:10px;font-weight:700;cursor:pointer}
.bottom-tab .tab-icon{display:inline-flex;align-items:center;justify-content:center;font-size:17px;line-height:1}
.bottom-tab.active{background:#ffffff24;color:white}
@media(max-width:760px){
.shell{width:calc(100% - 30px)}.post-list,.champ-grid,.chart-slot-grid{grid-template-columns:1fr}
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
<div class="rank-tabs" id="rankTabs"><button class="rank-tab active" type="button" data-rank-tab="leaderboard">Standings</button><button class="rank-tab" type="button" data-rank-tab="performances">Top performances</button></div>
<section class="panel">
<div class="panel-heading"><div><h2 id="rankPanelTitle">Standings</h2><p id="rankPanelSubtitle">Season leaderboard.</p></div><div class="rank-controls"><select id="rankSort" class="hidden" aria-label="Sort performances"><option value="pp">Sort: PP</option><option value="date">Sort: Date</option></select><button class="button small" id="rankRefresh" type="button">↻ Refresh</button></div></div>
<div id="rankContent"><div class="empty-state"><strong>Loading ranking</strong></div></div>
</section>
<section class="panel player-summary hidden" id="myPlayerPanel"><div id="myPlayerContent"></div></section>
</section>

<section class="page hidden" id="championshipPage">
<div class="page-heading"><div><h1>Championship</h1><p>Seasonal editions, groups, schedules, songs, and participant results.</p></div><button class="button small" id="champRefresh" type="button">↻ Refresh</button></div>
<section class="panel" id="champPublicPanel">
<div class="panel-heading"><div><h2>Editions</h2><p>Select an edition to view participants, schedule, charts, and results.</p></div></div>
<div id="champEditionsList"><div class="empty-state"><strong>Loading editions</strong></div></div>
<div id="champEditionDetail" class="hidden" style="margin-top:18px"></div>
<div id="champParticipantDetail" class="hidden" style="margin-top:18px"></div>
</section>

<section class="panel admin-panel hidden" id="champAdminPanel">
<div class="panel-heading"><div><h2>Championship Management</h2><p>Manage editions, chart pools, periods, participants, and results.</p></div><span class="admin-heading-status"><span class="admin-dot"></span> Admin</span></div>
<div class="rank-tabs" id="champAdminTabs">
<button class="rank-tab active" type="button" data-champ-admin-tab="editions">Editions</button>
<button class="rank-tab" type="button" data-champ-admin-tab="participants">Participants</button>
<button class="rank-tab" type="button" data-champ-admin-tab="results">Results</button>
</div>
<div id="champAdminEditionsTab">
<form id="champEditionForm">
<div class="settings-grid">
<div class="field"><label for="champEdCode">Short code (e.g. W27, S27, U27, F27)</label><input id="champEdCode" maxlength="16" placeholder="W27" required></div>
<div class="field"><label for="champEdName">Full edition name (e.g. WINTER 2027)</label><input id="champEdName" maxlength="80" placeholder="WINTER 2027" required></div>
<div class="field full"><label for="champEdTheme">Theme</label><input id="champEdTheme" maxlength="160" placeholder="Edition theme"></div>
<div class="field"><label for="champEdStatus">Status</label><select id="champEdStatus"><option value="draft">Draft</option><option value="active">Active</option><option value="completed">Completed</option></select></div>
<div class="field"><label for="champEdPhaseOverride">Manual phase override</label><select id="champEdPhaseOverride"><option value="">Auto (from dates)</option><option value="spotlight">Spotlight</option><option value="qualification">Qualification</option><option value="group">Group</option><option value="final">Finals</option></select></div>
<div class="field"><label><input id="champSetsEnabled" type="checkbox"> Enable 2 sets (A and B) for Qualifications & Group Phase</label></div>
<div class="field"><label><input id="champBracketEnabled" type="checkbox"> Enable Upper / Lower Bracket for Finals (4 + 4)</label></div>
</div>
<div class="admin-subsection"><h3>Periods (timestamps or ISO dates)</h3>
<div class="settings-grid">
<div class="field"><label for="champPeriodSpotStart">Spotlight start</label><input id="champPeriodSpotStart" placeholder="YYYY-MM-DD or ms"></div>
<div class="field"><label for="champPeriodSpotEnd">Spotlight end</label><input id="champPeriodSpotEnd" placeholder="YYYY-MM-DD or ms"></div>
<div class="field"><label for="champPeriodQualStart">Qualification start</label><input id="champPeriodQualStart" placeholder="YYYY-MM-DD or ms"></div>
<div class="field"><label for="champPeriodQualEnd">Qualification end</label><input id="champPeriodQualEnd" placeholder="YYYY-MM-DD or ms"></div>
<div class="field"><label for="champPeriodFinalStart">Finals start</label><input id="champPeriodFinalStart" placeholder="YYYY-MM-DD or ms"></div>
<div class="field"><label for="champPeriodFinalEnd">Finals end</label><input id="champPeriodFinalEnd" placeholder="YYYY-MM-DD or ms"></div>
</div>
<div id="champGroupPeriodsBox" style="margin-top:10px"></div>
</div>
<div class="admin-subsection"><h3>Groups</h3>
<div id="champGroupsEditor"></div>
<button class="button small" id="champAddGroupBtn" type="button" style="margin-top:8px">＋ Add group</button>
</div>
<div class="admin-subsection"><h3>Chart URLs</h3>
<div id="champChartsEditor"></div>
</div>
<div class="form-actions">
<button class="button primary" id="champSaveEditionBtn" type="submit">Save edition</button>
<button class="button" id="champNewEditionBtn" type="button">New edition</button>
<button class="button danger hidden" id="champDeleteEditionBtn" type="button">Delete edition</button>
<span class="status" id="champAdminStatus" role="status"></span>
</div>
</form>
</div>
<div id="champAdminParticipantsTab" class="hidden">
<div class="settings-grid">
<div class="field"><label for="champPartEditionSelect">Edition</label><select id="champPartEditionSelect"></select></div>
<div class="field"><label for="champPartUserSelect">Select user from directory</label><select id="champPartUserSelect"></select></div>
<div class="field"><label for="champPartDisplayName">Display name for this edition</label><input id="champPartDisplayName" maxlength="64" placeholder="Participant display name"></div>
<div class="field"><label for="champPartGroupSelect">Assigned group</label><select id="champPartGroupSelect"></select></div>
<div class="field"><label for="champPartSetSelect">Set (A / B)</label><select id="champPartSetSelect"><option value="">None</option><option value="A">A</option><option value="B">B</option></select></div>
<div class="field"><label for="champPartSkillInput">SK!LL rating (manual)</label><input id="champPartSkillInput" type="number" step="0.1" placeholder="e.g. 24.5"></div>
</div>
<div class="form-actions">
<button class="button primary" id="champSaveParticipantBtn" type="button">Save participant</button>
<span class="status" id="champPartStatus" role="status"></span>
</div>
<div class="admin-subsection"><h3>Assigned participants</h3><div id="champParticipantsList"></div></div>
</div>
<div id="champAdminResultsTab" class="hidden">
<div class="settings-grid">
<div class="field"><label for="champResEditionSelect">Edition</label><select id="champResEditionSelect"></select></div>
<div class="field"><label for="champResParticipantSelect">Participant</label><select id="champResParticipantSelect"></select></div>
<div class="field"><label for="champResPhaseSelect">Phase</label><select id="champResPhaseSelect"><option value="spotlight">Spotlight</option><option value="qualification">Qualification</option><option value="group">Group</option><option value="final">Finals</option></select></div>
<div class="field"><label for="champResChartSelect">Chart</label><select id="champResChartSelect"></select></div>
<div class="field"><label for="champResScoreInput">Score</label><input id="champResScoreInput" type="number" step="any" placeholder="Score"></div>
<div class="field"><label for="champResPlacementInput">Placement</label><input id="champResPlacementInput" type="number" min="1" step="1" placeholder="1"></div>
<div class="field full"><label for="champResNoteInput">Note</label><input id="champResNoteInput" maxlength="300" placeholder="Optional note"></div>
</div>
<div class="form-actions">
<button class="button primary" id="champSaveResultBtn" type="button">Add / Save result</button>
<span class="status" id="champResStatus" role="status"></span>
</div>
<div class="admin-subsection"><h3>Recorded results</h3><div id="champResultsList"></div></div>
</div>
</section>
</section>

<section class="page hidden" id="ppPage">
<div class="page-heading"><div><h1>PP Calculator</h1><p>Calculate performance points (PP) from chart rating, note count, and judgments.</p></div></div>
<section class="panel">
<div class="settings-grid">
<div class="field"><label for="ppConstantInput">Constant / Rating</label><input id="ppConstantInput" type="number" step="0.1" min="0" max="50" value="31.5"></div>
<div class="field"><label for="ppDifficultyInput">Difficulty</label><select id="ppDifficultyInput"><option value="MASTER">MASTER</option><option value="APPEND">APPEND</option><option value="EXPERT">EXPERT</option><option value="HARD">HARD</option></select></div>
<div class="field"><label for="ppNoteCountInput">Note count</label><input id="ppNoteCountInput" type="number" step="1" min="1" value="1200"></div>
<div class="field"><label for="ppSpeedInput">Speed</label><input id="ppSpeedInput" type="number" step="0.05" min="0.5" max="2" value="1"></div>
<div class="field"><label for="ppGreatInput">Great</label><input id="ppGreatInput" type="number" step="1" min="0" value="10"></div>
<div class="field"><label for="ppGoodInput">Good</label><input id="ppGoodInput" type="number" step="1" min="0" value="2"></div>
<div class="field"><label for="ppBadInput">Bad</label><input id="ppBadInput" type="number" step="1" min="0" value="0"></div>
<div class="field"><label for="ppMissInput">Miss</label><input id="ppMissInput" type="number" step="1" min="0" value="0"></div>
<div class="field full"><label for="ppComboInput">Max combo</label><input id="ppComboInput" type="number" step="1" min="0" value="1188"></div>
</div>
<div class="form-actions"><button class="button primary" id="ppCalcBtn" type="button">Calculate PP</button><span class="status" id="ppValidationStatus" role="status"></span></div>
<div class="admin-subsection" id="ppOutputBox"></div>
</section>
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
<div class="panel-heading"><div><h2>Administrator</h2><p>Website, users, and ranked data.</p></div><span class="admin-heading-status"><span class="admin-dot"></span> Authenticated</span></div>
<div class="admin-stats" id="adminStats"><div class="admin-stat"><span>Rooms</span><strong>—</strong></div><div class="admin-stat"><span>Posts</span><strong>—</strong></div><div class="admin-stat"><span>Ranked players</span><strong>—</strong></div><div class="admin-stat"><span>Performances</span><strong>—</strong></div></div>
<div class="form-actions"><button class="button" id="adminRefresh" type="button">Refresh dashboard</button><span class="status" id="adminStatus" role="status"></span></div>
<div class="admin-subsection"><h3>Users & Ranked Match registration</h3><p class="muted" id="registeredUsersTotal">Users with a Discord UID are registered for Ranked Match.</p><div class="registered-user-list" id="registeredUsersList"></div>
<form id="registeredUserForm" style="margin-top:14px">
<div class="settings-grid">
<div class="field"><label for="registeredUserHandle">Sonolus handle</label><input id="registeredUserHandle" type="text" inputmode="numeric" maxlength="24" placeholder="Numeric handle" required></div>
<div class="field"><label for="registeredUserDisplayName">Display name</label><input id="registeredUserDisplayName" maxlength="64" placeholder="Display name"></div>
<div class="field full"><label for="registeredUserDiscord">Discord UID (required for Ranked Match)</label><input id="registeredUserDiscord" type="text" inputmode="numeric" maxlength="32" placeholder="Leave blank for Championship-only user"></div>
</div>
<div class="form-actions"><button class="button primary" id="registeredUserSave" type="submit">Add user</button><button class="button hidden" id="registeredUserCancel" type="button">Cancel edit</button><button class="button small" id="registeredUsersRefresh" type="button">Refresh</button><span class="status" id="registeredUsersStatus" role="status"></span></div>
</form>
</div>
<div class="admin-subsection"><div class="panel-heading"><div><h3>Active rooms</h3><p id="adminRoomsTotal"></p></div><button class="button small" id="adminRoomsRefresh" type="button">Refresh</button></div><div class="admin-room-list" id="adminRooms"></div></div>
<div class="admin-subsection"><h3>Public site information</h3><form id="siteSettingsForm"><div class="settings-grid">
<div class="field"><label for="siteTitle">Site title</label><input id="siteTitle" maxlength="60"></div>
<div class="field"><label for="siteTagline">Tagline</label><input id="siteTagline" maxlength="100"></div>
<div class="field full"><label for="siteDescription">Description</label><textarea id="siteDescription" maxlength="500"></textarea></div>
<div class="field full"><label for="siteDiscord">Discord invite URL</label><input id="siteDiscord" type="url" maxlength="300" required></div>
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
<button class="bottom-tab" type="button" data-page="championship"><span class="tab-icon">★</span><span>Champ</span></button>
<button class="bottom-tab" type="button" data-page="pp"><span class="tab-icon">pp</span><span>PP</span></button>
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
var SITE_BASE=${JSON.stringify(canonicalBase)};
var UNKNOWN_JACKET='https://static.wikia.nocookie.net/projectsekai/images/d/d5/Unknownalbumart.png/revision/latest';
var PLACEHOLDER_JACKET="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23888' fill-opacity='.25'/%3E%3Ctext x='32' y='43' font-size='30' text-anchor='middle' fill='%23888'%3E%3F%3C/text%3E%3C/svg%3E";
var VALID_PAGES=['home','ranked','championship','pp','settings'];
var state={
posts:[],rooms:[],filter:'all',page:'home',rankTab:'leaderboard',
rankData:null,handle:'',playerName:'',
playerData:null,adminToken:'',admin:false,theme:'system',
registeredUsers:[],playerNames:{},perfSort:'pp',
editingRegisteredHandle:'',seasons:[],expandedPerformance:'',
champEditions:[],selectedEditionCode:'',selectedParticipantHandle:'',
champAdminTab:'editions',editingEditionCode:'',draftGroups:[]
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

function parseRouteState(){
var pathname=String(location.pathname||'').replace(/\/+$/,'');
var m=pathname.match(/^\/championship(?:\/([^/]+)(?:\/player\/([^/]+))?)?$/i);
if(m){
return {
page:'championship',
code:m[1]?decodeURIComponent(m[1]).toUpperCase():'',
handle:m[2]?decodeURIComponent(m[2]):''
};
}
var hashPage=String(location.hash||'').replace('#','');
if(VALID_PAGES.indexOf(hashPage)!==-1)return {page:hashPage,code:'',handle:''};
return {page:'home',code:'',handle:''};
}

function setPage(page,opts){
opts=opts||{};
if(VALID_PAGES.indexOf(page)===-1)page='home';
state.page=page;
$('homePage').classList.toggle('hidden',page!=='home');
$('rankedPage').classList.toggle('hidden',page!=='ranked');
$('championshipPage').classList.toggle('hidden',page!=='championship');
$('ppPage').classList.toggle('hidden',page!=='pp');
$('settingsPage').classList.toggle('hidden',page!=='settings');
document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.getAttribute('data-page')===page));
if(page==='ranked'){
loadSeasons().then(()=>loadRanking());
if(state.handle)loadPlayerProfile();
}
if(page==='championship'){
loadChampionshipEditions(opts.code||state.selectedEditionCode,opts.handle||state.selectedParticipantHandle);
if(state.admin)loadChampionshipAdminData();
}
if(page==='pp'){
calculateLocalPP();
}
if(page==='settings'&&state.admin)loadAdminDashboard();
if(!opts.skipUrl){
if(page==='championship'){
var targetUrl='/championship';
if(state.selectedEditionCode){
targetUrl+='/'+encodeURIComponent(state.selectedEditionCode);
if(state.selectedParticipantHandle)targetUrl+='/player/'+encodeURIComponent(state.selectedParticipantHandle);
}
history.replaceState(null,'',targetUrl);
}else{
history.replaceState(null,'','/#'+page);
}
}
}
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',function(){setPage(this.getAttribute('data-page'));}));
window.addEventListener('hashchange',function(){
var r=parseRouteState();
if(r.page!=='championship')setPage(r.page,{skipUrl:true});
});

function updateUserWatermark(){
var text=state.admin?'ADMIN':(state.handle||'');
$('topbar').setAttribute('data-user-watermark',text?(' '+text+' ').repeat(20):'');
}
function syncAuthUI(){
var signedIn=!!(state.handle||state.admin);
$('headerLogin').textContent=signedIn?(state.admin?'Admin':('#'+state.handle)):'Log in';
$('createPostOpen').classList.toggle('hidden',!state.admin);
$('adminPanel').classList.toggle('hidden',!state.admin);
$('champAdminPanel').classList.toggle('hidden',!state.admin);
$('logoutSection').classList.toggle('hidden',!signedIn);
$('playerLoginPanel').classList.toggle('hidden',state.admin);
updateUserWatermark();
}
function isAdminPasswordInput(value){
var t=String(value||'').trim();
return !!t&&!/^[0-9]+$/.test(t);
}
function syncLoginFields(handleId,passwordFieldId,passwordId){
var h=$(handleId).value.trim();
var needsPassword=isAdminPasswordInput(h);
$(passwordFieldId).classList.toggle('hidden',!needsPassword);
if(!needsPassword)$(passwordId).value='';
return needsPassword;
}
function submitLogin(handleValue,passwordValue,statusNode,onSuccess){
var cleanHandle=String(handleValue||'').trim();
var cleanPassword=String(passwordValue||'').trim();
if(!cleanHandle){setStatus(statusNode,'Enter a Sonolus handle or administrator password.','error');return;}
if(isAdminPasswordInput(cleanHandle)){
cleanPassword=cleanHandle;
cleanHandle='';
}
if(!cleanHandle&&!cleanPassword){setStatus(statusNode,'Enter a Sonolus handle or administrator password.','error');return;}
setStatus(statusNode,'Logging in...');
api('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({handle:cleanHandle,password:cleanPassword})}).then(data=>{
if(data.admin){
state.admin=true;
state.adminToken=data.token||'';
state.handle='';
state.playerName='';
state.playerData=null;
try{localStorage.setItem('xx_admin_token',state.adminToken);localStorage.removeItem('xx_handle');}catch(e){}
syncAuthUI();
setStatus(statusNode,'Logged in as administrator.','success');
if(onSuccess)onSuccess();
if(state.page==='settings')loadAdminDashboard();
if(state.page==='championship')loadChampionshipAdminData();
return;
}
state.admin=false;
state.adminToken='';
state.handle=data.handle||cleanHandle;
state.playerName=data.playerName||data.name||'';
if(state.handle&&state.playerName)state.playerNames[state.handle]=state.playerName;
try{localStorage.setItem('xx_handle',state.handle);localStorage.removeItem('xx_admin_token');}catch(e){}
syncAuthUI();
setStatus(statusNode,'Logged in as #'+state.handle+'.','success');
if(onSuccess)onSuccess();
if(state.rankedData)renderRanking();
if(state.handle)loadPlayerProfile();
}).catch(err=>setStatus(statusNode,err.message,'error'));
}

$('playerHandle').addEventListener('input',function(){syncLoginFields('playerHandle','adminPasswordField','adminPassword');});
$('headerHandle').addEventListener('input',function(){syncLoginFields('headerHandle','headerPasswordField','headerPassword');});
$('playerLoginForm').addEventListener('submit',function(e){e.preventDefault();submitLogin($('playerHandle').value,$('adminPassword').value,$('playerLoginStatus'),function(){$('playerHandle').value='';$('adminPassword').value='';});});
$('headerLogin').addEventListener('click',function(){
if(state.handle||state.admin){setPage('settings');return;}
$('headerHandle').value='';$('headerPassword').value='';
syncLoginFields('headerHandle','headerPasswordField','headerPassword');
setStatus($('headerLoginStatus'),'');
$('loginDialog').showModal();
$('headerHandle').focus();
});
$('loginDialogClose').addEventListener('click',function(){$('loginDialog').close();});
$('headerLoginForm').addEventListener('submit',function(e){e.preventDefault();submitLogin($('headerHandle').value,$('headerPassword').value,$('headerLoginStatus'),function(){$('loginDialog').close();});});
$('playerLogout').addEventListener('click',function(){
state.handle='';state.playerName='';state.playerData=null;state.admin=false;state.adminToken='';
try{localStorage.removeItem('xx_handle');localStorage.removeItem('xx_admin_token');}catch(e){}
syncAuthUI();
setStatus($('logoutStatus'),'Logged out.','success');
if(state.rankData)renderRanking();
});

function renderPostCard(post){
var card=make('article','post-card');
var meta=make('div','post-meta');
meta.appendChild(make('span','category-label',LABELS[post.category]||post.category||'Update'));
meta.appendChild(make('span','post-date',dateText(post.createdAt)));
card.appendChild(meta);
card.appendChild(make('h2','post-title',post.title));
if(post.imageUrl){
var img=make('img','post-image');
img.src=post.imageUrl;img.alt=post.title||'Post image';img.loading='lazy';
img.onerror=function(){this.remove();};
card.appendChild(img);
}
card.appendChild(make('p','post-description',post.description));
var footer=make('div','post-footer');
footer.appendChild(make('span','post-author','XX!'));
var open=make('button','post-open','Read more →');
open.type='button';
open.addEventListener('click',function(e){e.stopPropagation();openPost(post);});
footer.appendChild(open);
card.appendChild(footer);
if(state.admin){
var actions=make('div','post-actions');
var edit=make('button','button small','Edit');edit.type='button';
edit.addEventListener('click',function(e){e.stopPropagation();openPostEditor(post);});
var del=make('button','button small danger','Delete');del.type='button';
del.addEventListener('click',function(e){
e.stopPropagation();
if(!confirm('Delete "'+post.title+'"?'))return;
api('/api/posts/'+encodeURIComponent(post.id),{method:'DELETE'}).then(()=>{loadPosts();if(state.admin)loadAdminDashboard();}).catch(err=>alert(err.message));
});
actions.appendChild(edit);actions.appendChild(del);card.appendChild(actions);
}
card.addEventListener('click',function(){openPost(post);});
return card;
}
function renderPosts(){
var list=$('postList');list.innerHTML='';
var items=state.filter==='all'?state.posts:state.posts.filter(p=>p.category===state.filter);
$('postTotal').textContent=items.length?items.length+(items.length===1?' update':' updates'):'No updates in this category';
if(!items.length){
var empty=make('div','empty-state');
empty.appendChild(make('strong',null,'Nothing here yet'));
empty.appendChild(make('div',null,'There are no updates in this category right now.'));
if(state.filter!=='all'){
var allBtn=make('button','button','Show all updates');allBtn.type='button';
allBtn.addEventListener('click',function(){state.filter='all';document.querySelectorAll('#postFilters .filter').forEach(b=>b.classList.toggle('active',b.getAttribute('data-filter')==='all'));renderPosts();});
empty.appendChild(allBtn);
}
list.appendChild(empty);return;
}
items.forEach(p=>list.appendChild(renderPostCard(p)));
}
function openPost(post){
$('dialogCategory').textContent=LABELS[post.category]||post.category||'Update';
$('dialogTitle').textContent=post.title;
var img=$('dialogImage');
if(post.imageUrl){img.src=post.imageUrl;img.alt=post.title||'Post image';img.style.display='block';}
else{img.removeAttribute('src');img.style.display='none';}
$('dialogMeta').innerHTML='';
$('dialogMeta').appendChild(make('span',null,'XX!'));
var dt=dateText(post.createdAt);if(dt)$('dialogMeta').appendChild(make('span',null,dt));
$('dialogDescription').textContent=post.description;
$('postDialog').showModal();
}
function openLightbox(src,alt){
if(!src)return;
$('imageLightboxImg').src=src;
$('imageLightboxImg').alt=alt||'Full size image';
$('imageLightbox').showModal();
}
$('dialogClose').addEventListener('click',function(){$('postDialog').close();});
$('dialogImage').addEventListener('click',function(){openLightbox(this.src,this.alt);});
$('imageLightboxClose').addEventListener('click',function(){$('imageLightbox').close();});
$('imageLightbox').addEventListener('click',function(e){if(e.target===this)$('imageLightbox').close();});
document.querySelectorAll('#postFilters .filter').forEach(btn=>btn.addEventListener('click',function(){
state.filter=this.getAttribute('data-filter');
document.querySelectorAll('#postFilters .filter').forEach(b=>b.classList.toggle('active',b===this));
renderPosts();
}));
function loadPosts(){
return api('/api/posts').then(data=>{state.posts=Array.isArray(data.posts)?data.posts:[];renderPosts();}).catch(()=>{
$('postList').innerHTML='';
var empty=make('div','empty-state');empty.appendChild(make('strong',null,'Could not load updates'));
var retry=make('button','button','Retry');retry.type='button';retry.addEventListener('click',loadPosts);
empty.appendChild(retry);$('postList').appendChild(empty);
});
}

var editorImageDataUrl='',editorImageRemoved=false;
function setEditorPreview(src){
var img=$('postEditorPreview');
if(src){img.src=src;img.style.display='block';$('postImageRemove').classList.remove('hidden');}
else{img.removeAttribute('src');img.style.display='none';$('postImageRemove').classList.add('hidden');}
}
function openPostEditor(post){
$('postEditorId').value=post?post.id:'';
$('postEditorCategory').value=post?post.category:'announcements';
$('postEditorTitle').value=post?post.title:'';
$('postEditorDescription').value=post?post.description:'';
$('postEditorImage').value='';
editorImageDataUrl='';editorImageRemoved=false;
setEditorPreview(post&&post.imageUrl?post.imageUrl:'');
$('postEditorHeading').textContent=post?'Edit post':'Create post';
$('postEditorSave').textContent=post?'Save changes':'Publish post';
setStatus($('postEditorStatus'),'');
$('postEditorDialog').showModal();
}
$('createPostOpen').addEventListener('click',function(){openPostEditor(null);});
$('postEditorClose').addEventListener('click',function(){$('postEditorDialog').close();});
$('postEditorCancel').addEventListener('click',function(){$('postEditorDialog').close();});
$('postImageRemove').addEventListener('click',function(){$('postEditorImage').value='';editorImageDataUrl='';editorImageRemoved=true;setEditorPreview('');});
$('postEditorImage').addEventListener('change',function(){
var file=this.files&&this.files[0];if(!file)return;
if(file.size>900000){setStatus($('postEditorStatus'),'Image must be smaller than 900 KB.','error');this.value='';return;}
var reader=new FileReader();
reader.onload=function(){editorImageDataUrl=String(reader.result||'');editorImageRemoved=false;setEditorPreview(editorImageDataUrl);};
reader.readAsDataURL(file);
});
$('postEditorForm').addEventListener('submit',function(e){
e.preventDefault();
var id=$('postEditorId').value;
var payload={category:$('postEditorCategory').value,title:$('postEditorTitle').value.trim(),description:$('postEditorDescription').value.trim()};
if(editorImageDataUrl)payload.imageDataUrl=editorImageDataUrl;
else if(editorImageRemoved)payload.removeImage=true;
setStatus($('postEditorStatus'),id?'Saving...':'Publishing...');
api(id?'/api/posts/'+encodeURIComponent(id):'/api/posts',{method:id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).then(()=>{
setStatus($('postEditorStatus'),id?'Saved.':'Published.','success');
$('postEditorDialog').close();loadPosts();if(state.admin)loadAdminDashboard();
}).catch(err=>setStatus($('postEditorStatus'),err.message,'error'));
});

function renderSeasons(){
var sel=$('rankSeason');
if(!sel)return;
var prev=sel.value;
sel.innerHTML='';
if(!state.seasons.length){
var opt=make('option',null,'Current season');
opt.value='';
sel.appendChild(opt);
sel.disabled=true;
return;
}
sel.disabled=false;
state.seasons.forEach(s=>{
var opt=make('option',null,s.label||s.id);
opt.value=s.id;
sel.appendChild(opt);
});
if(prev&&Array.prototype.some.call(sel.options,o=>o.value===prev))sel.value=prev;
}
function loadSeasons(){
return api('/api/ranking/seasons').then(data=>{
state.seasons=Array.isArray(data.seasons)?data.seasons:[];
renderSeasons();
}).catch(()=>{});
}
function renderLeaderboard(players){
var wrap=make('div','table-wrap');
var table=make('table','data-table');
var thead=make('thead'),hr=make('tr');
['#','Player','!NDEX','PP','W / L','Plays'].forEach(h=>{
var th=make('th',null,h);
if(h==='!NDEX'||h==='PP'||h==='W / L'||h==='Plays')th.className='stat';
hr.appendChild(th);
});
thead.appendChild(hr);table.appendChild(thead);
var tbody=make('tbody');
players.forEach((p,i)=>{
var tr=make('tr');
var isMe=!!state.handle&&p.handle===state.handle;
if(isMe)tr.classList.add('is-me');
tr.appendChild(make('td','rank-number',String(p.rank||(i+1))));
var tdName=make('td');
var scroll=make('div','cell-scroll');
scroll.appendChild(make('span','player-name',p.name||'Player'));
if(p.handle)scroll.appendChild(make('span','player-handle','#'+p.handle));
tdName.appendChild(scroll);tr.appendChild(tdName);
tr.appendChild(make('td','pp-stat',intText(p.index)));
tr.appendChild(make('td','stat',numberText(p.pp,1)));
tr.appendChild(make('td','stat',(p.wins||0)+' / '+(p.losses||0)));
tr.appendChild(make('td','stat',String(p.plays||0)));
tbody.appendChild(tr);
});
table.appendChild(tbody);wrap.appendChild(table);return wrap;
}
function diffClass(diff){
var d=String(diff||'').toLowerCase();
if(d.indexOf('append')!==-1)return 'diff-append';
if(d.indexOf('master')!==-1)return 'diff-master';
if(d.indexOf('expert')!==-1)return 'diff-expert';
if(d.indexOf('hard')!==-1)return 'diff-hard';
if(d.indexOf('normal')!==-1)return 'diff-normal';
if(d.indexOf('easy')!==-1)return 'diff-easy';
return '';
}
function badgeClass(diff){
var d=diffClass(diff);
return d?('constant-badge '+d):'constant-badge';
}
function constantText(p){
if(!p)return '—';
var raw=p.constant!==undefined&&p.constant!==null&&p.constant!==''?p.constant:p.rating;
return numberText(raw,1);
}
function gradeInfo(p){
var g=String((p&&(p.grade||p.rankGrade))||'').toLowerCase();
var misses=Number(p&&p.miss);
var isFail=g==='fail'||g==='f'||g==='x'||p&&p.disqualified===true;
var isAp=g==='allperfect'||g==='ap'||g==='all_perfect';
var isFc=!isFail&&!isAp&&(g==='fullcombo'||g==='fc'||g==='full_combo'||misses===0);
if(isFail)return {label:'F',cls:'grade-fail'};
if(isAp)return {label:'AP',cls:'grade-ap'};
if(isFc)return {label:'FC',cls:'grade-fc'};
return {label:'P',cls:'grade-clear'};
}
function renderPerformanceDetailRow(p,colspan){
var tr=make('tr','performance-detail-row');
var td=make('td',null);
td.colSpan=colspan;
var box=make('div','performance-detail');
var jacket=make('img','performance-detail-jacket');
var resolvedJacket=resolveJacketUrl(p);
jacket.src=resolvedJacket||UNKNOWN_JACKET;
jacket.alt=(p.title||'Song')+' jacket';
jacket.onerror=function(){
if(this.src!==UNKNOWN_JACKET){this.src=UNKNOWN_JACKET;}
else if(this.src!==PLACEHOLDER_JACKET){this.src=PLACEHOLDER_JACKET;}
};
box.appendChild(jacket);
var main=make('div','performance-detail-main');
var header=make('div','performance-detail-header');
var title=make('h4','performance-detail-title',p.title||'Untitled chart');
header.appendChild(title);
var grade=gradeInfo(p);
var gradeBadge=make('span','performance-grade '+grade.cls,grade.label);
header.appendChild(gradeBadge);
main.appendChild(header);
var levelLine=make('div','performance-detail-level');
var diff=String(p.difficulty||'').trim();
if(diff){
var dSpan=make('span',diffClass(diff),diff);
levelLine.appendChild(dSpan);
levelLine.appendChild(document.createTextNode(' '));
}
levelLine.appendChild(document.createTextNode(constantText(p)));
main.appendChild(levelLine);
var metaParts=[];
var pName=resolvePerfPlayerName(p);
var pHandle=resolvePerfPlayerHandle(p);
if(pName)metaParts.push(pName+(pHandle?' #'+pHandle:''));
if(p.pp!==undefined&&p.pp!==null)metaParts.push(numberText(p.pp,1)+' PP');
var when=longDateTimeText(p.playedAt||p.createdAt||p.timestamp||p.date);
if(when)metaParts.push(when);
if(metaParts.length){
main.appendChild(make('div','performance-detail-meta',metaParts.join(' • ')));
}
var judgments=make('div','performance-judgments');
var stats=[
{label:'Perfect',val:p.perfect,cls:'judgment-stat'},
{label:'Great',val:p.great,cls:'judgment-stat'},
{label:'Good',val:p.good,cls:'judgment-stat'},
{label:'Miss',val:p.miss,cls:'judgment-stat'},
{label:'Combo',val:p.combo,cls:'judgment-stat is-combo'}
];
stats.forEach(st=>{
var card=make('div',st.cls);
card.appendChild(make('span',null,st.label));
card.appendChild(make('strong',null,intText(st.val)));
judgments.appendChild(card);
});
main.appendChild(judgments);
box.appendChild(main);
td.appendChild(box);
tr.appendChild(td);
return tr;
}
function renderPerformances(items,options){
options=options||{};
var includeUser=options.includeUser!==false;
var keyPrefix=options.keyPrefix||'perf';
var scroll=make('div','performance-scroll');
var table=make('table','data-table performance-table'+(includeUser?' has-user':''));
var thead=make('thead'),hr=make('tr');
var headers=includeUser?['PP','Const.','Player','Song']:['PP','Const.','Song'];
headers.forEach(h=>{
var th=make('th',null,h);
if(h==='PP'||h==='Const.')th.className='stat';
hr.appendChild(th);
});
thead.appendChild(hr);table.appendChild(thead);
var tbody=make('tbody');
items.forEach((p,i)=>{
var itemKey=keyPrefix+'-'+(p.id||i);
var tr=make('tr','performance-row');
tr.appendChild(make('td','pp-stat',numberText(p.pp,1)));
var tdConst=make('td','stat');
tdConst.appendChild(make('span',badgeClass(p.difficulty),constantText(p)));
tr.appendChild(tdConst);
if(includeUser){
var tdUser=make('td','performance-user-cell');
var uScroll=make('div','cell-scroll');
var uName=resolvePerfPlayerName(p);
var uHandle=resolvePerfPlayerHandle(p);
uScroll.appendChild(make('span','player-name',uName));
if(uHandle)uScroll.appendChild(make('span','player-handle','#'+uHandle));
tdUser.appendChild(uScroll);
tr.appendChild(tdUser);
}
var tdSong=make('td');
var songWrap=make('div','performance-song');
var jacket=make('img','performance-jacket');
var resolvedJacket=resolveJacketUrl(p);
jacket.src=resolvedJacket||UNKNOWN_JACKET;
jacket.alt='';jacket.loading='lazy';
jacket.onerror=function(){
if(this.src!==UNKNOWN_JACKET){this.src=UNKNOWN_JACKET;}
else if(this.src!==PLACEHOLDER_JACKET){this.src=PLACEHOLDER_JACKET;}
};
songWrap.appendChild(jacket);
var titleScroll=make('div','performance-song-title-scroll');
var titleSpan=make('span','performance-song-title',p.title||'Untitled chart');
titleScroll.appendChild(titleSpan);
songWrap.appendChild(titleScroll);
tdSong.appendChild(songWrap);
tr.appendChild(tdSong);
tr.addEventListener('click',function(){
state.expandedPerformance=state.expandedPerformance===itemKey?'':itemKey;
if(options.onToggle)options.onToggle();
else renderRanking();
});
tbody.appendChild(tr);
if(state.expandedPerformance===itemKey){
tbody.appendChild(renderPerformanceDetailRow(p,includeUser?4:3));
}
});
table.appendChild(tbody);scroll.appendChild(table);return scroll;
}
function renderRanking(){
var data=state.rankData;if(!data)return;
var isPerfs=state.rankTab==='performances';
$('rankSort').classList.toggle('hidden',!isPerfs);
$('rankPanelTitle').textContent=isPerfs?'Top performances':'Standings';
$('rankPanelSubtitle').textContent=isPerfs?'Highest PP performances in this season.':'Season leaderboard sorted by !NDEX.';
var box=$('rankContent');box.innerHTML='';
if(!isPerfs){
var players=Array.isArray(data.leaderboard)?data.leaderboard:[];
players.forEach(p=>{if(p&&p.handle&&p.name)state.playerNames[p.handle]=p.name;});
if(!players.length){
var empty=make('div','empty-state');empty.appendChild(make('strong',null,'No standings yet'));empty.appendChild(make('div',null,'Ranked performances have not been recorded for this season.'));box.appendChild(empty);return;
}
box.appendChild(renderLeaderboard(players));return;
}
var perfs=Array.isArray(data.performances)?data.performances.slice():[];
perfs.forEach(p=>{var h=resolvePerfPlayerHandle(p);var n=p&&(p.playerName||p.username||p.userName);if(h&&n&&!state.playerNames[h])state.playerNames[h]=n;});
if(state.perfSort==='date')perfs.sort((a,b)=>(Number(b.playedAt||b.createdAt||0))-(Number(a.playedAt||a.createdAt||0)));
else perfs.sort((a,b)=>(Number(b.pp)||0)-(Number(a.pp)||0));
if(!perfs.length){
var emptyP=make('div','empty-state');emptyP.appendChild(make('strong',null,'No performances yet'));emptyP.appendChild(make('div',null,'No ranked performances have been recorded for this season.'));box.appendChild(emptyP);return;
}
box.appendChild(renderPerformances(perfs,{includeUser:true,keyPrefix:'rank-perf'}));
}
function loadRanking(){
var season=$('rankSeason').value;
var q=season?'?season='+encodeURIComponent(season):'';
$('rankContent').innerHTML='';
var loading=make('div','empty-state');loading.appendChild(make('strong',null,'Loading ranking'));$('rankContent').appendChild(loading);
return api('/api/ranking'+q).then(data=>{state.rankData=data;renderRanking();}).catch(err=>{
$('rankContent').innerHTML='';
var empty=make('div','empty-state');empty.appendChild(make('strong',null,'Could not load ranking'));empty.appendChild(make('div',null,err.message));
var retry=make('button','button','Retry');retry.type='button';retry.addEventListener('click',loadRanking);
empty.appendChild(retry);$('rankContent').appendChild(empty);
});
}
function renderPlayerProfile(){
var panel=$('myPlayerPanel'),box=$('myPlayerContent');
if(!state.handle||state.admin){panel.classList.add('hidden');return;}
panel.classList.remove('hidden');box.innerHTML='';
var d=state.playerData;
if(!d){box.appendChild(make('strong',null,'Loading player profile...'));return;}
var p=d.player||d;
if(p.name){state.playerName=p.name;if(state.handle)state.playerNames[state.handle]=p.name;}
box.appendChild(make('h2','player-summary-name',(p.name||state.playerName||'Player')+(state.handle?' #'+state.handle:'')));
var grid=make('div','player-summary-grid');
[['!NDEX',intText(p.index)],['PP',numberText(p.pp,1)],['Record',(p.wins||0)+'W / '+(p.losses||0)+'L'],['Plays',String(p.plays||0)]].forEach(item=>{
var cell=make('div','summary-stat');
cell.appendChild(make('span',null,item[0]));
cell.appendChild(make('strong',null,item[1]));
grid.appendChild(cell);
});
box.appendChild(grid);
var perfs=Array.isArray(d.performances)?d.performances:[];
if(perfs.length){
box.appendChild(make('h3',null,'Recent performances'));
box.appendChild(renderPerformances(perfs,{includeUser:false,keyPrefix:'me-perf',onToggle:renderPlayerProfile}));
}
}
function loadPlayerProfile(){
if(!state.handle||state.admin)return;
var season=$('rankSeason').value;
var q='?handle='+encodeURIComponent(state.handle)+(season?'&season='+encodeURIComponent(season):'');
return api('/api/ranking/player'+q).then(data=>{state.playerData=data;renderPlayerProfile();}).catch(()=>{});
}
document.querySelectorAll('#rankTabs .rank-tab').forEach(btn=>btn.addEventListener('click',function(){
state.rankTab=this.getAttribute('data-rank-tab');
document.querySelectorAll('#rankTabs .rank-tab').forEach(b=>b.classList.toggle('active',b===this));
renderRanking();
}));
$('rankSeason').addEventListener('change',function(){loadRanking();if(state.handle)loadPlayerProfile();});
$('rankSort').addEventListener('change',function(){state.perfSort=this.value;renderRanking();});
$('rankRefresh').addEventListener('click',function(){loadSeasons().then(()=>loadRanking());if(state.handle)loadPlayerProfile();});

function formatPeriodRange(period){
if(!period||(!period.start&&!period.end))return 'Not scheduled';
var s=period.start?dateText(period.start):'TBD';
var e=period.end?dateText(period.end):'TBD';
return s+' → '+e;
}
function parseDateInputToMs(val){
var raw=String(val||'').trim();
if(!raw)return null;
if(/^-?\d+$/.test(raw))return Number(raw);
var t=Date.parse(raw);
return Number.isFinite(t)?t:null;
}
function formatMsForInput(ms){
if(ms===null||ms===undefined||!Number.isFinite(Number(ms)))return '';
return new Date(Number(ms)).toISOString().slice(0,16);
}
function resolveSonolusChartUrl(raw){
var s=String(raw||'').trim();
if(!s)return '';
if(/^sonolus:\/\//i.test(s))return s;
if(!/^https?:\/\//i.test(s))s='https://'+s;
return s;
}
function fetchChartPreview(rawUrl,cb){
var clean=resolveSonolusChartUrl(rawUrl);
if(!clean){cb({title:rawUrl||'Chart',meta:'',jacket:PLACEHOLDER_JACKET,url:''});return;}
try{
var u=new URL(clean.replace(/^sonolus:\/\//i,'https://'));
var m=u.pathname.match(/\/levels\/([^/]+)\/?$/i);
if(!m){cb({title:clean,meta:'',jacket:PLACEHOLDER_JACKET,url:clean});return;}
var name=decodeURIComponent(m[1]);
var root=u.origin.replace(/\/+$/,'');
var endpoint=root+(root.endsWith('/sonolus')?'':'/sonolus')+'/levels/'+encodeURIComponent(name);
fetch(endpoint,{headers:{Accept:'application/json'}}).then(r=>r.ok?r.json():null).then(data=>{
var item=(data&&data.item)||data||{};
var title=typeof item.title==='string'?item.title:(item.title&&item.title.en)||name;
var rating=item.rating!==undefined?('Lv. '+item.rating):'';
var jacket=item.cover&&item.cover.url?(item.cover.url.indexOf('/')===0?root+item.cover.url:item.cover.url):PLACEHOLDER_JACKET;
cb({title:title,meta:rating,jacket:jacket,url:clean});
}).catch(function(){
cb({title:name,meta:'',jacket:PLACEHOLDER_JACKET,url:clean});
});
}catch(e){
cb({title:clean,meta:'',jacket:PLACEHOLDER_JACKET,url:clean});
}
}
function renderChartCardsList(container,urls,phaseLabel){
container.innerHTML='';
var list=(Array.isArray(urls)?urls:[]).filter(Boolean);
if(!list.length){container.appendChild(make('div','muted','No charts configured for this section.'));return;}
list.forEach(function(rawUrl){
var card=make('div','champ-song-card');
var left=make('div','champ-song-left');
var img=make('img','champ-song-jacket');
img.src=PLACEHOLDER_JACKET;img.alt='';
img.onerror=function(){this.src=PLACEHOLDER_JACKET;};
left.appendChild(img);
var info=make('div');
var titleEl=make('strong',null,rawUrl);
var metaEl=make('div','muted',phaseLabel);
info.appendChild(titleEl);info.appendChild(metaEl);
left.appendChild(info);
card.appendChild(left);
var actions=make('div','champ-song-actions');
var openBtn=make('a','button small sonolus','Open chart');
openBtn.href=resolveSonolusChartUrl(rawUrl);
openBtn.target='_blank';openBtn.rel='noopener';
var copyBtn=make('button','button small','Copy URL');
copyBtn.type='button';
copyBtn.addEventListener('click',function(){
if(navigator.clipboard)navigator.clipboard.writeText(rawUrl).catch(function(){});
copyBtn.textContent='Copied!';
setTimeout(function(){copyBtn.textContent='Copy URL';},1400);
});
actions.appendChild(openBtn);actions.appendChild(copyBtn);
card.appendChild(actions);
container.appendChild(card);
fetchChartPreview(rawUrl,function(meta){
titleEl.textContent=meta.title||rawUrl;
metaEl.textContent=[phaseLabel,meta.meta].filter(Boolean).join(' · ');
if(meta.jacket)img.src=meta.jacket;
});
});
}
function loadChampionshipEditions(preferredCode,preferredHandle){
return api('/api/championship').then(function(data){
state.champEditions=Array.isArray(data.editions)?data.editions:[];
renderChampionshipEditions();
var targetCode=preferredCode||state.selectedEditionCode||(state.champEditions[0]&&state.champEditions[0].code)||'';
if(targetCode){
openChampionshipEdition(targetCode,preferredHandle||state.selectedParticipantHandle||'');
}
}).catch(function(err){
$('champEditionsList').innerHTML='';
var e=make('div','empty-state');e.appendChild(make('strong',null,'Could not load Championship'));e.appendChild(make('div',null,err.message));
$('champEditionsList').appendChild(e);
});
}
function renderChampionshipEditions(){
var box=$('champEditionsList');box.innerHTML='';
if(!state.champEditions.length){
var e=make('div','empty-state');e.appendChild(make('strong',null,'No editions yet'));e.appendChild(make('div',null,'Championship editions will appear here once created.'));box.appendChild(e);return;
}
var grid=make('div','champ-grid');
state.champEditions.forEach(function(ed){
var card=make('div','champ-card');
var top=make('div','champ-card-top');
top.appendChild(make('span','champ-code',ed.code));
top.appendChild(make('span','post-date',(ed.status||'draft').toUpperCase()+(ed.currentPhase?' · '+ed.currentPhase.toUpperCase():'')));
card.appendChild(top);
card.appendChild(make('h3','post-title',ed.name));
if(ed.theme)card.appendChild(make('p','post-description',ed.theme));
var footer=make('div','post-footer');
footer.appendChild(make('span','post-author',(ed.participantsCount||0)+' participants · '+(ed.groupsCount||0)+' groups'));
var btn=make('button','post-open','View edition →');btn.type='button';
footer.appendChild(btn);
card.appendChild(footer);
card.addEventListener('click',function(){openChampionshipEdition(ed.code,'');});
grid.appendChild(card);
});
box.appendChild(grid);
}
function openChampionshipEdition(code,participantHandle){
state.selectedEditionCode=String(code||'').toUpperCase();
state.selectedParticipantHandle=String(participantHandle||'');
api('/api/championship/'+encodeURIComponent(state.selectedEditionCode)).then(function(data){
var ed=data.edition;
if(!ed)return;
renderChampionshipEditionDetail(ed);
if(state.selectedParticipantHandle){
var part=(ed.participants||[]).find(function(p){return p.handle===state.selectedParticipantHandle;});
if(part)renderChampionshipParticipantDetail(ed,part);
}else{
$('champParticipantDetail').classList.add('hidden');
}
history.replaceState(null,'','/championship/'+encodeURIComponent(ed.code)+(state.selectedParticipantHandle?'/player/'+encodeURIComponent(state.selectedParticipantHandle):''));
}).catch(function(){});
}
function renderChampionshipEditionDetail(ed){
var detail=$('champEditionDetail');
detail.classList.remove('hidden');
detail.innerHTML='';
var head=make('div','panel-heading');
head.appendChild(make('div',null,''));
head.querySelector('div').appendChild(make('h2',null,ed.name+' ('+ed.code+')'));
head.querySelector('div').appendChild(make('p',null,(ed.theme||'')+' · Current phase: '+(ed.currentPhase||'upcoming').toUpperCase()));
var backBtn=make('button','button small','Close edition');backBtn.type='button';
backBtn.addEventListener('click',function(){state.selectedEditionCode='';state.selectedParticipantHandle='';detail.classList.add('hidden');$('champParticipantDetail').classList.add('hidden');history.replaceState(null,'','/championship');});
head.appendChild(backBtn);
detail.appendChild(head);

var stats=make('div','admin-stats');
[['Participants',String((ed.participants||[]).length)],['Groups',String((ed.groups||[]).length)],['Phase',(ed.currentPhase||'upcoming').toUpperCase()],['Status',(ed.status||'draft').toUpperCase()]].forEach(function(s){
var c=make('div','admin-stat');c.appendChild(make('span',null,s[0]));c.appendChild(make('strong',null,s[1]));stats.appendChild(c);
});
detail.appendChild(stats);

var schedBox=make('div','admin-subsection');
schedBox.appendChild(make('h3',null,'Schedule & Periods'));
var schedLines=[
'Spotlight: '+formatPeriodRange(ed.periods&&ed.periods.spotlight),
'Qualification: '+formatPeriodRange(ed.periods&&ed.periods.qualification),
'Finals: '+formatPeriodRange(ed.periods&&ed.periods.finals)
];
(ed.periods&&ed.periods.groups||[]).forEach(function(gp){
var grp=(ed.groups||[]).find(function(g){return g.id===gp.group;});
schedLines.push((grp?grp.name:gp.group)+': '+formatPeriodRange(gp));
});
schedLines.forEach(function(line){schedBox.appendChild(make('div','muted',line));});
detail.appendChild(schedBox);

var partBox=make('div','admin-subsection');
partBox.appendChild(make('h3',null,'Participants'));
if(!(ed.participants||[]).length){
partBox.appendChild(make('div','muted','No participants assigned yet.'));
}else{
(ed.participants||[]).forEach(function(p){
var row=make('div','registered-user-row');
var det=make('div','registered-user-details');
var grp=(ed.groups||[]).find(function(g){return g.id===p.group;});
det.appendChild(make('strong',null,(p.displayName||'Player')+' #'+p.handle));
det.appendChild(make('span',null,'Group: '+(grp?grp.name:(p.group||'Unassigned'))+(p.set?' · Set '+p.set:'')+(p.skill!==null&&p.skill!==undefined?' · SK!LL '+p.skill:'')));
row.appendChild(det);
var openP=make('button','button small','Player page');openP.type='button';
openP.addEventListener('click',function(){state.selectedParticipantHandle=p.handle;renderChampionshipParticipantDetail(ed,p);history.replaceState(null,'','/championship/'+encodeURIComponent(ed.code)+'/player/'+encodeURIComponent(p.handle));});
row.appendChild(openP);
partBox.appendChild(row);
});
}
detail.appendChild(partBox);
}
function renderChampionshipParticipantDetail(ed,part){
var box=$('champParticipantDetail');
box.classList.remove('hidden');
box.innerHTML='';
var grp=(ed.groups||[]).find(function(g){return g.id===part.group;});
var gp=grp?(ed.periods&&ed.periods.groups||[]).find(function(x){return x.group===grp.id;}):null;
box.appendChild(make('h3',null,(part.displayName||'Player')+' #'+part.handle+' — '+ed.name));
box.appendChild(make('p','muted','Group: '+(grp?grp.name:(part.group||'Unassigned'))+(part.set?' · Set '+part.set:'')+(part.skill!==null&&part.skill!==undefined?' · SK!LL: '+part.skill:'')+' · Phase: '+(ed.currentPhase||'upcoming').toUpperCase()));
if(gp)box.appendChild(make('p','muted','Group hours / schedule: '+formatPeriodRange(gp)));

var chartsBox=make('div','admin-subsection');
chartsBox.appendChild(make('h3',null,'Qualification & Group Charts'));
var qualUrls=ed.settings&&ed.settings.setsEnabled?(ed.charts.qualification[part.set==='B'?'B':'A']||[]):(ed.charts.qualification.A||[]);
var groupUrls=ed.settings&&ed.settings.setsEnabled?(ed.charts.group[part.set==='B'?'B':'A']||[]):(ed.charts.group.A||[]);
var finalUrls=ed.settings&&ed.settings.bracketEnabled?[].concat(ed.charts.final.upper||[],ed.charts.final.lower||[]):(ed.charts.final.standard||[]);
var qualList=make('div');renderChartCardsList(qualList,qualUrls,'Qualification');
var groupList=make('div');renderChartCardsList(groupList,groupUrls,'Group');
var finalList=make('div');renderChartCardsList(finalList,finalUrls,'Finals');
chartsBox.appendChild(qualList);chartsBox.appendChild(groupList);chartsBox.appendChild(finalList);
box.appendChild(chartsBox);

var resBox=make('div','admin-subsection');
resBox.appendChild(make('h3',null,'Results'));
var results=Array.isArray(part.results)?part.results:[];
if(!results.length){resBox.appendChild(make('div','muted','No results recorded yet.'));}
else{
results.forEach(function(r){
var row=make('div','registered-user-row');
var det=make('div','registered-user-details');
det.appendChild(make('strong',null,String(r.phase||'').toUpperCase()+' · Score: '+(r.score!==null&&r.score!==undefined?r.score:'—')+(r.placement?' · #' +r.placement:'')));
det.appendChild(make('span',null,(r.chartUrl||'')+(r.note?' — '+r.note:'')));
row.appendChild(det);resBox.appendChild(row);
});
}
box.appendChild(resBox);
}

function renderGroupEditorRows(){
var setsOn=$('champSetsEnabled').checked;
var box=$('champGroupsEditor');box.innerHTML='';
if(!state.draftGroups.length){
state.draftGroups=[{id:'G1',name:'Group 1',set:setsOn?'A':''},{id:'G2',name:'Group 2',set:setsOn?'B':''}];
}
state.draftGroups.forEach(function(g,idx){
if(!setsOn)g.set='';
else if(g.set!=='A'&&g.set!=='B')g.set='A';
var row=make('div','registered-user-row');
var left=make('div','registered-user-details');
var idIn=make('input');idIn.value=g.id;idIn.placeholder='ID (G1)';idIn.style.width='80px';
var nameIn=make('input');nameIn.value=g.name;nameIn.placeholder='Group name';nameIn.style.width='160px';
idIn.addEventListener('input',function(){g.id=this.value.trim();});
nameIn.addEventListener('input',function(){g.name=this.value.trim();});
left.appendChild(idIn);left.appendChild(nameIn);
if(setsOn){
var setSel=make('select');
['A','B'].forEach(function(s){var o=make('option',null,'Set '+s);o.value=s;if(g.set===s)o.selected=true;setSel.appendChild(o);});
setSel.addEventListener('change',function(){g.set=this.value==='B'?'B':'A';});
left.appendChild(setSel);
}
row.appendChild(left);
var rem=make('button','button small danger','Remove');rem.type='button';
rem.addEventListener('click',function(){
if(state.draftGroups.length<=1)return;
state.draftGroups.splice(idx,1);renderGroupEditorRows();
});
row.appendChild(rem);
box.appendChild(row);
});
}
function renderChartInputs(existingEdition){
var setsOn=$('champSetsEnabled').checked;
var bracketOn=$('champBracketEnabled').checked;
var box=$('champChartsEditor');box.innerHTML='';
var ed=existingEdition||{};
var ch=ed.charts||{qualification:{A:[],B:[]},group:{A:[],B:[]},final:{standard:[],upper:[],lower:[]}};
function makeUrlGroup(label,arr,count,idPrefix){
var wrap=make('div','admin-subsection');
wrap.appendChild(make('h3',null,label));
var grid=make('div','chart-slot-grid');
for(var i=0;i<count;i++){
var f=make('div','field');
var lbl=make('label',null,label+' #'+(i+1));
var inp=make('input');
inp.id=idPrefix+'_'+i;
inp.value=(arr&&arr[i])||'';
inp.placeholder='https://... or sonolus://...';
f.appendChild(lbl);f.appendChild(inp);grid.appendChild(f);
}
wrap.appendChild(grid);
return wrap;
}
if(setsOn){
box.appendChild(makeUrlGroup('Qualification Set A',ch.qualification&&ch.qualification.A,6,'chart_qual_A'));
box.appendChild(makeUrlGroup('Qualification Set B',ch.qualification&&ch.qualification.B,6,'chart_qual_B'));
box.appendChild(makeUrlGroup('Group Phase Set A',ch.group&&ch.group.A,6,'chart_group_A'));
box.appendChild(makeUrlGroup('Group Phase Set B',ch.group&&ch.group.B,6,'chart_group_B'));
}else{
box.appendChild(makeUrlGroup('Qualification Charts',ch.qualification&&ch.qualification.A,6,'chart_qual_A'));
box.appendChild(makeUrlGroup('Group Phase Charts',ch.group&&ch.group.A,6,'chart_group_A'));
}
if(bracketOn){
box.appendChild(makeUrlGroup('Finals — Upper Bracket',ch.final&&ch.final.upper,4,'chart_final_upper'));
box.appendChild(makeUrlGroup('Finals — Lower Bracket',ch.final&&ch.final.lower,4,'chart_final_lower'));
}else{
box.appendChild(makeUrlGroup('Finals Charts',ch.final&&ch.final.standard,4,'chart_final_standard'));
}
}
function collectChartUrls(idPrefix,count){
var out=[];
for(var i=0;i<count;i++){
var el=$(idPrefix+'_'+i);
out.push(el&&el.value!==undefined?String(el.value).trim():'');
}
return out;
}
function fillEditionForm(ed){
state.editingEditionCode=ed?ed.code:'';
$('champEdCode').value=ed?ed.code:'';
$('champEdName').value=ed?ed.name:'';
$('champEdTheme').value=ed?ed.theme:'';
$('champEdStatus').value=ed?ed.status:'draft';
$('champEdPhaseOverride').value=ed&&ed.phaseOverride?ed.phaseOverride:'';
$('champSetsEnabled').checked=!!(ed&&ed.settings&&ed.settings.setsEnabled);
$('champBracketEnabled').checked=!!(ed&&ed.settings&&ed.settings.bracketEnabled);
$('champPeriodSpotStart').value=ed&&ed.periods&&ed.periods.spotlight?formatMsForInput(ed.periods.spotlight.start):'';
$('champPeriodSpotEnd').value=ed&&ed.periods&&ed.periods.spotlight?formatMsForInput(ed.periods.spotlight.end):'';
$('champPeriodQualStart').value=ed&&ed.periods&&ed.periods.qualification?formatMsForInput(ed.periods.qualification.start):'';
$('champPeriodQualEnd').value=ed&&ed.periods&&ed.periods.qualification?formatMsForInput(ed.periods.qualification.end):'';
$('champPeriodFinalStart').value=ed&&ed.periods&&ed.periods.finals?formatMsForInput(ed.periods.finals.start):'';
$('champPeriodFinalEnd').value=ed&&ed.periods&&ed.periods.finals?formatMsForInput(ed.periods.finals.end):'';
state.draftGroups=ed&&Array.isArray(ed.groups)&&ed.groups.length?ed.groups.map(function(g){return {id:g.id,name:g.name,set:g.set||''};}):[];
$('champDeleteEditionBtn').classList.toggle('hidden',!state.editingEditionCode);
renderGroupEditorRows();
renderChartInputs(ed);
}
$('champSetsEnabled').addEventListener('change',function(){renderGroupEditorRows();renderChartInputs(null);});
$('champBracketEnabled').addEventListener('change',function(){renderChartInputs(null);});
$('champAddGroupBtn').addEventListener('click',function(){
var nextIdx=state.draftGroups.length+1;
state.draftGroups.push({id:'G'+nextIdx,name:'Group '+nextIdx,set:$('champSetsEnabled').checked?'A':''});
renderGroupEditorRows();
});
$('champNewEditionBtn').addEventListener('click',function(){fillEditionForm(null);setStatus($('champAdminStatus'),'New edition form ready.');});
$('champDeleteEditionBtn').addEventListener('click',function(){
if(!state.editingEditionCode)return;
if(!confirm('Delete edition '+state.editingEditionCode+'? This cannot be undone.'))return;
api('/api/admin/championship/'+encodeURIComponent(state.editingEditionCode),{method:'DELETE'}).then(function(){
setStatus($('champAdminStatus'),'Edition deleted.','success');
fillEditionForm(null);
loadChampionshipEditions();
}).catch(function(err){setStatus($('champAdminStatus'),err.message,'error');});
});
$('champEditionForm').addEventListener('submit',function(e){
e.preventDefault();
var setsOn=$('champSetsEnabled').checked;
var bracketOn=$('champBracketEnabled').checked;
var payload={
code:$('champEdCode').value.trim().toUpperCase(),
name:$('champEdName').value.trim(),
theme:$('champEdTheme').value.trim(),
status:$('champEdStatus').value,
phaseOverride:$('champEdPhaseOverride').value,
settings:{setsEnabled:setsOn,bracketEnabled:bracketOn},
groups:state.draftGroups,
periods:{
spotlight:{start:parseDateInputToMs($('champPeriodSpotStart').value),end:parseDateInputToMs($('champPeriodSpotEnd').value)},
qualification:{start:parseDateInputToMs($('champPeriodQualStart').value),end:parseDateInputToMs($('champPeriodQualEnd').value)},
groups:state.draftGroups.map(function(g){return {group:g.id,start:null,end:null};}),
finals:{start:parseDateInputToMs($('champPeriodFinalStart').value),end:parseDateInputToMs($('champPeriodFinalEnd').value)}
},
charts:{
qualification:{
A:collectChartUrls('chart_qual_A',6),
B:setsOn?collectChartUrls('chart_qual_B',6):['','','','','','']
},
group:{
A:collectChartUrls('chart_group_A',6),
B:setsOn?collectChartUrls('chart_group_B',6):['','','','','','']
},
final:{
standard:bracketOn?['','','','']:collectChartUrls('chart_final_standard',4),
upper:bracketOn?collectChartUrls('chart_final_upper',4):['','','',''],
lower:bracketOn?collectChartUrls('chart_final_lower',4):['','','','']
}
}
};
setStatus($('champAdminStatus'),'Saving edition...');
var isEdit=!!state.editingEditionCode;
api(isEdit?'/api/admin/championship/'+encodeURIComponent(state.editingEditionCode):'/api/admin/championship',{
method:isEdit?'PUT':'POST',
headers:{'Content-Type':'application/json'},
body:JSON.stringify(payload)
}).then(function(res){
setStatus($('champAdminStatus'),'Edition saved.','success');
state.editingEditionCode=res.edition&&res.edition.code?res.edition.code:payload.code;
$('champDeleteEditionBtn').classList.remove('hidden');
loadChampionshipEditions(state.editingEditionCode);
}).catch(function(err){setStatus($('champAdminStatus'),err.message,'error');});
});

function populateChampionshipAdminSelects(){
var edSel1=$('champPartEditionSelect');
var edSel2=$('champResEditionSelect');
[edSel1,edSel2].forEach(function(sel){
if(!sel)return;
var prev=sel.value;
sel.innerHTML='';
state.champEditions.forEach(function(ed){
var o=make('option',null,ed.code+' — '+ed.name);
o.value=ed.code;
sel.appendChild(o);
});
if(prev&&Array.prototype.some.call(sel.options,function(o){return o.value===prev;}))sel.value=prev;
});
var userSel=$('champPartUserSelect');
if(userSel){
userSel.innerHTML='';
state.registeredUsers.forEach(function(u){
var o=make('option',null,(u.displayName?u.displayName+' ':'')+'#'+u.handle+(u.discordId?' (RankMa)':' (Champ only)'));
o.value=u.handle;
userSel.appendChild(o);
});
}
syncChampPartEditionUI();
syncChampResEditionUI();
}
function syncChampPartEditionUI(){
var code=$('champPartEditionSelect').value;
var ed=state.champEditions.find(function(x){return x.code===code;});
var grpSel=$('champPartGroupSelect');
grpSel.innerHTML='';
(ed&&ed.groups||[]).forEach(function(g){
var o=make('option',null,g.name+' ('+g.id+')');
o.value=g.id;
grpSel.appendChild(o);
});
var listBox=$('champParticipantsList');listBox.innerHTML='';
if(!ed)return;
(ed.participants||[]).forEach(function(p){
var row=make('div','registered-user-row');
var det=make('div','registered-user-details');
det.appendChild(make('strong',null,(p.displayName||'Player')+' #'+p.handle));
det.appendChild(make('span',null,'Group: '+(p.group||'—')+(p.set?' · Set '+p.set:'')+(p.skill!==null&&p.skill!==undefined?' · SK!LL '+p.skill:'')));
row.appendChild(det);
var remBtn=make('button','button small danger','Remove');remBtn.type='button';
remBtn.addEventListener('click',function(){
var nextList=(ed.participants||[]).filter(function(x){return x.handle!==p.handle;});
api('/api/admin/championship/'+encodeURIComponent(ed.code)+'/participants',{
method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({participants:nextList})
}).then(function(){loadChampionshipEditions(ed.code);});
});
row.appendChild(remBtn);
listBox.appendChild(row);
});
}
function syncChampResEditionUI(){
var code=$('champResEditionSelect').value;
var ed=state.champEditions.find(function(x){return x.code===code;});
var pSel=$('champResParticipantSelect');
var cSel=$('champResChartSelect');
pSel.innerHTML='';cSel.innerHTML='';
if(!ed)return;
(ed.participants||[]).forEach(function(p){
var o=make('option',null,(p.displayName||'Player')+' #'+p.handle);
o.value=p.handle;pSel.appendChild(o);
});
var allCharts=[].concat(
ed.charts&&ed.charts.qualification&&ed.charts.qualification.A||[],
ed.charts&&ed.charts.qualification&&ed.charts.qualification.B||[],
ed.charts&&ed.charts.group&&ed.charts.group.A||[],
ed.charts&&ed.charts.group&&ed.charts.group.B||[],
ed.charts&&ed.charts.final&&ed.charts.final.standard||[],
ed.charts&&ed.charts.final&&ed.charts.final.upper||[],
ed.charts&&ed.charts.final&&ed.charts.final.lower||[]
).filter(Boolean);
allCharts.forEach(function(u){var o=make('option',null,u);o.value=u;cSel.appendChild(o);});
renderChampResList(ed);
}
function renderChampResList(ed){
var box=$('champResultsList');box.innerHTML='';
var selectedHandle=$('champResParticipantSelect').value;
var p=(ed.participants||[]).find(function(x){return x.handle===selectedHandle;})||(ed.participants||[])[0];
if(!p||!(p.results||[]).length){box.appendChild(make('div','muted','No results for selected participant.'));return;}
(p.results||[]).forEach(function(r,idx){
var row=make('div','registered-user-row');
var det=make('div','registered-user-details');
det.appendChild(make('strong',null,(p.displayName||p.handle)+' · '+String(r.phase||'').toUpperCase()+' · Score: '+(r.score!==null&&r.score!==undefined?r.score:'—')+(r.placement?' · #' +r.placement:'')));
det.appendChild(make('span',null,(r.chartUrl||'')+(r.note?' — '+r.note:'')));
row.appendChild(det);
var del=make('button','button small danger','Delete');del.type='button';
del.addEventListener('click',function(){
var nextRes=(p.results||[]).filter(function(_,i){return i!==idx;});
api('/api/admin/championship/'+encodeURIComponent(ed.code)+'/results',{
method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({handle:p.handle,results:nextRes})
}).then(function(){loadChampionshipEditions(ed.code);});
});
row.appendChild(del);box.appendChild(row);
});
}
$('champPartEditionSelect').addEventListener('change',syncChampPartEditionUI);
$('champResEditionSelect').addEventListener('change',syncChampResEditionUI);
$('champResParticipantSelect').addEventListener('change',function(){
var ed=state.champEditions.find(function(x){return x.code===$('champResEditionSelect').value;});
if(ed)renderChampResList(ed);
});
$('champSaveParticipantBtn').addEventListener('click',function(){
var code=$('champPartEditionSelect').value;
var ed=state.champEditions.find(function(x){return x.code===code;});
if(!ed)return;
var handle=$('champPartUserSelect').value.trim();
var dirUser=state.registeredUsers.find(function(u){return u.handle===handle;});
var disp=$('champPartDisplayName').value.trim()||(dirUser&&dirUser.displayName)||handle;
var grpId=$('champPartGroupSelect').value;
var grp=(ed.groups||[]).find(function(g){return g.id===grpId;});
var setVal=$('champPartSetSelect').value;
if(ed.settings&&ed.settings.setsEnabled&&!setVal&&grp&&grp.set)setVal=grp.set;
var skillRaw=$('champPartSkillInput').value.trim();
var skillVal=skillRaw===''?null:Number(skillRaw);
var existing=(ed.participants||[]).find(function(x){return x.handle===handle;});
var nextPart={
handle:handle,
displayName:disp,
group:grpId,
set:ed.settings&&ed.settings.setsEnabled?setVal:'',
skill:skillVal!==null&&Number.isFinite(skillVal)?skillVal:null,
results:existing&&Array.isArray(existing.results)?existing.results:[]
};
var updated=(ed.participants||[]).filter(function(x){return x.handle!==handle;}).concat([nextPart]);
api('/api/admin/championship/'+encodeURIComponent(code)+'/participants',{
method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({participants:updated})
}).then(function(){
setStatus($('champPartStatus'),'Participant saved.','success');
loadChampionshipEditions(code);
}).catch(function(err){setStatus($('champPartStatus'),err.message,'error');});
});
$('champSaveResultBtn').addEventListener('click',function(){
var code=$('champResEditionSelect').value;
var ed=state.champEditions.find(function(x){return x.code===code;});
if(!ed)return;
var handle=$('champResParticipantSelect').value;
var p=(ed.participants||[]).find(function(x){return x.handle===handle;});
if(!p){setStatus($('champResStatus'),'Select a participant first.','error');return;}
var scoreRaw=$('champResScoreInput').value.trim();
var placeRaw=$('champResPlacementInput').value.trim();
var entry={
phase:$('champResPhaseSelect').value,
chartUrl:$('champResChartSelect').value,
score:scoreRaw===''?null:Number(scoreRaw),
placement:placeRaw===''?null:Math.max(1,Math.round(Number(placeRaw))),
note:$('champResNoteInput').value.trim(),
updatedAt:Date.now()
};
var nextResults=(Array.isArray(p.results)?p.results:[]).concat([entry]);
api('/api/admin/championship/'+encodeURIComponent(code)+'/results',{
method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({handle:handle,results:nextResults})
}).then(function(){
setStatus($('champResStatus'),'Result saved.','success');
$('champResNoteInput').value='';
loadChampionshipEditions(code);
}).catch(function(err){setStatus($('champResStatus'),err.message,'error');});
});
document.querySelectorAll('#champAdminTabs .rank-tab').forEach(function(btn){
btn.addEventListener('click',function(){
state.champAdminTab=this.getAttribute('data-champ-admin-tab');
document.querySelectorAll('#champAdminTabs .rank-tab').forEach(function(b){b.classList.toggle('active',b===btn);});
$('champAdminEditionsTab').classList.toggle('hidden',state.champAdminTab!=='editions');
$('champAdminParticipantsTab').classList.toggle('hidden',state.champAdminTab!=='participants');
$('champAdminResultsTab').classList.toggle('hidden',state.champAdminTab!=='results');
});
});
$('champRefresh').addEventListener('click',function(){loadChampionshipEditions();if(state.admin)loadChampionshipAdminData();});
function loadChampionshipAdminData(){
if(!state.admin)return;
api('/api/admin/championship').then(function(data){
state.champEditions=Array.isArray(data.editions)?data.editions:[];
populateChampionshipAdminSelects();
}).catch(function(){});
}

function calculateLocalPP(){
var rating=Number($('ppConstantInput').value);
var difficulty=String($('ppDifficultyInput').value||'MASTER').toUpperCase();
var nc=Number($('ppNoteCountInput').value);
var speed=Number($('ppSpeedInput').value);
var great=Number($('ppGreatInput').value);
var good=Number($('ppGoodInput').value);
var bad=Number($('ppBadInput').value);
var miss=Number($('ppMissInput').value);
var combo=Number($('ppComboInput').value);
var statusNode=$('ppValidationStatus');
var outBox=$('ppOutputBox');
if(!Number.isFinite(rating)||rating<=0||rating>50){setStatus(statusNode,'Constant / rating must be between 0 and 50.','error');outBox.innerHTML='';return;}
if(!Number.isInteger(nc)||nc<=0){setStatus(statusNode,'Note count must be a positive integer.','error');outBox.innerHTML='';return;}
if(!Number.isFinite(speed)||speed<0.5||speed>2){setStatus(statusNode,'Speed must be between 0.5 and 2.0.','error');outBox.innerHTML='';return;}
if([great,good,bad,miss,combo].some(function(v){return !Number.isFinite(v)||v<0||!Number.isInteger(v);})){setStatus(statusNode,'Judgment counts and combo must be non-negative integers.','error');outBox.innerHTML='';return;}
var perfect=nc-great-good-bad-miss;
if(perfect<0){setStatus(statusNode,'Judgments exceed chart note count ('+nc+').','error');outBox.innerHTML='';return;}
if(combo>nc){setStatus(statusNode,'Max combo cannot exceed chart note count ('+nc+').','error');outBox.innerHTML='';return;}
setStatus(statusNode,'Calculated','success');
var grV=-27000/Math.pow(rating,3);
var gdV=-21952/Math.pow(rating,3);
var brV=-20000/Math.pow(rating,3);
var arc=Math.max(0,(perfect+nc*grV*Math.pow(great/nc,0.45)+nc*gdV*Math.pow(good/nc,0.35)+nc*brV*Math.pow((bad+miss)/nc,0.2))/nc);
var ratio=Math.max(0,Math.min(1,combo/nc));
var aim=Math.max(0,Math.pow(ratio,1.16)*(2-ratio));
var skill=1;
if(great>0){
if(combo===nc)skill=Math.pow(Math.max(0,(rating-17.9)/21.2),0.45);
else if(miss<=13)skill=Math.pow(Math.max(0,(rating-21.9)/17.2),0.55);
else skill=Math.pow(Math.max(0,(rating-28.9)/10.2),0.65);
}
var appendMult=(difficulty==='APPEND')?(1+Math.pow((39-rating)/13,2)):1;
var speedMult=Math.exp(1.69852*(Math.pow(speed,1.77)-1));
var adjRating=rating*Math.pow(Math.max(0,speedMult*appendMult),1/13.06);
var chartWeight=2.3335e-17*Math.pow(adjRating,13.06);
var pp=chartWeight*arc*aim*aim*skill;
outBox.innerHTML='';
var grid=make('div','admin-stats');
[
['Final PP',pp.toFixed(1)+'pp'],
['ARC',arc.toFixed(4)],
['AIM',aim.toFixed(4)],
['SKILL',skill.toFixed(4)],
['Chart weight',chartWeight.toFixed(2)],
['Adj. rating',adjRating.toFixed(2)],
['Append mult.',appendMult.toFixed(3)],
['Perfect',String(perfect)]
].forEach(function(item){
var c=make('div','admin-stat');c.appendChild(make('span',null,item[0]));c.appendChild(make('strong',null,item[1]));grid.appendChild(c);
});
outBox.appendChild(grid);
}
['ppConstantInput','ppDifficultyInput','ppNoteCountInput','ppSpeedInput','ppGreatInput','ppGoodInput','ppBadInput','ppMissInput','ppComboInput'].forEach(function(id){
$(id).addEventListener('input',calculateLocalPP);
$(id).addEventListener('change',calculateLocalPP);
});
$('ppCalcBtn').addEventListener('click',function(){
calculateLocalPP();
api('/api/pp/calculate',{
method:'POST',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({
rating:Number($('ppConstantInput').value),
difficulty:$('ppDifficultyInput').value,
noteCount:Number($('ppNoteCountInput').value),
speed:Number($('ppSpeedInput').value),
great:Number($('ppGreatInput').value),
good:Number($('ppGoodInput').value),
bad:Number($('ppBadInput').value),
miss:Number($('ppMissInput').value),
combo:Number($('ppComboInput').value)
})
}).catch(function(){});
});

function renderRegisteredUsers(){
var list=$('registeredUsersList');list.innerHTML='';
var users=state.registeredUsers;
var rankmaCount=users.filter(function(u){return u.active!==false&&String(u.discordId||'').trim().length>0;}).length;
$('registeredUsersTotal').textContent=users.length+(users.length===1?' user in directory':' users in directory')+' · '+rankmaCount+' registered for Ranked Match (Discord UID set)';
if(!users.length){list.appendChild(make('div','empty-state','No users in directory'));return;}
users.forEach(function(user){
var row=make('div','registered-user-row');
var details=make('div','registered-user-details');
details.appendChild(make('strong',null,(user.displayName?user.displayName+' ':'')+'#'+user.handle+(user.active===false?' [Inactive]':'')));
details.appendChild(make('span',null,user.discordId?('Discord UID: '+user.discordId+' · Ranked Match'):'No Discord UID · Championship only'));
row.appendChild(details);
var actions=make('div','registered-user-actions');
var edit=make('button','button small','Edit');edit.type='button';
edit.addEventListener('click',function(){
state.editingRegisteredHandle=user.handle;
$('registeredUserHandle').value=user.handle;
$('registeredUserDisplayName').value=user.displayName||'';
$('registeredUserDiscord').value=user.discordId||'';
$('registeredUserSave').textContent='Save user';
$('registeredUserCancel').classList.remove('hidden');
});
var remove=make('button','button small danger','Remove');remove.type='button';
remove.addEventListener('click',function(){
if(!confirm('Remove #'+user.handle+' from directory?'))return;
var next=state.registeredUsers.filter(function(u){return u.handle!==user.handle;});
saveRegisteredUsersList(next,'Removed #'+user.handle+'.');
});
actions.appendChild(edit);actions.appendChild(remove);
row.appendChild(actions);list.appendChild(row);
});
populateChampionshipAdminSelects();
}
function resetRegisteredUserForm(){
state.editingRegisteredHandle='';
$('registeredUserHandle').value='';
$('registeredUserDisplayName').value='';
$('registeredUserDiscord').value='';
$('registeredUserSave').textContent='Add user';
$('registeredUserCancel').classList.add('hidden');
}
function saveRegisteredUsersList(nextList,successMessage){
setStatus($('registeredUsersStatus'),'Saving...');
return api('/api/admin/users',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({users:nextList})}).then(function(data){
state.registeredUsers=Array.isArray(data.users)?data.users:nextList;
renderRegisteredUsers();
resetRegisteredUserForm();
setStatus($('registeredUsersStatus'),successMessage||'Saved.','success');
}).catch(function(err){setStatus($('registeredUsersStatus'),err.message,'error');});
}
function loadRegisteredUsers(){
if(!state.admin)return Promise.resolve();
setStatus($('registeredUsersStatus'),'Loading...');
return api('/api/admin/users').then(function(data){
state.registeredUsers=Array.isArray(data.users)?data.users:[];
renderRegisteredUsers();
setStatus($('registeredUsersStatus'),'');
}).catch(function(err){setStatus($('registeredUsersStatus'),err.message,'error');});
}
$('registeredUserCancel').addEventListener('click',resetRegisteredUserForm);
$('registeredUsersRefresh').addEventListener('click',loadRegisteredUsers);
$('registeredUserForm').addEventListener('submit',function(e){
e.preventDefault();
var handle=$('registeredUserHandle').value.trim();
var displayName=$('registeredUserDisplayName').value.trim();
var discordId=$('registeredUserDiscord').value.trim();
if(!isNumericHandle(handle)){setStatus($('registeredUsersStatus'),'Sonolus handle must contain only digits.','error');return;}
if(discordId&&!isNumericHandle(discordId)){setStatus($('registeredUsersStatus'),'Discord UID must contain only digits.','error');return;}
var existing=state.registeredUsers.find(function(u){return u.handle===handle;});
var nextUser={handle:handle,displayName:displayName,discordId:discordId,active:existing?existing.active:true};
var nextList=state.registeredUsers.filter(function(u){return u.handle!==handle;}).concat([nextUser]);
saveRegisteredUsersList(nextList,state.editingRegisteredHandle?'Updated #'+handle+'.':'Added #'+handle+'.');
});

function renderAdminRooms(){
var box=$('adminRooms');box.innerHTML='';
$('adminRoomsTotal').textContent=state.rooms.length+(state.rooms.length===1?' active room':' active rooms');
if(!state.rooms.length){box.appendChild(make('div','empty-state','No active rooms'));return;}
state.rooms.forEach(function(r){
var card=make('div','admin-room');
card.appendChild(make('strong',null,r.title||r.name));
card.appendChild(make('span',null,[r.name,r.master&&('Host: '+r.master),r.visibility].filter(Boolean).join(' • ')));
box.appendChild(card);
});
}
function loadAdminRooms(){
if(!state.admin)return Promise.resolve();
return api('/api/admin/rooms').then(function(data){state.rooms=Array.isArray(data.rooms)?data.rooms:[];renderAdminRooms();}).catch(function(err){setStatus($('adminStatus'),err.message,'error');});
}
function loadAdminDashboard(){
if(!state.admin)return;
setStatus($('adminStatus'),'Loading...');
Promise.all([
api('/api/admin/stats').catch(function(){return {};}),
loadAdminRooms(),
loadRegisteredUsers(),
loadChampionshipAdminData()
]).then(function(results){
var stats=results[0]||{};
var cells=$('adminStats').querySelectorAll('.admin-stat strong');
if(cells[0])cells[0].textContent=stats.rooms!==undefined?String(stats.rooms):String(state.rooms.length);
if(cells[1])cells[1].textContent=stats.posts!==undefined?String(stats.posts):String(state.posts.length);
if(cells[2])cells[2].textContent=stats.players!==undefined?String(stats.players):'—';
if(cells[3])cells[3].textContent=stats.performances!==undefined?String(stats.performances):'—';
setStatus($('adminStatus'),'');
}).catch(function(err){setStatus($('adminStatus'),err.message,'error');});
}
$('adminRefresh').addEventListener('click',loadAdminDashboard);
$('adminRoomsRefresh').addEventListener('click',loadAdminRooms);
function applySiteConfig(config){
if(!config)return;
$('siteTitle').value=config.title||'';
$('siteTagline').value=config.tagline||'';
$('siteDescription').value=config.description||'';
if(config.discordUrl){
$('siteDiscord').value=config.discordUrl;
$('discordNav').href=config.discordUrl;
$('discordButton').href=config.discordUrl;
}
}
$('siteSettingsForm').addEventListener('submit',function(e){
e.preventDefault();
setStatus($('siteSettingsStatus'),'Saving...');
api('/api/site-config',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({
title:$('siteTitle').value.trim(),
tagline:$('siteTagline').value.trim(),
description:$('siteDescription').value.trim(),
discordUrl:$('siteDiscord').value.trim()
})}).then(function(data){
applySiteConfig(data.config);
setStatus($('siteSettingsStatus'),'Saved.','success');
}).catch(function(err){setStatus($('siteSettingsStatus'),err.message,'error');});
});

try{applyTheme(localStorage.getItem('xx_theme')||'system');}catch(e){applyTheme('system');}
try{state.handle=localStorage.getItem('xx_handle')||'';}catch(e){}
try{state.adminToken=localStorage.getItem('xx_admin_token')||'';state.admin=!!state.adminToken;}catch(e){}
if(state.handle&&!state.admin)state.playerNames[state.handle]=state.handle;
syncAuthUI();
var initialRoute=parseRouteState();
if(initialRoute.page==='championship'){
state.selectedEditionCode=initialRoute.code;
state.selectedParticipantHandle=initialRoute.handle;
setPage('championship',{code:initialRoute.code,handle:initialRoute.handle,skipUrl:true});
}else if(initialRoute.page!=='home'){
setPage(initialRoute.page,{skipUrl:true});
}
loadPosts();
if(state.admin){
api('/api/site-config').then(function(data){applySiteConfig(data.config);}).catch(function(){});
loadAdminDashboard();
}
})();
</script>
</body>
</html>`;
}

export async function handleSiteRoute(
    path: string,
    method: string,
    args: {
        base: string
        readConfig: () => Promise<SiteConfig>
        getImage: (keys: string[]) => Promise<R2ObjectBody | null>
    },
): Promise<Response | null> {
    if (method !== 'GET') return null

    if (path === '/site/icon.png') {
        const icon = await args.getImage(['site/icon.png'])

        if (!icon) {
            return new Response(null, { status: 404 })
        }

        return new Response(icon.body, {
            headers: {
                'Content-Type': icon.httpMetadata?.contentType ?? 'image/png',
                'Cache-Control': 'public, max-age=86400',
            },
        })
    }

    const isHome = path === '/'
    const isChampionship = /^\/championship(?:\/.*)?$/i.test(path)

    if (!isHome && !isChampionship) return null

    const [config, icon] = await Promise.all([
        args.readConfig(),
        args.getImage(['site/icon.png']),
    ])

    const html = renderSitePage({
        base: args.base,
        config,
        hasSocialCard: false,
        hasIcon: Boolean(icon),
    })

    return new Response(html, {
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
        },
    })
}