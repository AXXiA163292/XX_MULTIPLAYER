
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
    tagline: 'XX! Championship and multiplayer',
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
        if (new URL(discordUrl).protocol !== 'https:') {
            discordUrl = DEFAULT_SITE_CONFIG.discordUrl
        }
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
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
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

    const favicon = args.hasIcon
        ? `<link rel="icon" type="image/png" href="${escapeHtml(iconUrl)}">`
        : ''

    return `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>XX!</title>
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#ffffff">
<meta property="og:type" content="website">
<meta property="og:site_name" content="XX!">
<meta property="og:title" content="XX!">
<meta property="og:description" content="${escapeHtml(config.description)}">
<meta property="og:url" content="${escapeHtml(base)}/">
<meta property="og:image" content="${escapeHtml(iconUrl)}">
<meta property="og:image:secure_url" content="${escapeHtml(iconUrl)}">
<meta property="og:image:alt" content="XX! server icon">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${escapeHtml(iconUrl)}">
${favicon}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">

<style>
:root{
    color-scheme:light;
    --bg:#f7f8fa;
    --surface:#ffffff;
    --surface2:#f0f2f5;
    --surface3:#e7eaf0;
    --ink:#242832;
    --muted:#737b89;
    --line:#dfe3e9;
    --accent:#a34e79;
    --accent-soft:#f5eaf0;
    --discord:#5865f2;
    --discord-hover:#4752c4;
    --sonolus:#343943;
    --sonolus-hover:#20242c;
    --success:#238b5b;
    --danger:#c94c58;
    --display:'Space Grotesk',sans-serif;
    --body:'DM Sans',sans-serif;
    font-family:var(--body);
    color:var(--ink);
    background:var(--bg);
    font-synthesis:none;
    text-rendering:optimizeLegibility;
}
html[data-theme="dark"]{
    color-scheme:dark;
    --bg:#111318;
    --surface:#191c23;
    --surface2:#20242d;
    --surface3:#292e39;
    --ink:#f1f2f5;
    --muted:#9299a8;
    --line:#303541;
    --accent:#d9a5c1;
    --accent-soft:#382b35;
    --success:#55bd88;
    --danger:#e06d75;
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

/* Header */

.topbar{
    position:sticky;
    top:0;
    z-index:1000;
    height:68px;
    padding:0 24px;
    background:var(--surface);
    border-bottom:1px solid var(--line);
}
.topbar-inner{
    width:100%;
    max-width:1120px;
    height:100%;
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:18px;
    margin:auto;
}
.brand{
    display:flex;
    align-items:center;
    gap:10px;
    min-width:0;
    font-family:var(--display);
    font-size:19px;
    font-weight:700;
    white-space:nowrap;
}
.brand-icon{
    width:38px;
    height:38px;
    flex:0 0 38px;
    object-fit:contain;
    border-radius:8px;
    background:var(--surface2);
}
.header-actions{display:flex;align-items:center;gap:8px}
.header-link{
    min-height:36px;
    display:inline-flex;
    align-items:center;
    justify-content:center;
    padding:0 12px;
    border:0;
    border-radius:5px;
    font-size:11px;
    font-weight:800;
    cursor:pointer;
}
.header-link.discord{background:var(--discord);color:white}
.header-link.discord:hover{background:var(--discord-hover)}
.header-link.sonolus{background:var(--sonolus);color:white}
.header-link.sonolus:hover{background:var(--sonolus-hover)}
.header-login{
    min-height:36px;
    padding:0 13px;
    border:1px solid var(--line);
    border-radius:5px;
    background:var(--surface2);
    color:var(--ink);
    font-size:11px;
    font-weight:800;
    cursor:pointer;
}
.header-login:hover{background:var(--surface3)}
.header-user{
    display:flex;
    align-items:center;
    gap:8px;
    min-height:36px;
    padding:0 10px;
    border:1px solid var(--line);
    border-radius:5px;
    background:var(--surface2);
    color:var(--ink);
    font-size:11px;
    font-weight:700;
    cursor:pointer;
}
.header-user-name{max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.header-user-handle{color:var(--muted);font-weight:500}

/* Banner */

.hero{
    margin:20px 0 0;
    overflow:hidden;
    border:1px solid var(--line);
    border-radius:10px;
    background:var(--surface);
}
.hero-banner{
    width:100%;
    aspect-ratio:16/5;
    max-height:310px;
    overflow:hidden;
    background:var(--surface2);
}
.hero-banner img{display:block;width:100%;height:100%;object-fit:cover}
.hero-content{
    display:flex;
    align-items:center;
    gap:15px;
    padding:17px 21px;
    background:var(--surface);
}
.hero-icon{
    width:51px;
    height:51px;
    flex:0 0 51px;
    object-fit:contain;
    border:1px solid var(--line);
    border-radius:8px;
    background:var(--surface2);
}
.hero-title{
    margin:0;
    font-family:var(--display);
    font-size:25px;
    font-weight:700;
    letter-spacing:-.7px;
}
.hero-tagline{margin:4px 0 0;color:var(--muted);font-size:12px}

/* Pages */

main{min-height:65vh}
.page{padding:27px 0 55px}
.page-heading{
    display:flex;
    align-items:flex-end;
    justify-content:space-between;
    gap:16px;
    margin-bottom:21px;
}
.page-heading h1{
    margin:0;
    font-family:var(--display);
    font-size:26px;
    font-weight:700;
    letter-spacing:-.7px;
}
.page-heading p{margin:5px 0 0;color:var(--muted);font-size:12px}
.panel{
    padding:20px;
    border:1px solid var(--line);
    border-radius:8px;
    background:var(--surface);
}
.panel+.panel{margin-top:14px}
.panel-heading{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:14px;
    margin-bottom:16px;
}
.panel-heading h2{
    margin:0;
    font-family:var(--display);
    font-size:16px;
    font-weight:700;
}
.panel-heading p{margin:4px 0 0;color:var(--muted);font-size:11px}
.panel-heading-actions{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.muted{color:var(--muted)}
.status{min-height:16px;color:var(--muted);font-size:11px}
.status.success{color:var(--success)}
.status.error{color:var(--danger)}

/* Posts */

.filters{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:16px}
.filter{
    min-height:32px;
    padding:0 12px;
    border:1px solid var(--line);
    border-radius:5px;
    background:transparent;
    color:var(--muted);
    font-size:11px;
    font-weight:700;
    cursor:pointer;
}
.filter:hover{border-color:var(--accent);color:var(--ink)}
.filter.active{border-color:var(--accent);background:var(--accent-soft);color:var(--accent)}
.post-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
.post-card{
    display:flex;
    flex-direction:column;
    min-width:0;
    min-height:185px;
    padding:18px;
    border:1px solid var(--line);
    border-radius:7px;
    background:var(--surface);
    transition:border-color .15s,background .15s;
}
.post-card:hover{border-color:var(--accent);background:var(--surface2)}
.post-meta{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.category-label{
    color:var(--accent);
    font-size:10px;
    font-weight:800;
    letter-spacing:.7px;
    text-transform:uppercase;
}
.post-date{color:var(--muted);font-size:10px;white-space:nowrap}
.post-title{
    margin:0 0 8px;
    font-family:var(--display);
    font-size:17px;
    line-height:1.4;
    font-weight:700;
    overflow-wrap:anywhere;
}
.post-description{
    display:-webkit-box;
    -webkit-box-orient:vertical;
    -webkit-line-clamp:3;
    overflow:hidden;
    margin:0;
    color:var(--muted);
    font-size:12px;
    line-height:1.7;
    white-space:pre-wrap;
    overflow-wrap:anywhere;
}
.post-image{
    width:100%;
    max-height:220px;
    margin:0 0 13px;
    border-radius:5px;
    object-fit:cover;
    background:var(--surface2);
}
.post-footer{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:10px;
    margin-top:auto;
    padding-top:15px;
}
.post-author{color:var(--muted);font-size:10px;font-weight:600}
.post-open{padding:0;border:0;background:transparent;color:var(--accent);font-size:11px;font-weight:800;cursor:pointer}
.post-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:11px}
.empty-state{
    grid-column:1/-1;
    padding:35px 20px;
    border:1px dashed var(--line);
    border-radius:7px;
    color:var(--muted);
    text-align:center;
    font-size:12px;
}
.empty-state strong{display:block;margin-bottom:5px;color:var(--ink);font-family:var(--display);font-size:14px}

/* Buttons */

.button{
    min-height:35px;
    display:inline-flex;
    align-items:center;
    justify-content:center;
    gap:6px;
    padding:0 12px;
    border:1px solid var(--line);
    border-radius:5px;
    background:var(--surface2);
    color:var(--ink);
    font-size:11px;
    font-weight:700;
    cursor:pointer;
}
.button:hover{background:var(--surface3)}
.button:disabled{opacity:.5;cursor:wait}
.button.primary{border-color:var(--accent);background:var(--accent);color:white}
.button.primary:hover{filter:brightness(.93)}
.button.danger{border-color:#d58b91;background:#fae9ea;color:#9e303b}
.button.small{min-height:28px;padding:0 9px;font-size:10px}
.button.discord{border:0;background:var(--discord);color:white}
.button.discord:hover{background:var(--discord-hover)}
.button.sonolus{border:0;background:var(--sonolus);color:white}
.button.sonolus:hover{background:var(--sonolus-hover)}

/* Community links */

.join-section{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:18px;
    margin-top:22px;
    padding:19px;
    border:1px solid var(--line);
    border-radius:8px;
    background:var(--surface);
}
.join-section h2{margin:0;font-family:var(--display);font-size:15px}
.join-section p{margin:4px 0 0;color:var(--muted);font-size:11px}
.join-actions{display:flex;gap:8px;flex-wrap:wrap}

/* Rankings */

.rank-tabs{display:flex;gap:5px;margin-bottom:16px;padding:4px;border:1px solid var(--line);border-radius:7px;background:var(--surface)}
.rank-tab{
    flex:1;
    min-height:35px;
    border:0;
    border-radius:5px;
    background:transparent;
    color:var(--muted);
    font-size:11px;
    font-weight:700;
    cursor:pointer;
}
.rank-tab.active{background:var(--surface3);color:var(--ink)}
.rank-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rank-controls input,.rank-controls select{
    min-height:35px;
    padding:0 10px;
    border:1px solid var(--line);
    border-radius:5px;
    outline:none;
    background:var(--surface);
    color:var(--ink);
    font-size:11px;
}
.rank-controls input:focus,.rank-controls select:focus{border-color:var(--accent)}
.table-wrap{width:100%;overflow-x:auto}
.data-table{width:100%;border-collapse:collapse;white-space:nowrap}
.data-table th{
    padding:10px 11px;
    border-bottom:1px solid var(--line);
    color:var(--muted);
    text-align:left;
    font-size:9px;
    font-weight:800;
    letter-spacing:.5px;
    text-transform:uppercase;
}
.data-table td{
    padding:11px;
    border-bottom:1px solid var(--line);
    font-size:11px;
}
.data-table tbody tr:last-child td{border-bottom:0}
.data-table tbody tr:hover{background:var(--surface2)}
.data-table tr.is-me{background:var(--accent-soft)}
.data-table tr.is-me td:first-child{box-shadow:inset 3px 0 var(--accent)}
.rank-number{color:var(--accent);font-family:var(--display);font-weight:700}
.player-name{font-weight:700}
.player-handle{margin-left:5px;color:var(--muted);font-size:9px}
.stat{font-variant-numeric:tabular-nums}
.pagination{display:flex;align-items:center;justify-content:center;gap:12px;margin-top:16px}
.pagination span{color:var(--muted);font-size:10px}
.player-summary{margin-bottom:15px}
.player-summary-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
.summary-stat{padding:12px;border:1px solid var(--line);border-radius:6px;background:var(--surface2)}
.summary-stat span{display:block;color:var(--muted);font-size:9px;font-weight:700;text-transform:uppercase}
.summary-stat strong{display:block;margin-top:5px;font-family:var(--display);font-size:19px}
.player-summary-name{margin:0 0 13px;font-family:var(--display);font-size:17px}
.highlight-label{display:inline-block;margin-left:6px;padding:3px 6px;border-radius:4px;background:var(--accent-soft);color:var(--accent);font-size:9px;font-weight:800}

/* Settings and admin */

.settings-grid{display:grid;grid-template-columns:1fr 1fr;gap:13px}
.field{min-width:0}
.field.full{grid-column:1/-1}
.field label{display:block;margin-bottom:6px;color:var(--ink);font-size:11px;font-weight:700}
.field input,.field textarea,.field select{
    width:100%;
    min-height:38px;
    padding:9px 10px;
    border:1px solid var(--line);
    border-radius:5px;
    outline:none;
    background:var(--surface);
    color:var(--ink);
    font-size:12px;
}
.field textarea{min-height:90px;resize:vertical}
.field input:focus,.field textarea:focus,.field select:focus{border-color:var(--accent)}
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
.admin-room-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.admin-room{padding:11px;border:1px solid var(--line);border-radius:5px;background:var(--surface2);font-size:11px}
.admin-room strong{display:block;margin-bottom:4px}
.admin-room span{color:var(--muted);font-size:10px;overflow-wrap:anywhere}

/* Dialogs */

.dialog{
    width:min(720px,calc(100% - 24px));
    max-height:85vh;
    padding:0;
    overflow:hidden;
    border:1px solid var(--line);
    border-radius:9px;
    background:var(--surface);
    color:var(--ink);
    box-shadow:0 25px 90px #0005;
}
.dialog::backdrop{background:#10131acc;backdrop-filter:blur(3px)}
.dialog-inner{display:flex;flex-direction:column;max-height:85vh}
.dialog-top{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:12px;
    padding:13px 18px;
    border-bottom:1px solid var(--line);
    background:var(--surface2);
}
.dialog-category{color:var(--accent);font-size:10px;font-weight:800;letter-spacing:.7px;text-transform:uppercase}
.dialog-close{
    width:31px;
    height:31px;
    border:0;
    border-radius:5px;
    background:var(--surface3);
    color:var(--ink);
    font-size:20px;
    cursor:pointer;
}
.dialog-content{padding:21px;overflow-y:auto}
.dialog-title{margin:0 0 9px;font-family:var(--display);font-size:23px;line-height:1.3;overflow-wrap:anywhere}
.dialog-meta{display:flex;flex-wrap:wrap;gap:8px 13px;margin-bottom:17px;color:var(--muted);font-size:10px}
.dialog-description{margin:0;color:var(--ink);font-size:13px;line-height:1.8;white-space:pre-wrap;overflow-wrap:anywhere}
.dialog-image{display:none;width:100%;max-height:400px;margin:0 0 16px;border-radius:6px;object-fit:contain;background:var(--surface2)}

/* Fixed bottom navigation */

.bottom-nav{
    position:fixed;
    right:0;
    bottom:0;
    left:0;
    z-index:1100;
    display:grid;
    grid-template-columns:repeat(3,1fr);
    gap:5px;
    padding:8px max(12px,env(safe-area-inset-left)) calc(8px + env(safe-area-inset-bottom));
    border-top:1px solid var(--line);
    background:var(--surface);
    box-shadow:0 -5px 20px #0000000a;
}
.bottom-tab{
    min-height:48px;
    display:flex;
    flex-direction:column;
    align-items:center;
    justify-content:center;
    gap:3px;
    border:0;
    border-radius:6px;
    background:transparent;
    color:var(--muted);
    font-size:10px;
    font-weight:700;
    cursor:pointer;
}
.bottom-tab .tab-icon{font-size:17px;line-height:1}
.bottom-tab.active{background:var(--accent-soft);color:var(--accent)}

@media(max-width:760px){
    .shell{width:calc(100% - 30px)}
    .post-list{grid-template-columns:1fr}
    .join-section{align-items:flex-start;flex-direction:column}
    .player-summary-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
    .admin-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:540px){
    .shell{width:calc(100% - 22px)}
    .topbar{height:61px;padding:0 11px}
    .brand{gap:7px;font-size:17px}
    .brand-icon{width:32px;height:32px;flex-basis:32px}
    .header-actions{gap:5px}
    .header-link{min-height:32px;padding:0 8px;font-size:10px}
    .header-login{min-height:32px;padding:0 9px;font-size:10px}
    .header-user{min-height:32px;padding:0 7px;font-size:10px}
    .header-user-name{max-width:76px}
    .hero{margin-top:12px}
    .hero-banner{aspect-ratio:16/7}
    .hero-content{gap:10px;padding:13px}
    .hero-icon{width:42px;height:42px;flex-basis:42px}
    .hero-title{font-size:21px}
    .hero-tagline{font-size:10px}
    .page{padding-top:21px}
    .page-heading h1{font-size:23px}
    .panel{padding:14px}
    .settings-grid,.admin-post-form{grid-template-columns:1fr}
    .field.full,.admin-post-form .field.full{grid-column:auto}
    .admin-room-list{grid-template-columns:1fr}
    .dialog-content{padding:17px}
    .dialog-title{font-size:20px}
}
@media(prefers-reduced-motion:reduce){
    html{scroll-behavior:auto}
    *,*:before,*:after{transition:none!important}
}
</style>
</head>

<body>
<header class="topbar">
    <div class="topbar-inner">
        <a class="brand" href="/" aria-label="XX! home">
            <img class="brand-icon" src="${escapeHtml(iconUrl)}" alt="" onerror="this.style.display='none'">
            <span>XX!</span>
        </a>
        <div class="header-actions">
            <a class="header-link discord" id="discordNav" href="${escapeHtml(config.discordUrl)}" target="_blank" rel="noopener">Discord</a>
            <a class="header-link sonolus" href="${escapeHtml(sonolusUrl)}" target="_blank" rel="noopener">Sonolus</a>
            <button class="header-login" id="headerLogin" type="button">Log in</button>
            <button class="header-user hidden" id="headerUser" type="button">
                <span class="header-user-name" id="headerUserName"></span>
                <span class="header-user-handle" id="headerUserHandle"></span>
            </button>
        </div>
    </div>
</header>

<main class="shell">
    <section class="hero">
        <div class="hero-banner">
            <img src="${escapeHtml(bannerUrl)}" alt="XX! banner" onerror="this.parentElement.style.display='none'">
        </div>
        <div class="hero-content">
            <img class="hero-icon" src="${escapeHtml(iconUrl)}" alt="" onerror="this.style.display='none'">
            <div>
                <h1 class="hero-title">XX!</h1>
                <p class="hero-tagline" id="heroTagline">${escapeHtml(config.tagline)}</p>
            </div>
        </div>
    </section>

    <section class="page" id="homePage">
        <div class="page-heading">
            <div>
                <h1>Latest updates</h1>
                <p id="postTotal">Community updates</p>
            </div>
            <button class="button primary hidden" id="createPostOpen" type="button">＋ Create post</button>
        </div>
        <div class="filters" id="postFilters">
            <button class="filter active" type="button" data-filter="all">All</button>
            <button class="filter" type="button" data-filter="announcements">Announcements</button>
            <button class="filter" type="button" data-filter="posts">Posts</button>
            <button class="filter" type="button" data-filter="results">Results</button>
        </div>
        <div class="post-list" id="postList">
            <div class="empty-state"><strong>Loading updates</strong></div>
        </div>
        <section class="join-section">
            <div>
                <h2>XX! Community</h2>
                <p>Join the community and play through Sonolus.</p>
            </div>
            <div class="join-actions">
                <a class="button discord" id="discordButton" href="${escapeHtml(config.discordUrl)}" target="_blank" rel="noopener">Discord ↗</a>
                <a class="button sonolus" href="${escapeHtml(sonolusUrl)}" target="_blank" rel="noopener">Sonolus ↗</a>
            </div>
        </section>
    </section>

    <section class="page hidden" id="rankedPage">
        <div class="page-heading">
            <div>
                <h1>Ranked Match</h1>
                <p>Season rankings and ranked performances.</p>
            </div>
        </div>

        <section class="panel player-summary hidden" id="myPlayerPanel">
            <div class="panel-heading">
                <div>
                    <h2>Your ranked profile</h2>
                    <p id="myPlayerSubtitle"></p>
                </div>
                <span class="highlight-label">YOU</span>
            </div>
            <div id="myPlayerContent"></div>
        </section>

        <div class="rank-tabs" id="rankTabs">
            <button class="rank-tab active" type="button" data-rank-tab="leaderboard">Standings</button>
            <button class="rank-tab" type="button" data-rank-tab="performances">Top performances</button>
        </div>

        <section class="panel">
            <div class="panel-heading">
                <div>
                    <h2 id="rankPanelTitle">Standings</h2>
                    <p id="rankPanelSubtitle">Season leaderboard.</p>
                </div>
                <button class="button small" id="rankRefresh" type="button">↻ Refresh</button>
            </div>
            <div class="rank-controls">
                <input id="rankSeason" type="text" placeholder="Season ID" aria-label="Season ID">
                <button class="button" id="rankApply" type="button">Apply</button>
            </div>
            <div id="rankContent" style="margin-top:16px">
                <div class="empty-state"><strong>Loading ranking</strong></div>
            </div>
            <div class="pagination hidden" id="rankPagination">
                <button class="button small" id="rankPrevious" type="button">Previous</button>
                <span id="rankPageLabel">Page 1</span>
                <button class="button small" id="rankNext" type="button">Next</button>
            </div>
        </section>
    </section>

    <section class="page hidden" id="settingsPage">
        <div class="page-heading">
            <div>
                <h1>Settings</h1>
                <p>Account and display preferences.</p>
            </div>
        </div>

        <section class="panel">
            <div class="panel-heading">
                <div>
                    <h2>Appearance</h2>
                    <p>Choose the website theme.</p>
                </div>
            </div>
            <div class="field">
                <label for="themeSelect">Theme</label>
                <select id="themeSelect" class="theme-select">
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                    <option value="system">System</option>
                </select>
            </div>
        </section>

        <section class="panel">
            <div class="panel-heading">
                <div>
                    <h2>Player login</h2>
                    <p>Enter your Sonolus handle to load your ranked profile.</p>
                </div>
            </div>
            <form id="playerLoginForm">
                <div class="settings-grid">
                    <div class="field">
                        <label for="playerHandle">Sonolus handle</label>
                        <input id="playerHandle" type="text" inputmode="numeric" autocomplete="username" maxlength="24" placeholder="Player handle" required>
                    </div>
                    <div class="field hidden" id="adminPasswordField">
                        <label for="adminPassword">Administrator password</label>
                        <input id="adminPassword" type="password" autocomplete="current-password">
                    </div>
                </div>
                <div class="form-actions">
                    <button class="button primary" id="playerLoginButton" type="submit">Log in</button>
                    <button class="button hidden" id="playerLogout" type="button">Log out</button>
                    <span class="status" id="playerLoginStatus" role="status"></span>
                </div>
            </form>
        </section>

        <section class="panel admin-panel hidden" id="adminPanel">
            <div class="panel-heading">
                <div>
                    <h2>Administrator</h2>
                    <p>Website, community and ranked data.</p>
                </div>
                <span class="admin-heading-status"><span class="admin-dot"></span> Authenticated</span>
            </div>

            <div class="admin-stats" id="adminStats">
                <div class="admin-stat"><span>Rooms</span><strong>—</strong></div>
                <div class="admin-stat"><span>Posts</span><strong>—</strong></div>
                <div class="admin-stat"><span>Ranked players</span><strong>—</strong></div>
                <div class="admin-stat"><span>Performances</span><strong>—</strong></div>
            </div>

            <div class="form-actions">
                <button class="button" id="adminRefresh" type="button">Refresh dashboard</button>
                <span class="status" id="adminStatus" role="status"></span>
            </div>

            <div class="admin-subsection">
                <h3>Player lookup</h3>
                <div class="rank-controls">
                    <input id="adminPlayerHandle" type="text" inputmode="numeric" placeholder="Player handle">
                    <button class="button" id="adminPlayerSearch" type="button">Search player</button>
                </div>
                <div id="adminPlayerResult" style="margin-top:12px"></div>
            </div>

            <div class="admin-subsection">
                <div class="panel-heading">
                    <div>
                        <h3>Ranked players</h3>
                        <p id="adminPlayersTotal"></p>
                    </div>
                    <button class="button small" id="adminPlayersRefresh" type="button">Refresh</button>
                </div>
                <div id="adminPlayersTable"></div>
            </div>

            <div class="admin-subsection">
                <div class="panel-heading">
                    <div>
                        <h3>Top performances</h3>
                        <p id="adminPerformancesTotal"></p>
                    </div>
                    <button class="button small" id="adminPerformancesRefresh" type="button">Refresh</button>
                </div>
                <div id="adminPerformancesTable"></div>
            </div>

            <div class="admin-subsection">
                <div class="panel-heading">
                    <div>
                        <h3>Active rooms</h3>
                        <p id="adminRoomsTotal"></p>
                    </div>
                    <button class="button small" id="adminRoomsRefresh" type="button">Refresh</button>
                </div>
                <div class="admin-room-list" id="adminRooms"></div>
            </div>

            <div class="admin-subsection">
                <div class="panel-heading">
                    <div>
                        <h3>Community posts</h3>
                        <p>Manage announcements, posts and results.</p>
                    </div>
                    <button class="button primary small" id="adminCreatePost" type="button">＋ Create</button>
                </div>
                <div id="adminPosts"></div>
            </div>

            <div class="admin-subsection">
                <h3>Public site information</h3>
                <form id="siteSettingsForm">
                    <div class="settings-grid">
                        <div class="field">
                            <label for="siteTitle">Site title</label>
                            <input id="siteTitle" maxlength="60">
                        </div>
                        <div class="field">
                            <label for="siteTagline">Tagline</label>
                            <input id="siteTagline" maxlength="100">
                        </div>
                        <div class="field full">
                            <label for="siteDescription">Description</label>
                            <textarea id="siteDescription" maxlength="500"></textarea>
                        </div>
                        <div class="field full">
                            <label for="siteDiscord">Discord invite URL</label>
                            <input id="siteDiscord" type="url" maxlength="300" required>
                        </div>
                    </div>
                    <div class="form-actions">
                        <button class="button primary" id="siteSettingsSave" type="submit">Save information</button>
                        <span class="status" id="siteSettingsStatus" role="status"></span>
                    </div>
                </form>
            </div>
        </section>
    </section>
</main>

<nav class="bottom-nav" aria-label="Main navigation">
    <button class="bottom-tab active" type="button" data-page="home">
        <span class="tab-icon">⌂</span>
        <span>Home</span>
    </button>
    <button class="bottom-tab" type="button" data-page="ranked">
        <span class="tab-icon">♜</span>
        <span>Ranked</span>
    </button>
    <button class="bottom-tab" type="button" data-page="settings">
        <span class="tab-icon">⚙</span>
        <span>Settings</span>
    </button>
</nav>

<dialog class="dialog" id="loginDialog">
    <div class="dialog-inner">
        <div class="dialog-top">
            <span class="dialog-category">Player login</span>
            <button class="dialog-close" id="loginDialogClose" type="button" aria-label="Close">×</button>
        </div>
        <div class="dialog-content">
            <form id="headerLoginForm">
                <div class="field">
                    <label for="headerHandle">Sonolus handle</label>
                    <input id="headerHandle" type="text" inputmode="numeric" maxlength="24" required>
                </div>
                <div class="field hidden" id="headerPasswordField" style="margin-top:13px">
                    <label for="headerPassword">Administrator password</label>
                    <input id="headerPassword" type="password" autocomplete="current-password">
                </div>
                <div class="form-actions">
                    <button class="button primary" id="headerLoginSubmit" type="submit">Log in</button>
                    <span class="status" id="headerLoginStatus" role="status"></span>
                </div>
            </form>
        </div>
    </div>
</dialog>

<dialog class="dialog" id="postDialog">
    <div class="dialog-inner">
        <div class="dialog-top">
            <span class="dialog-category" id="dialogCategory"></span>
            <button class="dialog-close" id="dialogClose" type="button" aria-label="Close">×</button>
        </div>
        <div class="dialog-content">
            <img class="dialog-image" id="dialogImage" alt="">
            <h2 class="dialog-title" id="dialogTitle"></h2>
            <div class="dialog-meta" id="dialogMeta"></div>
            <p class="dialog-description" id="dialogDescription"></p>
        </div>
    </div>
</dialog>

<dialog class="dialog" id="postEditorDialog">
    <div class="dialog-inner">
        <div class="dialog-top">
            <span class="dialog-category" id="postEditorHeading">Create post</span>
            <button class="dialog-close" id="postEditorClose" type="button" aria-label="Close">×</button>
        </div>
        <div class="dialog-content">
            <form id="postEditorForm">
                <input id="postEditorId" type="hidden">
                <div class="admin-post-form">
                    <div class="field">
                        <label for="postEditorCategory">Category</label>
                        <select id="postEditorCategory" required>
                            <option value="announcements">Announcement</option>
                            <option value="posts">Post</option>
                            <option value="results">Results</option>
                        </select>
                    </div>
                    <div class="field">
                        <label for="postEditorTitle">Title</label>
                        <input id="postEditorTitle" maxlength="100" required>
                    </div>
                    <div class="field full">
                        <label for="postEditorDescription">Description</label>
                        <textarea id="postEditorDescription" maxlength="2000" required></textarea>
                    </div>
                    <div class="field full">
                        <label for="postEditorImage">Image</label>
                        <input id="postEditorImage" type="file" accept="image/png,image/jpeg,image/webp">
                        <img class="image-preview" id="postEditorPreview" alt="Image preview">
                    </div>
                </div>
                <div class="form-actions">
                    <button class="button primary" id="postEditorSave" type="submit">Publish post</button>
                    <button class="button hidden" id="postImageRemove" type="button">Remove image</button>
                    <button class="button" id="postEditorCancel" type="button">Cancel</button>
                    <span class="status" id="postEditorStatus" role="status"></span>
                </div>
            </form>
        </div>
    </div>
</dialog>

<script>
(function(){
    'use strict';

    var $=function(id){return document.getElementById(id);};

    var state={
        posts:[],
        rooms:[],
        filter:'all',
        page:'home',
        rankTab:'leaderboard',
        rankPage:1,
        rankPageCount:1,
        rankData:null,
        handle:'',
        playerName:'',
        playerData:null,
        adminToken:'',
        admin:false,
        theme:'light',
        adminPlayersData:null,
        adminPerformancesData:null
    };

    var LABELS={
        announcements:'Announcement',
        posts:'Post',
        results:'Results'
    };

    function make(tag,className,text){
        var node=document.createElement(tag);
        if(className)node.className=className;
        if(text!==undefined&&text!==null)node.textContent=String(text);
        return node;
    }

    function setStatus(node,text,type){
        node.textContent=text||'';
        node.className='status'+(type?' '+type:'');
    }

    function isNumericHandle(value){
        var text=String(value||'').trim();
        if(!text)return false;
        for(var i=0;i<text.length;i++){
            if(text.charCodeAt(i)<48||text.charCodeAt(i)>57)return false;
        }
        return true;
    }

    function dateText(value){
        var date=new Date(Number(value));
        if(isNaN(date.getTime()))return '';
        return date.toLocaleDateString(undefined,{
            year:'numeric',
            month:'short',
            day:'numeric'
        });
    }

    function numberText(value,digits){
        var number=Number(value);
        return Number.isFinite(number)?number.toFixed(digits===undefined?1:digits):'—';
    }

    function api(path,options){
        options=options||{};
        var headers=new Headers(options.headers||{});
        headers.set('Accept','application/json');
        if(state.adminToken)headers.set('Authorization','Bearer '+state.adminToken);
        options.headers=headers;

        return fetch(path,options).then(function(response){
            return response.json().catch(function(){return {};}).then(function(data){
                if(!response.ok)throw new Error(data.message||('Request failed ('+response.status+')'));
                return data;
            });
        });
    }

    function applyTheme(theme){
        if(!['light','dark','system'].includes(theme))theme='light';
        state.theme=theme;
        var actual=theme;
        if(theme==='system'){
            actual=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
        }
        document.documentElement.setAttribute('data-theme',actual);
        $('themeSelect').value=theme;
        try{localStorage.setItem('xx_theme',theme);}catch(e){}
    }

    $('themeSelect').addEventListener('change',function(){
        applyTheme(this.value);
    });

    if(window.matchMedia){
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){
            if(state.theme==='system')applyTheme('system');
        });
    }

    function setPage(page){
        if(!['home','ranked','settings'].includes(page))page='home';
        state.page=page;
        $('homePage').classList.toggle('hidden',page!=='home');
        $('rankedPage').classList.toggle('hidden',page!=='ranked');
        $('settingsPage').classList.toggle('hidden',page!=='settings');

        document.querySelectorAll('[data-page]').forEach(function(button){
            button.classList.toggle('active',button.getAttribute('data-page')===page);
        });

        if(page==='ranked'){
            loadRanking();
            if(state.handle)loadPlayerProfile();
        }
        if(page==='settings'&&state.admin)loadAdminDashboard();
        history.replaceState(null,'','#'+page);
    }

    document.querySelectorAll('[data-page]').forEach(function(button){
        button.addEventListener('click',function(){
            setPage(button.getAttribute('data-page'));
            window.scrollTo({top:0,behavior:'smooth'});
        });
    });

    function updateHeader(){
        var logged=Boolean(state.handle);
        $('headerLogin').classList.toggle('hidden',logged);
        $('headerUser').classList.toggle('hidden',!logged);
        $('headerUserName').textContent=state.playerName||'Player';
        $('headerUserHandle').textContent='#'+state.handle;
        $('playerLogout').classList.toggle('hidden',!logged);
        $('adminPanel').classList.toggle('hidden',!state.admin);
        $('createPostOpen').classList.toggle('hidden',!state.admin);
    }

    function openLoginDialog(){
        $('headerHandle').value=state.handle||'';
        $('headerPassword').value='';
        updateAdminPasswordVisibility('headerHandle','headerPasswordField');
        setStatus($('headerLoginStatus'),'');
        $('loginDialog').showModal();
    }

    $('headerLogin').addEventListener('click',openLoginDialog);
    $('headerUser').addEventListener('click',function(){setPage('settings');});
    $('loginDialogClose').addEventListener('click',function(){$('loginDialog').close();});

    function updateAdminPasswordVisibility(inputId,fieldId){
        var isAdmin=$(inputId).value.trim()==='163292';
        $(fieldId).classList.toggle('hidden',!isAdmin);
        var passwordField=$(fieldId).querySelector('input');
        if(passwordField)passwordField.required=isAdmin;
    }

    $('headerHandle').addEventListener('input',function(){
        updateAdminPasswordVisibility('headerHandle','headerPasswordField');
    });
    $('playerHandle').addEventListener('input',function(){
        updateAdminPasswordVisibility('playerHandle','adminPasswordField');
    });

    function setPlayer(handle,name,data){
        state.handle=handle;
        state.playerName=name||'Player';
        state.playerData=data||null;
        try{
            localStorage.setItem('xx_player_handle',handle);
            localStorage.setItem('xx_player_name',state.playerName);
        }catch(e){}
        updateHeader();
        $('playerHandle').value=handle;
        $('headerHandle').value=handle;
        $('rankPlayerHandle').value=handle;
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
        $('rankPlayerHandle').value='';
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
                body:JSON.stringify({handle:handle,password:password})
            }).then(function(response){
                return response.json().catch(function(){return {};}).then(function(data){
                    if(!response.ok)throw new Error(data.message||'Administrator login failed.');
                    if(!data.token)throw new Error('The server did not return a session token.');
                    state.adminToken=data.token;
                    state.admin=true;
                    try{localStorage.setItem('xx_admin_token',data.token);}catch(e){}
                    setPlayer(handle,'Admin',null);
                    updateHeader();
                    return checkAdminSession().then(function(){
                        return {admin:true};
                    });
                });
            });
        }

        return fetch('/api/best-performances?handle='+encodeURIComponent(handle),{
            headers:{Accept:'application/json'}
        }).then(function(response){
            return response.json().catch(function(){return {};}).then(function(data){
                if(response.status===503)throw new Error(data.message||'Player data is temporarily unavailable.');
                if(response.ok){
                    setPlayer(handle,data.name||'Player',data);
                }else{
                    setPlayer(handle,'Player',null);
                }
                state.admin=false;
                updateHeader();
                return {admin:false,data:data};
            });
        });
    }

    $('headerLoginForm').addEventListener('submit',function(event){
        event.preventDefault();
        var button=$('headerLoginSubmit');
        button.disabled=true;
        setStatus($('headerLoginStatus'),'Logging in...');
        loginWithHandle($('headerHandle').value,$('headerPassword').value).then(function(){
            $('loginDialog').close();
            $('adminPassword').value='';
            $('playerPasswordUnused');
            setStatus($('playerLoginStatus'),'Logged in.','success');
            if(state.admin)loadAdminDashboard();
            if(state.page==='ranked'){
                loadPlayerProfile();
                loadRanking();
            }
        }).catch(function(error){
            setStatus($('headerLoginStatus'),error.message||'Login failed.','error');
        }).finally(function(){button.disabled=false;});
    });

    $('playerLoginForm').addEventListener('submit',function(event){
        event.preventDefault();
        var button=$('playerLoginButton');
        button.disabled=true;
        setStatus($('playerLoginStatus'),'Logging in...');
        loginWithHandle($('playerHandle').value,$('adminPassword').value).then(function(){
            setStatus($('playerLoginStatus'),'Logged in.','success');
            $('adminPassword').value='';
            if(state.admin)loadAdminDashboard();
            if(state.page==='ranked'){
                loadPlayerProfile();
                loadRanking();
            }
        }).catch(function(error){
            setStatus($('playerLoginStatus'),error.message||'Login failed.','error');
        }).finally(function(){button.disabled=false;});
    });

    $('playerLogout').addEventListener('click',function(){
        state.adminToken='';
        state.admin=false;
        try{localStorage.removeItem('xx_admin_token');}catch(e){}
        clearPlayer();
        setStatus($('playerLoginStatus'),'Logged out.','success');
        renderPosts();
    });

    function checkAdminSession(){
        if(!state.adminToken||state.handle!=='163292'){
            state.admin=false;
            updateHeader();
            return Promise.resolve(false);
        }
        return api('/api/admin/session').then(function(data){
            state.admin=data.handle==='163292';
            updateHeader();
            if(state.admin)loadAdminDashboard();
            return state.admin;
        }).catch(function(){
            state.adminToken='';
            state.admin=false;
            try{localStorage.removeItem('xx_admin_token');}catch(e){}
            updateHeader();
            return false;
        });
    }

    /* Posts */

    function renderPosts(){
        var list=$('postList');
        var visible=state.posts.filter(function(post){
            return state.filter==='all'||post.category===state.filter;
        });
        list.textContent='';
        $('postTotal').textContent=visible.length+(visible.length===1?' post':' posts');

        if(!visible.length){
            var empty=make('div','empty-state');
            empty.appendChild(make('strong','','Nothing here yet'));
            empty.appendChild(document.createTextNode('There are no posts in this category.'));
            list.appendChild(empty);
            return;
        }

        visible.forEach(function(post){
            var card=make('article','post-card');
            var meta=make('div','post-meta');
            meta.appendChild(make('span','category-label',LABELS[post.category]||'Post'));
            meta.appendChild(make('span','post-date',post.pinned?'PINNED':dateText(post.time)));
            card.appendChild(meta);

            if(post.image){
                var image=make('img','post-image');
                image.src=post.image+(post.image.indexOf('?')>=0?'&':'?')+'v='+encodeURIComponent(post.time||'');
                image.alt='';
                image.loading='lazy';
                image.onerror=function(){image.remove();};
                card.appendChild(image);
            }

            card.appendChild(make('h2','post-title',post.title||'Untitled'));
            card.appendChild(make('p','post-description',post.description||''));

            var footer=make('div','post-footer');
            footer.appendChild(make('span','post-author',post.author||'XX!'));
            var open=make('button','post-open','Read more');
            open.type='button';
            open.addEventListener('click',function(){openPost(post);});
            footer.appendChild(open);
            card.appendChild(footer);

            if(state.admin){
                var actions=make('div','post-actions');
                var edit=make('button','button small','Edit');
                edit.type='button';
                edit.addEventListener('click',function(){openPostEditor(post);});
                var remove=make('button','button danger small','Delete');
                remove.type='button';
                remove.addEventListener('click',function(){deletePost(post);});
                actions.appendChild(edit);
                actions.appendChild(remove);
                card.appendChild(actions);
            }else{
                card.addEventListener('click',function(event){
                    if(event.target.closest('button'))return;
                    openPost(post);
                });
            }
            list.appendChild(card);
        });
    }

    function loadPosts(){
        return api('/api/site').then(function(data){
            state.posts=Array.isArray(data.posts)?data.posts:[];
            state.rooms=Array.isArray(data.rooms)?data.rooms:[];
            if(data.settings){
                $('heroTagline').textContent=data.settings.tagline||'';
                $('discordNav').href=data.settings.discordUrl||'#';
                $('discordButton').href=data.settings.discordUrl||'#';
                $('siteTitle').value=data.settings.title||'';
                $('siteTagline').value=data.settings.tagline||'';
                $('siteDescription').value=data.settings.description||'';
                $('siteDiscord').value=data.settings.discordUrl||'';
            }
            renderPosts();
            return data;
        }).catch(function(){
            $('postList').textContent='';
            var empty=make('div','empty-state');
            empty.appendChild(make('strong','','Could not load updates'));
            $('postList').appendChild(empty);
            $('postTotal').textContent='';
            throw new Error('Could not load site data.');
        });
    }

    $('postFilters').addEventListener('click',function(event){
        var button=event.target.closest('[data-filter]');
        if(!button)return;
        state.filter=button.getAttribute('data-filter')||'all';
        document.querySelectorAll('[data-filter]').forEach(function(item){
            item.classList.toggle('active',item===button);
        });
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
        var image=$('dialogImage');
        if(post.image){
            image.src=post.image+(post.image.indexOf('?')>=0?'&':'?')+'v='+encodeURIComponent(post.time||'');
            image.style.display='block';
        }else{
            image.removeAttribute('src');
            image.style.display='none';
        }
        $('postDialog').showModal();
    }

    $('dialogClose').addEventListener('click',function(){$('postDialog').close();});
    $('postDialog').addEventListener('click',function(event){
        if(event.target===$('postDialog'))$('postDialog').close();
    });

    /* Post editor */

    function openPostEditor(post){
        if(!state.admin)return;
        $('postEditorForm').reset();
        $('postEditorId').value=post?post.id:'';
        $('postEditorHeading').textContent=post?'Edit post':'Create post';
        $('postEditorSave').textContent=post?'Save changes':'Publish post';
        $('postEditorCategory').value=post?post.category:'announcements';
        $('postEditorTitle').value=post?post.title:'';
        $('postEditorDescription').value=post?post.description:'';
        $('postEditorImage').value='';
        $('postEditorPreview').style.display='none';
        $('postEditorPreview').removeAttribute('src');
        $('postImageRemove').classList.toggle('hidden',!post||!post.image);
        setStatus($('postEditorStatus'),'');
        $('postEditorDialog').showModal();
    }

    $('createPostOpen').addEventListener('click',function(){openPostEditor(null);});
    $('adminCreatePost').addEventListener('click',function(){openPostEditor(null);});
    $('postEditorClose').addEventListener('click',function(){$('postEditorDialog').close();});
    $('postEditorCancel').addEventListener('click',function(){$('postEditorDialog').close();});

    $('postEditorImage').addEventListener('change',function(){
        var file=this.files&&this.files[0];
        var preview=$('postEditorPreview');
        if(!file){
            preview.style.display='none';
            return;
        }
        if(!['image/png','image/jpeg','image/webp'].includes(file.type)){
            setStatus($('postEditorStatus'),'Choose a PNG, JPEG or WebP image.','error');
            this.value='';
            preview.style.display='none';
            return;
        }
        preview.src=URL.createObjectURL(file);
        preview.style.display='block';
    });

    $('postEditorForm').addEventListener('submit',function(event){
        event.preventDefault();
        if(!state.admin)return;

        var id=$('postEditorId').value;
        var payload={
            category:$('postEditorCategory').value,
            title:$('postEditorTitle').value.trim(),
            description:$('postEditorDescription').value.trim()
        };
        var button=$('postEditorSave');
        button.disabled=true;
        setStatus($('postEditorStatus'),id?'Saving changes...':'Publishing...');

        var path=id?'/api/posts/'+encodeURIComponent(id):'/api/posts';
        api(path,{
            method:id?'PATCH':'POST',
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify(payload)
        }).then(function(data){
            var post=data.post||{};
            var postId=post.id||id;
            var file=$('postEditorImage').files&&$('postEditorImage').files[0];
            if(!file||!postId)return null;

            return fetch('/api/posts/'+encodeURIComponent(postId)+'/image',{
                method:'PUT',
                headers:{
                    Authorization:'Bearer '+state.adminToken,
                    'Content-Type':file.type
                },
                body:file
            }).then(function(response){
                return response.json().catch(function(){return {};}).then(function(result){
                    if(!response.ok)throw new Error(result.message||'Image upload failed.');
                });
            });
        }).then(function(){
            return loadPosts();
        }).then(function(){
            setStatus($('postEditorStatus'),'Saved.','success');
            setTimeout(function(){$('postEditorDialog').close();},300);
        }).catch(function(error){
            setStatus($('postEditorStatus'),error.message||'Could not save post.','error');
        }).finally(function(){button.disabled=false;});
    });

    $('postImageRemove').addEventListener('click',function(){
        var id=$('postEditorId').value;
        if(!id)return;
        var button=this;
        button.disabled=true;
        fetch('/api/posts/'+encodeURIComponent(id)+'/image',{
            method:'DELETE',
            headers:{Authorization:'Bearer '+state.adminToken,Accept:'application/json'}
        }).then(function(response){
            if(!response.ok)throw new Error('Could not remove image.');
            return loadPosts();
        }).then(function(){
            $('postEditorPreview').style.display='none';
            $('postImageRemove').classList.add('hidden');
            setStatus($('postEditorStatus'),'Image removed.','success');
        }).catch(function(error){
            setStatus($('postEditorStatus'),error.message,'error');
        }).finally(function(){button.disabled=false;});
    });

    function deletePost(post){
        if(!state.admin)return;
        if(!confirm('Delete "'+(post.title||'this post')+'"?'))return;
        api('/api/posts/'+encodeURIComponent(post.id),{method:'DELETE'})
            .then(loadPosts)
            .catch(function(error){alert(error.message||'Could not delete post.');});
    }

    /* Player profile */

    function renderPlayerProfile(data){
        $('myPlayerPanel').classList.remove('hidden');
        $('myPlayerSubtitle').textContent=(data.name||state.playerName)+' · #'+data.handle;

        var content=$('myPlayerContent');
        content.textContent='';

        var name=make('h3','player-summary-name',data.name||'Player');
        name.appendChild(make('span','highlight-label','#'+data.handle));
        content.appendChild(name);

        var stats=make('div','player-summary-grid');
        [
            ['Rank','#'+(data.rank||'—')],
            ['Index',numberText(data.index,2)],
            ['Total PP',numberText(data.totalPP,1)],
            ['Performances',(data.performances||[]).length]
        ].forEach(function(item){
            var box=make('div','summary-stat');
            box.appendChild(make('span','',item[0]));
            box.appendChild(make('strong','',item[1]));
            stats.appendChild(box);
        });
        content.appendChild(stats);

        var performances=Array.isArray(data.performances)?data.performances:[];
        if(performances.length){
            var heading=make('h3','','Best performances');
            heading.style.cssText='font-family:var(--display);font-size:13px;margin:18px 0 10px';
            content.appendChild(heading);
            content.appendChild(buildPerformanceTable(performances,true));
        }else{
            content.appendChild(make('p','muted','No saved ranked performances.'));
        }
    }

    function loadPlayerProfile(){
        if(!state.handle){
            $('myPlayerPanel').classList.add('hidden');
            return Promise.resolve();
        }
        return fetch('/api/best-performances?handle='+encodeURIComponent(state.handle),{
            headers:{Accept:'application/json'}
        }).then(function(response){
            return response.json().catch(function(){return {};}).then(function(data){
                if(!response.ok){
                    $('myPlayerPanel').classList.add('hidden');
                    return null;
                }
                state.playerData=data;
                state.playerName=data.name||state.playerName||'Player';
                updateHeader();
                renderPlayerProfile(data);
                return data;
            });
        }).catch(function(){
            $('myPlayerPanel').classList.add('hidden');
        });
    }

    /* Ranking tables */

    function buildTable(headers,rows){
        var wrap=make('div','table-wrap');
        var table=make('table','data-table');
        var thead=make('thead');
        var headerRow=make('tr');
        headers.forEach(function(label){headerRow.appendChild(make('th','',label));});
        thead.appendChild(headerRow);
        table.appendChild(thead);
        var tbody=make('tbody');
        rows.forEach(function(row){tbody.appendChild(row);});
        table.appendChild(tbody);
        wrap.appendChild(table);
        return wrap;
    }

    function buildPerformanceTable(performances,showRank){
        var headers=showRank
            ?['#','Chart','Difficulty','Rating','PP','Grade','Combo']
            :['#','Player','Chart','Difficulty','Rating','PP','Grade'];

        var rows=performances.map(function(performance,index){
            var tr=make('tr');
            tr.appendChild(make('td','rank-number','#'+(performance.rank||index+1)));

            if(showRank){
                tr.appendChild(make('td','',performance.title||'Unknown'));
                tr.appendChild(make('td','',performance.difficulty||''));
                tr.appendChild(make('td','stat',numberText(performance.rating,1)));
                tr.appendChild(make('td','stat',numberText(performance.pp,1)+'pp'));
                tr.appendChild(make('td','',performance.grade||''));
                tr.appendChild(make('td','stat',performance.combo===undefined?'—':performance.combo));
            }else{
                var player=make('td');
                player.appendChild(make('span','player-name',performance.name||'Unknown'));
                player.appendChild(make('span','player-handle','#'+performance.handle));
                tr.appendChild(player);
                tr.appendChild(make('td','',performance.title||'Unknown'));
                tr.appendChild(make('td','',performance.difficulty||''));
                tr.appendChild(make('td','stat',numberText(performance.rating,1)));
                tr.appendChild(make('td','stat',numberText(performance.pp,1)+'pp'));
                tr.appendChild(make('td','',performance.grade||''));
            }
            return tr;
        });

        return buildTable(headers,rows);
    }

    function rankQuery(){
        var params=new URLSearchParams();
        var season=$('rankSeason').value.trim();
        if(season)params.set('season',season);
        params.set('page',String(state.rankPage));
        return params.toString();
    }

    function renderLeaderboard(data){
        var players=Array.isArray(data.players)?data.players:[];
        if(!players.length){
            $('rankContent').textContent='';
            $('rankContent').appendChild(make('div','empty-state','No ranked players found.'));
            return;
        }

        var rows=players.map(function(player){
            var tr=make('tr');
            if(state.handle&&String(player.handle)===state.handle)tr.classList.add('is-me');
            tr.appendChild(make('td','rank-number','#'+player.rank));
            var name=make('td');
            name.appendChild(make('span','player-name',player.name||'Unknown'));
            name.appendChild(make('span','player-handle','#'+player.handle));
            if(state.handle&&String(player.handle)===state.handle)name.appendChild(make('span','highlight-label','YOU'));
            tr.appendChild(name);
            tr.appendChild(make('td','stat',numberText(player.index,2)));
            tr.appendChild(make('td','stat',player.plays));
            tr.appendChild(make('td','stat',player.wins));
            tr.appendChild(make('td','stat',player.losses));
            return tr;
        });

        $('rankContent').textContent='';
        $('rankContent').appendChild(buildTable(['Rank','Player','Index','Plays','Wins','Losses'],rows));
    }

    function renderTopPerformances(data){
        var performances=Array.isArray(data.performances)?data.performances:[];
        if(!performances.length){
            $('rankContent').textContent='';
            $('rankContent').appendChild(make('div','empty-state','No performances found.'));
            return;
        }

        var rows=performances.map(function(performance){
            var tr=make('tr');
            if(state.handle&&String(performance.handle)===state.handle)tr.classList.add('is-me');
            tr.appendChild(make('td','rank-number','#'+performance.rank));
            var player=make('td');
            player.appendChild(make('span','player-name',performance.name||'Unknown'));
            player.appendChild(make('span','player-handle','#'+performance.handle));
            if(state.handle&&String(performance.handle)===state.handle)player.appendChild(make('span','highlight-label','YOU'));
            tr.appendChild(player);
            tr.appendChild(make('td','',performance.title||'Unknown'));
            tr.appendChild(make('td','',performance.difficulty||''));
            tr.appendChild(make('td','stat',numberText(performance.rating,1)));
            tr.appendChild(make('td','stat',numberText(performance.pp,1)+'pp'));
            tr.appendChild(make('td','',performance.grade||''));
            return tr;
        });

        $('rankContent').textContent='';
        $('rankContent').appendChild(buildTable(['Rank','Player','Chart','Difficulty','Rating','PP','Grade'],rows));
    }

    function setRankTab(tab){
        state.rankTab=tab;
        document.querySelectorAll('[data-rank-tab]').forEach(function(button){
            button.classList.toggle('active',button.getAttribute('data-rank-tab')===tab);
        });
        $('rankPanelTitle').textContent=tab==='leaderboard'?'Standings':'Top performances';
        $('rankPanelSubtitle').textContent=tab==='leaderboard'?'Season leaderboard.':'Global performance leaderboard.';
        state.rankPage=1;
        loadRanking();
    }

    $('rankTabs').addEventListener('click',function(event){
        var button=event.target.closest('[data-rank-tab]');
        if(button)setRankTab(button.getAttribute('data-rank-tab'));
    });

    $('rankApply').addEventListener('click',function(){
        state.rankPage=1;
        loadRanking();
    });
    $('rankRefresh').addEventListener('click',loadRanking);
    $('rankPrevious').addEventListener('click',function(){
        if(state.rankPage>1){state.rankPage--;loadRanking();}
    });
    $('rankNext').addEventListener('click',function(){
        if(state.rankPage<state.rankPageCount){state.rankPage++;loadRanking();}
    });

    function loadRanking(){
        var endpoint=state.rankTab==='leaderboard'?'/api/ranked':'/api/top-performance';
        $('rankContent').textContent='';
        $('rankContent').appendChild(make('div','empty-state','Loading ranked data...'));
        $('rankPagination').classList.add('hidden');

        return api(endpoint+'?'+rankQuery()).then(function(data){
            state.rankData=data;
            state.rankPageCount=Number(data.pageCount)||1;

            if(state.rankTab==='leaderboard')renderLeaderboard(data);
            else renderTopPerformances(data);

            $('rankPageLabel').textContent='Page '+(data.page||state.rankPage)+' of '+state.rankPageCount;
            $('rankPrevious').disabled=state.rankPage<=1;
            $('rankNext').disabled=state.rankPage>=state.rankPageCount;
            $('rankPagination').classList.toggle('hidden',state.rankPageCount<=1);

            if(data.season&&data.season.id&&!$('rankSeason').value){
                $('rankSeason').placeholder=data.season.id;
            }
        }).catch(function(error){
            $('rankContent').textContent='';
            var box=make('div','empty-state');
            box.appendChild(make('strong','','Could not load ranked data'));
            box.appendChild(document.createTextNode(error.message||'Please try again later.'));
            $('rankContent').appendChild(box);
        });
    }

    /* Administrator dashboard */

    function renderAdminStats(siteData,rankData,performanceData){
        var stats=[
            ['Rooms',Array.isArray(siteData.rooms)?siteData.rooms.length:0],
            ['Posts',Array.isArray(siteData.posts)?siteData.posts.length:0],
            ['Ranked players',rankData.total||0],
            ['Performances',performanceData.total||0]
        ];
        $('adminStats').textContent='';
        stats.forEach(function(item){
            var box=make('div','admin-stat');
            box.appendChild(make('span','',item[0]));
            box.appendChild(make('strong','',item[1]));
            $('adminStats').appendChild(box);
        });
    }

    function renderAdminPlayers(data){
        state.adminPlayersData=data;
        $('adminPlayersTotal').textContent=(data.total||0)+' players · Page '+(data.page||1)+' of '+(data.pageCount||1);
        var players=Array.isArray(data.players)?data.players:[];
        var rows=players.map(function(player){
            var tr=make('tr');
            tr.appendChild(make('td','rank-number','#'+player.rank));
            var name=make('td');
            name.appendChild(make('span','player-name',player.name||'Unknown'));
            name.appendChild(make('span','player-handle','#'+player.handle));
            tr.appendChild(name);
            tr.appendChild(make('td','stat',numberText(player.index,2)));
            tr.appendChild(make('td','stat',player.plays));
            tr.appendChild(make('td','stat',player.wins));
            tr.appendChild(make('td','stat',player.losses));
            var actionCell=make('td');
            var inspect=make('button','button small','Inspect');
            inspect.type='button';
            inspect.addEventListener('click',function(){
                $('adminPlayerHandle').value=player.handle;
                lookupAdminPlayer();
            });
            actionCell.appendChild(inspect);
            tr.appendChild(actionCell);
            return tr;
        });
        $('adminPlayersTable').textContent='';
        $('adminPlayersTable').appendChild(buildTable(['Rank','Player','Index','Plays','Wins','Losses',''],rows));
    }

    function renderAdminPerformances(data){
        state.adminPerformancesData=data;
        $('adminPerformancesTotal').textContent=(data.total||0)+' performances · Page '+(data.page||1)+' of '+(data.pageCount||1);
        $('adminPerformancesTable').textContent='';
        $('adminPerformancesTable').appendChild(buildPerformanceTable(data.performances||[],false));
    }

    function renderAdminRooms(rooms){
        $('adminRoomsTotal').textContent=rooms.length+' rooms';
        $('adminRooms').textContent='';
        if(!rooms.length){
            $('adminRooms').appendChild(make('div','empty-state','No active rooms.'));
            return;
        }
        rooms.forEach(function(room){
            var name=room.title||room.name||room.id||'Room';
            var details=[];
            if(room.subtitle)details.push(room.subtitle);
            if(room.master)details.push('Host: '+room.master);
            if(room.players!==undefined)details.push('Players: '+room.players);
            if(room.status)details.push('Status: '+room.status);
            var card=make('div','admin-room');
            card.appendChild(make('strong','',name));
            card.appendChild(make('span','',details.join(' · ')||room.name||'Room entry'));
            $('adminRooms').appendChild(card);
        });
    }

    function renderAdminPosts(posts){
        $('adminPosts').textContent='';
        if(!posts.length){
            $('adminPosts').appendChild(make('div','empty-state','No posts.'));
            return;
        }
        posts.forEach(function(post){
            var row=make('div','admin-room');
            var title=make('strong','',post.title||'Untitled');
            var detail=make('span','',(LABELS[post.category]||'Post')+' · '+dateText(post.time));
            var actions=make('div','post-actions');
            var edit=make('button','button small','Edit');
            edit.type='button';
            edit.addEventListener('click',function(){openPostEditor(post);});
            var remove=make('button','button danger small','Delete');
            remove.type='button';
            remove.addEventListener('click',function(){deletePost(post);});
            actions.appendChild(edit);
            actions.appendChild(remove);
            row.appendChild(title);
            row.appendChild(detail);
            row.appendChild(actions);
            $('adminPosts').appendChild(row);
        });
    }

    function loadAdminDashboard(){
        if(!state.admin||!state.adminToken)return Promise.resolve();
        setStatus($('adminStatus'),'Loading dashboard...');
        return Promise.all([
            api('/api/site'),
            api('/api/ranked?page=1'),
            api('/api/top-performance?page=1')
        ]).then(function(results){
            var siteData=results[0];
            renderAdminStats(siteData,results[1],results[2]);
            renderAdminPlayers(results[1]);
            renderAdminPerformances(results[2]);
            renderAdminRooms(Array.isArray(siteData.rooms)?siteData.rooms:[]);
            renderAdminPosts(Array.isArray(siteData.posts)?siteData.posts:[]);
            if(siteData.settings){
                $('siteTitle').value=siteData.settings.title||'';
                $('siteTagline').value=siteData.settings.tagline||'';
                $('siteDescription').value=siteData.settings.description||'';
                $('siteDiscord').value=siteData.settings.discordUrl||'';
            }
            setStatus($('adminStatus'),'Dashboard updated.','success');
        }).catch(function(error){
            setStatus($('adminStatus'),error.message||'Could not load dashboard.','error');
        });
    }

    $('adminRefresh').addEventListener('click',loadAdminDashboard);
    $('adminPlayersRefresh').addEventListener('click',function(){
        api('/api/ranked?page=1').then(renderAdminPlayers).catch(function(error){
            setStatus($('adminStatus'),error.message,'error');
        });
    });
    $('adminPerformancesRefresh').addEventListener('click',function(){
        api('/api/top-performance?page=1').then(renderAdminPerformances).catch(function(error){
            setStatus($('adminStatus'),error.message,'error');
        });
    });
    $('adminRoomsRefresh').addEventListener('click',function(){
        api('/api/site').then(function(data){
            renderAdminRooms(Array.isArray(data.rooms)?data.rooms:[]);
        }).catch(function(error){
            setStatus($('adminStatus'),error.message,'error');
        });
    });

    function lookupAdminPlayer(){
        var handle=$('adminPlayerHandle').value.trim();
        if(!isNumericHandle(handle)){
            $('adminPlayerResult').textContent='Enter a numeric handle.';
            return;
        }
        $('adminPlayerResult').textContent='Loading player...';
        api('/api/best-performances?handle='+encodeURIComponent(handle)).then(function(data){
            $('adminPlayerResult').textContent='';
            var heading=make('h3','player-summary-name',(data.name||'Player')+' · #'+data.handle);
            $('adminPlayerResult').appendChild(heading);
            var stats=make('div','player-summary-grid');
            [
                ['Rank','#'+data.rank],
                ['Index',numberText(data.index,2)],
                ['Total PP',numberText(data.totalPP,1)],
                ['Best plays',(data.performances||[]).length]
            ].forEach(function(item){
                var box=make('div','summary-stat');
                box.appendChild(make('span','',item[0]));
                box.appendChild(make('strong','',item[1]));
                stats.appendChild(box);
            });
            $('adminPlayerResult').appendChild(stats);
            if(data.performances&&data.performances.length){
                $('adminPlayerResult').appendChild(buildPerformanceTable(data.performances,true));
            }
        }).catch(function(error){
            $('adminPlayerResult').textContent=error.message||'Player not found.';
        });
    }

    $('adminPlayerSearch').addEventListener('click',lookupAdminPlayer);
    $('adminPlayerHandle').addEventListener('keydown',function(event){
        if(event.key==='Enter'){
            event.preventDefault();
            lookupAdminPlayer();
        }
    });

    $('siteSettingsForm').addEventListener('submit',function(event){
        event.preventDefault();
        if(!state.admin)return;
        var button=$('siteSettingsSave');
        button.disabled=true;
        setStatus($('siteSettingsStatus'),'Saving...');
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
        }).then(function(data){
            var settings=data.settings||payload;
            $('heroTagline').textContent=settings.tagline||'';
            $('discordNav').href=settings.discordUrl||'#';
            $('discordButton').href=settings.discordUrl||'#';
            setStatus($('siteSettingsStatus'),'Saved.','success');
        }).catch(function(error){
            setStatus($('siteSettingsStatus'),error.message||'Could not save settings.','error');
        }).finally(function(){button.disabled=false;});
    });

    /* Initial setup */

    try{
        state.adminToken=localStorage.getItem('xx_admin_token')||'';
        state.handle=localStorage.getItem('xx_player_handle')||'';
        state.playerName=localStorage.getItem('xx_player_name')||'';
        state.theme=localStorage.getItem('xx_theme')||'light';
    }catch(e){}

    applyTheme(state.theme);
    $('playerHandle').value=state.handle;
    $('headerHandle').value=state.handle;
    updateAdminPasswordVisibility('playerHandle','adminPasswordField');
    updateAdminPasswordVisibility('headerHandle','headerPasswordField');
    updateHeader();

    var initialPage=location.hash.replace('#','');
    if(!['home','ranked','settings'].includes(initialPage))initialPage='home';
    setPage(initialPage);

    loadPosts().catch(function(){});
    if(state.adminToken&&state.handle==='163292'){
        checkAdminSession();
    }else{
        state.admin=false;
        updateHeader();
    }

    if(state.handle&&state.handle!=='163292'){
        loadPlayerProfile();
    }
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

        if (!object) return new Response(null, { status: 404 })

        return new Response(object.body, {
            headers: {
                'Content-Type': object.httpMetadata?.contentType ?? 'image/png',
                'Cache-Control': 'public, max-age=3600',
            },
        })
    }

    if (path === '/') {
        const [config, image] = await Promise.all([
            deps.readConfig(),
            deps.getImage(SITE_IMAGE_KEYS),
        ])

        return new Response(
            renderSitePage({
                base: deps.base,
                config,
                hasSocialCard: Boolean(image),
                hasIcon: Boolean(image),
            }),
            {
                headers: {
                    'Content-Type': 'text/html; charset=UTF-8',
                    'Cache-Control': 'no-cache',
                },
            },
        )
    }

    return null
}