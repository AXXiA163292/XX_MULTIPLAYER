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
    const base = args.base.replace(/\/+$/, '')
    const config = normalizeSiteConfig(args.config)
    const iconUrl = `${base}/site/icon.png`
    const bannerUrl = `${base}/sonolus/server/banner`
    const sonolusHost = base.replace(/^https?:\/\//, '')
    const sonolusUrl = `https://open.sonolus.com/${sonolusHost}/`
    const embedTitle = config.title || 'XX!'
    const embedDescription = config.tagline || DEFAULT_SITE_CONFIG.tagline

    const favicon = args.hasIcon
        ? `<link rel="icon" type="image/png" href="${escapeHtml(iconUrl)}">`
        : ''

    return `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(embedTitle)}</title>
<meta name="application-name" content="${escapeHtml(embedTitle)}">
<meta name="apple-mobile-web-app-title" content="${escapeHtml(embedTitle)}">
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#a34e79">
<meta property="og:type" content="website">
<meta property="og:url" content="${escapeHtml(base)}">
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
.page-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:21px;flex-wrap:wrap}
.page-heading h1{margin:0;font-family:var(--display);font-size:26px;font-weight:700}
.page-heading p{margin:5px 0 0;color:var(--muted);font-size:12px}
.ranked-header-row{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;flex-wrap:wrap}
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
.settings-grid-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px}
.field{min-width:0}
.field.full{grid-column:1/-1}
.field label{display:block;margin-bottom:6px;color:var(--ink);font-size:11px;font-weight:700}
.field input,.field textarea,.field select{width:100%;min-height:38px;padding:9px 10px;border:1px solid var(--line);border-radius:5px;background:var(--surface);color:var(--ink);font-size:12px}
.field textarea{min-height:90px;resize:vertical}
.checkbox-row{display:flex;align-items:center;gap:8px;min-height:38px;font-size:12px;font-weight:600;cursor:pointer}
.checkbox-row input{width:16px;height:16px;min-height:auto;margin:0;accent-color:var(--accent)}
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
.badge-pill{display:inline-flex;align-items:center;padding:2px 7px;border-radius:999px;font-size:9px;font-weight:800;letter-spacing:.4px;text-transform:uppercase;background:var(--accent-soft);color:var(--accent)}
.badge-pill.ok{background:#238b5b22;color:var(--success)}
.badge-pill.muted{background:var(--surface3);color:var(--muted)}
.champ-hero-card{padding:18px;border:1px solid var(--accent);border-radius:8px;background:var(--surface);margin-bottom:14px}
.champ-phase-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin-top:14px}
.champ-phase-box{padding:11px;border:1px solid var(--line);border-radius:6px;background:var(--surface2)}
.champ-phase-box.current{border-color:var(--accent);background:var(--accent-soft)}
.champ-phase-box span{display:block;font-size:9px;font-weight:800;text-transform:uppercase;color:var(--muted)}
.champ-phase-box.current span{color:var(--accent)}
.champ-phase-box strong{display:block;margin-top:4px;font-size:12px}
.song-pool-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.song-pool-card{display:flex;align-items:center;gap:11px;padding:10px;border:1px solid var(--line);border-radius:6px;background:var(--surface2)}
.song-pool-jacket{width:52px;height:52px;flex:0 0 52px;border-radius:5px;border:1px solid var(--line);object-fit:cover;background:var(--surface3)}
.song-pool-info{min-width:0;flex:1}
.song-pool-title{font-family:var(--display);font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.song-pool-sub{font-size:10px;color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.song-pool-actions{display:flex;gap:5px;margin-top:6px;flex-wrap:wrap}
.url-slot-list{display:grid;gap:7px}
.url-slot-row{display:grid;grid-template-columns:36px 1fr 90px;gap:7px;align-items:center}
.url-slot-num{font-family:var(--display);font-size:11px;font-weight:700;color:var(--muted);text-align:center}
.schedule-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.schedule-row{display:grid;grid-template-columns:68px 82px 1fr;gap:7px;align-items:center;padding:8px;border:1px solid var(--line);border-radius:5px;background:var(--surface2)}
.pp-result-card{padding:18px;border:1px solid var(--accent);border-radius:8px;background:var(--surface2);margin-top:16px}
.pp-big{font-family:var(--display);font-size:30px;font-weight:800;color:var(--accent);line-height:1.1}
.pp-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:12px}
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
padding:8px max(8px,env(safe-area-inset-left)) calc(8px + env(safe-area-inset-bottom));
border-top:1px solid #a34e79;background:#a34e79;box-shadow:0 -5px 20px #0000000a
}
.bottom-tab{min-height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;border-radius:6px;background:transparent;color:#ffffffb8;font-size:10px;font-weight:700;cursor:pointer;padding:0 2px}
.bottom-tab .tab-icon{display:inline-flex;align-items:center;justify-content:center;font-size:16px;line-height:1}
.bottom-tab.active{background:#ffffff24;color:white}
@media(max-width:760px){
.shell{width:calc(100% - 30px)}.post-list,.song-pool-grid,.schedule-grid{grid-template-columns:1fr}
.join-section{align-items:flex-start;flex-direction:column}
.admin-stats,.champ-phase-grid,.pp-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:540px){
.shell{width:calc(100% - 22px)}.topbar{height:61px;padding:0 11px}
.brand{gap:7px;font-size:17px}.brand-icon{width:32px;height:32px;flex-basis:32px}
.header-actions{gap:5px}.header-link,.header-login{min-height:32px;padding:0 8px;font-size:10px}
.topbar:after{font-size:59px}
.hero-banner{aspect-ratio:16/7}
.page{padding-top:21px}.page-heading h1{font-size:23px}.season-inline-select{font-size:12px}.panel{padding:14px}
.settings-grid,.settings-grid-3,.admin-post-form{grid-template-columns:1fr}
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

<!-- HOME PAGE -->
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

<!-- CHAMPIONSHIP PAGE -->
<section class="page hidden" id="championshipPage">
<div class="page-heading">
<div class="ranked-header-row">
<div><h1>Championship</h1><p>Editions, song pools, schedules, participants, and tournament results.</p></div>
<select id="champEditionSelect" class="season-inline-select" aria-label="Championship edition"><option value="">Loading...</option></select>
</div>
</div>

<div class="rank-tabs" id="champTabs">
<button class="rank-tab active" type="button" data-champ-tab="overview">Overview &amp; Pools</button>
<button class="rank-tab" type="button" data-champ-tab="participants">Participants &amp; Results</button>
<button class="rank-tab hidden" id="champManageTabBtn" type="button" data-champ-tab="manage">Manage Editions</button>
</div>

<div id="champOverviewView">
<div id="champPublicContent"><div class="empty-state"><strong>Loading championship</strong></div></div>
</div>

<div id="champParticipantsView" class="hidden">
<div id="champParticipantsContent"><div class="empty-state"><strong>Loading participants</strong></div></div>
</div>

<div id="champManageView" class="hidden">
<section class="panel admin-panel">
<div class="panel-heading">
<div><h2>Edition &amp; Participant Manager</h2><p>Stored directly in R2 (<code>championship/editions/{CODE}.json</code>).</p></div>
<div class="rank-controls">
<button class="button small" id="champNewEditionBtn" type="button">＋ New edition</button>
<button class="button danger small hidden" id="champDeleteEditionBtn" type="button">Delete edition</button>
</div>
</div>

<form id="champEditionForm">
<div class="settings-grid">
<div class="field"><label for="edName">Edition name (e.g. WINTER 2027)</label><input id="edName" maxlength="48" placeholder="WINTER 2027" required></div>
<div class="field"><label for="edCode">Storage code (auto, e.g. W27)</label><input id="edCode" maxlength="24" placeholder="W27" required></div>
<div class="field"><label for="edTheme">Theme</label><input id="edTheme" maxlength="120" placeholder="Edition theme"></div>
<div class="field"><label for="edPhase">Current phase</label>
<select id="edPhase">
<option value="spotlight">Spotlight Submission Phase</option>
<option value="qualifications">Qualification Phase</option>
<option value="groups">Group Phase</option>
<option value="finals">Finals</option>
<option value="completed">Completed</option>
</select>
</div>
<div class="field full"><label class="checkbox-row"><input id="edIsActive" type="checkbox"> Set as live active edition</label></div>
</div>

<div class="admin-subsection">
<h3>Periods &amp; Phase Dates</h3>
<div class="settings-grid">
<div class="field"><label for="edPeriodSpotlight">Spotlight submission period</label><input id="edPeriodSpotlight" maxlength="120" placeholder="e.g. Jan 10 – Jan 20, 2027"></div>
<div class="field"><label for="edPeriodQual">Qualification period</label><input id="edPeriodQual" maxlength="120" placeholder="e.g. Jan 22 – Jan 29, 2027"></div>
<div class="field"><label for="edPeriodGroups">Group phase period</label><input id="edPeriodGroups" maxlength="120" placeholder="e.g. Feb 1 – Feb 14, 2027"></div>
<div class="field"><label for="edPeriodFinals">Finals period</label><input id="edPeriodFinals" maxlength="120" placeholder="e.g. Feb 20, 2027"></div>
</div>
</div>

<div class="admin-subsection">
<h3>Song Pools</h3>
<div class="settings-grid" style="margin-bottom:12px">
<div class="field"><label class="checkbox-row"><input id="edSplitSets" type="checkbox"> Split Qualifications &amp; Group Phase into Set A &amp; Set B (6 songs each)</label></div>
<div class="field"><label class="checkbox-row"><input id="edSplitFinals" type="checkbox"> Split Finals into Upper &amp; Lower Bracket (4 songs each)</label></div>
</div>

<div id="edPoolsEditor"></div>
</div>

<div class="admin-subsection">
<h3>Group Phase Schedule &amp; Set Assignment</h3>
<p class="status" style="margin-bottom:10px">Set each group's scheduled hours and assigned song set (A or B).</p>
<div class="schedule-grid" id="edGroupSchedules"></div>
</div>

<div class="form-actions">
<button class="button primary" id="edSaveBtn" type="submit">Save edition</button>
<span class="status" id="edSaveStatus" role="status"></span>
</div>
</form>

<div class="admin-subsection">
<h3>Edition Participants, SK!LL &amp; Results</h3>
<form id="champParticipantForm">
<div class="settings-grid-3">
<div class="field"><label for="cpUserSelect">Registered user</label><select id="cpUserSelect"><option value="">Select user...</option></select></div>
<div class="field"><label for="cpGroup">Assigned group</label><input id="cpGroup" maxlength="8" placeholder="e.g. A, B, C..."></div>
<div class="field"><label for="cpBracket">Finals bracket</label>
<select id="cpBracket">
<option value="">None</option>
<option value="Upper Bracket">Upper Bracket</option>
<option value="Lower Bracket">Lower Bracket</option>
</select>
</div>
<div class="field"><label for="cpSkill">SK!LL rating (manual)</label><input id="cpSkill" type="number" step="0.01" placeholder="e.g. 32.50"></div>
</div>
<div class="form-actions">
<button class="button primary" type="submit">Add / Update participant</button>
<span class="status" id="cpStatus" role="status"></span>
</div>
</form>

<div id="edParticipantsList" style="margin-top:14px"></div>
</div>

<div class="admin-subsection">
<h3>Add Participant Result</h3>
<form id="champResultForm">
<div class="settings-grid">
<div class="field"><label for="crParticipantSelect">Participant</label><select id="crParticipantSelect"><option value="">Select participant...</option></select></div>
<div class="field"><label for="crPhase">Phase</label>
<select id="crPhase">
<option value="qualifications">Qualifications</option>
<option value="groups">Group Phase</option>
<option value="finals">Finals</option>
</select>
</div>
<div class="field"><label for="crChartTitle">Song / Chart title</label><input id="crChartTitle" maxlength="120" placeholder="Song title" required></div>
<div class="field"><label for="crChartUrl">Chart URL (optional)</label><input id="crChartUrl" maxlength="300" placeholder="https://untitledcharts.com/levels/..."></div>
<div class="field"><label for="crScore">Score / PP</label><input id="crScore" maxlength="48" placeholder="e.g. 1245.5pp or 3120" required></div>
<div class="field"><label for="crGrade">Grade / Status</label><input id="crGrade" maxlength="16" placeholder="e.g. AP, FC, P, F"></div>
<div class="field full"><label for="crNotes">Notes / Judgments</label><input id="crNotes" maxlength="200" placeholder="e.g. 1200x (2-0-0)"></div>
</div>
<div class="form-actions">
<button class="button primary" type="submit">Add result &amp; Save edition</button>
<span class="status" id="crStatus" role="status"></span>
</div>
</form>
</div>
</section>
</div>
</section>

<!-- RANKED PAGE -->
<section class="page hidden" id="rankedPage">
<div class="page-heading"><div class="ranked-header-row"><div><h1>Ranked Match</h1><p>Season rankings and ranked performances.</p></div><select id="rankSeason" class="season-inline-select" aria-label="Ranked season"><option value="">Loading...</option></select></div></div>
<div class="rank-tabs" id="rankTabs"><button class="rank-tab active" type="button" data-rank-tab="leaderboard">Standings</button><button class="rank-tab" type="button" data-rank-tab="performances">Top performances</button></div>
<section class="panel">
<div class="panel-heading"><div><h2 id="rankPanelTitle">Standings</h2><p id="rankPanelSubtitle">Season leaderboard.</p></div><div class="rank-controls"><select id="rankSort" class="hidden" aria-label="Sort performances"><option value="pp">Sort: PP</option><option value="date">Sort: Date</option></select><button class="button small" id="rankRefresh" type="button">↻ Refresh</button></div></div>
<div id="rankContent"><div class="empty-state"><strong>Loading ranking</strong></div></div>
</section>
<section class="panel player-summary hidden" id="myPlayerPanel"><div id="myPlayerContent"></div></section>
</section>

<!-- PP CALCULATOR PAGE -->
<section class="page hidden" id="ppPage">
<div class="page-heading"><div><h1>PP Calculator</h1><p>Calculate XX! Performance Points, AIM, ARC, SKILL, and Ranked Match points.</p></div></div>
<section class="panel">
<form id="ppCalcForm">
<div class="settings-grid">
<div class="field"><label for="ppConstant">Chart Constant</label><input id="ppConstant" type="number" step="0.1" min="1" max="50" value="33.0" required></div>
<div class="field"><label for="ppNoteCount">Total Note Count (NC)</label><input id="ppNoteCount" type="number" step="1" min="1" max="20000" value="1200" required></div>
<div class="field"><label for="ppDifficulty">Difficulty</label>
<select id="ppDifficulty">
<option value="MASTER">MASTER</option>
<option value="APPEND">APPEND</option>
<option value="EXPERT">EXPERT</option>
<option value="HARD">HARD</option>
<option value="NORMAL">NORMAL</option>
<option value="EASY">EASY</option>
</select>
</div>
<div class="field"><label for="ppSpeed">Playback Speed</label><input id="ppSpeed" type="number" step="0.01" min="0.5" max="2.0" value="1.00" required></div>
<div class="field"><label for="ppGreat">Great</label><input id="ppGreat" type="number" step="1" min="0" value="0" required></div>
<div class="field"><label for="ppGood">Good</label><input id="ppGood" type="number" step="1" min="0" value="0" required></div>
<div class="field"><label for="ppBad">Bad</label><input id="ppBad" type="number" step="1" min="0" value="0" required></div>
<div class="field"><label for="ppMiss">Miss</label><input id="ppMiss" type="number" step="1" min="0" value="0" required></div>
<div class="field"><label for="ppCombo">Max Combo (leave blank for full NC)</label><input id="ppCombo" type="number" step="1" min="0" placeholder="Auto = NC"></div>
<div class="field"><label class="checkbox-row"><input id="ppIs39s" type="checkbox"> 39s APPEND constant (skip APPEND boost)</label></div>
</div>
<div class="form-actions">
<button class="button primary" type="submit">Calculate PP</button>
<button class="button" id="ppResetBtn" type="button">Reset</button>
<span class="status" id="ppStatus" role="status"></span>
</div>
</form>

<div id="ppResultBox" class="pp-result-card hidden"></div>
</section>
</section>

<!-- SETTINGS PAGE -->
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

<div class="admin-subsection">
<h3>Users &amp; Rankma Registration</h3>
<p class="status" id="registeredUsersTotal" style="margin-bottom:10px">Loading users...</p>
<div class="registered-user-list" id="registeredUsersList"></div>
<form id="registeredUserForm" style="margin-top:14px">
<div class="settings-grid-3">
<div class="field"><label for="registeredUserHandle">Sonolus handle</label><input id="registeredUserHandle" type="text" inputmode="numeric" maxlength="24" placeholder="Numeric handle" required></div>
<div class="field"><label for="registeredUserName">Display name</label><input id="registeredUserName" type="text" maxlength="48" placeholder="Participant display name"></div>
<div class="field"><label for="registeredUserDiscord">Discord user ID (required for Rankma)</label><input id="registeredUserDiscord" type="text" inputmode="numeric" maxlength="32" placeholder="Optional Discord ID"></div>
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
<button class="bottom-tab" type="button" data-page="championship"><span class="tab-icon">★</span><span>Champ</span></button>
<button class="bottom-tab" type="button" data-page="ranked"><span class="tab-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg></span><span>Ranked</span></button>
<button class="bottom-tab" type="button" data-page="pp"><span class="tab-icon">∑</span><span>PP</span></button>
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
var diag=window.__XX_DIAG__={version:2,bootAt:Date.now(),bootRecorderStarted:true,events:[],errors:[],rejections:[],csp:[]};
function safeString(value){
try{return String(value&&value.stack||value&&value.message||value||'Unknown');}catch(e){return '[unprintable]';}
}
function record(kind,detail){
var item={kind:kind,at:Date.now(),detail:safeString(detail)};
diag.events.push(item);
if(kind==='error')diag.errors.push(item);
if(kind==='unhandledrejection')diag.rejections.push(item);
if(kind==='csp')diag.csp.push(item);
if(diag.events.length>100)diag.events.shift();
}
window.__XX_BOOT_ERRORS__=[];
window.__XX_DIAG_RECORD__=record;
record('boot-recorder','First inline diagnostic script executed');
window.addEventListener('error',function(e){
var target=e.target&&e.target!==window?((e.target.tagName||'element')+' '+(e.target.src||e.target.href||'')):'window';
var where=(e.filename||location.href)+':'+(e.lineno||0)+':'+(e.colno||0);
var detail=(e.message||'Resource or JavaScript error')+' @ '+where+' | target='+target;
if(e.error&&e.error.stack)detail+='\n'+e.error.stack;
window.__XX_BOOT_ERRORS__.push('[error] '+detail);
record('error',detail);
},true);
window.addEventListener('unhandledrejection',function(e){
var detail=safeString(e.reason);
window.__XX_BOOT_ERRORS__.push('[unhandledrejection] '+detail);
record('unhandledrejection',detail);
});
window.addEventListener('securitypolicyviolation',function(e){
record('csp','directive='+e.violatedDirective+' | blocked='+e.blockedURI+' | source='+e.sourceFile+' | line='+e.lineNumber+' | disposition='+e.disposition);
});
['readystatechange','DOMContentLoaded','load','pageshow'].forEach(function(name){
var target=name==='readystatechange'||name==='DOMContentLoaded'?document:window;
target.addEventListener(name,function(){record('lifecycle',name+' | readyState='+document.readyState);});
});
record('document','url='+location.href+' | readyState='+document.readyState+' | scripts='+document.scripts.length);
})();
</script>
<script>
(function(){
'use strict';
window.__XX_MAIN_STATE__={started:true,loadPostsCalls:0,loadPostsSettled:false,loadPostsError:'',postsRendered:false,postCount:0};
var $=function(id){var n=document.getElementById(id);if(n)return n;n=document.createElement('div');n.showModal=n.close=function(){};return n;};
function showInitError(label,err){
var list=document.getElementById('postList');
if(!list)return;
list.textContent='';
var box=document.createElement('div');
box.className='empty-state';
var title=document.createElement('strong');
title.textContent='Frontend initialization error';
var detail=document.createElement('div');
detail.textContent=label+': '+String(err&&err.message?err.message:err||'Unknown error');
box.appendChild(title);
box.appendChild(detail);
list.appendChild(box);
}
function safeRun(label,fn){
try{
return fn();
}catch(err){
if(typeof console!=='undefined'&&console.warn)console.warn('[Init:'+label+']',err);
if(String(label).indexOf('init-')===0)showInitError(label,err);
return undefined;
}
}
window.addEventListener('error',function(e){
if(e.message||e.error)showInitError('JavaScript',e.error||e.message);
});
window.addEventListener('unhandledrejection',function(e){
showInitError('Promise',e.reason);
});
var SITE_BASE=${JSON.stringify(base)};
var UNKNOWN_JACKET='https://static.wikia.nocookie.net/projectsekai/images/d/d5/Unknownalbumart.png/revision/latest';
var PLACEHOLDER_JACKET="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23888' fill-opacity='.25'/%3E%3Ctext x='32' y='43' font-size='30' text-anchor='middle' fill='%23888'%3E%3F%3C/text%3E%3C/svg%3E";
var GROUP_LETTERS=['A','B','C','D','E','F','G','H','I','J','K','X','T'];
var PHASE_LABELS={
spotlight:'Spotlight Submission Phase',
qualifications:'Qualification Phase',
groups:'Group Phase',
finals:'Finals',
completed:'Completed'
};

var state={
posts:[],rooms:[],filter:'all',page:'home',rankTab:'leaderboard',
rankData:null,handle:'',playerName:'',
playerData:null,adminToken:'',admin:false,theme:'system',
registeredUsers:[],playerNames:{},perfSort:'pp',
seasons:[],expandedPerformance:'',
champTab:'overview',
champEditions:[],
champSelectedCode:'',
champEdition:null,
champUsers:[],
editingEdition:null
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
var prefersDark=false;
try{
prefersDark=Boolean(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);
}catch(e){
prefersDark=false;
}
var actual=theme==='system'?(prefersDark?'dark':'light'):theme;
document.documentElement.setAttribute('data-theme',actual);
$('themeSelect').value=theme;
try{localStorage.setItem('xx_theme',theme);}catch(e){}
}
$('themeSelect').addEventListener('change',function(){applyTheme(this.value);});
safeRun('init-theme-listener',function(){
if(typeof window.matchMedia!=='function')return;
var mq=window.matchMedia('(prefers-color-scheme: dark)');
var onSchemeChange=function(){if(state.theme==='system')applyTheme('system');};
if(typeof mq.addEventListener==='function'){
mq.addEventListener('change',onSchemeChange);
}else if(typeof mq.addListener==='function'){
mq.addListener(onSchemeChange);
}
});

function setPage(page){
if(!['home','championship','ranked','pp','settings'].includes(page))page='home';
state.page=page;
$('homePage').classList.toggle('hidden',page!=='home');
$('championshipPage').classList.toggle('hidden',page!=='championship');
$('rankedPage').classList.toggle('hidden',page!=='ranked');
$('ppPage').classList.toggle('hidden',page!=='pp');
$('settingsPage').classList.toggle('hidden',page!=='settings');
document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.getAttribute('data-page')===page));
if(page==='championship'){
safeRun('nav-championship',loadChampionship);
}
if(page==='ranked'){
safeRun('nav-ranked',function(){
var seasonsReq=loadSeasons();
if(seasonsReq&&typeof seasonsReq.then==='function'){
seasonsReq.then(()=>safeRun('nav-ranked-list',loadRanking));
}else{
loadRanking();
}
if(state.handle)loadPlayerProfile();
});
}
if(page==='settings'&&state.admin)safeRun('nav-admin',loadAdminDashboard);
try{history.replaceState(null,'','#'+page);}catch(e){}
}
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>{
setPage(b.getAttribute('data-page'));
try{window.scrollTo({top:0,behavior:'smooth'});}catch(e){window.scrollTo(0,0);}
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
$('champManageTabBtn').classList.toggle('hidden',!state.admin);
if(!state.admin&&state.champTab==='manage')setChampTab('overview');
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
if(state.admin){
safeRun('login-admin',loadAdminDashboard);
if(state.page==='championship')safeRun('login-champ',loadChampionship);
}
if(state.page==='ranked'){
safeRun('login-ranked',function(){
loadSeasons().then(()=>loadRanking());
loadPlayerProfile();
});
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

// ---------- HOME POSTS ----------

function renderPosts(){
var list=$('postList');
var visible=state.posts.filter(p=>state.filter==='all'||p.category===state.filter);
if(window.__XX_MAIN_STATE__){window.__XX_MAIN_STATE__.postsRendered=true;window.__XX_MAIN_STATE__.postCount=visible.length;}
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
if(window.__XX_MAIN_STATE__){window.__XX_MAIN_STATE__.loadPostsCalls++;window.__XX_MAIN_STATE__.loadPostsSettled=false;window.__XX_MAIN_STATE__.loadPostsError='';}
if(!state.posts.length){
var list=$('postList');
list.textContent='';
list.appendChild(make('div','empty-state','Loading updates...'));
}
return Promise.resolve().then(()=>api('/api/site',{timeout:8000})).then(data=>{
state.posts=Array.isArray(data.posts)?data.posts:[];
state.rooms=Array.isArray(data.rooms)?data.rooms:[];
if(window.__XX_MAIN_STATE__){window.__XX_MAIN_STATE__.loadPostsSettled=true;window.__XX_MAIN_STATE__.postCount=state.posts.length;}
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
if(window.__XX_MAIN_STATE__){window.__XX_MAIN_STATE__.loadPostsSettled=true;window.__XX_MAIN_STATE__.loadPostsError=String(err&&err.message||err||'Unknown error');}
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

// ---------- CHAMPIONSHIP TAB ----------

function deriveEditionCode(name){
var clean=String(name||'').trim().replace(/\s+/g,' ').toUpperCase();
var m=clean.match(/^(WINTER|SPRING|SUMMER|FALL|ULTIMATE)\s+(\d{4})$/);
var map={WINTER:'W',SPRING:'P',SUMMER:'S',FALL:'F',ULTIMATE:'U'};
if(m)return map[m[1]]+m[2].slice(-2);
return clean.replace(/[^A-Z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,24);
}

function emptyEditionTemplate(){
return {
code:'W27',
name:'WINTER 2027',
theme:'',
currentPhase:'spotlight',
isActive:false,
periods:{spotlight:'',qualifications:'',groups:'',finals:''},
splitSets:false,
splitFinalsBrackets:false,
pools:{
qualifications:{default:[],setA:[],setB:[]},
groups:{default:[],setA:[],setB:[]},
finals:{default:[],upper:[],lower:[]}
},
groupSchedules:GROUP_LETTERS.map(g=>({group:g,set:'A',schedule:''})),
participants:[]
};
}

function setChampTab(tab){
if(!['overview','participants','manage'].includes(tab))tab='overview';
if(tab==='manage'&&!state.admin)tab='overview';
state.champTab=tab;
document.querySelectorAll('[data-champ-tab]').forEach(b=>b.classList.toggle('active',b.getAttribute('data-champ-tab')===tab));
$('champOverviewView').classList.toggle('hidden',tab!=='overview');
$('champParticipantsView').classList.toggle('hidden',tab!=='participants');
$('champManageView').classList.toggle('hidden',tab!=='manage');
}
$('champTabs').addEventListener('click',e=>{
var b=e.target.closest('[data-champ-tab]');
if(b)setChampTab(b.getAttribute('data-champ-tab'));
});

function buildSongPoolCard(chart,idx){
var card=make('div','song-pool-card');
var img=make('img','song-pool-jacket');
img.src=chart.coverUrl||UNKNOWN_JACKET;
img.alt='';
img.onerror=function(){this.src=UNKNOWN_JACKET;};
card.appendChild(img);

var info=make('div','song-pool-info');
var titleText=(idx+1)+'. '+(chart.title||chart.name||'Untitled Chart');
info.appendChild(make('div','song-pool-title',titleText));
var subParts=[];
if(chart.artists)subParts.push(chart.artists);
if(chart.charter)subParts.push('Charter: '+chart.charter);
if(chart.constant!==null&&chart.constant!==undefined)subParts.push('Const '+chart.constant);
info.appendChild(make('div','song-pool-sub',subParts.join(' · ')||chart.url||''));

if(chart.url){
var actions=make('div','song-pool-actions');
var openLink=make('a','button small','Open UnCh ↗');
openLink.href=chart.url;
openLink.target='_blank';
openLink.rel='noopener';
actions.appendChild(openLink);

var sonolusLink=make('a','button small sonolus','Sonolus ↗');
sonolusLink.href='https://open.sonolus.com/'+chart.url.replace(/^https?:\/\//,'');
sonolusLink.target='_blank';
sonolusLink.rel='noopener';
actions.appendChild(sonolusLink);
info.appendChild(actions);
}

card.appendChild(info);
return card;
}

function renderPoolSection(title,charts){
var panel=make('section','panel');
var head=make('div','panel-heading');
var left=make('div');
left.append(make('h2','',title),make('p','',charts.length+(charts.length===1?' chart':' charts')));
head.appendChild(left);
panel.appendChild(head);

if(!charts.length){
panel.appendChild(make('div','empty-state','No charts configured for this pool yet.'));
return panel;
}

var grid=make('div','song-pool-grid');
charts.forEach((c,i)=>grid.appendChild(buildSongPoolCard(c,i)));
panel.appendChild(grid);
return panel;
}

function renderChampionshipOverview(){
var container=$('champPublicContent');
container.textContent='';
var ed=state.champEdition;
if(!ed){
container.appendChild(make('div','empty-state','No championship editions created yet.'));
return;
}

var hero=make('div','champ-hero-card');
var topRow=make('div','panel-heading');
var left=make('div');
left.appendChild(make('h2','',ed.name+' ('+ed.code+')'));
if(ed.theme)left.appendChild(make('p','','Theme: '+ed.theme));
topRow.appendChild(left);
var badge=make('span','badge-pill'+(ed.isActive?' ok':''),ed.isActive?'LIVE EDITION':(PHASE_LABELS[ed.currentPhase]||ed.currentPhase));
topRow.appendChild(badge);
hero.appendChild(topRow);

var phasesGrid=make('div','champ-phase-grid');
[
['spotlight','Spotlight Submission',ed.periods?.spotlight],
['qualifications','Qualification Phase',ed.periods?.qualifications],
['groups','Group Phase',ed.periods?.groups],
['finals','Finals',ed.periods?.finals]
].forEach(item=>{
var box=make('div','champ-phase-box'+(ed.currentPhase===item[0]?' current':''));
box.append(make('span','',item[1]),make('strong','',item[2]||'TBA'));
phasesGrid.appendChild(box);
});
hero.appendChild(phasesGrid);
container.appendChild(hero);

var activeSchedules=(ed.groupSchedules||[]).filter(s=>s.schedule);
if(activeSchedules.length){
var schedPanel=make('section','panel');
var sHead=make('div','panel-heading');
sHead.appendChild(make('h2','','Group Phase Schedule'));
schedPanel.appendChild(sHead);
var sGrid=make('div','schedule-grid');
activeSchedules.forEach(s=>{
var card=make('div','admin-room');
var label='Group '+s.group+(ed.splitSets?' · Set '+s.set:'');
card.append(make('strong','',label),make('span','',s.schedule));
sGrid.appendChild(card);
});
schedPanel.appendChild(sGrid);
container.appendChild(schedPanel);
}

if(ed.splitSets){
container.appendChild(renderPoolSection('Qualifications — Set A (6 charts)',ed.pools.qualifications.setA||[]));
container.appendChild(renderPoolSection('Qualifications — Set B (6 charts)',ed.pools.qualifications.setB||[]));
container.appendChild(renderPoolSection('Group Phase — Set A (6 charts)',ed.pools.groups.setA||[]));
container.appendChild(renderPoolSection('Group Phase — Set B (6 charts)',ed.pools.groups.setB||[]));
}else{
container.appendChild(renderPoolSection('Qualifications (6 charts)',ed.pools.qualifications.default||[]));
container.appendChild(renderPoolSection('Group Phase (6 charts)',ed.pools.groups.default||[]));
}

if(ed.splitFinalsBrackets){
container.appendChild(renderPoolSection('Finals — Upper Bracket (4 charts)',ed.pools.finals.upper||[]));
container.appendChild(renderPoolSection('Finals — Lower Bracket (4 charts)',ed.pools.finals.lower||[]));
}else{
container.appendChild(renderPoolSection('Finals (4 charts)',ed.pools.finals.default||[]));
}
}

function renderChampionshipParticipants(){
var container=$('champParticipantsContent');
container.textContent='';
var ed=state.champEdition;
if(!ed){
container.appendChild(make('div','empty-state','No championship edition selected.'));
return;
}

var participants=Array.isArray(ed.participants)?ed.participants:[];
var panel=make('section','panel');
var head=make('div','panel-heading');
var left=make('div');
left.append(make('h2','','Participants & SK!LL Standings'),make('p','',participants.length+' participants'));
head.appendChild(left);
panel.appendChild(head);

if(!participants.length){
panel.appendChild(make('div','empty-state','No participants assigned to this edition yet.'));
container.appendChild(panel);
return;
}

var schedByGroup={};
(ed.groupSchedules||[]).forEach(s=>{schedByGroup[s.group]=s;});

var sorted=[...participants].sort((a,b)=>(Number(b.skill)||0)-(Number(a.skill)||0));
var rows=sorted.map(p=>{
var tr=make('tr');
if(state.handle&&p.handle===state.handle)tr.classList.add('is-me');
var nameCell=make('td');
nameCell.append(make('span','player-name',p.name||'Player'),make('span','player-handle','#'+p.handle));
var groupText=p.group?('Group '+p.group):'—';
var sched=p.group&&schedByGroup[p.group]?schedByGroup[p.group]:null;
if(sched&&ed.splitSets)groupText+=' (Set '+sched.set+')';
var hoursText=sched&&sched.schedule?sched.schedule:'—';
var bracketText=p.bracket||'—';
var skillText=p.skill!==null&&p.skill!==undefined?Number(p.skill).toFixed(2):'—';
var resCount=(p.results||[]).length;
tr.append(
nameCell,
make('td','',groupText),
make('td','',hoursText),
make('td','',bracketText),
make('td','pp-stat',skillText),
make('td','stat',String(resCount))
);
return tr;
});

panel.appendChild(buildTable(['Participant','Group','Group Hours','Bracket','SK!LL','Results'],rows));
container.appendChild(panel);

var allResults=[];
participants.forEach(p=>{
(p.results||[]).forEach(r=>{
allResults.push({participant:p,result:r});
});
});
allResults.sort((a,b)=>(Number(b.result.recordedAt)||0)-(Number(a.result.recordedAt)||0));

var resPanel=make('section','panel');
var rHead=make('div','panel-heading');
rHead.appendChild(make('h2','','Match & Qualification Results'));
resPanel.appendChild(rHead);

if(!allResults.length){
resPanel.appendChild(make('div','empty-state','No results recorded yet.'));
}else{
var resRows=allResults.map(entry=>{
var tr=make('tr');
var p=entry.participant;
var r=entry.result;
var pCell=make('td');
pCell.append(make('span','player-name',p.name||'Player'),make('span','player-handle','#'+p.handle));
var phaseLabel=r.phase==='groups'?'Group Phase':r.phase==='finals'?'Finals':'Qualifications';
tr.append(
pCell,
make('td','',phaseLabel),
make('td','',r.chartTitle||'—'),
make('td','pp-stat',r.score||'—'),
make('td','',r.grade||'—'),
make('td','',r.notes||'—')
);
return tr;
});
resPanel.appendChild(buildTable(['Player','Phase','Chart','Score','Grade','Notes'],resRows));
}
container.appendChild(resPanel);
}

function buildUrlSlotGroup(title,poolKey,subKey,count,charts){
var box=make('div','panel');
box.style.marginTop='10px';
box.appendChild(make('h4','',title));
var list=make('div','url-slot-list');
for(var i=0;i<count;i++){
var existing=charts[i]||{};
var row=make('div','url-slot-row');
row.appendChild(make('span','url-slot-num','#'+(i+1)));

var urlInput=make('input');
urlInput.type='url';
urlInput.placeholder='Sonolus / UntitledCharts level URL';
urlInput.value=existing.url||'';
urlInput.setAttribute('data-pool',poolKey);
urlInput.setAttribute('data-sub',subKey);
urlInput.setAttribute('data-idx',String(i));
urlInput.setAttribute('data-field','url');

var constInput=make('input');
constInput.type='number';
constInput.step='0.1';
constInput.placeholder='Const';
constInput.value=existing.constant!==null&&existing.constant!==undefined?String(existing.constant):'';
constInput.setAttribute('data-pool',poolKey);
constInput.setAttribute('data-sub',subKey);
constInput.setAttribute('data-idx',String(i));
constInput.setAttribute('data-field','constant');

row.append(urlInput,constInput);
list.appendChild(row);
}
box.appendChild(list);
return box;
}

function renderEditionPoolsEditor(ed){
var host=$('edPoolsEditor');
host.textContent='';
var splitSets=$('edSplitSets').checked;
var splitFinals=$('edSplitFinals').checked;

if(splitSets){
host.appendChild(buildUrlSlotGroup('Qualifications — Set A (6 charts)','qualifications','setA',6,ed.pools.qualifications.setA||[]));
host.appendChild(buildUrlSlotGroup('Qualifications — Set B (6 charts)','qualifications','setB',6,ed.pools.qualifications.setB||[]));
host.appendChild(buildUrlSlotGroup('Group Phase — Set A (6 charts)','groups','setA',6,ed.pools.groups.setA||[]));
host.appendChild(buildUrlSlotGroup('Group Phase — Set B (6 charts)','groups','setB',6,ed.pools.groups.setB||[]));
}else{
host.appendChild(buildUrlSlotGroup('Qualifications (6 charts)','qualifications','default',6,ed.pools.qualifications.default||[]));
host.appendChild(buildUrlSlotGroup('Group Phase (6 charts)','groups','default',6,ed.pools.groups.default||[]));
}

if(splitFinals){
host.appendChild(buildUrlSlotGroup('Finals — Upper Bracket (4 charts)','finals','upper',4,ed.pools.finals.upper||[]));
host.appendChild(buildUrlSlotGroup('Finals — Lower Bracket (4 charts)','finals','lower',4,ed.pools.finals.lower||[]));
}else{
host.appendChild(buildUrlSlotGroup('Finals (4 charts)','finals','default',4,ed.pools.finals.default||[]));
}
}

function renderEditionSchedulesEditor(ed){
var grid=$('edGroupSchedules');
grid.textContent='';
var map={};
(ed.groupSchedules||[]).forEach(s=>{map[s.group]=s;});
GROUP_LETTERS.forEach(g=>{
var entry=map[g]||{group:g,set:'A',schedule:''};
var row=make('div','schedule-row');
row.appendChild(make('strong','','Group '+g));

var sel=make('select');
sel.setAttribute('data-sched-group',g);
sel.setAttribute('data-sched-field','set');
var optA=make('option','','Set A');optA.value='A';
var optB=make('option','','Set B');optB.value='B';
sel.append(optA,optB);
sel.value=entry.set==='B'?'B':'A';

var inp=make('input');
inp.type='text';
inp.placeholder='Hours / Date (e.g. Sat 18:00 UTC)';
inp.value=entry.schedule||'';
inp.setAttribute('data-sched-group',g);
inp.setAttribute('data-sched-field','schedule');

row.append(sel,inp);
grid.appendChild(row);
});
}

function renderAdminParticipantsEditor(ed){
var userSelect=$('cpUserSelect');
userSelect.textContent='';
userSelect.appendChild(make('option','','Select registered user...'));
(state.champUsers||[]).forEach(u=>{
var opt=make('option','',(u.name||u.handle)+'#'+u.handle);
opt.value=u.handle;
userSelect.appendChild(opt);
});

var resPartSelect=$('crParticipantSelect');
resPartSelect.textContent='';
resPartSelect.appendChild(make('option','','Select participant...'));
(ed.participants||[]).forEach(p=>{
var opt=make('option','',(p.name||p.handle)+'#'+p.handle);
opt.value=p.handle;
resPartSelect.appendChild(opt);
});

var list=$('edParticipantsList');
list.textContent='';
var parts=ed.participants||[];
if(!parts.length){
list.appendChild(make('div','empty-state','No participants added to this edition yet.'));
return;
}

var wrap=make('div','registered-user-list');
parts.forEach(p=>{
var row=make('div','registered-user-row');
var details=make('div','registered-user-details');
var meta=[
p.group?'Group '+p.group:'No group',
p.bracket||'No bracket',
p.skill!==null&&p.skill!==undefined?'SK!LL '+Number(p.skill).toFixed(2):'SK!LL unset',
(p.results||[]).length+' results'
].join(' · ');
details.append(make('strong','',(p.name||'Player')+'#'+p.handle),make('span','',meta));

var actions=make('div','registered-user-actions');
var editBtn=make('button','button small','Edit');
editBtn.type='button';
editBtn.addEventListener('click',()=>{
$('cpUserSelect').value=p.handle;
$('cpGroup').value=p.group||'';
$('cpBracket').value=p.bracket||'';
$('cpSkill').value=p.skill!==null&&p.skill!==undefined?String(p.skill):'';
setStatus($('cpStatus'),'Editing '+(p.name||p.handle)+'#'+p.handle);
});

var delBtn=make('button','button danger small','Remove');
delBtn.type='button';
delBtn.addEventListener('click',()=>{
if(!confirm('Remove '+(p.name||p.handle)+'#'+p.handle+' from this edition?'))return;
ed.participants=ed.participants.filter(x=>x.handle!==p.handle);
renderAdminParticipantsEditor(ed);
});
actions.append(editBtn,delBtn);
row.append(details,actions);
wrap.appendChild(row);
});
list.appendChild(wrap);
}

function populateAdminEditionForm(edition){
var ed=JSON.parse(JSON.stringify(edition||emptyEditionTemplate()));
state.editingEdition=ed;
$('edName').value=ed.name||'';
$('edCode').value=ed.code||'';
$('edTheme').value=ed.theme||'';
$('edPhase').value=ed.currentPhase||'spotlight';
$('edIsActive').checked=Boolean(ed.isActive);
$('edPeriodSpotlight').value=ed.periods?.spotlight||'';
$('edPeriodQual').value=ed.periods?.qualifications||'';
$('edPeriodGroups').value=ed.periods?.groups||'';
$('edPeriodFinals').value=ed.periods?.finals||'';
$('edSplitSets').checked=Boolean(ed.splitSets);
$('edSplitFinals').checked=Boolean(ed.splitFinalsBrackets);
$('champDeleteEditionBtn').classList.toggle('hidden',!edition||!edition.code);

renderEditionPoolsEditor(ed);
renderEditionSchedulesEditor(ed);
renderAdminParticipantsEditor(ed);
}

function collectEditionFromForm(){
var ed=state.editingEdition||emptyEditionTemplate();
var name=$('edName').value.trim().toUpperCase();
var code=deriveEditionCode($('edCode').value||name)||'EDITION';

function readSlots(poolKey,subKey,count){
var existing=ed.pools[poolKey][subKey]||[];
var out=[];
for(var i=0;i<count;i++){
var urlEl=document.querySelector('[data-pool="'+poolKey+'"][data-sub="'+subKey+'"][data-idx="'+i+'"][data-field="url"]');
var constEl=document.querySelector('[data-pool="'+poolKey+'"][data-sub="'+subKey+'"][data-idx="'+i+'"][data-field="constant"]');
var url=urlEl?urlEl.value.trim():'';
var cVal=constEl&&constEl.value.trim()!==''?Number(constEl.value):null;
if(!url)continue;
var prev=existing[i]||{};
out.push({
url:url,
address:prev.address||'',
name:prev.name||'',
title:prev.title||'',
artists:prev.artists||'',
charter:prev.charter||'',
difficulty:prev.difficulty||'',
rating:prev.rating??null,
constant:Number.isFinite(cVal)?cVal:null,
coverUrl:prev.coverUrl||null
});
}
return out;
}

var splitSets=$('edSplitSets').checked;
var splitFinals=$('edSplitFinals').checked;

var schedules=GROUP_LETTERS.map(g=>{
var setEl=document.querySelector('[data-sched-group="'+g+'"][data-sched-field="set"]');
var schEl=document.querySelector('[data-sched-group="'+g+'"][data-sched-field="schedule"]');
return {
group:g,
set:setEl&&setEl.value==='B'?'B':'A',
schedule:schEl?schEl.value.trim():''
};
});

return {
code:code,
name:name||code,
theme:$('edTheme').value.trim(),
currentPhase:$('edPhase').value,
isActive:$('edIsActive').checked,
periods:{
spotlight:$('edPeriodSpotlight').value.trim(),
qualifications:$('edPeriodQual').value.trim(),
groups:$('edPeriodGroups').value.trim(),
finals:$('edPeriodFinals').value.trim()
},
splitSets:splitSets,
splitFinalsBrackets:splitFinals,
pools:{
qualifications:{
default:splitSets?(ed.pools.qualifications.default||[]):readSlots('qualifications','default',6),
setA:splitSets?readSlots('qualifications','setA',6):(ed.pools.qualifications.setA||[]),
setB:splitSets?readSlots('qualifications','setB',6):(ed.pools.qualifications.setB||[])
},
groups:{
default:splitSets?(ed.pools.groups.default||[]):readSlots('groups','default',6),
setA:splitSets?readSlots('groups','setA',6):(ed.pools.groups.setA||[]),
setB:splitSets?readSlots('groups','setB',6):(ed.pools.groups.setB||[])
},
finals:{
default:splitFinals?(ed.pools.finals.default||[]):readSlots('finals','default',4),
upper:splitFinals?readSlots('finals','upper',4):(ed.pools.finals.upper||[]),
lower:splitFinals?readSlots('finals','lower',4):(ed.pools.finals.lower||[])
}
},
groupSchedules:schedules,
participants:ed.participants||[]
};
}

$('edName').addEventListener('input',function(){
if(!this.dataset.manualCode){
$('edCode').value=deriveEditionCode(this.value);
}
});
$('edSplitSets').addEventListener('change',()=>{
if(state.editingEdition)renderEditionPoolsEditor(state.editingEdition);
});
$('edSplitFinals').addEventListener('change',()=>{
if(state.editingEdition)renderEditionPoolsEditor(state.editingEdition);
});
$('champNewEditionBtn').addEventListener('click',()=>{
populateAdminEditionForm(emptyEditionTemplate());
setStatus($('edSaveStatus'),'Creating new edition');
});

$('champEditionForm').addEventListener('submit',function(e){
e.preventDefault();
if(!state.admin)return;
var b=$('edSaveBtn');
b.disabled=true;
setStatus($('edSaveStatus'),'Resolving charts & saving...',null,0);
var payload=collectEditionFromForm();
api('/api/admin/championship',{
method:'PUT',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({edition:payload})
}).then(data=>{
state.champSelectedCode=data.edition.code;
setStatus($('edSaveStatus'),'Edition saved.','success');
return loadChampionship();
}).catch(err=>setStatus($('edSaveStatus'),err.message||'Save failed.','error')).finally(()=>b.disabled=false);
});

$('champDeleteEditionBtn').addEventListener('click',()=>{
if(!state.admin||!state.editingEdition)return;
var code=state.editingEdition.code;
if(!confirm('Delete edition '+state.editingEdition.name+' ('+code+')?'))return;
api('/api/admin/championship/'+encodeURIComponent(code),{method:'DELETE'}).then(()=>{
state.champSelectedCode='';
return loadChampionship();
}).catch(err=>alert(err.message||'Delete failed.'));
});

$('champParticipantForm').addEventListener('submit',function(e){
e.preventDefault();
if(!state.admin||!state.editingEdition)return;
var handle=$('cpUserSelect').value;
if(!handle){
setStatus($('cpStatus'),'Select a user first.','error');
return;
}
var user=(state.champUsers||[]).find(u=>u.handle===handle);
var group=$('cpGroup').value.trim().toUpperCase();
var bracket=$('cpBracket').value;
var skillRaw=$('cpSkill').value.trim();
var skill=skillRaw!==''&&Number.isFinite(Number(skillRaw))?Number(skillRaw):null;

var list=state.editingEdition.participants||[];
var idx=list.findIndex(p=>p.handle===handle);
var existing=idx>=0?list[idx]:null;
var entry={
handle:handle,
name:(user&&user.name)||existing?.name||'Player',
group:group,
bracket:bracket,
skill:skill,
results:existing?existing.results:[]
};
if(idx>=0)list[idx]=entry;
else list.push(entry);
state.editingEdition.participants=list;
renderAdminParticipantsEditor(state.editingEdition);
$('cpUserSelect').value='';
$('cpGroup').value='';
$('cpBracket').value='';
$('cpSkill').value='';
setStatus($('cpStatus'),'Participant updated. Click "Save edition" to persist.','success');
});

$('champResultForm').addEventListener('submit',function(e){
e.preventDefault();
if(!state.admin||!state.editingEdition)return;
var handle=$('crParticipantSelect').value;
if(!handle){
setStatus($('crStatus'),'Select a participant.','error');
return;
}
var p=(state.editingEdition.participants||[]).find(x=>x.handle===handle);
if(!p)return;
p.results=p.results||[];
p.results.push({
id:'res-'+Date.now(),
phase:$('crPhase').value,
chartTitle:$('crChartTitle').value.trim(),
chartUrl:$('crChartUrl').value.trim(),
score:$('crScore').value.trim(),
grade:$('crGrade').value.trim().toUpperCase(),
notes:$('crNotes').value.trim(),
recordedAt:Date.now()
});

setStatus($('crStatus'),'Saving result...',null,0);
var payload=collectEditionFromForm();
api('/api/admin/championship',{
method:'PUT',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({edition:payload})
}).then(data=>{
$('champResultForm').reset();
state.champSelectedCode=data.edition.code;
setStatus($('crStatus'),'Result added & saved.','success');
return loadChampionship();
}).catch(err=>setStatus($('crStatus'),err.message||'Failed to add result.','error'));
});

function loadChampionship(){
var query=state.champSelectedCode?'?code='+encodeURIComponent(state.champSelectedCode):'';
return api('/api/championship'+query).then(data=>{
state.champEditions=Array.isArray(data.editions)?data.editions:[];
state.champEdition=data.edition||null;
state.champUsers=Array.isArray(data.users)?data.users:[];
if(state.champEdition)state.champSelectedCode=state.champEdition.code;

var sel=$('champEditionSelect');
sel.textContent='';
if(!state.champEditions.length){
sel.appendChild(make('option','','No editions'));
}else{
state.champEditions.forEach(e=>{
var opt=make('option','',e.name+' ('+e.code+')'+(e.isActive?' • LIVE':''));
opt.value=e.code;
sel.appendChild(opt);
});
sel.value=state.champSelectedCode;
}

renderChampionshipOverview();
renderChampionshipParticipants();
if(state.admin){
populateAdminEditionForm(state.champEdition||emptyEditionTemplate());
}
}).catch(err=>{
$('champPublicContent').textContent='';
$('champPublicContent').appendChild(make('div','empty-state',err.message||'Could not load championship.'));
});
}
$('champEditionSelect').addEventListener('change',function(){
state.champSelectedCode=this.value;
loadChampionship();
});

// ---------- PP CALCULATOR TAB ----------

function calculateArcJS(rating,perfect,great,good,bad,miss,nc){
if(!nc||rating<=0)return 0;
var grV=-27000/Math.pow(rating,3);
var gdV=-21952/Math.pow(rating,3);
var brV=-20000/Math.pow(rating,3);
var grR=Math.max(0,great)/nc;
var gdR=Math.max(0,good)/nc;
var brR=Math.max(0,bad+miss)/nc;
var value=(perfect+nc*grV*Math.pow(grR,0.45)+nc*gdV*Math.pow(gdR,0.35)+nc*brV*Math.pow(brR,0.2))/nc;
return Number.isFinite(value)?Math.max(0,value):0;
}
function calculateAimJS(combo,nc){
if(!nc)return 0;
var ratio=Math.max(0,Math.min(1,combo/nc));
var value=Math.pow(ratio,1.16)*(2-ratio);
return Number.isFinite(value)?Math.max(0,value):0;
}
function calculateSkillJS(rating,great,combo,miss,nc){
if(great===0)return 1;
var base,exponent;
if(combo===nc){
base=Math.max(0,(rating-17.9)/21.2);
exponent=0.45;
}else if(miss<=13){
base=Math.max(0,(rating-21.9)/17.2);
exponent=0.55;
}else{
base=Math.max(0,(rating-28.9)/10.2);
exponent=0.65;
}
var value=Math.pow(base,exponent);
return Number.isFinite(value)?value:0;
}

function runPPCalculator(){
var rating=Number($('ppConstant').value);
var nc=Math.trunc(Number($('ppNoteCount').value));
var difficulty=$('ppDifficulty').value;
var speed=Number($('ppSpeed').value||1);
var great=Math.trunc(Number($('ppGreat').value||0));
var good=Math.trunc(Number($('ppGood').value||0));
var bad=Math.trunc(Number($('ppBad').value||0));
var miss=Math.trunc(Number($('ppMiss').value||0));
var comboRaw=$('ppCombo').value.trim();
var combo=comboRaw===''?nc:Math.trunc(Number(comboRaw));
var is39s=$('ppIs39s').checked;

if(!Number.isFinite(rating)||rating<=0||nc<=0){
setStatus($('ppStatus'),'Constant and NC must be positive.','error');
return;
}
if([great,good,bad,miss,combo].some(v=>!Number.isInteger(v)||v<0)){
setStatus($('ppStatus'),'Judgments and combo must be non-negative integers.','error');
return;
}
if(great+good+bad+miss>nc){
setStatus($('ppStatus'),'Total judgments cannot exceed NC.','error');
return;
}
if(combo>nc){
setStatus($('ppStatus'),'Combo cannot exceed NC.','error');
return;
}
if(speed<0.5||speed>2){
setStatus($('ppStatus'),'Speed must be between 0.50 and 2.00.','error');
return;
}

setStatus($('ppStatus'),'');
var perfect=nc-great-good-bad-miss;
var appendMultiplier=(difficulty==='APPEND'&&!is39s)?(1+Math.pow((39-rating)/13,2)):1;
var speedMultiplier=Math.exp(1.69852*(Math.pow(speed,1.77)-1));
var chartRating=rating*Math.pow(Math.max(0,speedMultiplier*appendMultiplier),1/13.06);
var chartWeight=2.3335e-17*Math.pow(chartRating,13.06);
var arc=calculateArcJS(chartRating,perfect,great,good,bad,miss,nc);
var aim=calculateAimJS(combo,nc);
var skill=calculateSkillJS(chartRating,great,combo,miss,nc);
var pp=chartWeight*arc*aim*aim*skill;
var ranked=3*perfect+2*great+good;

var grade=perfect===nc?'ALL PERFECT'
:(good===0&&bad===0&&miss===0)?'FULL COMBO'
:miss>13?'FAILED'
:'SHOW CLEAR';

var box=$('ppResultBox');
box.textContent='';
box.classList.remove('hidden');

var top=make('div','panel-heading');
var left=make('div');
left.append(make('div','pp-big',pp.toFixed(2)+' pp'),make('p','',grade+' · Effective Constant '+chartRating.toFixed(2)+' · Weight '+chartWeight.toFixed(1)+'pp'));
top.appendChild(left);
box.appendChild(top);

var metrics=make('div','pp-metrics');
[
['AIM',(aim*100).toFixed(1)+'%'],
['ARC',(arc*100).toFixed(1)+'%'],
['SKILL',(skill*100).toFixed(1)+'%'],
['Ranked Match',String(ranked)]
].forEach(m=>{
var card=make('div','summary-stat');
card.append(make('span','',m[0]),make('strong','',m[1]));
metrics.appendChild(card);
});
box.appendChild(metrics);

var jud=make('div','performance-judgments');
[
['Perfect',perfect],
['Great',great],
['Good',good],
['Bad',bad],
['Miss',miss]
].forEach(j=>{
var cell=make('div','judgment-stat');
cell.append(make('span','',j[0]),make('strong','',String(j[1])));
jud.appendChild(cell);
});
box.appendChild(jud);
}

$('ppCalcForm').addEventListener('submit',function(e){
e.preventDefault();
runPPCalculator();
});
$('ppResetBtn').addEventListener('click',()=>{
$('ppCalcForm').reset();
$('ppResultBox').classList.add('hidden');
setStatus($('ppStatus'),'');
});

// ---------- RANKED PAGE ----------

function formatSeasonOption(season){
var start=season.startsAt?dateText(season.startsAt):'';
var end=season.endsAt?dateText(Number(season.endsAt)-1):'';
var span=start&&end?' ('+start+' – '+end+')':'';
return (season.label||season.id)+span;
}
function loadSeasons(){
var select=$('rankSeason');
var previous=select.value;
return api('/api/ranked/seasons').then(data=>{
state.seasons=Array.isArray(data.seasons)?data.seasons:[];
select.textContent='';
if(!state.seasons.length){
var fallback=make('option','','Current season');
fallback.value='';
select.appendChild(fallback);
select.disabled=true;
return state.seasons;
}
select.disabled=false;
state.seasons.forEach(season=>{
var option=make('option','',formatSeasonOption(season));
option.value=season.id;
select.appendChild(option);
});
if(previous&&state.seasons.some(s=>s.id===previous))select.value=previous;
return state.seasons;
}).catch(()=>{
select.textContent='';
var fallback=make('option','','Current season');
fallback.value='';
select.appendChild(fallback);
select.disabled=true;
return [];
});
}
function buildTable(headers,rows){
var wrap=make('div','table-wrap');
var table=make('table','data-table');
var head=make('thead');
var headRow=make('tr');
headers.forEach(label=>headRow.appendChild(make('th','',label)));
head.appendChild(headRow);
table.appendChild(head);
var body=make('tbody');
rows.forEach(row=>body.appendChild(row));
table.appendChild(body);
wrap.appendChild(table);
return wrap;
}
function diffClass(diff){
var d=String(diff||'').toLowerCase();
if(['easy','normal','hard','expert','master','append'].includes(d))return 'diff-'+d;
return 'diff-master';
}
function performanceGrade(p){
var g=String((p&&(p.grade||p.result))||'').toUpperCase();
var miss=Number(p&&p.miss);
var good=Number(p&&p.good);
var great=Number(p&&p.great);
var perfect=Number(p&&p.perfect);
if(g==='F'||g==='FAIL'||g==='FAILED'||(Number.isFinite(miss)&&miss>13))return {label:'FAILED',cls:'grade-fail'};
if(g==='AP'||g==='ALLPERFECT'||g==='ALL PERFECT'||(Number.isFinite(perfect)&&great===0&&good===0&&miss===0))return {label:'ALL PERFECT',cls:'grade-ap'};
if(g==='FC'||g==='FULLCOMBO'||g==='FULL COMBO'||(Number.isFinite(miss)&&miss===0&&good===0))return {label:'FULL COMBO',cls:'grade-fc'};
return {label:'SHOW CLEAR',cls:'grade-clear'};
}
function renderPerformanceDetailCell(p,colspan){
var tr=make('tr','performance-detail-row');
var td=make('td');
td.colSpan=colspan;
var box=make('div','performance-detail');
var jacket=make('img','performance-detail-jacket');
var jUrl=resolveJacketUrl(p);
jacket.src=jUrl||UNKNOWN_JACKET;
jacket.alt='';
jacket.onerror=function(){
if(this.src!==UNKNOWN_JACKET)this.src=UNKNOWN_JACKET;
else this.src=PLACEHOLDER_JACKET;
};
box.appendChild(jacket);
var main=make('div','performance-detail-main');
var header=make('div','performance-detail-header');
var title=make('h4','performance-detail-title',p.title||'Untitled');
var grade=performanceGrade(p);
var gradeEl=make('span','performance-grade '+grade.cls,grade.label);
header.append(title,gradeEl);
main.appendChild(header);

var dClass=diffClass(p.difficulty);
var diffName=String(p.difficulty||'MASTER').toUpperCase();
var levelNum=Number(p.playLevel??p.level);
var levelStr=Number.isFinite(levelNum)?' • Lvl.'+Math.round(levelNum):'';
main.appendChild(make('div','performance-detail-level '+dClass,diffName+levelStr));

var metaParts=[];
var constNum=Number(p.baseConstant);
var effectiveNum=Number(p.rating);
var constantStr=Number.isFinite(constNum)?numberText(constNum,1):(Number.isFinite(effectiveNum)?numberText(effectiveNum,1):'—');
if(diffName==='APPEND'&&Number.isFinite(effectiveNum)&&(!Number.isFinite(constNum)||Math.abs(effectiveNum-constNum)>0.01)){
constantStr+=' ('+numberText(effectiveNum,2)+')';
}
metaParts.push('Constant: '+constantStr);
if(p.judgment)metaParts.push('Judgment: '+p.judgment);
if(p.noteCount)metaParts.push(intText(p.noteCount)+' notes');
if(p.playedAt)metaParts.push(longDateTimeText(p.playedAt));
main.appendChild(make('div','performance-detail-meta',metaParts.join(' · ')));

var stats=make('div','performance-judgments');
[
['Combo',intText(p.combo)+'x',true],
['Perfect',intText(p.perfect),false],
['Great',intText(p.great),false],
['Good',intText(p.good),false],
['Miss',intText(p.miss),false]
].forEach(item=>{
var cell=make('div','judgment-stat'+(item[2]?' is-combo':''));
cell.append(make('span','',item[0]),make('strong','',item[1]));
stats.appendChild(cell);
});
main.appendChild(stats);
box.appendChild(main);
td.appendChild(box);
tr.appendChild(td);
return tr;
}
function buildPerformanceTable(list,options){
options=options||{};
var includePlayer=!!options.includePlayer;
var fallbackHandle=options.fallbackHandle||'';
var keyPrefix=options.keyPrefix||'perf';
var wrap=make('div','performance-scroll');
var table=make('table','data-table performance-table'+(includePlayer?' has-user':''));
var head=make('thead');
var headRow=make('tr');
['Constant','PP'].concat(includePlayer?['User']:[]).concat(['Song']).forEach(label=>headRow.appendChild(make('th','',label)));
head.appendChild(headRow);
table.appendChild(head);
var body=make('tbody');

list.forEach((p,idx)=>{
var perfId=String((p&&(p.id||p.matchId||p.performanceId))||'')||(keyPrefix+':'+idx+':'+(p.title||'')+':'+(p.playedAt||''));
var expanded=state.expandedPerformance===perfId;
var tr=make('tr','performance-row'+(expanded?' is-expanded':''));
var pHandle=resolvePerfPlayerHandle(p,fallbackHandle);
if(state.handle&&pHandle===state.handle)tr.classList.add('is-me');

var constTd=make('td');
var constNum=Number(p.baseConstant);
var effNum=Number(p.rating);
var constLabel=Number.isFinite(constNum)?numberText(constNum,1):(Number.isFinite(effNum)?numberText(effNum,1):'—');
constTd.appendChild(make('span','constant-badge '+diffClass(p.difficulty),constLabel));
tr.appendChild(constTd);

tr.appendChild(make('td','pp-stat',numberText(p.pp,2)));

if(includePlayer){
var userTd=make('td','performance-user-cell');
var userScroller=make('span','cell-scroll');
userScroller.appendChild(make('span','player-name',resolvePerfPlayerName(p,fallbackHandle)));
if(pHandle)userScroller.appendChild(make('span','player-handle','#'+pHandle));
userTd.appendChild(userScroller);
tr.appendChild(userTd);
}

var songTd=make('td');
var songBox=make('div','performance-song');
var jacket=make('img','performance-jacket');
var jUrl=resolveJacketUrl(p);
jacket.src=jUrl||UNKNOWN_JACKET;
jacket.alt='';
jacket.loading='lazy';
jacket.onerror=function(){
if(this.src!==UNKNOWN_JACKET)this.src=UNKNOWN_JACKET;
else this.src=PLACEHOLDER_JACKET;
};
var titleScroll=make('div','performance-song-title-scroll');
titleScroll.appendChild(make('span','performance-song-title',p.title||'Untitled'));
songBox.append(jacket,titleScroll);
songTd.appendChild(songBox);
tr.appendChild(songTd);

tr.addEventListener('click',()=>{
state.expandedPerformance=state.expandedPerformance===perfId?'':perfId;
if(typeof options.onToggle==='function')options.onToggle();
});

body.appendChild(tr);
if(expanded){
body.appendChild(renderPerformanceDetailCell(p,includePlayer?4:3));
}
});
table.appendChild(body);
wrap.appendChild(table);
return wrap;
}
function sortPerformanceList(list){
var copy=list.slice();
if(state.perfSort==='date'){
copy.sort((a,b)=>(Number(b.playedAt)||0)-(Number(a.playedAt)||0));
}else{
copy.sort((a,b)=>(Number(b.pp)||0)-(Number(a.pp)||0));
}
return copy;
}
function renderRanking(){
var box=$('rankContent');
box.textContent='';
$('rankSort').classList.toggle('hidden',state.rankTab!=='performances');
if(!state.rankData){
box.appendChild(make('div','empty-state','Loading ranking...'));
return;
}
if(state.rankTab==='leaderboard'){
$('rankPanelTitle').textContent='Standings';
$('rankPanelSubtitle').textContent='Current !NDEX leaderboard (Discord-linked registered players).';
var players=state.rankData.players||[];
if(!players.length){
box.appendChild(make('div','empty-state','No ranked players in this season yet.'));
return;
}
var rows=players.map(p=>{
if(p.handle&&p.name&&p.name!=='Admin')state.playerNames[String(p.handle)]=String(p.name);
var tr=make('tr');
if(state.handle&&String(p.handle)===state.handle)tr.classList.add('is-me');
var playerCell=make('td');
var playerScroller=make('span','cell-scroll');
playerScroller.append(make('span','player-name',p.name||'Player'),make('span','player-handle','#'+p.handle));
playerCell.appendChild(playerScroller);
tr.append(make('td','rank-number','#'+p.rank),playerCell,make('td','pp-stat',intText(p.index)),make('td','stat',p.plays+' ('+p.wins+'W / '+p.losses+'L)'));
return tr;
});
box.appendChild(buildTable(['Rank','Player','!NDEX','Record'],rows));
}else{
$('rankPanelTitle').textContent='Top performances';
$('rankPanelSubtitle').textContent='Tap a row to view full play details.';
var rawList=state.rankData.performances||[];
if(!rawList.length){
box.appendChild(make('div','empty-state','No ranked performances in this season yet.'));
return;
}
var list=sortPerformanceList(rawList);
box.appendChild(buildPerformanceTable(list,{
includePlayer:true,
keyPrefix:'top',
onToggle:renderRanking
}));
}
}
function loadRanking(){
var box=$('rankContent');
box.textContent='';
box.appendChild(make('div','empty-state','Loading ranking...'));
var season=$('rankSeason').value;
var params=new URLSearchParams();
if(season)params.set('season',season);
var query=params.toString()?'?'+params.toString():'';
var path=state.rankTab==='leaderboard'?'/api/ranked'+query:'/api/top-performance'+query;
return api(path).then(data=>{
state.rankData=data;
renderRanking();
}).catch(err=>{
box.textContent='';
box.appendChild(make('div','empty-state',err.message||'Could not load ranking.'));
});
}
function renderPlayerProfile(){
var panel=$('myPlayerPanel');
var box=$('myPlayerContent');
if(!state.handle){
panel.classList.add('hidden');
return;
}
panel.classList.remove('hidden');
box.textContent='';
var data=state.playerData;
if(!data){
var emptyName=(state.playerName&&state.playerName!=='Admin'?state.playerName:(state.playerNames[state.handle]||'Player'))+'#'+state.handle;
box.appendChild(make('h3','player-summary-name',emptyName));
box.appendChild(make('div','empty-state','No ranked performances recorded for this handle yet.'));
return;
}
var displayName=data.name&&data.name!=='Admin'?data.name:(state.playerNames[state.handle]||state.playerName||'Player');
box.appendChild(make('h3','player-summary-name',displayName+'#'+(data.handle||state.handle)));
var grid=make('div','player-summary-grid');
[['Rank',data.rank?'#'+data.rank:'—'],['!NDEX',intText(data.index)]].forEach(item=>{
var card=make('div','summary-stat');
card.append(make('span','',item[0]),make('strong','',item[1]));
grid.appendChild(card);
});
box.appendChild(grid);
if(Array.isArray(data.performances)&&data.performances.length){
box.appendChild(buildPerformanceTable(data.performances,{
includePlayer:false,
fallbackHandle:data.handle||state.handle,
keyPrefix:'me',
onToggle:renderPlayerProfile
}));
}
}
function loadPlayerProfile(){
if(!state.handle){
renderPlayerProfile();
return Promise.resolve();
}
var season=$('rankSeason').value;
var params=new URLSearchParams({handle:state.handle});
if(season)params.set('season',season);
return api('/api/best-performances?'+params.toString()).then(data=>{
state.playerData=data;
if(data.name)setPlayer(state.handle,data.name,data);
else renderPlayerProfile();
}).catch(()=>{
state.playerData=null;
renderPlayerProfile();
});
}
$('rankTabs').addEventListener('click',e=>{
var b=e.target.closest('[data-rank-tab]');
if(!b)return;
state.rankTab=b.getAttribute('data-rank-tab')||'leaderboard';
state.expandedPerformance='';
document.querySelectorAll('[data-rank-tab]').forEach(x=>x.classList.toggle('active',x===b));
loadRanking();
});
$('rankSort').addEventListener('change',function(){
state.perfSort=this.value==='date'?'date':'pp';
renderRanking();
});
$('rankSeason').addEventListener('change',()=>{
state.expandedPerformance='';
loadRanking();
if(state.handle)loadPlayerProfile();
});
$('rankRefresh').addEventListener('click',()=>{
loadSeasons().then(()=>loadRanking());
if(state.handle)loadPlayerProfile();
});

// ---------- SETTINGS / USERS / ADMIN ----------

function resetRegisteredUserForm(){
state.editingRegisteredHandle='';
$('registeredUserHandle').value='';
$('registeredUserName').value='';
$('registeredUserDiscord').value='';
$('registeredUserSave').textContent='Add user';
$('registeredUserCancel').classList.add('hidden');
}
function renderRegisteredUsers(){
var list=$('registeredUsersList');
var total=$('registeredUsersTotal');
if(!list||!total)return;
list.textContent='';
var users=state.registeredUsers||[];
var rankmaCount=users.filter(u=>!!u.discordId).length;
total.textContent=users.length+' total users ('+rankmaCount+' registered on Rankma with Discord UID)';
if(!users.length){
list.appendChild(make('div','empty-state','No users saved yet.'));
return;
}
users.forEach(user=>{
if(user.name)state.playerNames[user.handle]=user.name;
var row=make('div','registered-user-row');
var details=make('div','registered-user-details');
var title=make('strong','',(user.name||'Unnamed')+'#'+user.handle);
var statusLine=make('span','',user.discordId?('Discord UID: '+user.discordId+' · Rankma Active'):'No Discord UID · Championship only');
details.append(title,statusLine);
var actions=make('div','registered-user-actions');
var edit=make('button','button small','Edit');
edit.type='button';
edit.addEventListener('click',()=>{
state.editingRegisteredHandle=user.handle;
$('registeredUserHandle').value=user.handle;
$('registeredUserName').value=user.name||'';
$('registeredUserDiscord').value=user.discordId||'';
$('registeredUserSave').textContent='Save user';
$('registeredUserCancel').classList.remove('hidden');
setStatus($('registeredUsersStatus'),'Editing '+(user.name||user.handle)+'#'+user.handle+'.');
});
var del=make('button','button danger small','Delete');
del.type='button';
del.addEventListener('click',()=>{
if(!confirm('Remove user '+(user.name||user.handle)+'#'+user.handle+'?'))return;
var next=users.filter(item=>item.handle!==user.handle);
setStatus($('registeredUsersStatus'),'Removing user...',null,0);
api('/api/admin/registered-users',{
method:'PUT',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({users:next})
}).then(data=>{
state.registeredUsers=data.users||next;
if(state.editingRegisteredHandle===user.handle)resetRegisteredUserForm();
renderRegisteredUsers();
setStatus($('registeredUsersStatus'),'User removed.','success');
}).catch(err=>setStatus($('registeredUsersStatus'),err.message||'Could not update users.','error'));
});
actions.append(edit,del);
row.append(details,actions);
list.appendChild(row);
});
}
function loadRegisteredUsers(){
if(!state.admin)return Promise.resolve();
return api('/api/admin/registered-users').then(data=>{
state.registeredUsers=Array.isArray(data.users)?data.users:[];
renderRegisteredUsers();
}).catch(err=>{
if($('registeredUsersTotal'))$('registeredUsersTotal').textContent=err.message||'Could not load users.';
});
}
$('registeredUserForm').addEventListener('submit',function(e){
e.preventDefault();
if(!state.admin)return;
var handle=$('registeredUserHandle').value.trim();
var name=$('registeredUserName').value.trim();
var discordId=$('registeredUserDiscord').value.trim();
if(!isNumericHandle(handle)){
setStatus($('registeredUsersStatus'),'Enter a numeric Sonolus handle.','error');
return;
}
if(discordId&&!/^[0-9]{1,32}$/.test(discordId)){
setStatus($('registeredUsersStatus'),'Discord UID must be numeric or left blank.','error');
return;
}
var previous=state.editingRegisteredHandle;
var next=state.registeredUsers.filter(u=>u.handle!==previous&&u.handle!==handle);
if(discordId&&next.some(u=>u.discordId===discordId)){
setStatus($('registeredUsersStatus'),'That Discord UID is already assigned to another handle.','error');
return;
}
next.push({handle,name,discordId});
next.sort((a,b)=>Number(a.handle)-Number(b.handle));
var b=$('registeredUserSave');
b.disabled=true;
setStatus($('registeredUsersStatus'),'Saving user...',null,0);
api('/api/admin/registered-users',{
method:'PUT',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({users:next})
}).then(data=>{
state.registeredUsers=data.users||next;
resetRegisteredUserForm();
renderRegisteredUsers();
setStatus($('registeredUsersStatus'),'User list saved.','success');
}).catch(err=>setStatus($('registeredUsersStatus'),err.message||'Could not save user.','error')).finally(()=>b.disabled=false);
});
$('registeredUserCancel').addEventListener('click',()=>{
resetRegisteredUserForm();
setStatus($('registeredUsersStatus'),'');
});
$('registeredUsersRefresh').addEventListener('click',()=>{
setStatus($('registeredUsersStatus'),'Refreshing...',null,0);
loadRegisteredUsers().then(()=>setStatus($('registeredUsersStatus'),'Updated.','success'));
});

function renderAdminRooms(){
var list=$('adminRooms');
list.textContent='';
$('adminRoomsTotal').textContent=state.rooms.length+(state.rooms.length===1?' active room':' active rooms');
if(!state.rooms.length){
list.appendChild(make('div','empty-state','No active rooms.'));
return;
}
state.rooms.forEach(room=>{
var card=make('div','admin-room');
card.append(make('strong','',room.title||room.name),make('span','',[room.subtitle,room.master?'Host: '+room.master:''].filter(Boolean).join(' · ')));
list.appendChild(card);
});
}
function loadAdminDashboard(){
if(!state.admin)return;
setStatus($('adminStatus'),'Refreshing dashboard...',null,0);
Promise.all([
loadPosts(),
loadRegisteredUsers(),
api('/api/ranked').catch(()=>({total:0})),
api('/api/top-performance').catch(()=>({total:0}))
]).then(values=>{
var ranked=values[2];
var top=values[3];
var stats=$('adminStats');
stats.textContent='';
[
['Rooms',state.rooms.length],
['Posts',state.posts.length],
['Ranked players',ranked.total||0],
['Performances',top.total||0]
].forEach(item=>{
var card=make('div','admin-stat');
card.append(make('span','',item[0]),make('strong','',item[1]));
stats.appendChild(card);
});
renderAdminRooms();
setStatus($('adminStatus'),'Dashboard updated.','success');
}).catch(err=>setStatus($('adminStatus'),err.message||'Could not refresh dashboard.','error'));
}
$('adminRefresh').addEventListener('click',loadAdminDashboard);
$('adminRoomsRefresh').addEventListener('click',()=>loadPosts().then(renderAdminRooms));
$('siteSettingsForm').addEventListener('submit',function(e){
e.preventDefault();
if(!state.admin)return;
var b=$('siteSettingsSave');
b.disabled=true;
setStatus($('siteSettingsStatus'),'Saving...',null,0);
api('/api/site',{
method:'POST',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({
title:$('siteTitle').value.trim(),
tagline:$('siteTagline').value.trim(),
description:$('siteDescription').value.trim(),
discordUrl:$('siteDiscord').value.trim()
})
}).then(loadPosts).then(()=>setStatus($('siteSettingsStatus'),'Information saved.','success')).catch(err=>setStatus($('siteSettingsStatus'),err.message||'Could not save settings.','error')).finally(()=>b.disabled=false);
});

safeRun('init-storage',function(){
var storedTheme='system';
try{
storedTheme=localStorage.getItem('xx_theme')||'system';
state.handle=localStorage.getItem('xx_player_handle')||'';
var storedName=localStorage.getItem('xx_player_name')||'';
state.playerName=(storedName&&storedName!=='Admin')?storedName:'';
state.adminToken=localStorage.getItem('xx_admin_token')||'';
}catch(e){
storedTheme='system';
}
applyTheme(storedTheme);
});

safeRun('init-ui',updateHeader);

safeRun('init-player-field',function(){
if(state.handle){
$('playerHandle').value=state.handle;
updateAdminPasswordVisibility('playerHandle','adminPasswordField');
}
});

safeRun('init-page',function(){
var initialHash=(location.hash||'').replace('#','');
if(['home','championship','ranked','pp','settings'].includes(initialHash)){
setPage(initialHash);
}
});

safeRun('init-posts',function(){
var req=loadPosts();
if(req&&typeof req.then==='function'){
req.then(function(){
safeRun('init-session',function(){
if(state.adminToken&&state.handle==='163292')checkAdminSession();
});
safeRun('init-profile',function(){
if(state.handle)loadPlayerProfile();
});
});
}
});
})();
</script>
</body>
</html>`
}

