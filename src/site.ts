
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
<title>${escapeHtml(config.title)} | Sonolus Multiplayer</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#171525">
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
<style>
:root{color-scheme:dark;font-family:Inter,system-ui,sans-serif;background:#11101a;color:#f5f3ff}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 50% -20%,#443467 0,transparent 55%),#11101a}
a{color:inherit;text-decoration:none}
.wrap{width:min(1050px,calc(100% - 32px));margin:auto}
header{height:76px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ffffff18}
.brand{font-size:23px;font-weight:850;letter-spacing:1px}
nav{display:flex;gap:22px;color:#c9c4d9;font-size:14px}
.hero{padding:80px 0 64px}
.eyebrow{color:#c4a8ff;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase}
h1{font-size:clamp(38px,7vw,68px);line-height:1.04;margin:16px 0}
.lead{max-width:680px;color:#c7c2d5;font-size:18px;line-height:1.65;white-space:pre-line}
.actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:28px}
.button{display:inline-flex;align-items:center;justify-content:center;padding:12px 19px;border-radius:12px;background:#a78bfa;color:#171225;font-weight:800}
.button.secondary{background:#ffffff12;color:#f5f3ff;border:1px solid #ffffff20}
section{padding:24px 0 42px}
h2{font-size:24px;margin:0 0 16px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:13px}
.entry{background:#ffffff09;border:1px solid #ffffff16;border-radius:15px;padding:17px;min-height:100px}
.entry h3{margin:0 0 8px;font-size:16px}
.entry p{margin:0;color:#b9b3c9;line-height:1.5;font-size:13px;white-space:pre-line;overflow-wrap:anywhere}
.muted{color:#aaa4bb;font-size:13px}
footer{padding:28px 0 45px;border-top:1px solid #ffffff18;color:#918ba5;font-size:12px}
details{margin:18px 0 48px;background:#ffffff08;border:1px solid #ffffff1b;border-radius:15px;padding:18px}
summary{cursor:pointer;font-weight:750}
label{display:block;color:#c7c2d5;font-size:13px;margin:15px 0 6px}
input,textarea{width:100%;padding:12px;border-radius:9px;border:1px solid #ffffff25;background:#0d0c14;color:white;font:inherit}
textarea{min-height:100px;resize:vertical}
#saveStatus{min-height:22px;color:#c4a8ff;font-size:13px;margin-top:12px}
@media(max-width:600px){header{height:auto;padding:17px 0;align-items:flex-start;gap:16px}nav{gap:12px;flex-wrap:wrap;justify-content:flex-end}.hero{padding:55px 0 35px}}
</style>
</head>
<body>
<header class="wrap">
<a class="brand" href="/">${escapeHtml(config.title)}</a>
<nav>
<a href="#rooms">Rooms</a>
<a href="#posts">Posts</a>
<a href="${escapeHtml(config.discordUrl)}" target="_blank" rel="noopener">Discord</a>
</nav>
</header>
<main class="wrap">
<section class="hero">
<div class="eyebrow">${escapeHtml(config.tagline)}</div>
<h1 id="pageTitle">${escapeHtml(config.title)}</h1>
<p class="lead" id="pageDescription">${escapeHtml(config.description)}</p>
<div class="actions">
<a class="button" id="discordButton" href="${escapeHtml(config.discordUrl)}" target="_blank" rel="noopener">Join Discord</a>
<a class="button secondary" href="/sonolus">Open Sonolus server</a>
</div>
</section>
<section id="rooms">
<h2>Open rooms</h2>
<div class="grid" id="roomList">
<article class="entry"><p>Loading rooms...</p></article>
</div>
</section>
<section id="posts">
<h2>Latest posts</h2>
<div class="grid" id="postList">
<article class="entry"><p>Loading posts...</p></article>
</div>
</section>
<details>
<summary>Edit server information</summary>
<p class="muted">Enter the existing server admin key to edit the public information.</p>
<form id="siteEditor">
<label for="adminKey">Admin key</label>
<input id="adminKey" type="password" autocomplete="current-password" required>
<label for="editTitle">Server title</label>
<input id="editTitle" maxlength="60" required value="${escapeHtml(config.title)}">
<label for="editTagline">Tagline</label>
<input id="editTagline" maxlength="100" value="${escapeHtml(config.tagline)}">
<label for="editDescription">Description</label>
<textarea id="editDescription" maxlength="500">${escapeHtml(config.description)}</textarea>
<label for="editDiscord">Discord invite URL</label>
<input id="editDiscord" type="url" maxlength="300" value="${escapeHtml(config.discordUrl)}">
<div class="actions">
<button class="button" type="submit">Save changes</button>
</div>
<p id="saveStatus" role="status"></p>
</form>
</details>
</main>
<footer class="wrap">XX! Sonolus Multiplayer</footer>
<script>
const byId=id=>document.getElementById(id);
function makeEntry(title,description,extra){
 const article=document.createElement('article');
 article.className='entry';
 const heading=document.createElement('h3');
 heading.textContent=title||'Untitled';
 const detail=document.createElement('p');
 detail.textContent=description||'';
 article.append(heading,detail);
 if(extra){
  const small=document.createElement('p');
  small.className='muted';
  small.textContent=extra;
  article.append(small);
 }
 return article;
}
async function loadSite(){
 try{
  const response=await fetch('/api/site',{cache:'no-store'});
  if(!response.ok)throw new Error('Could not load server information.');
  const data=await response.json();
  byId('pageTitle').textContent=data.settings.title;
  byId('pageDescription').textContent=data.settings.description;
  byId('discordButton').href=data.settings.discordUrl;
  byId('roomList').replaceChildren();
  byId('postList').replaceChildren();
  const rooms=Array.isArray(data.rooms)?data.rooms:[];
  const posts=Array.isArray(data.posts)?data.posts:[];
  if(!rooms.length)byId('roomList').append(makeEntry('No open rooms','There are currently no public rooms.'));
  for(const room of rooms){
   byId('roomList').append(makeEntry(room.title,room.subtitle,'Room lead: '+(room.master||'Unknown')));
  }
  if(!posts.length)byId('postList').append(makeEntry('No posts yet',''));
  for(const post of posts){
   byId('postList').append(makeEntry(post.title,post.description,post.category+' · '+post.author));
  }
  byId('editTitle').value=data.settings.title;
  byId('editTagline').value=data.settings.tagline;
  byId('editDescription').value=data.settings.description;
  byId('editDiscord').value=data.settings.discordUrl;
 }catch(error){
  byId('roomList').replaceChildren(makeEntry('Unavailable','Could not load rooms.'));
  byId('postList').replaceChildren(makeEntry('Unavailable','Could not load posts.'));
 }
}
byId('siteEditor').addEventListener('submit',async event=>{
 event.preventDefault();
 const status=byId('saveStatus');
 status.textContent='Saving...';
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
   headers:{'Content-Type':'application/json','Authorization':'Bearer '+key},
   body:JSON.stringify(settings)
  });
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.message||'Could not save settings.');
  status.textContent='Saved.';
  await loadSite();
 }catch(error){
  status.textContent=error instanceof Error?error.message:'Could not save settings.';
 }
});
loadSite();
</script>
</body>
</html>`
}