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
    const iconUrl = args.hasIcon ? `${base}/site/icon.png` : ''
    const description = config.description.replace(/\s+/g, ' ').trim()
    const imageDimensions = args.hasSocialCard
        ? '\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="675">'
        : ''
    const favicon = iconUrl
        ? `<link rel="icon" type="image/png" href="${escapeHtml(iconUrl)}">`
        : ''

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(config.title)} | ${escapeHtml(config.tagline)}</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#f4f3ef">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${escapeHtml(config.title)}">
<meta property="og:title" content="${escapeHtml(config.title)}">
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
:root{color-scheme:light;--paper:#f4f3ef;--surface:#fff;--ink:#22231f;--muted:#777970;--line:#dedfd8;--accent:#d94b40;--accent-soft:#f5e5e1;--green:#657a61;--display:'Montserrat',sans-serif;--body:'Red Hat Display',sans-serif;font-family:var(--body);background:var(--paper);color:var(--ink);font-synthesis:none;text-rendering:optimizeLegibility}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;min-height:100vh;background:var(--paper)}
a{color:inherit;text-decoration:none}
button,input,textarea{font:inherit}
button,a{-webkit-tap-highlight-color:transparent}
.shell{width:min(1120px,calc(100% - 48px));margin:0 auto}
.topbar{height:82px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line)}
.brand{display:inline-flex;align-items:center;gap:12px;font-family:var(--display);font-size:17px;font-weight:800;letter-spacing:-.7px}
.brand-mark{width:37px;height:37px;display:grid;place-items:center;background:var(--ink);color:#fff;border-radius:11px;font-size:15px;letter-spacing:-1px}
.nav{display:flex;align-items:center;gap:29px;font-size:14px;font-weight:600;color:#5e6059}
.nav a{transition:color .18s ease}
.nav a:hover{color:var(--accent)}
.nav .nav-cta{padding:10px 16px;background:var(--ink);color:#fff;border-radius:7px}
.nav .nav-cta:hover{background:var(--accent);color:#fff}
.intro{padding:86px 0 74px;display:grid;grid-template-columns:minmax(0,1.45fr) minmax(230px,.55fr);gap:64px;align-items:end;border-bottom:1px solid var(--line)}
.kicker{display:flex;align-items:center;gap:11px;color:var(--accent);font-family:var(--display);font-size:10px;font-weight:800;letter-spacing:1.9px;text-transform:uppercase}
.kicker:before{content:'';width:25px;height:2px;background:var(--accent)}
h1,h2,h3,.category-label,.post-title{font-family:var(--display)}
h1{max-width:740px;margin:20px 0 18px;font-size:clamp(43px,6.5vw,76px);line-height:1.05;font-weight:700;letter-spacing:-3.8px}
.intro-copy{max-width:650px;margin:0;color:#62655d;font-size:18px;line-height:1.65;white-space:pre-line}
.intro-aside{padding:0 0 5px 25px;border-left:1px solid var(--line)}
.intro-aside-label{margin:0 0 10px;color:var(--muted);font-family:var(--display);font-size:10px;font-weight:800;letter-spacing:1.3px;text-transform:uppercase}
.intro-aside p{margin:0 0 17px;color:#565950;font-size:14px;line-height:1.6}
.text-link{display:inline-flex;align-items:center;gap:8px;color:var(--accent);font-weight:700;font-size:14px}
.text-link:after{content:'↗';font-size:16px;transition:transform .18s ease}
.text-link:hover:after{transform:translate(3px,-3px)}
.updates{padding:59px 0 78px}
.section-head{display:flex;align-items:end;justify-content:space-between;gap:20px;margin-bottom:26px}
.section-kicker{margin:0 0 9px;color:var(--muted);font-family:var(--display);font-size:10px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase}
h2{margin:0;font-size:clamp(27px,4vw,36px);font-weight:700;letter-spacing:-1.3px}
.post-total{color:var(--muted);font-size:13px;font-weight:600}
.filters{display:flex;gap:7px;flex-wrap:wrap;margin:0 0 23px}
.filter{padding:8px 14px;border:1px solid var(--line);border-radius:100px;background:transparent;color:#686b62;font-size:12px;font-weight:700;cursor:pointer;transition:background .18s ease,border-color .18s ease,color .18s ease}
.filter:hover{border-color:#a9aaa2;color:var(--ink)}
.filter[aria-pressed="true"]{border-color:var(--ink);background:var(--ink);color:#fff}
.post-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}
.post-card{position:relative;min-width:0;min-height:218px;padding:23px 24px 21px;background:var(--surface);border:1px solid var(--line);border-radius:9px;display:flex;flex-direction:column;transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease}
.post-card:hover{transform:translateY(-2px);border-color:#c4c5bd;box-shadow:0 9px 24px #29291f0a}
.post-meta{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px}
.category-label{display:inline-flex;align-items:center;gap:7px;color:var(--accent);font-size:10px;font-weight:800;letter-spacing:1.05px;text-transform:uppercase}
.category-label:before{content:'';width:6px;height:6px;background:var(--accent);border-radius:50%}
.post-date{color:#92948b;font-size:12px;font-weight:600;white-space:nowrap}
.post-title{margin:0 0 10px;font-size:19px;line-height:1.35;font-weight:700;letter-spacing:-.45px;overflow-wrap:anywhere}
.post-description{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden;margin:0;color:#6b6e65;font-size:14px;line-height:1.6;overflow-wrap:anywhere;white-space:pre-line}
.post-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto;padding-top:22px;color:#96988f;font-size:12px}
.post-author{font-weight:700;color:#5f625a}
.pinned{padding:4px 8px;border-radius:4px;background:var(--accent-soft);color:#9e3f36;font-family:var(--display);font-size:9px;font-weight:800;letter-spacing:.7px;text-transform:uppercase}
.empty-state{grid-column:1/-1;padding:44px 25px;text-align:center;border:1px dashed #c9cac2;border-radius:9px;color:var(--muted)}
.empty-state strong{display:block;margin-bottom:6px;color:var(--ink);font-family:var(--display);font-size:15px}
.bottom-cta{margin:0 0 70px;padding:27px 30px;background:#e9e8e1;border:1px solid var(--line);border-radius:9px;display:flex;align-items:center;justify-content:space-between;gap:25px}
.bottom-cta h2{font-size:21px;letter-spacing:-.5px}
.bottom-cta p{margin:6px 0 0;color:#6b6e65;font-size:14px}
.cta-button{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:0 17px;border-radius:6px;background:var(--accent);color:#fff;font-size:13px;font-weight:800;transition:background .18s ease}
.cta-button:hover{background:#b93d34}
.footer{border-top:1px solid var(--line);padding:24px 0 35px;display:flex;align-items:center;justify-content:space-between;gap:20px;color:#85877e;font-size:12px}
.footer-brand{font-family:var(--display);font-size:12px;font-weight:800;letter-spacing:.3px;color:#52554d}
.editor{padding:15px 0 24px;border-top:1px solid var(--line)}
.editor summary{width:max-content;max-width:100%;cursor:pointer;color:#777970;font-size:12px;font-weight:700}
.editor-content{max-width:620px;margin-top:18px;padding:22px;background:#fff;border:1px solid var(--line);border-radius:8px}
.editor-content>p{margin:0;color:var(--muted);font-size:13px;line-height:1.5}
.editor-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}
.editor-field{margin-top:14px}
.editor-field.full{grid-column:1/-1}
.editor-field label{display:block;margin-bottom:6px;color:#666960;font-size:12px;font-weight:700}
.editor-field input,.editor-field textarea{width:100%;padding:10px 11px;border:1px solid var(--line);border-radius:6px;background:#fbfbf9;color:var(--ink);font-size:13px;outline:none}
.editor-field input:focus,.editor-field textarea:focus{border-color:#9c9e93}
.editor-field textarea{min-height:94px;resize:vertical}
.editor-actions{display:flex;align-items:center;gap:12px;margin-top:17px}
.editor-submit{border:0;border-radius:6px;padding:10px 15px;background:var(--ink);color:#fff;font-size:12px;font-weight:800;cursor:pointer}
.editor-submit:disabled{opacity:.55;cursor:wait}
#saveStatus{min-height:18px;color:var(--muted);font-size:12px}
@media(max-width:760px){.shell{width:min(100% - 34px,620px)}.intro{grid-template-columns:1fr;gap:28px;padding:62px 0 48px}.intro-aside{padding-left:17px}.post-list{grid-template-columns:1fr}.post-card{min-height:195px}.updates{padding:45px 0 56px}.bottom-cta{align-items:flex-start;flex-direction:column;margin-bottom:52px}}
@media(max-width:520px){.shell{width:calc(100% - 28px)}.topbar{height:auto;min-height:72px;gap:15px}.brand{font-size:15px}.brand-mark{width:34px;height:34px}.nav{gap:14px;font-size:12px}.nav .nav-cta{padding:8px 10px}.intro{padding-top:48px}h1{font-size:43px;letter-spacing:-2.4px}.intro-copy{font-size:16px}.section-head{align-items:flex-start;flex-direction:column;gap:7px}.post-card{padding:20px}.bottom-cta{padding:22px}.footer{align-items:flex-start;flex-direction:column;gap:8px}.editor-grid{grid-template-columns:1fr}.editor-field.full{grid-column:auto}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*:before,*:after{transition:none!important}}
</style>
</head>
<body>
<header class="shell topbar">
<a class="brand" href="/" aria-label="${escapeHtml(config.title)} home"><span class="brand-mark">XX!</span><span id="brandTitle">${escapeHtml(config.title)}</span></a>
<nav class="nav" aria-label="Main navigation">
<a href="#updates">Updates</a>
<a href="/sonolus">Sonolus</a>
<a class="nav-cta" id="discordNav" href="${escapeHtml(config.discordUrl)}" target="_blank" rel="noopener">Discord ↗</a>
</nav>
</header>
<main class="shell">
<section class="intro" aria-labelledby="pageTitle">
<div>
<div class="kicker" id="pageTagline">${escapeHtml(config.tagline)}</div>
<h1 id="pageTitle">${escapeHtml(config.title)}</h1>
<p class="intro-copy" id="pageDescription">${escapeHtml(config.description)}</p>
</div>
<aside class="intro-aside">
<p class="intro-aside-label">The community bulletin</p>
<p>News, announcements and results from the XX! community, collected in one place.</p>
<a class="text-link" href="#updates">Read the latest updates</a>
</aside>
</section>
<section class="updates" id="updates" aria-labelledby="updatesTitle">
<div class="section-head">
<div><p class="section-kicker">From the community</p><h2 id="updatesTitle">Latest updates</h2></div>
<div class="post-total" id="postTotal">Loading posts</div>
</div>
<div class="filters" id="postFilters" role="group" aria-label="Filter posts">
<button class="filter" type="button" data-filter="all" aria-pressed="true">All</button>
<button class="filter" type="button" data-filter="announcements" aria-pressed="false">Announcements</button>
<button class="filter" type="button" data-filter="posts" aria-pressed="false">Posts</button>
<button class="filter" type="button" data-filter="results" aria-pressed="false">Results</button>
</div>
<div class="post-list" id="postList" aria-live="polite">
<div class="empty-state"><strong>Loading updates</strong>Fetching the latest community posts.</div>
</div>
</section>
<section class="bottom-cta" aria-label="Join the community">
<div><h2>Stay in the loop.</h2><p>Join the community for updates, events and conversations.</p></div>
<a class="cta-button" id="discordButton" href="${escapeHtml(config.discordUrl)}" target="_blank" rel="noopener">Join the Discord ↗</a>
</section>
</main>
<footer class="shell footer">
<span class="footer-brand" id="footerTitle">${escapeHtml(config.title)}</span>
<span>Community updates · Sonolus multiplayer</span>
</footer>
<div class="shell editor">
<details>
<summary>Edit public site information</summary>
<div class="editor-content">
<p>Use the server admin key to update the title, description and Discord invite shown on this page.</p>
<form id="siteEditor">
<div class="editor-grid">
<div class="editor-field full"><label for="adminKey">Admin key</label><input id="adminKey" type="password" autocomplete="current-password" required></div>
<div class="editor-field"><label for="editTitle">Site title</label><input id="editTitle" maxlength="60" required value="${escapeHtml(config.title)}"></div>
<div class="editor-field"><label for="editTagline">Tagline</label><input id="editTagline" maxlength="100" value="${escapeHtml(config.tagline)}"></div>
<div class="editor-field full"><label for="editDescription">Description</label><textarea id="editDescription" maxlength="500">${escapeHtml(config.description)}</textarea></div>
<div class="editor-field full"><label for="editDiscord">Discord invite URL</label><input id="editDiscord" type="url" maxlength="300" value="${escapeHtml(config.discordUrl)}"></div>
</div>
<div class="editor-actions"><button class="editor-submit" id="saveButton" type="submit">Save changes</button><span id="saveStatus" role="status" aria-live="polite"></span></div>
</form>
</div>
</details>
</div>
<script>
const byId=id=>document.getElementById(id);
let allPosts=[];
let activeFilter='all';
const categoryNames={announcements:'Announcement',posts:'Community post',results:'Result'};
function formatDate(value){
 const time=typeof value==='number'?value:Number(value);
 if(!Number.isFinite(time)||time<=0)return '';
 const date=new Date(time);
 if(Number.isNaN(date.getTime()))return '';
 return new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short',year:'numeric'}).format(date);
}
function makePostCard(post){
 const article=document.createElement('article');
 article.className='post-card';
 const meta=document.createElement('div');
 meta.className='post-meta';
 const category=document.createElement('span');
 category.className='category-label';
 category.textContent=categoryNames[post.category]||'Community';
 const date=document.createElement('time');
 date.className='post-date';
 date.textContent=formatDate(post.time);
 if(date.textContent&&typeof post.time==='number')date.dateTime=new Date(post.time).toISOString();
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
 footer.append(author);
 if(post.pinned===true){
  const pin=document.createElement('span');
  pin.className='pinned';
  pin.textContent='Pinned';
  footer.append(pin);
 }
 article.append(meta,title,description,footer);
 return article;
}
function renderPosts(){
 const list=byId('postList');
 const visible=activeFilter==='all'?allPosts:allPosts.filter(post=>post.category===activeFilter);
 list.replaceChildren();
 byId('postTotal').textContent=visible.length+' '+(visible.length===1?'post':'posts');
 if(!visible.length){
  const empty=document.createElement('div');
  empty.className='empty-state';
  const heading=document.createElement('strong');
  heading.textContent=activeFilter==='all'?'Nothing published yet':'No posts in this category';
  const message=document.createElement('span');
  message.textContent=activeFilter==='all'?'New community updates will appear here.':'Try another category to see more updates.';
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
 byId('postFilters').querySelectorAll('button[data-filter]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
 renderPosts();
});
async function loadSite(){
 const list=byId('postList');
 try{
  const response=await fetch('/api/site',{cache:'no-store'});
  if(!response.ok)throw new Error('Could not load community posts.');
  const data=await response.json();
  const settings=data.settings||{};
  const title=settings.title||${JSON.stringify(DEFAULT_SITE_CONFIG.title)};
  const tagline=settings.tagline||${JSON.stringify(DEFAULT_SITE_CONFIG.tagline)};
  const description=settings.description||'';
  const discordUrl=settings.discordUrl||${JSON.stringify(DEFAULT_SITE_CONFIG.discordUrl)};
  document.title=title+' | '+tagline;
  byId('brandTitle').textContent=title;
  byId('footerTitle').textContent=title;
  byId('pageTitle').textContent=title;
  byId('pageTagline').textContent=tagline;
  byId('pageDescription').textContent=description;
  byId('discordNav').href=discordUrl;
  byId('discordButton').href=discordUrl;
  allPosts=Array.isArray(data.posts)?data.posts.slice():[];
  renderPosts();
  byId('editTitle').value=title;
  byId('editTagline').value=tagline;
  byId('editDescription').value=description;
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
 const settings={title:byId('editTitle').value,tagline:byId('editTagline').value,description:byId('editDescription').value,discordUrl:byId('editDiscord').value};
 try{
  const response=await fetch('/api/site',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},body:JSON.stringify(settings)});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.message||'Could not save site settings.');
  status.textContent='Saved.';
  await loadSite();
 }catch(error){
  status.textContent=error instanceof Error?error.message:'Could not save site settings.';
 }finally{
  button.disabled=false;
 }
});
loadSite();
</script>
</body>
</html>`
}
