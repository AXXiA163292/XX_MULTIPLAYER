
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
        const parsed = new URL(discordUrl)
        if (parsed.protocol !== 'https:') discordUrl = DEFAULT_SITE_CONFIG.discordUrl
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
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>XX! Championship</title>
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#17191e">
<meta property="og:type" content="website">
<meta property="og:site_name" content="XX! Championship">
<meta property="og:title" content="XX! Championship">
<meta property="og:description" content="${escapeHtml(config.description)}">
<meta property="og:url" content="${escapeHtml(base)}/">
<meta property="og:image" content="${escapeHtml(iconUrl)}">
<meta property="og:image:secure_url" content="${escapeHtml(iconUrl)}">
<meta property="og:image:alt" content="XX! Championship server icon">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${escapeHtml(iconUrl)}">
${favicon}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<style>
:root{
    color-scheme:dark;
    --bg:#111318;
    --surface:#191c23;
    --surface2:#20242d;
    --surface3:#292e39;
    --ink:#f1f2f5;
    --muted:#9299a8;
    --line:#303541;
    --accent:#d9a5c1;
    --accent-dark:#b8799b;
    --discord:#5865f2;
    --discord-hover:#4752c4;
    --sonolus:#353a43;
    --sonolus-hover:#464d59;
    --success:#55bd88;
    --danger:#e06d75;
    --display:'Space Grotesk',sans-serif;
    --body:'DM Sans',sans-serif;
    font-family:var(--body);
    color:var(--ink);
    background:var(--bg);
    font-synthesis:none;
    text-rendering:optimizeLegibility;
}
*{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:90px}
body{margin:0;min-height:100vh;background:var(--bg)}
button,input,textarea,select{font:inherit}
button,a{-webkit-tap-highlight-color:transparent}
a{color:inherit;text-decoration:none}
button{color:inherit}
.shell{width:min(1120px,calc(100% - 44px));margin:0 auto}
.topbar{
    position:sticky;
    top:0;
    z-index:1000;
    height:72px;
    padding:0 24px;
    background:#17191f;
    border-bottom:1px solid #303541;
}
.topbar-inner{
    width:100%;
    max-width:1120px;
    height:100%;
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:20px;
    margin:auto;
}
.brand{
    display:flex;
    align-items:center;
    gap:11px;
    min-width:0;
    font-family:var(--display);
    font-size:17px;
    font-weight:700;
    white-space:nowrap;
}
.brand-icon{
    width:39px;
    height:39px;
    flex:0 0 39px;
    object-fit:contain;
    border-radius:8px;
    background:#ffffff12;
}
.nav{display:flex;align-items:center;gap:5px}
.nav-link{
    display:inline-flex;
    align-items:center;
    justify-content:center;
    min-height:38px;
    padding:0 13px;
    border-radius:6px;
    color:#b6bbc6;
    font-size:12px;
    font-weight:700;
    transition:background .16s,color .16s;
}
.nav-link:hover,.nav-link.active{background:#ffffff0d;color:white}
.nav-link.discord{background:var(--discord);color:white}
.nav-link.discord:hover{background:var(--discord-hover)}
.nav-link.sonolus{background:var(--sonolus);color:white}
.nav-link.sonolus:hover{background:var(--sonolus-hover)}
main{min-height:65vh}
.hero{
    position:relative;
    margin:22px 0 0;
    overflow:hidden;
    border:1px solid #303541;
    border-radius:12px;
    background:#191c23;
}
.hero-banner{
    width:100%;
    aspect-ratio:16/5;
    max-height:310px;
    overflow:hidden;
    background:#20242d;
}
.hero-banner img{display:block;width:100%;height:100%;object-fit:cover}
.hero-content{
    position:relative;
    display:flex;
    align-items:center;
    gap:17px;
    padding:20px 24px;
    background:linear-gradient(180deg,#191c23 0%,#171a20 100%);
}
.hero-icon{
    width:58px;
    height:58px;
    flex:0 0 58px;
    object-fit:contain;
    border:1px solid #ffffff20;
    border-radius:10px;
    background:#ffffff0b;
}
.hero-title{
    margin:0;
    font-family:var(--display);
    font-size:clamp(20px,3vw,27px);
    font-weight:700;
    letter-spacing:-.7px;
}
.hero-tagline{margin:5px 0 0;color:var(--muted);font-size:13px}
.page{padding:27px 0 65px}
.page-heading{
    display:flex;
    align-items:flex-end;
    justify-content:space-between;
    gap:16px;
    margin-bottom:22px;
}
.page-heading h1{
    margin:0;
    font-family:var(--display);
    font-size:27px;
    font-weight:700;
    letter-spacing:-.7px;
}
.page-heading p{margin:6px 0 0;color:var(--muted);font-size:13px}
.muted{color:var(--muted)}
.tabs{
    display:flex;
    gap:5px;
    margin:0 0 22px;
    padding:5px;
    border:1px solid var(--line);
    border-radius:8px;
    background:var(--surface);
}
.tab{
    flex:1;
    min-height:39px;
    border:0;
    border-radius:5px;
    background:transparent;
    color:var(--muted);
    font-size:12px;
    font-weight:700;
    cursor:pointer;
}
.tab:hover{background:#ffffff08;color:white}
.tab.active{background:var(--surface3);color:white}
.panel{
    padding:21px;
    border:1px solid var(--line);
    border-radius:9px;
    background:var(--surface);
}
.panel+.panel{margin-top:15px}
.panel-heading{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:14px;
    margin-bottom:17px;
}
.panel-heading h2{
    margin:0;
    font-family:var(--display);
    font-size:17px;
    font-weight:700;
}
.panel-heading p{margin:5px 0 0;color:var(--muted);font-size:12px}
.filters{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:17px}
.filter{
    min-height:33px;
    padding:0 12px;
    border:1px solid var(--line);
    border-radius:5px;
    background:transparent;
    color:var(--muted);
    font-size:11px;
    font-weight:700;
    cursor:pointer;
}
.filter:hover{border-color:#666d7c;color:white}
.filter.active{border-color:var(--accent-dark);background:#b8799b20;color:#edc4d9}
.post-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
.post-card{
    display:flex;
    flex-direction:column;
    min-width:0;
    min-height:190px;
    padding:19px;
    border:1px solid var(--line);
    border-radius:7px;
    background:var(--surface2);
    transition:border-color .16s,background .16s;
}
.post-card:hover{border-color:#626a7a;background:#252a34}
.post-meta{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:13px}
.category-label{
    color:var(--accent);
    font-size:10px;
    font-weight:800;
    letter-spacing:.8px;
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
    color:#aeb4c0;
    font-size:13px;
    line-height:1.65;
    white-space:pre-wrap;
    overflow-wrap:anywhere;
}
.post-image{
    width:100%;
    max-height:210px;
    margin:0 0 14px;
    border-radius:6px;
    object-fit:cover;
    background:#111318;
}
.post-footer{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:10px;
    margin-top:auto;
    padding-top:16px;
}
.post-author{color:var(--muted);font-size:11px;font-weight:600}
.post-open{color:var(--accent);font-size:11px;font-weight:800}
.post-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}
.empty-state{
    grid-column:1/-1;
    padding:38px 20px;
    border:1px dashed var(--line);
    border-radius:7px;
    color:var(--muted);
    text-align:center;
    font-size:13px;
}
.empty-state strong{display:block;margin-bottom:6px;color:var(--ink);font-family:var(--display);font-size:15px}
.button{
    min-height:36px;
    display:inline-flex;
    align-items:center;
    justify-content:center;
    gap:7px;
    padding:0 13px;
    border:1px solid var(--line);
    border-radius:5px;
    background:var(--surface3);
    color:white;
    font-size:11px;
    font-weight:700;
    cursor:pointer;
}
.button:hover{background:#3a414e}
.button:disabled{opacity:.5;cursor:wait}
.button.primary{border-color:var(--accent-dark);background:var(--accent-dark);color:#171318}
.button.primary:hover{background:#d49ab8}
.button.danger{border-color:#7b3e46;background:#512b32;color:#ffc1c4}
.button.danger:hover{background:#69353e}
.button.discord{border:0;background:var(--discord);color:white}
.button.discord:hover{background:var(--discord-hover)}
.button.sonolus{border:0;background:var(--sonolus);color:white}
.button.sonolus:hover{background:var(--sonolus-hover)}
.button.small{min-height:29px;padding:0 9px;font-size:10px}
.join-section{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:20px;
    margin-top:24px;
    padding:20px;
    border:1px solid var(--line);
    border-radius:8px;
    background:var(--surface);
}
.join-section h2{margin:0;font-family:var(--display);font-size:16px}
.join-section p{margin:5px 0 0;color:var(--muted);font-size:12px}
.join-actions{display:flex;gap:8px;flex-wrap:wrap}
.table-wrap{width:100%;overflow-x:auto}
.data-table{width:100%;border-collapse:collapse;white-space:nowrap}
.data-table th{
    padding:11px 12px;
    border-bottom:1px solid var(--line);
    color:var(--muted);
    text-align:left;
    font-size:10px;
    font-weight:800;
    letter-spacing:.5px;
    text-transform:uppercase;
}
.data-table td{
    padding:13px 12px;
    border-bottom:1px solid #30354199;
    font-size:12px;
}
.data-table tbody tr:last-child td{border-bottom:0}
.data-table tbody tr:hover{background:#ffffff05}
.rank-number{color:var(--accent);font-family:var(--display);font-weight:700}
.player-name{font-weight:700}
.player-handle{margin-left:5px;color:var(--muted);font-size:10px}
.stat{font-variant-numeric:tabular-nums}
.rank-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rank-controls input,.rank-controls select{
    min-height:35px;
    padding:0 10px;
    border:1px solid var(--line);
    border-radius:5px;
    background:var(--surface2);
    color:var(--ink);
    font-size:11px;
}
.pagination{display:flex;align-items:center;justify-content:center;gap:12px;margin-top:17px}
.pagination span{color:var(--muted);font-size:11px}
.settings-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.field{min-width:0}
.field.full{grid-column:1/-1}
.field label{display:block;margin-bottom:7px;color:#c7cbd4;font-size:11px;font-weight:700}
.field input,.field textarea,.field select{
    width:100%;
    min-height:39px;
    padding:10px 11px;
    border:1px solid var(--line);
    border-radius:5px;
    outline:none;
    background:var(--surface2);
    color:var(--ink);
    font-size:12px;
}
.field textarea{min-height:95px;resize:vertical}
.field input:focus,.field textarea:focus,.field select:focus{border-color:var(--accent-dark)}
.field-help{margin:6px 0 0;color:var(--muted);font-size:10px;line-height:1.5}
.form-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:16px}
.status{min-height:17px;color:var(--muted);font-size:11px}
.status.success{color:var(--success)}
.status.error{color:var(--danger)}
.admin-box{border-color:#75546a}
.admin-status{display:flex;align-items:center;gap:8px;color:var(--success);font-size:11px;font-weight:700}
.dot{width:7px;height:7px;border-radius:50%;background:var(--success)}
.admin-post-form{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.admin-post-form .field.full{grid-column:1/-1}
.image-preview{display:none;width:100%;max-height:180px;margin-top:9px;border-radius:5px;object-fit:cover}
.dialog{
    width:min(720px,calc(100% - 24px));
    max-height:85vh;
    padding:0;
    overflow:hidden;
    border:1px solid var(--line);
    border-radius:9px;
    background:var(--surface);
    color:var(--ink);
    box-shadow:0 25px 90px #0009;
}
.dialog::backdrop{background:#08090dcc;backdrop-filter:blur(3px)}
.dialog-inner{display:flex;flex-direction:column;max-height:85vh}
.dialog-top{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:12px;
    padding:14px 19px;
    border-bottom:1px solid var(--line);
    background:var(--surface2);
}
.dialog-category{color:var(--accent);font-size:10px;font-weight:800;letter-spacing:.8px;text-transform:uppercase}
.dialog-close{
    width:32px;
    height:32px;
    border:0;
    border-radius:5px;
    background:#ffffff0c;
    color:white;
    font-size:21px;
    cursor:pointer;
}
.dialog-content{padding:23px;overflow-y:auto}
.dialog-title{margin:0 0 10px;font-family:var(--display);font-size:25px;line-height:1.3;overflow-wrap:anywhere}
.dialog-meta{display:flex;flex-wrap:wrap;gap:8px 14px;margin-bottom:18px;color:var(--muted);font-size:11px}
.dialog-description{margin:0;color:#c4c8d1;font-size:14px;line-height:1.85;white-space:pre-wrap;overflow-wrap:anywhere}
.dialog-image{display:none;width:100%;max-height:400px;margin:0 0 18px;border-radius:6px;object-fit:contain;background:#111318}
.site-footer{padding:20px 0 30px;border-top:1px solid var(--line);color:#777f8e;text-align:center;font-size:10px}
.hidden{display:none!important}
@media(max-width:760px){
    .shell{width:calc(100% - 32px)}
    .post-list{grid-template-columns:1fr}
    .join-section{align-items:flex-start;flex-direction:column}
    .settings-grid{grid-template-columns:1fr}
    .field.full{grid-column:auto}
}
@media(max-width:540px){
    .shell{width:calc(100% - 24px)}
    .topbar{height:64px;padding:0 12px}
    .brand{gap:7px;font-size:13px}
    .brand-icon{width:32px;height:32px;flex-basis:32px}
    .nav{gap:2px}
    .nav-link{min-height:33px;padding:0 8px;font-size:10px}
    .nav-link.sonolus,.nav-link.discord{font-size:0}
    .nav-link.sonolus:after{content:'Sonolus';font-size:10px}
    .nav-link.discord:after{content:'Discord';font-size:10px}
    .hero{margin-top:12px}
    .hero-banner{aspect-ratio:16/7}
    .hero-content{gap:11px;padding:14px}
    .hero-icon{width:43px;height:43px;flex-basis:43px}
    .hero-tagline{font-size:11px}
    .page{padding-top:22px}
    .page-heading h1{font-size:23px}
    .panel{padding:15px}
    .admin-post-form{grid-template-columns:1fr}
    .admin-post-form .field.full{grid-column:auto}
    .dialog-content{padding:18px}
    .dialog-title{font-size:21px}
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
        <a class="brand" href="/" aria-label="XX! Championship home">
            <img class="brand-icon" src="${escapeHtml(iconUrl)}" alt="" onerror="this.style.display='none'">
            <span>XX! Championship</span>
        </a>
        <nav class="nav" aria-label="Main navigation">
            <a class="nav-link active" href="#home" data-page="home">Home</a>
            <a class="nav-link" href="#ranked" data-page="ranked">Ranked Match</a>
            <a class="nav-link" href="#settings" data-page="settings">Settings</a>
            <a class="nav-link sonolus" href="${escapeHtml(sonolusUrl)}" target="_blank" rel="noopener">Sonolus ↗</a>
            <a class="nav-link discord" href="${escapeHtml(config.discordUrl)}" id="discordNav" target="_blank" rel="noopener">Discord ↗</a>
        </nav>
    </div>
</header>

<main class="shell">
    <section class="hero">
        <div class="hero-banner">
            <img src="${escapeHtml(bannerUrl)}" alt="XX! Championship banner" onerror="this.parentElement.style.display='none'">
        </div>
        <div class="hero-content">
            <img class="hero-icon" src="${escapeHtml(iconUrl)}" alt="" onerror="this.style.display='none'">
            <div>
                <h1 class="hero-title">XX! Championship</h1>
                <p class="hero-tagline" id="heroTagline">${escapeHtml(config.tagline)}</p>
            </div>
        </div>
    </section>

    <section class="page" id="homePage">
        <div class="page-heading">
            <div>
                <h1>Latest updates</h1>
                <p id="postTotal">Community announcements, posts and results.</p>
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
            <div class="empty-state"><strong>Loading updates</strong>Fetching community posts.</div>
        </div>
        <section class="join-section">
            <div>
                <h2>XX! Community</h2>
                <p>Join the community and play through Sonolus.</p>
            </div>
            <div class="join-actions">
                <a class="button discord" id="discordButton" href="${escapeHtml(config.discordUrl)}" target="_blank" rel="noopener">Join Discord ↗</a>
                <a class="button sonolus" href="${escapeHtml(sonolusUrl)}" target="_blank" rel="noopener">Open in Sonolus ↗</a>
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
        <div class="tabs" id="rankTabs">
            <button class="tab active" type="button" data-rank-tab="leaderboard">Leaderboard</button>
            <button class="tab" type="button" data-rank-tab="performances">Top performances</button>
        </div>
        <section class="panel">
            <div class="panel-heading">
                <div>
                    <h2 id="rankPanelTitle">Leaderboard</h2>
                    <p id="rankPanelSubtitle">Season standings.</p>
                </div>
                <button class="button" id="rankRefresh" type="button">↻ Refresh</button>
            </div>
            <div class="rank-controls">
                <input id="rankSeason" type="text" placeholder="Season ID, e.g. 2027-WINTER" aria-label="Season ID">
                <input id="rankHandle" type="text" inputmode="numeric" placeholder="Player handle" aria-label="Filter by player handle">
                <button class="button" id="rankApply" type="button">Apply</button>
            </div>
            <div id="rankContent" style="margin-top:18px">
                <div class="empty-state"><strong>Loading ranking</strong>Fetching ranked data.</div>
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
                <p>Personal preferences and administrator access.</p>
            </div>
        </div>
        <section class="panel">
            <div class="panel-heading">
                <div>
                    <h2>Player settings</h2>
                    <p>Save your Sonolus handle for ranking lookups.</p>
                </div>
            </div>
            <div class="field">
                <label for="savedHandle">Your player handle</label>
                <input id="savedHandle" type="text" inputmode="numeric" maxlength="24" placeholder="Enter your numeric handle">
                <p class="field-help">This handle is saved in this browser. It is used to filter ranked performances.</p>
            </div>
            <div class="form-actions">
                <button class="button primary" id="saveHandle" type="button">Save handle</button>
                <span class="status" id="handleStatus" role="status"></span>
            </div>
        </section>

        <section class="panel" id="adminLoginPanel">
            <div class="panel-heading">
                <div>
                    <h2>Administrator access</h2>
                    <p>Sign in to manage posts and public site information.</p>
                </div>
            </div>
            <form id="adminLoginForm">
                <div class="settings-grid">
                    <div class="field">
                        <label for="adminHandle">Administrator handle</label>
                        <input id="adminHandle" type="text" inputmode="numeric" value="163292" required>
                    </div>
                    <div class="field">
                        <label for="adminPassword">Administrator password</label>
                        <input id="adminPassword" type="password" autocomplete="current-password" required>
                    </div>
                </div>
                <div class="form-actions">
                    <button class="button primary" id="adminLoginButton" type="submit">Log in</button>
                    <span class="status" id="adminLoginStatus" role="status"></span>
                </div>
            </form>
        </section>

        <section class="panel admin-box hidden" id="adminPanel">
            <div class="panel-heading">
                <div>
                    <h2>Administrator panel</h2>
                    <p>Website management tools.</p>
                </div>
                <span class="admin-status"><span class="dot"></span> Signed in as 163292</span>
            </div>
            <div class="form-actions">
                <button class="button" id="adminLogout" type="button">Log out</button>
                <span class="status" id="adminStatus" role="status"></span>
            </div>
            <div style="height:1px;background:var(--line);margin:19px 0"></div>
            <h3 style="margin:0 0 15px;font-family:var(--display);font-size:15px">Public site information</h3>
            <form id="siteSettingsForm">
                <div class="settings-grid">
                    <div class="field">
                        <label for="siteTitle">Site title</label>
                        <input id="siteTitle" maxlength="60" required>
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
                    <button class="button primary" type="submit" id="siteSettingsSave">Save site information</button>
                    <span class="status" id="siteSettingsStatus" role="status"></span>
                </div>
            </form>
        </section>
    </section>
</main>

<footer class="site-footer">
    XX! Championship
</footer>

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
                        <label for="postEditorImage">Website image</label>
                        <input id="postEditorImage" type="file" accept="image/png,image/jpeg,image/webp">
                        <p class="field-help">PNG, JPEG or WebP. This image is displayed on the website only.</p>
                        <img class="image-preview" id="postEditorPreview" alt="Image preview">
                    </div>
                </div>
                <div class="form-actions">
                    <button class="button primary" id="postEditorSave" type="submit">Publish post</button>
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

    var CONFIG = {
        discordUrl: ${JSON.stringify(config.discordUrl)},
        title: ${JSON.stringify(config.title)},
        description: ${JSON.stringify(config.description)},
        tagline: ${JSON.stringify(config.tagline)}
    };

    var state = {
        posts: [],
        filter: 'all',
        page: 'home',
        rankTab: 'leaderboard',
        rankPage: 1,
        rankPageCount: 1,
        rankData: null,
        adminToken: '',
        admin: false,
        savedHandle: ''
    };

    var LABELS = {
        announcements: 'Announcement',
        posts: 'Post',
        results: 'Result'
    };

    var $ = function(id){return document.getElementById(id)};

    function make(tag,className,text){
        var node=document.createElement(tag);
        if(className)node.className=className;
        if(text!==undefined&&text!==null)node.textContent=String(text);
        return node;
    }

    function status(node,text,type){
        node.textContent=text||'';
        node.className='status'+(type?' '+type:'');
    }

    function dateText(value){
        var date=new Date(Number(value));
        if(isNaN(date.getTime()))return '';
        return date.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'});
    }

    function numberText(value,digits){
        var number=Number(value);
        return Number.isFinite(number)?number.toFixed(digits===undefined?1:digits):'—';
    }

    function getToken(){
        return state.adminToken;
    }

    function api(path,options){
        options=options||{};
        options.headers=options.headers||{};
        options.headers.Accept='application/json';
        if(getToken())options.headers.Authorization='Bearer '+getToken();
        return fetch(path,options).then(function(response){
            return response.json().catch(function(){return {};}).then(function(data){
                if(!response.ok)throw new Error(data.message||('Request failed ('+response.status+')'));
                return data;
            });
        });
    }

    function setPage(page){
        if(!['home','ranked','settings'].includes(page))page='home';
        state.page=page;
        $('homePage').classList.toggle('hidden',page!=='home');
        $('rankedPage').classList.toggle('hidden',page!=='ranked');
        $('settingsPage').classList.toggle('hidden',page!=='settings');
        document.querySelectorAll('[data-page]').forEach(function(link){
            link.classList.toggle('active',link.getAttribute('data-page')===page);
        });
        if(page==='ranked'&&!state.rankData)loadRanking();
        if(page==='settings')checkAdminSession();
    }

    document.querySelectorAll('[data-page]').forEach(function(link){
        link.addEventListener('click',function(event){
            event.preventDefault();
            var page=link.getAttribute('data-page');
            history.replaceState(null,'','#'+page);
            setPage(page);
            window.scrollTo({top:0,behavior:'smooth'});
        });
    });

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
            if(post.pinned)meta.appendChild(make('span','post-date','PINNED'));
            else meta.appendChild(make('span','post-date',dateText(post.time)));
            card.appendChild(meta);

            if(post.image){
                var image=make('img','post-image');
                image.src=post.image;
                image.alt='';
                image.loading='lazy';
                image.onerror=function(){image.remove();};
                card.appendChild(image);
            }

            card.appendChild(make('h2','post-title',post.title||'Untitled'));
            card.appendChild(make('p','post-description',post.description||''));

            var footer=make('div','post-footer');
            footer.appendChild(make('span','post-author',post.author||'XX! Championship'));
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
            image.src=post.image;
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

    $('postFilters').addEventListener('click',function(event){
        var button=event.target.closest('[data-filter]');
        if(!button)return;
        state.filter=button.getAttribute('data-filter')||'all';
        document.querySelectorAll('[data-filter]').forEach(function(item){
            item.classList.toggle('active',item===button);
        });
        renderPosts();
    });

    function loadPosts(){
        api('/api/site').then(function(data){
            state.posts=Array.isArray(data.posts)?data.posts:[];
            if(data.settings){
                CONFIG=data.settings;
                $('heroTagline').textContent=CONFIG.tagline||'';
                $('discordNav').href=CONFIG.discordUrl||'#';
                $('discordButton').href=CONFIG.discordUrl||'#';
                $('siteTitle').value=CONFIG.title||'';
                $('siteTagline').value=CONFIG.tagline||'';
                $('siteDescription').value=CONFIG.description||'';
                $('siteDiscord').value=CONFIG.discordUrl||'';
            }
            renderPosts();
        }).catch(function(){
            $('postList').textContent='';
            var empty=make('div','empty-state');
            empty.appendChild(make('strong','','Could not load updates'));
            empty.appendChild(document.createTextNode('Please refresh the page and try again.'));
            $('postList').appendChild(empty);
            $('postTotal').textContent='';
        });
    }

    function openPostEditor(post){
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
        status($('postEditorStatus'),'');
        $('postEditorDialog').showModal();
    }

    $('createPostOpen').addEventListener('click',function(){openPostEditor(null);});
    $('postEditorClose').addEventListener('click',function(){$('postEditorDialog').close();});
    $('postEditorCancel').addEventListener('click',function(){$('postEditorDialog').close();});

    $('postEditorImage').addEventListener('change',function(){
        var file=this.files&&this.files[0];
        var preview=$('postEditorPreview');
        if(!file){preview.style.display='none';return;}
        if(!['image/png','image/jpeg','image/webp'].includes(file.type)){
            status($('postEditorStatus'),'Choose a PNG, JPEG or WebP image.','error');
            this.value='';
            preview.style.display='none';
            return;
        }
        preview.src=URL.createObjectURL(file);
        preview.style.display='block';
    });

    $('postEditorForm').addEventListener('submit',function(event){
        event.preventDefault();
        if(!state.admin||!getToken())return;
        var id=$('postEditorId').value;
        var payload={
            category:$('postEditorCategory').value,
            title:$('postEditorTitle').value.trim(),
            description:$('postEditorDescription').value.trim()
        };
        var button=$('postEditorSave');
        button.disabled=true;
        status($('postEditorStatus'),id?'Saving changes...':'Publishing post...');
        var path=id?'/api/posts/'+encodeURIComponent(id):'/api/posts';
        var method=id?'PATCH':'POST';

        api(path,{
            method:method,
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify(payload)
        }).then(function(data){
            var saved=data.post||{};
            var postId=saved.id||id;
            var file=$('postEditorImage').files&&$('postEditorImage').files[0];
            if(!file||!postId)return null;
            return fetch('/api/posts/'+encodeURIComponent(postId)+'/image',{
                method:'PUT',
                headers:{
                    Authorization:'Bearer '+getToken(),
                    'Content-Type':file.type
                },
                body:file
            }).then(function(response){
                return response.json().catch(function(){return {};}).then(function(result){
                    if(!response.ok)throw new Error(result.message||'Image upload failed.');
                });
            });
        }).then(function(){
            status($('postEditorStatus'),'Saved.','success');
            return loadPosts();
        }).then(function(){
            setTimeout(function(){$('postEditorDialog').close();},350);
        }).catch(function(error){
            status($('postEditorStatus'),error.message||'Could not save post.','error');
        }).finally(function(){
            button.disabled=false;
        });
    });

    function deletePost(post){
        if(!state.admin)return;
        if(!confirm('Delete "'+(post.title||'this post')+'"? This also deletes its website image.'))return;
        api('/api/posts/'+encodeURIComponent(post.id),{method:'DELETE'})
            .then(loadPosts)
            .catch(function(error){alert(error.message||'Could not delete post.');});
    }

    function setAdmin(enabled){
        state.admin=enabled;
        $('adminPanel').classList.toggle('hidden',!enabled);
        $('adminLoginPanel').classList.toggle('hidden',enabled);
        $('createPostOpen').classList.toggle('hidden',!enabled);
        renderPosts();
    }

    function checkAdminSession(){
        if(!getToken()){
            setAdmin(false);
            return Promise.resolve(false);
        }
        return api('/api/admin/session').then(function(){
            setAdmin(true);
            return true;
        }).catch(function(){
            state.adminToken='';
            try{localStorage.removeItem('xx_admin_token');}catch(e){}
            setAdmin(false);
            return false;
        });
    }

    $('adminLoginForm').addEventListener('submit',function(event){
        event.preventDefault();
        var button=$('adminLoginButton');
        button.disabled=true;
        status($('adminLoginStatus'),'Signing in...');
        api('/api/admin/login',{
            method:'POST',
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify({
                handle:$('adminHandle').value.trim(),
                password:$('adminPassword').value
            })
        }).then(function(data){
            if(!data.token)throw new Error('The server did not return a session.');
            state.adminToken=data.token;
            try{localStorage.setItem('xx_admin_token',data.token);}catch(e){}
            $('adminPassword').value='';
            setAdmin(true);
            status($('adminLoginStatus'),'Signed in.','success');
        }).catch(function(error){
            status($('adminLoginStatus'),error.message||'Login failed.','error');
        }).finally(function(){button.disabled=false;});
    });

    $('adminLogout').addEventListener('click',function(){
        state.adminToken='';
        try{localStorage.removeItem('xx_admin_token');}catch(e){}
        setAdmin(false);
        status($('adminLoginStatus'),'Logged out.');
        status($('adminStatus'),'');
    });

    $('siteSettingsForm').addEventListener('submit',function(event){
        event.preventDefault();
        if(!state.admin)return;
        var button=$('siteSettingsSave');
        button.disabled=true;
        status($('siteSettingsStatus'),'Saving...');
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
            CONFIG=data.settings||payload;
            $('heroTagline').textContent=CONFIG.tagline||'';
            $('discordNav').href=CONFIG.discordUrl;
            $('discordButton').href=CONFIG.discordUrl;
            status($('siteSettingsStatus'),'Saved.','success');
        }).catch(function(error){
            status($('siteSettingsStatus'),error.message||'Could not save settings.','error');
        }).finally(function(){button.disabled=false;});
    });

    function saveHandle(){
        var handle=$('savedHandle').value.trim();
        if(handle&&!/^\d+$/.test(handle)){
            status($('handleStatus'),'Enter a numeric handle.','error');
            return;
        }
        state.savedHandle=handle;
        try{
            if(handle)localStorage.setItem('xx_player_handle',handle);
            else localStorage.removeItem('xx_player_handle');
        }catch(e){}
        status($('handleStatus'),handle?'Handle saved.':'Handle cleared.','success');
        $('rankHandle').value=handle;
    }

    $('saveHandle').addEventListener('click',saveHandle);

    function rankQuery(){
        var params=new URLSearchParams();
        var season=$('rankSeason').value.trim();
        var handle=$('rankHandle').value.trim();
        if(season)params.set('season',season);
        if(handle)params.set('handle',handle);
        params.set('page',String(state.rankPage));
        return params.toString();
    }

    function setRankTab(tab){
        state.rankTab=tab;
        document.querySelectorAll('[data-rank-tab]').forEach(function(button){
            button.classList.toggle('active',button.getAttribute('data-rank-tab')===tab);
        });
        $('rankPanelTitle').textContent=tab==='leaderboard'?'Leaderboard':'Top performances';
        $('rankPanelSubtitle').textContent=tab==='leaderboard'?'Season standings.':'Highest ranked performances.';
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

    function renderLeaderboard(data){
        var players=Array.isArray(data.players)?data.players:[];
        if(!players.length){
            $('rankContent').innerHTML='';
            $('rankContent').appendChild(make('div','empty-state','No ranked players found.'));
            return;
        }
        var wrap=make('div','table-wrap');
        var table=make('table','data-table');
        var head=make('thead');
        var row=make('tr');
        ['Rank','Player','Index','Plays','Wins','Losses'].forEach(function(label){
            row.appendChild(make('th','',label));
        });
        head.appendChild(row);
        table.appendChild(head);
        var body=make('tbody');
        players.forEach(function(player){
            var tr=make('tr');
            tr.appendChild(make('td','rank-number','#'+player.rank));
            var nameCell=make('td');
            nameCell.appendChild(make('span','player-name',player.name||'Unknown'));
            nameCell.appendChild(make('span','player-handle','#'+player.handle));
            tr.appendChild(nameCell);
            tr.appendChild(make('td','stat',numberText(player.index,2)));
            tr.appendChild(make('td','stat',player.plays));
            tr.appendChild(make('td','stat',player.wins));
            tr.appendChild(make('td','stat',player.losses));
            body.appendChild(tr);
        });
        table.appendChild(body);
        wrap.appendChild(table);
        $('rankContent').textContent='';
        $('rankContent').appendChild(wrap);
    }

    function renderPerformances(data){
        var performances=Array.isArray(data.performances)?data.performances:[];
        if(!performances.length){
            $('rankContent').textContent='';
            $('rankContent').appendChild(make('div','empty-state','No performances found.'));
            return;
        }
        var wrap=make('div','table-wrap');
        var table=make('table','data-table');
        var head=make('thead');
        var row=make('tr');
        ['Rank','Player','Chart','Difficulty','Rating','PP','Grade'].forEach(function(label){
            row.appendChild(make('th','',label));
        });
        head.appendChild(row);
        table.appendChild(head);
        var body=make('tbody');
        performances.forEach(function(performance){
            var tr=make('tr');
            tr.appendChild(make('td','rank-number','#'+performance.rank));
            var player=make('td');
            player.appendChild(make('span','player-name',performance.name||'Unknown'));
            player.appendChild(make('span','player-handle','#'+performance.handle));
            tr.appendChild(player);
            tr.appendChild(make('td','',performance.title||'Unknown'));
            tr.appendChild(make('td','',performance.difficulty||''));
            tr.appendChild(make('td','stat',numberText(performance.rating,1)));
            tr.appendChild(make('td','stat',numberText(performance.pp,1)+'pp'));
            tr.appendChild(make('td','',performance.grade||''));
            body.appendChild(tr);
        });
        table.appendChild(body);
        wrap.appendChild(table);
        $('rankContent').textContent='';
        $('rankContent').appendChild(wrap);
    }

    function loadRanking(){
        var endpoint=state.rankTab==='leaderboard'?'/api/ranked':'/api/top-performance';
        var query=rankQuery();
        $('rankContent').textContent='';
        $('rankContent').appendChild(make('div','empty-state','Loading ranked data...'));
        $('rankPagination').classList.add('hidden');
        api(endpoint+'?'+query).then(function(data){
            state.rankData=data;
            state.rankPageCount=Number(data.pageCount)||1;
            if(state.rankTab==='leaderboard')renderLeaderboard(data);
            else renderPerformances(data);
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

    try{
        state.adminToken=localStorage.getItem('xx_admin_token')||'';
        state.savedHandle=localStorage.getItem('xx_player_handle')||'';
    }catch(e){}

    $('savedHandle').value=state.savedHandle;
    $('rankHandle').value=state.savedHandle;

    var initialPage=location.hash.replace('#','');
    if(!['home','ranked','settings'].includes(initialPage))initialPage='home';
    setPage(initialPage);
    loadPosts();
    checkAdminSession();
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