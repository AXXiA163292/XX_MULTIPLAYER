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

    if (
        path === '/' ||
        path === '/championship' ||
        path.startsWith('/championship/') ||
        path === '/pp' ||
        path === '/admin'
    ) {
        const cfg = await ctx.readConfig().catch(() => DEFAULT_SITE_CONFIG)
        const ogTitle = SERVER_TITLE
        const ogDesc = cfg.description || SERVER_DESCRIPTION
        const pageTitle = path === '/' ? cfg.title : `${cfg.title} · ${path.slice(1)}`

        return new Response(renderHtml(pageTitle, ogTitle, ogDesc, CANONICAL_URL, path), {
            headers: {
                'Content-Type': 'text/html; charset=UTF-8',
                'Cache-Control': 'no-cache',
                'X-Content-Type-Options': 'nosniff',
            },
        })
    }

    return null
}

function renderHtml(
    pageTitle: string,
    ogTitle: string,
    ogDescription: string,
    canonicalUrl: string,
    initialPath: string,
): string {
    const safeTitle = escapeHtml(pageTitle)
    const safeOgTitle = escapeHtml(ogTitle)
    const safeOgDesc = escapeHtml(ogDescription)
    const safeUrl = escapeHtml(canonicalUrl)
    const safeInitialPath = JSON.stringify(initialPath)
    const safePpSettings = JSON.stringify(PP_SETTINGS)
    const safeHostHandle = JSON.stringify(TOURNAMENT_HOST_HANDLE)

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${safeTitle}</title>
<link rel="canonical" href="${safeUrl}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${safeOgTitle}">
<meta property="og:title" content="${safeOgTitle}">
<meta property="og:description" content="${safeOgDesc}">
<meta property="og:url" content="${safeUrl}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${safeOgTitle}">
<meta name="twitter:description" content="${safeOgDesc}">
<meta name="twitter:url" content="${safeUrl}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap" rel="stylesheet">
<style>
:root{
  --bg:#0b0e17;
  --surface:#121726;
  --surface-2:#192033;
  --border:rgba(255,255,255,0.09);
  --text:#f3f6fc;
  --muted:#9aa6bf;
  --pink:#ff85c0;
  --mint:#5eead4;
  --night:#38bdf8;
  --radius:14px;
}
*{box-sizing:border-box}
body{
  margin:0;
  background:radial-gradient(circle at 18% 0%,rgba(255,133,192,0.12),transparent 42%),
             radial-gradient(circle at 86% 12%,rgba(94,234,212,0.1),transparent 38%),
             var(--bg);
  color:var(--text);
  font-family:'Plus Jakarta Sans',system-ui,-apple-system,sans-serif;
  line-height:1.5;
  min-height:100vh;
}
.mono{font-family:'JetBrains Mono',monospace}
.wrap{max-width:1120px;margin:0 auto;padding:20px 18px 64px}
header{
  display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;
  padding:14px 18px;background:var(--surface);border:1px solid var(--border);
  border-radius:var(--radius);backdrop-filter:blur(10px);
}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:1.15rem;letter-spacing:-0.02em}
.brand-dot{
  width:10px;height:10px;border-radius:999px;
  background:linear-gradient(135deg,var(--pink),var(--mint));
  box-shadow:0 0 12px rgba(255,133,192,0.55);
}
nav{display:flex;flex-wrap:wrap;gap:6px}
.nav-btn{
  background:transparent;color:var(--muted);border:1px solid transparent;
  padding:8px 13px;border-radius:10px;font-weight:600;font-size:0.9rem;cursor:pointer;
  transition:transform .16s ease,background-color .16s ease,color .16s ease,border-color .16s ease;
}
.nav-btn:hover{color:var(--text);background:rgba(255,255,255,0.04);transform:translateY(-1px)}
.nav-btn.active{
  color:var(--text);background:rgba(255,133,192,0.14);
  border-color:rgba(255,133,192,0.35);
}
.card{
  background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);
  padding:18px;margin-top:16px;animation:fadeIn .22s ease;
}
@keyframes fadeIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:14px}
.subcard{
  background:var(--surface-2);border:1px solid var(--border);border-radius:12px;
  padding:14px;transition:transform .16s ease,border-color .16s ease;
}
.subcard:hover{transform:translateY(-2px);border-color:rgba(94,234,212,0.32)}
.badge{
  display:inline-flex;align-items:center;gap:6px;padding:3px 9px;border-radius:999px;
  font-size:0.75rem;font-weight:700;background:rgba(94,234,212,0.12);color:var(--mint);
}
.badge.pink{background:rgba(255,133,192,0.14);color:var(--pink)}
.badge.blue{background:rgba(56,189,248,0.14);color:var(--night)}
button,input,select,textarea{font-family:inherit}
.btn{
  background:linear-gradient(135deg,rgba(255,133,192,0.22),rgba(94,234,212,0.18));
  color:var(--text);border:1px solid rgba(255,133,192,0.4);border-radius:10px;
  padding:8px 14px;font-weight:600;font-size:0.86rem;cursor:pointer;
  transition:transform .15s ease,filter .15s ease;
}
.btn:hover{transform:translateY(-1px);filter:brightness(1.08)}
.btn.secondary{background:var(--surface-2);border-color:var(--border)}
.btn.danger{background:rgba(248,113,113,0.16);border-color:rgba(248,113,113,0.45);color:#fca5a5}
input,select,textarea{
  background:#0d1220;color:var(--text);border:1px solid var(--border);
  border-radius:9px;padding:8px 10px;font-size:0.88rem;width:100%;
}
label{display:block;font-size:0.78rem;color:var(--muted);margin-bottom:4px;font-weight:600}
.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:10px}
.muted{color:var(--muted);font-size:0.86rem}
.tabs-inline{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
.chart-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px;border:1px solid var(--border);border-radius:10px;background:#0f1423}
.jacket{width:52px;height:52px;border-radius:8px;object-fit:cover;border:1px solid rgba(255,133,192,0.35);background:#1a2238;flex-shrink:0}
table{width:100%;border-collapse:collapse;font-size:0.86rem}
th,td{padding:8px 10px;border-bottom:1px solid var(--border);text-align:left}
th{color:var(--muted);font-size:0.76rem;text-transform:uppercase;letter-spacing:0.04em}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="brand"><span class="brand-dot"></span><span>${safeOgTitle}</span></div>
    <nav id="top-nav"></nav>
  </header>
  <main id="app"></main>
</div>
<script>
const INITIAL_PATH = ${safeInitialPath};
const PP_CFG = ${safePpSettings};
const HOST_HANDLE = ${safeHostHandle};

const state = {
  page: 'home',
  site: null,
  editions: [],
  selectedEditionCode: '',
  selectedParticipantHandle: '',
  editionTab: 'overview',
  adminToken: localStorage.getItem('xx_admin_token') || '',
  adminHandle: localStorage.getItem('xx_admin_handle') || '',
  adminSection: 'editions',
  adminUsers: [],
  editingEditionCode: '',
  pp: {
    rating: 31.5,
    difficulty: 'MASTER',
    playLevel: 31,
    perfect: 1100,
    great: 25,
    good: 2,
    bad: 0,
    miss: 1,
    combo: 420,
    speed: 1,
  },
};

function esc(v){
  return String(v ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

async function api(url, opts = {}){
  const headers = Object.assign({'Content-Type':'application/json'}, opts.headers || {});
  if (state.adminToken) headers['Authorization'] = 'Bearer ' + state.adminToken;
  const res = await fetch(url, Object.assign({}, opts, { headers }));
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || ('HTTP ' + res.status));
  return data;
}

function setPage(page, push = true){
  state.page = page;
  if (push) {
    const targetPath =
      page === 'home' ? '/' :
      page === 'championship' ? (state.selectedParticipantHandle && state.selectedEditionCode
        ? '/championship/' + encodeURIComponent(state.selectedEditionCode) + '/player/' + encodeURIComponent(state.selectedParticipantHandle)
        : state.selectedEditionCode
          ? '/championship/' + encodeURIComponent(state.selectedEditionCode)
          : '/championship') :
      page === 'pp' ? '/pp' :
      page === 'admin' ? '/admin' : '/';
    history.pushState({ page }, '', targetPath);
  }
  renderNav();
  render();
}

function renderNav(){
  const nav = document.getElementById('top-nav');
  const items = [
    { id: 'home', label: 'Home' },
    { id: 'championship', label: 'Championship' },
    { id: 'pp', label: 'PP' },
  ];
  if (state.adminToken) {
    items.push({ id: 'admin', label: 'Admin' });
  }
  nav.innerHTML = items.map(it =>
    '<button class="nav-btn ' + (state.page === it.id ? 'active' : '') + '" onclick="setPage(\\'' + it.id + '\\')">' + esc(it.label) + '</button>'
  ).join('') + (state.adminToken
    ? '<button class="btn secondary" style="margin-left:6px" onclick="logoutAdmin()">Logout</button>'
    : '');
}

async function loadInitialData(){
  const [siteRes, champRes] = await Promise.all([
    api('/api/site').catch(() => null),
    api('/api/championship').catch(() => ({ editions: [] })),
  ]);
  if (siteRes) state.site = siteRes;
  state.editions = champRes.editions || [];

  if (state.adminToken) {
    try {
      await api('/api/admin/session');
      const [adminEdRes, usersRes] = await Promise.all([
        api('/api/admin/championship').catch(() => null),
        api('/api/admin/users').catch(() => ({ users: [] })),
      ]);
      if (adminEdRes?.editions) state.editions = adminEdRes.editions;
      state.adminUsers = usersRes.users || [];
    } catch {
      state.adminToken = '';
      state.adminHandle = '';
      localStorage.removeItem('xx_admin_token');
      localStorage.removeItem('xx_admin_handle');
    }
  }

  const mPlayer = INITIAL_PATH.match(/^\\/championship\\/([^/]+)\\/player\\/([^/]+)$/i);
  const mEd = INITIAL_PATH.match(/^\\/championship\\/([^/]+)$/i);
  if (mPlayer) {
    state.page = 'championship';
    state.selectedEditionCode = decodeURIComponent(mPlayer[1]);
    state.selectedParticipantHandle = decodeURIComponent(mPlayer[2]);
  } else if (mEd) {
    state.page = 'championship';
    state.selectedEditionCode = decodeURIComponent(mEd[1]);
  } else if (INITIAL_PATH === '/championship') {
    state.page = 'championship';
  } else if (INITIAL_PATH === '/pp') {
    state.page = 'pp';
  } else if (INITIAL_PATH === '/admin') {
    state.page = 'admin';
  }

  renderNav();
  render();
}

async function loginAdmin(e){
  e.preventDefault();
  const handle = document.getElementById('adm-handle').value.trim();
  const password = document.getElementById('adm-pass').value;
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ handle, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Login failed');
    state.adminToken = data.token;
    state.adminHandle = data.handle;
    localStorage.setItem('xx_admin_token', data.token);
    localStorage.setItem('xx_admin_handle', data.handle);
    const [adminEdRes, usersRes] = await Promise.all([
      api('/api/admin/championship').catch(() => null),
      api('/api/admin/users').catch(() => ({ users: [] })),
    ]);
    if (adminEdRes?.editions) state.editions = adminEdRes.editions;
    state.adminUsers = usersRes.users || [];
    state.page = 'admin';
    renderNav();
    render();
  } catch (err) {
    alert(err.message);
  }
}

function logoutAdmin(){
  state.adminToken = '';
  state.adminHandle = '';
  localStorage.removeItem('xx_admin_token');
  localStorage.removeItem('xx_admin_handle');
  if (state.page === 'admin') state.page = 'home';
  renderNav();
  render();
}

function calcLocalPP(){
  const p = state.pp;
  const rating = Number(p.rating);
  const nc = Number(p.perfect) + Number(p.great) + Number(p.good) + Number(p.bad) + Number(p.miss);
  const speed = Number(p.speed);
  const diff = String(p.difficulty || 'MASTER').toUpperCase();
  if (!Number.isFinite(rating) || rating <= 0 || nc <= 0 || !Number.isFinite(speed) || speed < PP_CFG.minSpeed || speed > PP_CFG.maxSpeed) {
    return { pp: 0, arc: 0, aim: 0, skill: 0, chartWeight: 0, chartRating: rating || 0, appendMult: 1, noteCount: nc, error: 'Check constant, judgment counts, and speed (0.5 - 2.0).' };
  }
  if (Number(p.combo) < 0 || Number(p.combo) > nc || [p.perfect, p.great, p.good, p.bad, p.miss].some(x => Number(x) < 0)) {
    return { pp: 0, arc: 0, aim: 0, skill: 0, chartWeight: 0, chartRating: rating, appendMult: 1, noteCount: nc, error: 'Counts must be non-negative and combo cannot exceed total notes.' };
  }
  const appendMult = diff === 'APPEND' && PP_CFG.append.enabled
    ? 1 + Math.pow((PP_CFG.append.referenceRating - rating) / PP_CFG.append.divisor, 2)
    : 1;
  const speedMult = Math.exp(PP_CFG.speed.multiplier * (Math.pow(speed, PP_CFG.speed.exponent) - 1));
  const chartRating = rating * Math.pow(Math.max(0, speedMult * appendMult), PP_CFG.speed.constantExponent);
  const chartWeight = PP_CFG.chartWeightCoefficient * Math.pow(chartRating, PP_CFG.chartWeightExponent);
  const grR = Number(p.great) / nc;
  const gdR = Number(p.good) / nc;
  const brR = (Number(p.bad) + Number(p.miss)) / nc;
  const grV = PP_CFG.arc.greatCoefficient / Math.pow(chartRating, PP_CFG.arc.ratingExponent);
  const gdV = PP_CFG.arc.goodCoefficient / Math.pow(chartRating, PP_CFG.arc.ratingExponent);
  const brV = PP_CFG.arc.badCoefficient / Math.pow(chartRating, PP_CFG.arc.ratingExponent);
  const arc = Math.max(0, (Number(p.perfect) + nc * grV * Math.pow(grR, PP_CFG.arc.greatExponent) + nc * gdV * Math.pow(gdR, PP_CFG.arc.goodExponent) + nc * brV * Math.pow(brR, PP_CFG.arc.badExponent)) / nc);
  const ratio = Math.max(0, Math.min(1, Number(p.combo) / nc));
  const aim = Math.max(0, Math.pow(ratio, PP_CFG.aim.exponent) * (PP_CFG.aim.multiplier - ratio));
  let skill = 1;
  if (Number(p.great) > 0) {
    if (Number(p.combo) === nc) {
      skill = Math.pow(Math.max(0, (chartRating - PP_CFG.skill.fullComboOffset) / PP_CFG.skill.fullComboDivisor), PP_CFG.skill.fullComboExponent);
    } else if (Number(p.miss) <= PP_CFG.skill.failedMissThreshold) {
      skill = Math.pow(Math.max(0, (chartRating - PP_CFG.skill.clearOffset) / PP_CFG.skill.clearDivisor), PP_CFG.skill.clearExponent);
    } else {
      skill = Math.pow(Math.max(0, (chartRating - PP_CFG.skill.failedOffset) / PP_CFG.skill.failedDivisor), PP_CFG.skill.failedExponent);
    }
  }
  const pp = chartWeight * arc * aim * aim * skill;
  return { pp, arc, aim, skill, chartWeight, chartRating, appendMult, noteCount: nc, error: '' };
}

function renderHome(){
  const cfg = state.site?.settings || { title: 'XX!', description: '' };
  const rooms = state.site?.rooms || [];
  const posts = state.site?.posts || [];
  return \`
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
        <div>
          <span class="badge">Live Server</span>
          <h1 style="margin:8px 0 4px">\${esc(cfg.title)}</h1>
          <div class="muted">\${esc(cfg.description)}</div>
        </div>
        \${!state.adminToken ? \`
          <form onsubmit="loginAdmin(event)" style="display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap">
            <div><label>Admin Handle</label><input id="adm-handle" value="\${esc(HOST_HANDLE)}" style="width:120px"></div>
            <div><label>Admin Key</label><input id="adm-pass" type="password" placeholder="Key" style="width:150px"></div>
            <button class="btn" type="submit">Admin Login</button>
          </form>
        \` : \`<span class="badge pink">Admin: \${esc(state.adminHandle)}</span>\`}
      </div>
    </div>
    <div class="card">
      <h2 style="margin:0 0 12px">Active Rooms (\${rooms.length})</h2>
      \${rooms.length ? \`<div class="grid">\${rooms.map(r => \`
        <div class="subcard">
          <div style="font-weight:700">\${esc(r.title)}</div>
          <div class="muted">\${esc(r.subtitle)} · Master: \${esc(r.master)}</div>
        </div>
      \`).join('')}</div>\` : '<div class="muted">No active public rooms right now.</div>'}
    </div>
    <div class="card">
      <h2 style="margin:0 0 12px">Recent Posts</h2>
      \${posts.length ? posts.map(p => \`
        <div class="subcard" style="margin-bottom:10px">
          <div style="display:flex;justify-content:space-between;gap:8px">
            <strong>\${esc(p.title)}</strong>
            <span class="badge blue">\${esc(p.category)}</span>
          </div>
          <div class="muted" style="margin-top:4px">\${esc(p.description)}</div>
        </div>
      \`).join('') : '<div class="muted">No posts available.</div>'}
    </div>
  \`;
}

function editionChartsForGroup(ed, groupName){
  const g = (ed.groups || []).find(x => x.id === groupName || x.name === groupName);
  if (ed.settings?.setsEnabled) {
    const setKey = g?.set === 'B' ? 'B' : 'A';
    return {
      qualification: ed.charts?.qualification?.[setKey] || [],
      group: ed.charts?.group?.[setKey] || [],
      final: ed.settings?.bracketEnabled ? (ed.charts?.final?.upper || []) : (ed.charts?.final?.standard || []),
      setLabel: 'Set ' + setKey,
    };
  }
  return {
    qualification: ed.charts?.qualification?.A || [],
    group: ed.charts?.group?.A || [],
    final: ed.settings?.bracketEnabled ? (ed.charts?.final?.upper || []) : (ed.charts?.final?.standard || []),
    setLabel: '',
  };
}

function renderChartCard(url, phaseLabel, idx){
  const clean = String(url || '').trim();
  if (!clean) return '';
  return \`
    <div class="chart-row">
      <div style="display:flex;align-items:center;gap:10px;min-width:0">
        <div class="jacket" style="display:flex;align-items:center;justify-content:center;font-weight:700;color:var(--pink)">#\${idx + 1}</div>
        <div style="min-width:0">
          <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">\${esc(phaseLabel)} Chart \${idx + 1}</div>
          <div class="muted mono" style="font-size:0.78rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">\${esc(clean)}</div>
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0">
        <a class="btn secondary" href="\${esc(clean)}" target="_blank" rel="noopener">Open chart</a>
        <button class="btn secondary" onclick="navigator.clipboard?.writeText(\${JSON.stringify(clean)})">Copy URL</button>
      </div>
    </div>
  \`;
}

function renderChampionship(){
  if (state.selectedParticipantHandle && state.selectedEditionCode) {
    const ed = state.editions.find(e => e.code === state.selectedEditionCode);
    const p = ed?.participants?.find(x => x.handle === state.selectedParticipantHandle);
    if (ed && p) {
      const charts = editionChartsForGroup(ed, p.group);
      const groupPeriod = (ed.periods?.groups || []).find(gp => gp.group === p.group);
      return \`
        <div class="card">
          <button class="btn secondary" onclick="state.selectedParticipantHandle='';setPage('championship')">Back to \${esc(ed.name)}</button>
          <h1 style="margin:12px 0 4px">\${esc(p.displayName || p.handle)} <span class="muted mono">#\${esc(p.handle)}</span></h1>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0">
            <span class="badge">\${esc(ed.name)} (\${esc(ed.code)})</span>
            <span class="badge blue">Phase: \${esc(ed.currentPhase || 'spotlight')}</span>
            <span class="badge pink">Group: \${esc(p.group || 'Unassigned')}</span>
            \${p.set ? \`<span class="badge">Set \${esc(p.set)}</span>\` : ''}
            <span class="badge">SK!LL: \${p.skill ?? '—'}</span>
          </div>
          \${groupPeriod ? \`<div class="muted">Group Schedule: \${groupPeriod.start ? new Date(groupPeriod.start).toLocaleString() : 'TBD'} → \${groupPeriod.end ? new Date(groupPeriod.end).toLocaleString() : 'TBD'}</div>\` : ''}
        </div>
        <div class="card">
          <h2 style="margin:0 0 10px">Charts & Song URLs</h2>
          <div style="display:grid;gap:8px">
            \${charts.qualification.map((u, i) => renderChartCard(u, 'Qualification', i)).join('')}
            \${charts.group.map((u, i) => renderChartCard(u, 'Group', i)).join('')}
            \${charts.final.map((u, i) => renderChartCard(u, 'Finals', i)).join('')}
          </div>
        </div>
        <div class="card">
          <h2 style="margin:0 0 10px">Results</h2>
          \${(p.results && p.results.length) ? \`
            <table>
              <thead><tr><th>Phase</th><th>Chart</th><th>Score</th><th>Placement</th><th>Note</th></tr></thead>
              <tbody>
                \${p.results.map(r => \`
                  <tr>
                    <td>\${esc(r.phase)}</td>
                    <td class="mono">\${esc(r.chartUrl)}</td>
                    <td class="mono">\${r.score ?? '—'}</td>
                    <td class="mono">\${r.placement ?? '—'}</td>
                    <td>\${esc(r.note || '')}</td>
                  </tr>
                \`).join('')}
              </tbody>
            </table>
          \` : '<div class="muted">No results recorded yet.</div>'}
        </div>
      \`;
    }
  }

  if (state.selectedEditionCode) {
    const ed = state.editions.find(e => e.code === state.selectedEditionCode);
    if (ed) {
      const charts = editionChartsForGroup(ed, '');
      return \`
        <div class="card">
          <button class="btn secondary" onclick="state.selectedEditionCode='';setPage('championship')">All Editions</button>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-top:12px">
            <div>
              <h1 style="margin:0">\${esc(ed.name)} <span class="badge mono">\${esc(ed.code)}</span></h1>
              <div class="muted">\${esc(ed.theme || '')}</div>
            </div>
            <div style="display:flex;gap:8px">
              <span class="badge blue">Phase: \${esc(ed.currentPhase || 'spotlight')}</span>
              <span class="badge">\${(ed.participants || []).length} Participants</span>
              <span class="badge pink">\${(ed.groups || []).length} Groups</span>
            </div>
          </div>
          <div class="tabs-inline" style="margin-top:14px">
            \${['overview','participants','groups','schedule','results'].map(t => \`
              <button class="btn \${state.editionTab === t ? '' : 'secondary'}" onclick="state.editionTab='\${t}';render()">\${t[0].toUpperCase() + t.slice(1)}</button>
            \`).join('')}
          </div>
          \${state.editionTab === 'overview' ? \`
            <div style="display:grid;gap:8px">
              \${charts.qualification.map((u, i) => renderChartCard(u, 'Qualification', i)).join('')}
              \${charts.group.map((u, i) => renderChartCard(u, 'Group', i)).join('')}
              \${charts.final.map((u, i) => renderChartCard(u, 'Finals', i)).join('')}
            </div>
          \` : ''}
          \${state.editionTab === 'participants' ? \`
            <table>
              <thead><tr><th>Handle</th><th>Name</th><th>Group</th><th>Set</th><th>SK!LL</th><th>Page</th></tr></thead>
              <tbody>
                \${(ed.participants || []).map(p => \`
                  <tr>
                    <td class="mono">\${esc(p.handle)}</td>
                    <td>\${esc(p.displayName || p.handle)}</td>
                    <td>\${esc(p.group || '—')}</td>
                    <td>\${esc(p.set || '—')}</td>
                    <td class="mono">\${p.skill ?? '—'}</td>
                    <td><button class="btn secondary" onclick="state.selectedEditionCode='\${esc(ed.code)}';state.selectedParticipantHandle='\${esc(p.handle)}';setPage('championship')">Open</button></td>
                  </tr>
                \`).join('')}
              </tbody>
            </table>
          \` : ''}
          \${state.editionTab === 'groups' ? \`
            <div class="grid">
              \${(ed.groups || []).map(g => \`
                <div class="subcard">
                  <strong>\${esc(g.name)}</strong> <span class="badge mono">\${esc(g.id)}</span>
                  \${g.set ? \`<span class="badge pink">Set \${esc(g.set)}</span>\` : ''}
                </div>
              \`).join('')}
            </div>
          \` : ''}
          \${state.editionTab === 'schedule' ? \`
            <div class="grid">
              <div class="subcard"><strong>Spotlight</strong><div class="muted">\${ed.periods?.spotlight?.start ? new Date(ed.periods.spotlight.start).toLocaleString() : 'TBD'} → \${ed.periods?.spotlight?.end ? new Date(ed.periods.spotlight.end).toLocaleString() : 'TBD'}</div></div>
              <div class="subcard"><strong>Qualification</strong><div class="muted">\${ed.periods?.qualification?.start ? new Date(ed.periods.qualification.start).toLocaleString() : 'TBD'} → \${ed.periods?.qualification?.end ? new Date(ed.periods.qualification.end).toLocaleString() : 'TBD'}</div></div>
              <div class="subcard"><strong>Finals</strong><div class="muted">\${ed.periods?.finals?.start ? new Date(ed.periods.finals.start).toLocaleString() : 'TBD'} → \${ed.periods?.finals?.end ? new Date(ed.periods.finals.end).toLocaleString() : 'TBD'}</div></div>
            </div>
          \` : ''}
          \${state.editionTab === 'results' ? \`
            <table>
              <thead><tr><th>Participant</th><th>Phase</th><th>Score</th><th>Placement</th><th>Note</th></tr></thead>
              <tbody>
                \${(ed.participants || []).flatMap(p => (p.results || []).map(r => \`
                  <tr>
                    <td>\${esc(p.displayName || p.handle)}</td>
                    <td>\${esc(r.phase)}</td>
                    <td class="mono">\${r.score ?? '—'}</td>
                    <td class="mono">\${r.placement ?? '—'}</td>
                    <td>\${esc(r.note || '')}</td>
                  </tr>
                \`)).join('') || '<tr><td colspan="5" class="muted">No results yet.</td></tr>'}
              </tbody>
            </table>
          \` : ''}
        </div>
      \`;
    }
  }

  return \`
    <div class="card">
      <h1 style="margin:0 0 6px">Championship Editions</h1>
      <div class="muted">Select an edition to view phases, groups, schedules, charts, and participants.</div>
      <div class="grid" style="margin-top:14px">
        \${state.editions.length ? state.editions.map(ed => \`
          <div class="subcard">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <strong>\${esc(ed.name)}</strong>
              <span class="badge mono">\${esc(ed.code)}</span>
            </div>
            <div class="muted" style="margin:6px 0">\${esc(ed.theme || '—')}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
              <span class="badge blue">\${esc(ed.currentPhase || 'spotlight')}</span>
              <span class="badge">\${(ed.participants || []).length} players</span>
              <span class="badge pink">\${esc(ed.status)}</span>
            </div>
            <button class="btn" onclick="state.selectedEditionCode='\${esc(ed.code)}';setPage('championship')">View Edition</button>
          </div>
        \`).join('') : '<div class="muted">No championship editions created yet.</div>'}
      </div>
    </div>
  \`;
}

function renderPP(){
  const r = calcLocalPP();
  return \`
    <div class="card">
      <h1 style="margin:0 0 4px">PP Calculator</h1>
      <div class="muted">Live performance calculation matching the server PP formula.</div>
      <div class="row" style="margin-top:14px">
        <div><label>Constant</label><input type="number" step="0.1" value="\${esc(state.pp.rating)}" oninput="state.pp.rating=Number(this.value);render()"></div>
        <div>
          <label>Difficulty</label>
          <select onchange="state.pp.difficulty=this.value;render()">
            <option value="MASTER" \${state.pp.difficulty==='MASTER'?'selected':''}>MASTER</option>
            <option value="APPEND" \${state.pp.difficulty==='APPEND'?'selected':''}>APPEND</option>
          </select>
        </div>
        <div><label>Chart Level</label><input type="number" value="\${esc(state.pp.playLevel)}" oninput="state.pp.playLevel=Number(this.value);render()"></div>
        <div><label>Speed</label><input type="number" step="0.05" min="0.5" max="2" value="\${esc(state.pp.speed)}" oninput="state.pp.speed=Number(this.value);render()"></div>
      </div>
      <div class="row">
        <div><label>Perfect</label><input type="number" value="\${esc(state.pp.perfect)}" oninput="state.pp.perfect=Number(this.value);render()"></div>
        <div><label>Great</label><input type="number" value="\${esc(state.pp.great)}" oninput="state.pp.great=Number(this.value);render()"></div>
        <div><label>Good</label><input type="number" value="\${esc(state.pp.good)}" oninput="state.pp.good=Number(this.value);render()"></div>
        <div><label>Bad</label><input type="number" value="\${esc(state.pp.bad)}" oninput="state.pp.bad=Number(this.value);render()"></div>
        <div><label>Miss</label><input type="number" value="\${esc(state.pp.miss)}" oninput="state.pp.miss=Number(this.value);render()"></div>
        <div><label>Max Combo</label><input type="number" value="\${esc(state.pp.combo)}" oninput="state.pp.combo=Number(this.value);render()"></div>
      </div>
      \${r.error ? \`<div class="badge pink">\${esc(r.error)}</div>\` : \`
        <div class="grid" style="margin-top:14px">
          <div class="subcard"><div class="muted">Final PP</div><div class="mono" style="font-size:1.5rem;font-weight:800;color:var(--pink)">\${r.pp.toFixed(1)}pp</div></div>
          <div class="subcard"><div class="muted">ARC</div><div class="mono" style="font-size:1.2rem;font-weight:700">\${r.arc.toFixed(4)}</div></div>
          <div class="subcard"><div class="muted">AIM</div><div class="mono" style="font-size:1.2rem;font-weight:700">\${r.aim.toFixed(4)}</div></div>
          <div class="subcard"><div class="muted">SKILL</div><div class="mono" style="font-size:1.2rem;font-weight:700">\${r.skill.toFixed(4)}</div></div>
          <div class="subcard"><div class="muted">Chart Weight</div><div class="mono" style="font-size:1.2rem;font-weight:700">\${r.chartWeight.toFixed(4)}</div></div>
          <div class="subcard"><div class="muted">Adjusted Rating</div><div class="mono" style="font-size:1.2rem;font-weight:700">\${r.chartRating.toFixed(2)}</div></div>
        </div>
      \`}
    </div>
  \`;
}

async function addDirectoryUser(e){
  e.preventDefault();
  const handle = document.getElementById('new-u-handle').value.trim();
  const discordId = document.getElementById('new-u-discord').value.trim();
  const displayName = document.getElementById('new-u-name').value.trim();
  const next = [...state.adminUsers, { handle, discordId, displayName, active: true }];
  try {
    const res = await api('/api/admin/users', { method: 'PUT', body: JSON.stringify({ users: next }) });
    state.adminUsers = res.users || next;
    render();
  } catch (err) {
    alert(err.message);
  }
}

async function saveNewEdition(e){
  e.preventDefault();
  const code = document.getElementById('ed-code').value.trim().toUpperCase();
  const name = document.getElementById('ed-name').value.trim();
  const theme = document.getElementById('ed-theme').value.trim();
  const setsEnabled = document.getElementById('ed-sets').checked;
  const bracketEnabled = document.getElementById('ed-brackets').checked;
  const qualA = Array.from({length:6}, (_, i) => document.getElementById('qa-' + i)?.value.trim() || '');
  const qualB = Array.from({length:6}, (_, i) => document.getElementById('qb-' + i)?.value.trim() || '');
  const grpA = Array.from({length:6}, (_, i) => document.getElementById('ga-' + i)?.value.trim() || '');
  const grpB = Array.from({length:6}, (_, i) => document.getElementById('gb-' + i)?.value.trim() || '');
  const finStd = Array.from({length:4}, (_, i) => document.getElementById('fs-' + i)?.value.trim() || '');
  const finUp = Array.from({length:4}, (_, i) => document.getElementById('fu-' + i)?.value.trim() || '');
  const finLo = Array.from({length:4}, (_, i) => document.getElementById('fl-' + i)?.value.trim() || '');
  const payload = {
    code,
    name,
    theme,
    status: 'active',
    settings: { setsEnabled, bracketEnabled },
    charts: {
      qualification: { A: qualA, B: qualB },
      group: { A: grpA, B: grpB },
      final: { standard: finStd, upper: finUp, lower: finLo },
    },
    groups: [
      { id: 'G1', name: 'Group 1', set: setsEnabled ? 'A' : '' },
      { id: 'G2', name: 'Group 2', set: setsEnabled ? 'B' : '' },
    ],
    periods: {
      spotlight: { start: null, end: null },
      qualification: { start: null, end: null },
      groups: [],
      finals: { start: null, end: null },
    },
    participants: [],
  };
  try {
    await api('/api/admin/championship', { method: 'POST', body: JSON.stringify(payload) });
    const res = await api('/api/admin/championship');
    state.editions = res.editions || [];
    render();
  } catch (err) {
    alert(err.message);
  }
}

function renderAdmin(){
  if (!state.adminToken) {
    return \`
      <div class="card">
        <h1 style="margin:0 0 8px">Admin Login</h1>
        <form onsubmit="loginAdmin(event)" class="row">
          <div><label>Handle</label><input id="adm-handle" value="\${esc(HOST_HANDLE)}"></div>
          <div><label>Admin Key</label><input id="adm-pass" type="password"></div>
          <div style="display:flex;align-items:flex-end"><button class="btn" type="submit">Sign In</button></div>
        </form>
      </div>
    \`;
  }
  return \`
    <div class="card">
      <h1 style="margin:0 0 10px">Admin Panel</h1>
      <div class="tabs-inline">
        \${['editions','participants','results','users'].map(sec => \`
          <button class="btn \${state.adminSection === sec ? '' : 'secondary'}" onclick="state.adminSection='\${sec}';render()">\${sec[0].toUpperCase() + sec.slice(1)}</button>
        \`).join('')}
      </div>
      \${state.adminSection === 'editions' ? \`
        <form onsubmit="saveNewEdition(event)">
          <div class="row">
            <div><label>Code (e.g. W27)</label><input id="ed-code" value="W27" required></div>
            <div><label>Full Name</label><input id="ed-name" value="WINTER 2027" required></div>
            <div><label>Theme</label><input id="ed-theme" placeholder="Edition theme"></div>
          </div>
          <div class="row">
            <label style="display:flex;align-items:center;gap:8px"><input id="ed-sets" type="checkbox" style="width:auto" onchange="render()"> Enable Sets A & B</label>
            <label style="display:flex;align-items:center;gap:8px"><input id="ed-brackets" type="checkbox" style="width:auto" onchange="render()"> Enable Upper/Lower Finals</label>
          </div>
          <h3>Qualification Charts</h3>
          <div class="row">\${Array.from({length:6}, (_, i) => \`<div><label>Qual A #\${i+1}</label><input id="qa-\${i}"></div>\`).join('')}</div>
          \${document.getElementById('ed-sets')?.checked ? \`<div class="row">\${Array.from({length:6}, (_, i) => \`<div><label>Qual B #\${i+1}</label><input id="qb-\${i}"></div>\`).join('')}</div>\` : ''}
          <h3>Group Charts</h3>
          <div class="row">\${Array.from({length:6}, (_, i) => \`<div><label>Group A #\${i+1}</label><input id="ga-\${i}"></div>\`).join('')}</div>
          \${document.getElementById('ed-sets')?.checked ? \`<div class="row">\${Array.from({length:6}, (_, i) => \`<div><label>Group B #\${i+1}</label><input id="gb-\${i}"></div>\`).join('')}</div>\` : ''}
          <h3>Finals Charts</h3>
          \${document.getElementById('ed-brackets')?.checked ? \`
            <div class="row">\${Array.from({length:4}, (_, i) => \`<div><label>Upper #\${i+1}</label><input id="fu-\${i}"></div>\`).join('')}</div>
            <div class="row">\${Array.from({length:4}, (_, i) => \`<div><label>Lower #\${i+1}</label><input id="fl-\${i}"></div>\`).join('')}</div>
          \` : \`
            <div class="row">\${Array.from({length:4}, (_, i) => \`<div><label>Finals #\${i+1}</label><input id="fs-\${i}"></div>\`).join('')}</div>
          \`}
          <button class="btn" type="submit">Create Edition</button>
        </form>
      \` : ''}
      \${state.adminSection === 'users' ? \`
        <form onsubmit="addDirectoryUser(event)" class="row">
          <div><label>Handle</label><input id="new-u-handle" required></div>
          <div><label>Discord UID (optional; required for RankMa)</label><input id="new-u-discord"></div>
          <div><label>Display Name</label><input id="new-u-name"></div>
          <div style="display:flex;align-items:flex-end"><button class="btn" type="submit">Add User</button></div>
        </form>
        <table>
          <thead><tr><th>Handle</th><th>Display Name</th><th>Discord UID</th><th>RankMa</th></tr></thead>
          <tbody>
            \${state.adminUsers.map(u => \`
              <tr>
                <td class="mono">\${esc(u.handle)}</td>
                <td>\${esc(u.displayName || '—')}</td>
                <td class="mono">\${esc(u.discordId || '—')}</td>
                <td>\${u.discordId ? '<span class="badge">Registered</span>' : '<span class="muted">No Discord UID</span>'}</td>
              </tr>
            \`).join('')}
          </tbody>
        </table>
      \` : ''}
      \${(state.adminSection === 'participants' || state.adminSection === 'results') ? \`
        <div class="muted">Select an edition (\${state.editions.length} available) to assign participants from the shared directory, enter SK!LL ratings, or record results.</div>
      \` : ''}
    </div>
  \`;
}

function render(){
  const app = document.getElementById('app');
  if (state.page === 'championship') app.innerHTML = renderChampionship();
  else if (state.page === 'pp') app.innerHTML = renderPP();
  else if (state.page === 'admin') app.innerHTML = renderAdmin();
  else app.innerHTML = renderHome();
}

window.addEventListener('popstate', () => {
  const p = location.pathname;
  if (p.startsWith('/championship')) state.page = 'championship';
  else if (p === '/pp') state.page = 'pp';
  else if (p === '/admin') state.page = 'admin';
  else state.page = 'home';
  renderNav();
  render();
});

loadInitialData();
</script>
</body>
</html>`;
}

function escapeHtml(value: string): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}