function renderSiteDebugPage(): string {
    return String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>XX! Site diagnostics</title>
<style>
body{margin:0;padding:20px;background:#17151a;color:#f5f2f6;font:16px system-ui,sans-serif}
main{max-width:850px;margin:auto}
h1{font-size:25px}
p{color:#c9c1cb}
.actions{display:flex;gap:10px;flex-wrap:wrap;margin:18px 0}
button{border:0;border-radius:9px;padding:11px 15px;background:#a34e79;color:white;font-weight:700}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#252129;border:1px solid #514553;border-radius:10px;padding:15px;line-height:1.5}
</style>
</head>
<body>
<main>
<h1>XX! Site diagnostics</h1>
<p>Independent tests of the deployed homepage and API.</p>
<div class="actions">
<button id="run">Run again</button>
<button id="copy">Copy report</button>
<a href="/" style="color:white;align-self:center">Open homepage</a>
</div>
<pre id="report">Starting...</pre>
</main>
<script>
(function(){
var out=document.getElementById('report');
var report=[];
function add(name,status,detail){
report.push('['+status+'] '+name+(detail?'\n  '+detail:''));
out.textContent=report.join('\n\n');
}
function errorText(e){return String(e&&e.stack||e&&e.message||e||'Unknown error');}
async function check(){
report=[];
out.textContent='Running diagnostics...';

['fetch','Promise','Headers','AbortController','URL','DOMParser'].forEach(function(k){
add('Browser '+k,typeof window[k]==='function'?'OK':'FAIL','typeof '+k+' = '+typeof window[k]);
});

try{
var response=await fetch('/api/site?debug='+Date.now(),{cache:'no-store'});
var body=await response.text();
var data=null;
try{data=JSON.parse(body);}catch(e){}
add('API request',response.ok&&data?'OK':'FAIL','HTTP '+response.status+' | '+body.length+' characters | '+(response.headers.get('content-type')||''));
if(data){
add('API structure',Array.isArray(data.posts)&&Array.isArray(data.rooms)&&!!data.settings?'OK':'WARN','posts: '+(Array.isArray(data.posts)?data.posts.length:'invalid')+' | rooms: '+(Array.isArray(data.rooms)?data.rooms.length:'invalid')+' | settings: '+!!data.settings);
}else{
add('API JSON parsing','FAIL',body.slice(0,500));
}
}catch(e){add('API request','FAIL',errorText(e));}

try{
var response=await fetch('/?debug_probe='+Date.now(),{cache:'no-store'});
var html=await response.text();
add('Homepage request',response.ok?'OK':'FAIL','HTTP '+response.status+' | '+html.length+' characters');

var doc=new DOMParser().parseFromString(html,'text/html');
var scripts=Array.from(doc.querySelectorAll('script'));
add('Homepage scripts',scripts.length?'OK':'FAIL','Found '+scripts.length+' script tags');

var script=scripts.map(function(x){return x.textContent||'';}).sort(function(a,b){return b.length-a.length;})[0]||'';

add('Diagnostic instrumentation',script.includes('showInitError')&&script.includes('unhandledrejection')?'OK':'WARN','showInitError: '+script.includes('showInitError')+' | rejection listener: '+script.includes('unhandledrejection'));

add('Startup functions',script.includes("safeRun('init-posts'")&&script.includes('function loadPosts()')?'OK':'WARN','init-posts: '+script.includes("safeRun('init-posts'")+' | loadPosts: '+script.includes('function loadPosts()'));

add('Main script size',script.length>10000?'OK':'WARN',script.length+' characters');

add('JavaScript syntax','WARN','Skipped because the browser CSP blocks unsafe-eval. Runtime errors are checked separately.');

var ids=['postList','postFilters','homePage','championshipPage','rankedPage','ppPage','settingsPage','themeSelect'];
var missing=ids.filter(function(id){return !doc.getElementById(id);});
add('Required HTML elements',missing.length?'WARN':'OK',missing.length?'Missing: '+missing.join(', '):'All '+ids.length+' checked elements exist');

}catch(e){add('Homepage inspection','FAIL',errorText(e));}

try{
try{
var probeResponse=await fetch('/debug-frame?source_probe='+Date.now(),{cache:'no-store'});
var probeHtml=await probeResponse.text();
var probeScripts=(probeHtml.match(/<script\b/gi)||[]).length;
add('Debug frame HTTP response',probeResponse.ok?'OK':'FAIL','HTTP '+probeResponse.status+' | '+probeHtml.length+' characters');
add('Debug frame boot recorder source',probeHtml.includes('version:2,bootAt')?'OK':'FAIL','Boot recorder source present: '+probeHtml.includes('version:2,bootAt'));
add('Debug frame main marker source',probeHtml.includes('__XX_MAIN_STATE__')?'OK':'FAIL','Main marker source present: '+probeHtml.includes('__XX_MAIN_STATE__'));
add('Debug frame scripts',probeScripts>=2?'OK':'FAIL','Script tags: '+probeScripts);
}catch(probeError){add('Debug frame HTTP response','FAIL',errorText(probeError));}

var frame=document.createElement('iframe');
frame.style.cssText='position:fixed;left:-10000px;width:1000px;height:800px';
frame.src='/debug-frame?debug='+Date.now();
document.body.appendChild(frame);
await new Promise(function(resolve,reject){
var timer=setTimeout(function(){reject(new Error('Homepage iframe timed out after 12 seconds'));},12000);
frame.onload=function(){clearTimeout(timer);resolve();};
});
var w=frame.contentWindow;
var d=frame.contentDocument;
await new Promise(function(resolve){setTimeout(resolve,1200);});
var scripts=d?Array.from(d.querySelectorAll('script')):[];
var mainScript=scripts.find(function(s){return (s.textContent||'').includes('__XX_MAIN_STATE__');});
var boot=w&&w.__XX_DIAG__?w.__XX_DIAG__:null;
var waitStarted=Date.now();
while(w&&w.__XX_MAIN_STATE__&&!w.__XX_MAIN_STATE__.loadPostsSettled&&Date.now()-waitStarted<10000){await new Promise(function(resolve){setTimeout(resolve,100);});}
var mainState=w&&w.__XX_MAIN_STATE__;
add('Homepage iframe','OK','URL: '+(w?w.location.href:'unavailable')+' | readyState: '+(d?d.readyState:'unavailable'));
add('Iframe script state',d&&d.querySelector('script')?'OK':'FAIL','Script element: '+!!(d&&d.querySelector('script')));
add('Iframe script inventory',scripts.length?'OK':'FAIL',scripts.map(function(s,i){return '#'+i+' type='+(s.type||'classic')+' chars='+(s.textContent||'').length+' mainMarker='+(s.textContent||'').includes('__XX_MAIN_STATE__')+' bootMarker='+(s.textContent||'').includes('__XX_DIAG__');}).join(' || '));
add('Main script source',mainScript?'OK':'FAIL',mainScript?'Found | chars='+(mainScript.textContent||'').length:'Marker missing from iframe HTML');
add('Boot diagnostic recorder',boot&&boot.bootRecorderStarted?'OK':'FAIL',boot?'Started | events='+boot.events.length:'First diagnostic script did not execute');
add('Main script execution',mainState&&mainState.started?'OK':'FAIL',mainState?'Started: '+mainState.started+' | loadPosts calls: '+mainState.loadPostsCalls+' | rendered: '+mainState.postsRendered:'Main script did not set its execution marker');
add('Homepage posts request',mainState&&mainState.loadPostsSettled?'OK':mainState?'WARN':'FAIL',mainState?'settled: '+mainState.loadPostsSettled+' | calls: '+mainState.loadPostsCalls+' | error: '+(mainState.loadPostsError||'none'):'No main-script state');
add('Iframe posts state',d&&d.getElementById('postList')?'OK':'FAIL','Posts panel exists: '+!!(d&&d.getElementById('postList')));
add('Iframe page state',d&&d.documentElement.getAttribute('data-theme')?'OK':'WARN','Theme: '+(d&&d.documentElement.getAttribute('data-theme'))+' | readyState: '+(d&&d.readyState));
var bootErrors=w&&Array.isArray(w.__XX_BOOT_ERRORS__)?w.__XX_BOOT_ERRORS__:[];
var postListEl=d&&d.getElementById('postList');
var postListText=postListEl?postListEl.textContent:'';
var postCards=postListEl?postListEl.querySelectorAll('.post-card').length:0;
add('Captured JavaScript/resource errors',bootErrors.length?'FAIL':'OK',bootErrors.length?bootErrors.join(' | '):'No error events captured');
add('Captured CSP violations',boot&&boot.csp.length?'FAIL':'OK',boot&&boot.csp.length?boot.csp.map(function(x){return x.detail;}).join(' || '):'No CSP violations captured');
add('Boot event timeline',boot&&boot.events.length?'OK':'WARN',boot?boot.events.map(function(x){return x.kind+'@'+x.at+': '+x.detail;}).join(' || '):'No boot timeline available');
var resources=w&&w.performance?w.performance.getEntriesByType('resource').filter(function(x){return /api\/site|debug-frame/.test(x.name);}):[];
add('Iframe network resources',resources.length?'OK':'WARN',resources.map(function(x){return x.name+' | '+Math.round(x.duration)+'ms | '+(x.transferSize||0)+' bytes';}).join(' || ')||'No matching resource timing entries');
add('Iframe posts render',postCards>0?'OK':mainState&&mainState.loadPostsSettled?'WARN':'FAIL','postCards: '+postCards+' | API posts: '+(mainState?mainState.postCount:'unknown')+' | postList text: '+(postListText||'').slice(0,160));
frame.remove();
}catch(e){
add('Homepage iframe','FAIL',errorText(e));
}

add('Finished','OK',new Date().toISOString());
}
document.getElementById('run').addEventListener('click',function(){
check().catch(function(e){add('Diagnostic runner','FAIL',errorText(e));});
});
document.getElementById('copy').addEventListener('click',function(){
var t=document.createElement('textarea');
t.value=out.textContent;
document.body.appendChild(t);
t.select();
document.execCommand('copy');
t.remove();
this.textContent='Copied';
});
check().catch(function(e){add('Diagnostic runner','FAIL',errorText(e));});
})();
</script>
</body>
</html>`;
}

export async function handleSiteRoute(
    path: string,
    method: string,
    options: {
        base: string
        readConfig: () => Promise<SiteConfig>
        getImage: (keys: string[]) => Promise<R2ObjectBody | null>
    },
): Promise<Response | null> {
    if (path === '/debug' && method === 'GET') {
        return new Response(renderSiteDebugPage(), {
            headers: {
                'Content-Type': 'text/html;charset=UTF-8',
                'Cache-Control': 'no-store, no-cache, must-revalidate',
                'X-Content-Type-Options': 'nosniff',
                'Content-Security-Policy': [
                    "default-src 'self'",
                    "script-src 'unsafe-inline'",
                    "style-src 'unsafe-inline'",
                    "connect-src 'self'",
                    "base-uri 'none'",
                    "frame-ancestors 'none'",
                ].join('; '),
            },
        })
    }

    if (path === '/debug-frame' && method === 'GET') {
        const [config, iconObj] = await Promise.all([
            options.readConfig(),
            options.getImage(['server/XX!.png']),
        ])

        return new Response(
            renderSitePage({
                base: options.base,
                config,
                hasSocialCard: Boolean(iconObj),
                hasIcon: Boolean(iconObj),
            }),
            {
                headers: {
                    'Content-Type': 'text/html;charset=UTF-8',
                    'Cache-Control': 'no-store, no-cache, must-revalidate',
                    'Referrer-Policy': 'strict-origin-when-cross-origin',
                    'X-Content-Type-Options': 'nosniff',
                    'Content-Security-Policy': [
                        "default-src 'self'",
                        "script-src 'unsafe-inline'",
                        "style-src 'unsafe-inline' https://fonts.googleapis.com",
                        "font-src https://fonts.gstatic.com",
                        "img-src 'self' https: data: blob:",
                        "connect-src 'self'",
                        "base-uri 'none'",
                        "frame-ancestors 'self'",
                    ].join('; '),
                },
            },
        )
    }

    if (path === '/' && method === 'GET') {
        const [config, iconObj] = await Promise.all([
            options.readConfig(),
            options.getImage(['server/XX!.png']),
        ])

        return new Response(
            renderSitePage({
                base: options.base,
                config,
                hasSocialCard: Boolean(iconObj),
                hasIcon: Boolean(iconObj),
            }),
            {
                headers: {
                    'Content-Type': 'text/html;charset=UTF-8',
                    'Cache-Control': 'no-cache',
                    'Referrer-Policy': 'strict-origin-when-cross-origin',
                    'X-Content-Type-Options': 'nosniff',
                    'Content-Security-Policy': [
                        "default-src 'self'",
                        "script-src 'unsafe-inline'",
                        "style-src 'unsafe-inline' https://fonts.googleapis.com",
                        "font-src https://fonts.gstatic.com",
                        "img-src 'self' https: data: blob:",
                        "connect-src 'self'",
                        "base-uri 'none'",
                        "frame-ancestors 'none'",
                    ].join('; '),
                },
            },
        )
    }

    if (
        (path === '/site/social-card.png' || path === '/site/icon.png') &&
        method === 'GET'
    ) {
        const obj = await options.getImage(['server/XX!.png'])
        if (!obj) return new Response(null, { status: 404 })

        return new Response(obj.body, {
            headers: {
                'Content-Type': obj.httpMetadata?.contentType ?? 'image/png',
                'Cache-Control': 'public, max-age=3600',
                'X-Content-Type-Options': 'nosniff',
            },
        })
    }

    return null
}