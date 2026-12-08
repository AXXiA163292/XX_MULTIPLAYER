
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

    const read = (
        key: string,
        fallback: string,
        maxLength: number,
    ) => String(raw[key] ?? fallback).trim().slice(0, maxLength)

    let discordUrl = read(
        'discordUrl',
        DEFAULT_SITE_CONFIG.discordUrl,
        300,
    )

    try {
        const parsed = new URL(discordUrl)

        if (parsed.protocol !== 'https:') {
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

    const imageUrl = `${base}/site/icon.png`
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
<title>AXX!A's server</title>
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#a34e79">
<meta property="og:type" content="website">
<meta property="og:site_name" content="AXX!A&#39;s server">
<meta property="og:title" content="AXX!A&#39;s server">
<meta property="og:url" content="${escapeHtml(base)}/">
<meta property="og:image" content="${escapeHtml(imageUrl)}">
<meta property="og:image:secure_url" content="${escapeHtml(imageUrl)}">
<meta property="og:image:alt" content="XX! Championship server icon">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${escapeHtml(imageUrl)}">
${favicon}

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700;800&family=Red+Hat+Display:wght@400;500;600;700;800&display=swap" rel="stylesheet">

<style>
:root{
    color-scheme:light;
    --paper:#fffafb;
    --surface:#fff;
    --pink:#a34e79;
    --pink-dark:#783553;
    --pink-light:#e9c6d6;
    --pink-pale:#f6e8ee;
    --discord:#d9d7f7;
    --discord-hover:#c9c6ee;
    --discord-text:#45416e;
    --sonolus:#dedfe3;
    --sonolus-hover:#cfd1d7;
    --sonolus-text:#45464b;
    --ink:#382532;
    --muted:#896f7d;
    --line:#ead9e1;
    --display:'Montserrat',sans-serif;
    --body:'Red Hat Display',sans-serif;
    font-family:var(--body);
    background:var(--paper);
    color:var(--ink);
    font-synthesis:none;
    text-rendering:optimizeLegibility;
}

*{box-sizing:border-box}

html{
    scroll-behavior:smooth;
    scroll-padding-top:95px;
}

body{
    margin:0;
    min-height:100vh;
    background:linear-gradient(180deg,#fffafb 0%,#fff7fa 55%,#fcf3f7 100%);
}

a{
    color:inherit;
    text-decoration:none;
}

button,input,textarea{font:inherit}
button,a{-webkit-tap-highlight-color:transparent}

.shell{
    width:min(1080px,calc(100% - 48px));
    margin:0 auto;
}

/* Header */

.topbar{
    position:sticky;
    top:0;
    z-index:1000;
    width:100%;
    height:76px;
    padding:0 24px;
    background:var(--pink);
    color:white;
    box-shadow:0 3px 14px #78355322;
}

.topbar-inner{
    width:100%;
    max-width:1080px;
    height:100%;
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:20px;
    margin:0 auto;
}

.brand{
    display:inline-flex;
    align-items:center;
    gap:12px;
    min-width:0;
    font-family:var(--display);
    font-size:18px;
    font-weight:800;
    letter-spacing:-.6px;
    white-space:nowrap;
    color:white;
}

.brand-icon{
    width:40px;
    height:40px;
    flex:0 0 40px;
    object-fit:contain;
    border-radius:8px;
    background:#ffffff20;
}

.nav{
    display:flex;
    align-items:center;
    gap:9px;
}

.nav-link{
    display:inline-flex;
    align-items:center;
    justify-content:center;
    min-height:39px;
    padding:0 14px;
    border-radius:6px;
    color:white;
    font-size:13px;
    font-weight:700;
    transition:background .18s ease,color .18s ease;
}

.nav-link:hover{background:#ffffff20}

.nav-link.discord{
    background:var(--discord);
    color:var(--discord-text);
}

.nav-link.discord:hover{background:var(--discord-hover)}

.nav-link.sonolus{
    background:var(--sonolus);
    color:var(--sonolus-text);
}

.nav-link.sonolus:hover{background:var(--sonolus-hover)}

/* Main content */

.updates{
    padding:24px 0 65px;
}

.banner-wrap{
    position:relative;
    width:100%;
    margin-bottom:30px;
    overflow:hidden;
    border-radius:12px;
    background:var(--pink-pale);
    box-shadow:0 5px 20px #7835530b;
}

.server-banner{
    width:100%;
    aspect-ratio:16/5;
    overflow:hidden;
    background:var(--pink-pale);
}

.server-banner img{
    display:block;
    width:100%;
    height:100%;
    object-fit:cover;
    border-radius:12px;
}

.section-head{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:18px;
    margin-bottom:22px;
}

.section-head h1{
    margin:0;
    color:var(--pink-dark);
    font-family:var(--display);
    font-size:clamp(25px,4vw,34px);
    font-weight:800;
    letter-spacing:-1.1px;
}

.post-total{
    color:var(--muted);
    font-size:13px;
    font-weight:700;
}

/* Filters */

.filters{
    display:flex;
    gap:8px;
    flex-wrap:wrap;
    margin:0 0 22px;
}

.filter{
    min-height:35px;
    padding:0 14px;
    border:1px solid var(--line);
    border-radius:5px;
    background:transparent;
    color:var(--muted);
    font-size:12px;
    font-weight:700;
    cursor:pointer;
    transition:all .18s ease;
}

.filter:hover{
    border-color:var(--pink-light);
    color:var(--pink-dark);
}

.filter[aria-pressed="true"]{
    border-color:var(--pink);
    background:var(--pink);
    color:white;
}

/* Posts */

.post-list{
    display:grid;
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:15px;
}

.post-card{
    width:100%;
    min-width:0;
    min-height:190px;
    display:flex;
    flex-direction:column;
    padding:21px 22px 18px;
    border:1px solid var(--pink-light);
    border-radius:7px;
    background:var(--pink-pale);
    color:var(--ink);
    text-align:left;
    cursor:pointer;
    transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease;
}

.post-card:hover{
    transform:translateY(-2px);
    border-color:var(--pink);
    box-shadow:0 8px 22px #8e456010;
    background:#f3dfe9;
}

.post-card:focus-visible{
    outline:3px solid var(--pink-light);
    outline-offset:3px;
}

.post-meta{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:12px;
    margin-bottom:15px;
}

.category-label{
    display:inline-flex;
    align-items:center;
    gap:7px;
    color:var(--pink);
    font-family:var(--display);
    font-size:10px;
    font-weight:800;
    letter-spacing:1px;
    text-transform:uppercase;
}

.category-label:before{
    content:'';
    width:7px;
    height:7px;
    border-radius:50%;
    background:var(--pink);
}

.post-date{
    color:#a18b96;
    font-size:11px;
    font-weight:600;
    white-space:nowrap;
}

.post-title{
    margin:0 0 9px;
    color:var(--pink-dark);
    font-family:var(--display);
    font-size:18px;
    font-weight:800;
    line-height:1.4;
    letter-spacing:-.35px;
    overflow-wrap:anywhere;
}

.post-description{
    display:-webkit-box;
    -webkit-box-orient:vertical;
    -webkit-line-clamp:3;
    overflow:hidden;
    margin:0;
    color:#755f6b;
    font-size:14px;
    line-height:1.65;
    white-space:pre-wrap;
    overflow-wrap:anywhere;
}

.post-footer{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:12px;
    margin-top:auto;
    padding-top:18px;
    color:#a18b96;
    font-size:12px;
}

.post-author{
    color:#806675;
    font-weight:700;
}

.post-open{
    color:var(--pink);
    font-size:12px;
    font-weight:800;
}

.empty-state{
    grid-column:1/-1;
    padding:45px 24px;
    border:1px dashed var(--pink-light);
    border-radius:7px;
    background:#fffdfd;
    color:var(--muted);
    text-align:center;
}

.empty-state strong{
    display:block;
    margin-bottom:7px;
    color:var(--pink-dark);
    font-family:var(--display);
    font-size:15px;
    font-weight:800;
}

/* Full post dialog */

.post-dialog{
    width:min(720px,calc(100% - 28px));
    max-width:720px;
    max-height:min(85vh,850px);
    padding:0;
    overflow:hidden;
    border:1px solid var(--pink-light);
    border-radius:9px;
    background:var(--paper);
    color:var(--ink);
    box-shadow:0 25px 90px #3a172b35;
}

.post-dialog::backdrop{
    background:#24131dcc;
    backdrop-filter:blur(3px);
}

.dialog-inner{
    display:flex;
    flex-direction:column;
    max-height:min(85vh,850px);
}

.dialog-top{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:15px;
    padding:17px 22px;
    border-bottom:1px solid var(--line);
    background:var(--pink-pale);
}

.dialog-category{
    color:var(--pink-dark);
    font-family:var(--display);
    font-size:10px;
    font-weight:800;
    letter-spacing:1.1px;
    text-transform:uppercase;
}

.dialog-close{
    width:34px;
    height:34px;
    display:grid;
    place-items:center;
    flex:0 0 auto;
    border:0;
    border-radius:5px;
    background:#ffffffb8;
    color:var(--pink-dark);
    font-size:22px;
    line-height:1;
    cursor:pointer;
}

.dialog-close:hover{background:white}

.dialog-content{
    padding:25px 27px 30px;
    overflow-y:auto;
}

.dialog-title{
    margin:0 0 12px;
    color:var(--pink-dark);
    font-family:var(--display);
    font-size:clamp(22px,4vw,31px);
    font-weight:800;
    line-height:1.3;
    letter-spacing:-.8px;
    overflow-wrap:anywhere;
}

.dialog-meta{
    display:flex;
    flex-wrap:wrap;
    gap:8px 16px;
    margin-bottom:23px;
    color:#987f8c;
    font-size:12px;
    font-weight:600;
}

.dialog-divider{
    height:1px;
    margin-bottom:22px;
    background:var(--line);
}

.dialog-description{
    margin:0;
    color:#55414d;
    font-size:15px;
    line-height:1.85;
    white-space:pre-wrap;
    overflow-wrap:anywhere;
}

/* Community links */

.join-section{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:22px;
    margin:0 0 55px;
    padding:23px 26px;
    border:1px solid var(--line);
    border-radius:7px;
    background:var(--pink-pale);
}

.join-copy h2{
    margin:0;
    color:var(--pink-dark);
    font-family:var(--display);
    font-size:19px;
    font-weight:800;
    letter-spacing:-.4px;
}

.join-copy p{
    margin:6px 0 0;
    color:#806675;
    font-size:13px;
    line-height:1.6;
}

.join-actions{
    display:flex;
    flex-wrap:wrap;
    gap:9px;
}

.join-button{
    min-height:40px;
    display:inline-flex;
    align-items:center;
    justify-content:center;
    padding:0 15px;
    border:1px solid transparent;
    border-radius:5px;
    font-size:12px;
    font-weight:800;
    transition:background .18s ease;
}

.join-button.discord{
    background:var(--discord);
    color:var(--discord-text);
}

.join-button.discord:hover{background:var(--discord-hover)}

.join-button.sonolus{
    background:var(--sonolus);
    color:var(--sonolus-text);
}

.join-button.sonolus:hover{background:var(--sonolus-hover)}

/* Site editor */

.editor{padding:0 0 25px}

.editor details{
    border-top:1px solid var(--line);
    padding-top:15px;
}

.editor summary{
    width:max-content;
    max-width:100%;
    color:#987f8c;
    font-size:12px;
    font-weight:700;
    cursor:pointer;
}

.editor-content{
    max-width:620px;
    margin-top:17px;
    padding:21px;
    border:1px solid var(--line);
    border-radius:7px;
    background:white;
}

.editor-content>p{
    margin:0;
    color:var(--muted);
    font-size:13px;
    line-height:1.6;
}

.editor-grid{
    display:grid;
    grid-template-columns:1fr 1fr;
    gap:0 14px;
}

.editor-field{margin-top:14px}
.editor-field.full{grid-column:1/-1}

.editor-field label{
    display:block;
    margin-bottom:6px;
    color:var(--pink-dark);
    font-size:12px;
    font-weight:700;
}

.editor-field input,
.editor-field textarea{
    width:100%;
    padding:10px 11px;
    border:1px solid var(--line);
    border-radius:5px;
    background:#fffafb;
    color:var(--ink);
    font-size:13px;
    outline:none;
}

.editor-field input:focus,
.editor-field textarea:focus{border-color:var(--pink)}

.editor-field textarea{
    min-height:90px;
    resize:vertical;
}

.editor-actions{
    display:flex;
    align-items:center;
    gap:12px;
    margin-top:17px;
}

.editor-submit{
    min-height:38px;
    padding:0 15px;
    border:0;
    border-radius:5px;
    background:var(--pink);
    color:white;
    font-size:12px;
    font-weight:800;
    cursor:pointer;
}

.editor-submit:hover{background:var(--pink-dark)}
.editor-submit:disabled{opacity:.55;cursor:wait}

#saveStatus{
    min-height:18px;
    color:var(--muted);
    font-size:12px;
}

/* Responsive */

@media(max-width:760px){
    .shell{width:min(100% - 34px,620px)}
    .post-list{grid-template-columns:1fr}
    .post-card{min-height:175px}
    .join-section{align-items:flex-start;flex-direction:column}
    .updates{padding-top:18px}
    .banner-wrap{margin-bottom:24px}
}

@media(max-width:520px){
    .shell{width:calc(100% - 28px)}
    .topbar{height:68px;padding:0 14px}
    .brand{gap:9px;font-size:14px}
    .brand-icon{width:35px;height:35px;flex-basis:35px}
    .nav{gap:3px}
    .nav-link{min-height:35px;padding:0 8px;font-size:10px}
    .server-banner{aspect-ratio:16/7}
    .section-head{align-items:flex-start;flex-direction:column;gap:7px}
    .post-card{padding:19px}
    .dialog-content{padding:21px 19px 25px}
    .dialog-top{padding:14px 17px}
    .join-section{padding:20px}
    .join-actions{width:100%}
    .join-button{flex:1}
    .editor-grid{grid-template-columns:1fr}
    .editor-field.full{grid-column:auto}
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
            <img class="brand-icon" src="${escapeHtml(iconUrl)}" alt="XX! server icon" onerror="this.style.display='none'">
            <span>XX! Championship</span>
        </a>

        <nav class="nav" aria-label="Main navigation">
            <a class="nav-link" href="#updates">Updates</a>
            <a class="nav-link sonolus" href="${escapeHtml(sonolusUrl)}" target="_blank" rel="noopener">Sonolus ↗</a>
            <a class="nav-link discord" id="discordNav" href="${escapeHtml(config.discordUrl)}" target="_blank" rel="noopener">Discord ↗</a>
        </nav>
    </div>
</header>

<main class="shell">

    <section class="updates" id="updates" aria-labelledby="updatesTitle">

        <div class="banner-wrap">
            <div class="server-banner">
                <img src="${escapeHtml(bannerUrl)}" alt="XX! Championship server banner" onerror="this.parentElement.parentElement.hidden=true">
            </div>
        </div>

        <div class="section-head">
            <h1 id="updatesTitle">Latest updates</h1>
            <div class="post-total" id="postTotal">Loading posts</div>
        </div>

        <div class="filters" id="postFilters" role="group" aria-label="Filter posts">
            <button class="filter" type="button" data-filter="all" aria-pressed="true">All</button>
            <button class="filter" type="button" data-filter="announcements" aria-pressed="false">Announcements</button>
            <button class="filter" type="button" data-filter="posts" aria-pressed="false">Posts</button>
            <button class="filter" type="button" data-filter="results" aria-pressed="false">Results</button>
        </div>

        <div class="post-list" id="postList" aria-live="polite">
            <div class="empty-state">
                <strong>Loading updates</strong>
                Fetching the latest community posts.
            </div>
        </div>

    </section>

    <section class="join-section" aria-label="Join the community">
        <div class="join-copy">
            <h2>XX! Community</h2>
            <p>Follow the latest news and join the conversation.</p>
        </div>

        <div class="join-actions">
            <a class="join-button discord" id="discordButton" href="${escapeHtml(config.discordUrl)}" target="_blank" rel="noopener">Join Discord ↗</a>
            <a class="join-button sonolus" href="${escapeHtml(sonolusUrl)}" target="_blank" rel="noopener">Open in Sonolus ↗</a>
        </div>
    </section>

</main>

<div class="shell editor">
    <details>
        <summary>Edit public site information</summary>

        <div class="editor-content">
            <p>Use the server admin key to update the title, description and Discord invite shown on this page.</p>

            <form id="siteEditor">
                <div class="editor-grid">

                    <div class="editor-field full">
                        <label for="adminKey">Admin key</label>
                        <input id="adminKey" type="password" autocomplete="current-password" required>
                    </div>

                    <div class="editor-field">
                        <label for="editTitle">Site title</label>
                        <input id="editTitle" maxlength="60" required value="${escapeHtml(config.title)}">
                    </div>

                    <div class="editor-field">
                        <label for="editTagline">Tagline</label>
                        <input id="editTagline" maxlength="100" value="${escapeHtml(config.tagline)}">
                    </div>

                    <div class="editor-field full">
                        <label for="editDescription">Description</label>
                        <textarea id="editDescription" maxlength="500">${escapeHtml(config.description)}</textarea>
                    </div>

                    <div class="editor-field full">
                        <label for="editDiscord">Discord invite URL</label>
                        <input id="editDiscord" type="url" maxlength="300" required value="${escapeHtml(config.discordUrl)}">
                    </div>

                </div>

                <div class="editor-actions">
                    <button class="editor-submit" id="saveButton" type="submit">Save changes</button>
                    <span id="saveStatus" role="status"></span>
                </div>
            </form>
        </div>
    </details>
</div>

<dialog class="post-dialog" id="postDialog" aria-labelledby="dialogTitle">
    <div class="dialog-inner">
        <div class="dialog-top">
            <span class="dialog-category" id="dialogCategory"></span>
            <button class="dialog-close" id="dialogClose" type="button" aria-label="Close">&times;</button>
        </div>
        <div class="dialog-content">
            <h2 class="dialog-title" id="dialogTitle"></h2>
            <div class="dialog-meta" id="dialogMeta"></div>
            <div class="dialog-divider"></div>
            <p class="dialog-description" id="dialogDescription"></p>
        </div>
    </div>
</dialog>

<script>
(function () {
    var LABELS = {
        announcements: 'Announcement',
        posts: 'Post',
        results: 'Result'
    };

    var posts = [];
    var activeFilter = 'all';

    var listEl = document.getElementById('postList');
    var totalEl = document.getElementById('postTotal');
    var filtersEl = document.getElementById('postFilters');
    var dialogEl = document.getElementById('postDialog');

    function formatDate(time) {
        var date = new Date(time);
        if (isNaN(date.getTime())) return '';
        return date.toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    function make(tag, className, text) {
        var node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = text;
        return node;
    }

    function emptyState(title, text) {
        var box = make('div', 'empty-state');
        box.appendChild(make('strong', '', title));
        box.appendChild(document.createTextNode(text));
        return box;
    }

    function openPost(post) {
        document.getElementById('dialogCategory').textContent = LABELS[post.category] || 'Post';
        document.getElementById('dialogTitle').textContent = post.title || 'Untitled';

        var meta = document.getElementById('dialogMeta');
        meta.textContent = '';
        if (post.author) meta.appendChild(make('span', '', post.author));
        var date = formatDate(post.time);
        if (date) meta.appendChild(make('span', '', date));

        document.getElementById('dialogDescription').textContent = post.description || '';

        if (typeof dialogEl.showModal === 'function') {
            dialogEl.showModal();
        } else {
            dialogEl.setAttribute('open', '');
        }
    }

    function render() {
        var visible = posts.filter(function (post) {
            return activeFilter === 'all' || post.category === activeFilter;
        });

        listEl.textContent = '';
        totalEl.textContent = visible.length + (visible.length === 1 ? ' post' : ' posts');

        if (!visible.length) {
            listEl.appendChild(emptyState('Nothing here yet', 'There are no posts in this category.'));
            return;
        }

        visible.forEach(function (post) {
            var card = make('button', 'post-card');
            card.type = 'button';

            var meta = make('div', 'post-meta');
            meta.appendChild(make('span', 'category-label', LABELS[post.category] || 'Post'));
            meta.appendChild(make('span', 'post-date', formatDate(post.time)));
            card.appendChild(meta);

            card.appendChild(make('h3', 'post-title', post.title || 'Untitled'));
            card.appendChild(make('p', 'post-description', post.description || ''));

            var footer = make('div', 'post-footer');
            footer.appendChild(make('span', 'post-author', post.author || ''));
            footer.appendChild(make('span', 'post-open', 'Read more'));
            card.appendChild(footer);

            card.addEventListener('click', function () {
                openPost(post);
            });

            listEl.appendChild(card);
        });
    }

    filtersEl.addEventListener('click', function (event) {
        var button = event.target.closest ? event.target.closest('.filter') : null;
        if (!button) return;

        activeFilter = button.getAttribute('data-filter') || 'all';

        var buttons = filtersEl.querySelectorAll('.filter');
        for (var i = 0; i < buttons.length; i++) {
            buttons[i].setAttribute(
                'aria-pressed',
                buttons[i] === button ? 'true' : 'false'
            );
        }

        render();
    });

    document.getElementById('dialogClose').addEventListener('click', function () {
        dialogEl.close();
    });

    dialogEl.addEventListener('click', function (event) {
        if (event.target === dialogEl) dialogEl.close();
    });

    function load() {
        fetch('/api/site', { headers: { Accept: 'application/json' } })
            .then(function (response) {
                if (!response.ok) throw new Error('Request failed');
                return response.json();
            })
            .then(function (data) {
                posts = Array.isArray(data.posts) ? data.posts : [];
                render();
            })
            .catch(function () {
                listEl.textContent = '';
                totalEl.textContent = '';
                listEl.appendChild(emptyState('Could not load updates', 'Please try again in a moment.'));
            });
    }

    var form = document.getElementById('siteEditor');
    var statusEl = document.getElementById('saveStatus');
    var saveButton = document.getElementById('saveButton');

    form.addEventListener('submit', function (event) {
        event.preventDefault();

        var key = document.getElementById('adminKey').value;
        var payload = {
            title: document.getElementById('editTitle').value,
            tagline: document.getElementById('editTagline').value,
            description: document.getElementById('editDescription').value,
            discordUrl: document.getElementById('editDiscord').value
        };

        saveButton.disabled = true;
        statusEl.textContent = 'Saving...';

        fetch('/api/site', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: 'Bearer ' + key
            },
            body: JSON.stringify(payload)
        })
            .then(function (response) {
                return response.json().catch(function () { return {}; }).then(function (data) {
                    if (!response.ok) {
                        throw new Error(data && data.message ? data.message : 'Could not save changes.');
                    }
                    return data;
                });
            })
            .then(function (data) {
                var saved = data.settings || payload;
                document.getElementById('discordNav').href = saved.discordUrl;
                document.getElementById('discordButton').href = saved.discordUrl;
                statusEl.textContent = 'Saved.';
            })
            .catch(function (error) {
                statusEl.textContent = error.message || 'Could not save changes.';
            })
            .then(function () {
                saveButton.disabled = false;
            });
    });

    load();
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

/**
 * Handles everything the public website and its Discord embed need:
 * the page at "/" and the image at "/site/icon.png" (alias "/site/social-card.png").
 * Returns null when the path is not a site route.
 */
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