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

    const imageUrl = args.hasSocialCard
        ? `${base}/site/social-card.png`
        : `${base}/sonolus/server/banner`

    const iconUrl = args.hasIcon
        ? `${base}/site/icon.png`
        : ''

    const description = config.description.replace(/\s+/g, ' ').trim()

    const sonolusHost = base.replace(/^https?:\/\//, '')
    const sonolusUrl = `https://open.sonolus.com/${sonolusHost}/`

    const imageDimensions = args.hasSocialCard
        ? `
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="675">`
        : ''

    const favicon = iconUrl
        ? `<link rel="icon" type="image/png" href="${escapeHtml(iconUrl)}">`
        : ''

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Latest updates | ${escapeHtml(config.title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#a34e79">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${escapeHtml(config.title)}">
<meta property="og:title" content="Latest updates | ${escapeHtml(config.title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${escapeHtml(base)}/">
<meta property="og:image" content="${escapeHtml(imageUrl)}">
<meta property="og:image:secure_url" content="${escapeHtml(imageUrl)}">
<meta name="twitter:card" content="summary_large_image">
${imageDimensions}
${favicon}

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700;800&family=Red+Hat+Display:wght@400;500;600;700;800&display=swap" rel="stylesheet">

<style>
:root{
    color-scheme:light;
    --paper:#fffafb;
    --surface:#ffffff;
    --surface-pink:#f8eaf0;
    --pink:#a34e79;
    --pink-dark:#783553;
    --pink-light:#e9c6d6;
    --pink-pale:#f6e8ee;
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

*{
    box-sizing:border-box;
}

html{
    scroll-behavior:smooth;
}

body{
    margin:0;
    min-height:100vh;
    background:
        linear-gradient(180deg,#fffafb 0%,#fff7fa 55%,#fcf3f7 100%);
}

a{
    color:inherit;
    text-decoration:none;
}

button,input,textarea{
    font:inherit;
}

button,a{
    -webkit-tap-highlight-color:transparent;
}

.shell{
    width:min(1080px,calc(100% - 48px));
    margin:0 auto;
}

/* Header */

.topbar{
    height:76px;
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:20px;
    border-bottom:1px solid var(--line);
}

.brand{
    display:inline-flex;
    align-items:center;
    gap:11px;
    font-family:var(--display);
    font-size:19px;
    font-weight:800;
    letter-spacing:-.7px;
}

.brand-mark{
    width:39px;
    height:39px;
    display:grid;
    place-items:center;
    border-radius:8px;
    background:var(--pink);
    color:white;
    font-size:15px;
    letter-spacing:-1px;
}

.nav{
    display:flex;
    align-items:center;
    gap:12px;
}

.nav-link{
    display:inline-flex;
    align-items:center;
    justify-content:center;
    min-height:39px;
    padding:0 14px;
    border-radius:6px;
    color:var(--pink-dark);
    font-size:13px;
    font-weight:700;
    transition:background .18s ease,color .18s ease;
}

.nav-link:hover{
    background:var(--pink-pale);
}

.nav-link.primary{
    background:var(--pink);
    color:white;
}

.nav-link.primary:hover{
    background:var(--pink-dark);
}

/* Latest updates */

.updates{
    padding:43px 0 75px;
}

.heading-banner{
    position:relative;
    overflow:hidden;
    min-height:112px;
    display:flex;
    align-items:center;
    padding:24px 35px;
    background:var(--pink);
    color:white;
}

.heading-banner:after{
    content:'XX!';
    position:absolute;
    right:24px;
    top:50%;
    transform:translateY(-50%);
    font-family:var(--display);
    font-size:clamp(70px,13vw,132px);
    font-weight:800;
    letter-spacing:-10px;
    color:#ffffff13;
    pointer-events:none;
}

.heading-banner h1{
    position:relative;
    z-index:1;
    margin:0;
    font-family:var(--display);
    font-size:clamp(30px,5vw,51px);
    font-weight:800;
    line-height:1.12;
    letter-spacing:-2px;
}

.heading-caption{
    display:flex;
    align-items:center;
    width:max-content;
    max-width:100%;
    margin:0 0 36px;
    background:var(--pink-pale);
    color:var(--pink-dark);
    font-family:var(--display);
    font-size:12px;
    font-weight:800;
    letter-spacing:.7px;
    text-transform:uppercase;
}

.heading-caption span{
    padding:9px 13px;
}

.heading-caption span+span{
    background:var(--pink-light);
    color:var(--pink-dark);
}

.section-head{
    display:flex;
    align-items:end;
    justify-content:space-between;
    gap:18px;
    margin-bottom:22px;
}

.section-label{
    margin:0 0 7px;
    color:var(--pink);
    font-family:var(--display);
    font-size:10px;
    font-weight:800;
    letter-spacing:1.7px;
    text-transform:uppercase;
}

h2{
    margin:0;
    font-family:var(--display);
    font-size:clamp(23px,3.5vw,31px);
    font-weight:800;
    letter-spacing:-1px;
    color:var(--pink-dark);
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

/* Post cards */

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
    border:1px solid var(--line);
    border-radius:7px;
    background:var(--surface);
    color:var(--ink);
    text-align:left;
    cursor:pointer;
    transition:
        transform .18s ease,
        border-color .18s ease,
        box-shadow .18s ease;
}

.post-card:hover{
    transform:translateY(-2px);
    border-color:var(--pink-light);
    box-shadow:0 8px 22px #8e456010;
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

.dialog-close:hover{
    background:white;
}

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

/* Join section */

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
    font-size:19px;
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
    border:1px solid var(--pink);
    border-radius:5px;
    background:var(--pink);
    color:white;
    font-size:12px;
    font-weight:800;
    transition:background .18s ease;
}

.join-button:hover{
    background:var(--pink-dark);
}

.join-button.secondary{
    background:transparent;
    color:var(--pink-dark);
}

.join-button.secondary:hover{
    background:white;
}

/* Footer */

.footer{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:16px;
    padding:22px 0 30px;
    border-top:1px solid var(--line);
    color:#a18b96;
    font-size:12px;
}

.footer-brand{
    color:var(--pink-dark);
    font-family:var(--display);
    font-size:12px;
    font-weight:800;
}

/* Site editor */

.editor{
    padding:0 0 25px;
}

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

.editor-field{
    margin-top:14px;
}

.editor-field.full{
    grid-column:1/-1;
}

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
.editor-field textarea:focus{
    border-color:var(--pink);
}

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

.editor-submit:hover{
    background:var(--pink-dark);
}

.editor-submit:disabled{
    opacity:.55;
    cursor:wait;
}

#saveStatus{
    min-height:18px;
    color:var(--muted);
    font-size:12px;
}

/* Responsive */

@media(max-width:760px){
    .shell{
        width:min(100% - 34px,620px);
    }

    .post-list{
        grid-template-columns:1fr;
    }

    .post-card{
        min-height:175px;
    }

    .join-section{
        align-items:flex-start;
        flex-direction:column;
    }

    .updates{
        padding-top:30px;
    }
}

@media(max-width:520px){
    .shell{
        width:calc(100% - 28px);
    }

    .topbar{
        height:68px;
    }

    .brand{
        font-size:16px;
    }

    .brand-mark{
        width:35px;
        height:35px;
    }

    .nav{
        gap:5px;
    }

    .nav-link{
        min-height:35px;
        padding:0 9px;
        font-size:11px;
    }

    .heading-banner{
        min-height:88px;
        padding:19px 20px;
    }

    .heading-banner h1{
        font-size:30px;
        letter-spacing:-1.3px;
    }

    .heading-caption{
        margin-bottom:28px;
        font-size:10px;
    }

    .heading-caption span{
        padding:8px 10px;
    }

    .section-head{
        align-items:flex-start;
        flex-direction:column;
        gap:7px;
    }

    .post-card{
        padding:19px;
    }

    .dialog-content{
        padding:21px 19px 25px;
    }

    .dialog-top{
        padding:14px 17px;
    }

    .join-section{
        padding:20px;
    }

    .join-actions{
        width:100%;
    }

    .join-button{
        flex:1;
    }

    .footer{
        align-items:flex-start;
        flex-direction:column;
        gap:7px;
    }

    .editor-grid{
        grid-template-columns:1fr;
    }

    .editor-field.full{
        grid-column:auto;
    }
}

@media(prefers-reduced-motion:reduce){
    html{
        scroll-behavior:auto;
    }

    *,
    *:before,
    *:after{
        transition:none!important;
    }
}
</style>
</head>

<body>

<header class="shell topbar">
    <a class="brand" href="/" aria-label="${escapeHtml(config.title)} home">
        <span class="brand-mark">XX!</span>
        <span id="brandTitle">${escapeHtml(config.title)}</span>
    </a>

    <nav class="nav" aria-label="Main navigation">
        <a class="nav-link" href="#updates">Updates</a>
        <a class="nav-link" href="${escapeHtml(sonolusUrl)}" target="_blank" rel="noopener">Sonolus ↗</a>
        <a class="nav-link primary" id="discordNav" href="${escapeHtml(config.discordUrl)}" target="_blank" rel="noopener">Discord ↗</a>
    </nav>
</header>

<main class="shell">

    <section class="updates" id="updates" aria-labelledby="updatesTitle">

        <div class="heading-banner">
            <h1 id="updatesTitle">Latest updates</h1>
        </div>

        <div class="heading-caption">
            <span>XX! COMMUNITY</span>
            <span>UPDATES</span>
        </div>

        <div class="section-head">
            <div>
                <p class="section-label">XX! Championship</p>
                <h2>Community posts</h2>
            </div>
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
            <a class="join-button" id="discordButton" href="${escapeHtml(config.discordUrl)}" target="_blank" rel="noopener">Join Discord ↗</a>
            <a class="join-button secondary" href="${escapeHtml(sonolusUrl)}" target="_blank" rel="noopener">Open in Sonolus ↗</a>
        </div>
    </section>

</main>

<footer class="shell footer">
    <span class="footer-brand" id="footerTitle">${escapeHtml(config.title)}</span>
    <span>XX! Championship · Community updates</span>
</footer>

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
                        <input id="editDiscord" type="url" maxlength="300" value="${escapeHtml(config.discordUrl)}">
                    </div>

                </div>

                <div class="editor-actions">
                    <button class="editor-submit" id="saveButton" type="submit">Save changes</button>
                    <span id="saveStatus" role="status" aria-live="polite"></span>
                </div>
            </form>
        </div>
    </details>
</div>

<dialog class="post-dialog" id="postDialog" aria-labelledby="dialogTitle">
    <div class="dialog-inner">

        <div class="dialog-top">
            <span class="dialog-category" id="dialogCategory">Community post</span>
            <button class="dialog-close" id="dialogClose" type="button" aria-label="Close">×</button>
        </div>

        <div class="dialog-content">
            <h2 class="dialog-title" id="dialogTitle"></h2>

            <div class="dialog-meta">
                <span id="dialogAuthor"></span>
                <time id="dialogDate"></time>
            </div>

            <div class="dialog-divider"></div>

            <p class="dialog-description" id="dialogDescription"></p>
        </div>

    </div>
</dialog>

<script>
const byId=id=>document.getElementById(id);

let allPosts=[];
let activeFilter='all';

const categoryNames={
    announcements:'Announcement',
    posts:'Community post',
    results:'Result'
};

function formatDate(value){
    const time=typeof value==='number'?value:Number(value);

    if(!Number.isFinite(time)||time<=0)return '';

    const date=new Date(time);

    if(Number.isNaN(date.getTime()))return '';

    return new Intl.DateTimeFormat(undefined,{
        day:'numeric',
        month:'long',
        year:'numeric'
    }).format(date);
}

function openPost(post){
    byId('dialogCategory').textContent=categoryNames[post.category]||'Community';
    byId('dialogTitle').textContent=post.title||'Untitled';
    byId('dialogAuthor').textContent=post.author?'By '+post.author:'XX! Community';
    byId('dialogDate').textContent=formatDate(post.time);
    byId('dialogDescription').textContent=post.description||'No content available.';

    byId('postDialog').showModal();
}

function makePostCard(post){
    const article=document.createElement('article');
    article.className='post-card';
    article.tabIndex=0;
    article.setAttribute('role','button');
    article.setAttribute('aria-label','Read '+(post.title||'community post'));

    const meta=document.createElement('div');
    meta.className='post-meta';

    const category=document.createElement('span');
    category.className='category-label';
    category.textContent=categoryNames[post.category]||'Community';

    const date=document.createElement('time');
    date.className='post-date';
    date.textContent=formatDate(post.time);

    if(date.textContent&&typeof post.time==='number'){
        date.dateTime=new Date(post.time).toISOString();
    }

    meta.append(category,date);

    const title=document.createElement('h3');
    title.className='post-title';
    title.textContent=post.title||'Untitled';

    const description=document.createElement('p');
    description.className='post-description';
    description.textContent=post.description||'';

    const footer=document.createElement('div');
    footer.className='post-footer';

    const author=document.createElement('span');
    author.className='post-author';
    author.textContent=post.author?'By '+post.author:'XX! Community';

    const open=document.createElement('span');
    open.className='post-open';
    open.textContent='Read more ↗';

    footer.append(author,open);

    article.append(meta,title,description,footer);

    article.addEventListener('click',()=>openPost(post));

    article.addEventListener('keydown',event=>{
        if(event.key==='Enter'||event.key===' '){
            event.preventDefault();
            openPost(post);
        }
    });

    return article;
}

function renderPosts(){
    const list=byId('postList');

    const visible=activeFilter==='all'
        ?allPosts
        :allPosts.filter(post=>post.category===activeFilter);

    list.replaceChildren();

    byId('postTotal').textContent=
        visible.length+' '+(visible.length===1?'post':'posts');

    if(!visible.length){
        const empty=document.createElement('div');
        empty.className='empty-state';

        const heading=document.createElement('strong');
        heading.textContent=activeFilter==='all'
            ?'Nothing published yet'
            :'No posts in this category';

        const message=document.createElement('span');
        message.textContent=activeFilter==='all'
            ?'New community updates will appear here.'
            :'Try another category to see more updates.';

        empty.append(heading,message);
        list.append(empty);
        return;
    }

    visible.forEach(post=>list.append(makePostCard(post)));
}

byId('postFilters').addEventListener('click',event=>{
    const button=event.target.closest('button[data-filter]');

    if(!button)return;

    activeFilter=button.dataset.filter||'all';

    byId('postFilters')
        .querySelectorAll('button[data-filter]')
        .forEach(item=>{
            item.setAttribute(
                'aria-pressed',
                String(item===button)
            );
        });

    renderPosts();
});

byId('dialogClose').addEventListener('click',()=>{
    byId('postDialog').close();
});

byId('postDialog').addEventListener('click',event=>{
    if(event.target===byId('postDialog')){
        byId('postDialog').close();
    }
});

byId('postDialog').addEventListener('click',event=>{
    if(event.target.classList.contains('dialog-inner')){
        return;
    }
});

async function loadSite(){
    const list=byId('postList');

    try{
        const response=await fetch('/api/site',{cache:'no-store'});

        if(!response.ok){
            throw new Error('Could not load community posts.');
        }

        const data=await response.json();
        const settings=data.settings||{};

        const title=settings.title||${JSON.stringify(DEFAULT_SITE_CONFIG.title)};
        const discordUrl=settings.discordUrl||${JSON.stringify(DEFAULT_SITE_CONFIG.discordUrl)};

        document.title='Latest updates | '+title;

        byId('brandTitle').textContent=title;
        byId('footerTitle').textContent=title;
        byId('discordNav').href=discordUrl;
        byId('discordButton').href=discordUrl;

        allPosts=Array.isArray(data.posts)?data.posts.slice():[];

        renderPosts();

        byId('editTitle').value=title;
        byId('editTagline').value=settings.tagline||'';
        byId('editDescription').value=settings.description||'';
        byId('editDiscord').value=discordUrl;

    }catch(error){
        list.replaceChildren();

        const empty=document.createElement('div');
        empty.className='empty-state';

        const heading=document.createElement('strong');
        heading.textContent='Updates are unavailable';

        const message=document.createElement('span');
        message.textContent='The community feed could not be loaded. Please try again later.';

        empty.append(heading,message);
        list.append(empty);

        byId('postTotal').textContent='';
    }
}

byId('siteEditor').addEventListener('submit',async event=>{
    event.preventDefault();

    const status=byId('saveStatus');
    const button=byId('saveButton');

    status.textContent='Saving…';
    button.disabled=true;

    const key=byId('adminKey').value.trim();

    const settings={
        title:byId('editTitle').value,
        tagline:byId('editTagline').value,
        description:byId('editDescription').value,
        discordUrl:byId('editDiscord').value
    };

    try{
        const response=await fetch('/api/site',{
            method:'POST',
            headers:{
                'Content-Type':'application/json',
                'Authorization':'Bearer '+key
            },
            body:JSON.stringify(settings)
        });

        const result=await response.json().catch(()=>({}));

        if(!response.ok){
            throw new Error(result.message||'Could not save site settings.');
        }

        status.textContent='Saved.';
        await loadSite();

    }catch(error){
        status.textContent=error instanceof Error
            ?error.message
            :'Could not save site settings.';

    }finally{
        button.disabled=false;
    }
});

loadSite();
</script>

</body>
</html>`
}