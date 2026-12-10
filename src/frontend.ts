import { TOURNAMENT_HOST_HANDLE } from './config.ts'
import type { SiteConfig, SiteLink } from './types.ts'

export const DEFAULT_SITE_CONFIG: SiteConfig = {
    title: 'XX!',
    subtitle: "AXX!A's server",
    description: 'Sonolus multiplayer, ranked matchmaking, and seasonal XX! Championship tournaments.',
    accent: '#ff8ec7',
    serverUrl: 'https://xx.axxia163292.workers.dev',
    sonolusUrl: 'https://open.sonolus.com/xx.axxia163292.workers.dev',
    announcement: '',
    rules: [
        'Keep rooms respectful and avoid intentional disconnects during live rounds.',
        'Tournament rounds must follow the published edition schedule and chart pools.',
        'Ranked Match scores are evaluated automatically using the !NDEX PP system.',
    ],
    links: [
        { label: 'Open in Sonolus', url: 'https://open.sonolus.com/xx.axxia163292.workers.dev' },
        { label: 'Discord Server', url: 'https://discord.com/channels/1434551827017371720' },
    ],
    schedule: [],
    pastEditions: [],
}

function cleanColor(input: unknown, fallback: string): string {
    const val = String(input ?? '').trim()
    return /^#[0-9a-fA-F]{6}$/.test(val) ? val : fallback
}

export function normalizeSiteConfig(raw: unknown): SiteConfig {
    const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
    const linksRaw = Array.isArray(src.links) ? src.links : DEFAULT_SITE_CONFIG.links
    const links: SiteLink[] = linksRaw
        .filter((l): l is Record<string, unknown> => Boolean(l && typeof l === 'object'))
        .map((l) => ({
            label: String(l.label ?? '').trim().slice(0, 60),
            url: String(l.url ?? '').trim().slice(0, 300),
        }))
        .filter((l) => l.label && l.url)
        .slice(0, 12)

    const rulesRaw = Array.isArray(src.rules) ? src.rules : DEFAULT_SITE_CONFIG.rules
    const rules = rulesRaw
        .map((r) => String(r ?? '').trim().slice(0, 300))
        .filter(Boolean)
        .slice(0, 20)

    return {
        title: String(src.title ?? DEFAULT_SITE_CONFIG.title).trim().slice(0, 60) || DEFAULT_SITE_CONFIG.title,
        subtitle: String(src.subtitle ?? DEFAULT_SITE_CONFIG.subtitle).trim().slice(0, 140),
        description: String(src.description ?? DEFAULT_SITE_CONFIG.description).trim().slice(0, 600),
        accent: cleanColor(src.accent, DEFAULT_SITE_CONFIG.accent),
        serverUrl: String(src.serverUrl ?? DEFAULT_SITE_CONFIG.serverUrl).trim().slice(0, 200),
        sonolusUrl: String(src.sonolusUrl ?? DEFAULT_SITE_CONFIG.sonolusUrl).trim().slice(0, 200),
        announcement: String(src.announcement ?? '').trim().slice(0, 500),
        rules,
        links,
        schedule: Array.isArray(src.schedule) ? src.schedule : [],
        pastEditions: Array.isArray(src.pastEditions) ? src.pastEditions : [],
    }
}

export type SiteRouteHandlers = {
    base: string
    readConfig: () => Promise<SiteConfig>
    getImage: (keys: string[]) => Promise<R2ObjectBody | null>
}

const APP_SHELL_PATHS = new Set([
    '/',
    '/home',
    '/ranked',
    '/ranked/standings',
    '/ranked/performances',
    '/ranked/championship',
    '/ranked/pp',
    '/championship',
    '/pp',
    '/settings',
    '/admin',
])

export async function handleSiteRoute(
    path: string,
    method: string,
    handlers: SiteRouteHandlers,
): Promise<Response | null> {
    if (method !== 'GET') return null

    if (path === '/favicon.ico' || path === '/assets/icon.png') {
        const icon = await handlers.getImage(['server/XX!.png', 'server/icon.png'])
        if (!icon) return new Response(null, { status: 404 })
        return new Response(icon.body, {
            headers: {
                'Content-Type': icon.httpMetadata?.contentType ?? 'image/png',
                'Cache-Control': 'public, max-age=3600',
            },
        })
    }

    const isChampDetail = /^\/championship\/[^/]+(?:\/[^/]+)?$/.test(path)
    if (!APP_SHELL_PATHS.has(path) && !isChampDetail) {
        return null
    }

    const config = await handlers.readConfig()
    return new Response(renderAppHtml(config, handlers.base), {
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
        },
    })
}

function escapeHtml(str: string): string {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
}

function renderAppHtml(config: SiteConfig, baseUrl: string): string {
    const safeTitle = escapeHtml(config.title || 'XX!')
    const safeSubtitle = escapeHtml(config.subtitle || '')
    const hostHandle = escapeHtml(TOURNAMENT_HOST_HANDLE)
    const initialJson = JSON.stringify({
        config,
        baseUrl,
        hostHandle: TOURNAMENT_HOST_HANDLE,
    }).replace(/</g, '\\u003c')

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${safeTitle} — Sonolus Multiplayer &amp; Ranked</title>
<meta name="description" content="${safeSubtitle}">
<link rel="icon" href="/assets/icon.png">
<style>
:root {
  --bg: #0f111a;
  --bg-elev: #171a27;
  --bg-card: #1d2133;
  --bg-input: #131622;
  --border: rgba(255,255,255,0.09);
  --border-strong: rgba(255,255,255,0.18);
  --text: #f4f6fb;
  --text-dim: #9aa3be;
  --accent: ${escapeHtml(config.accent || '#ff8ec7')};
  --accent-soft: rgba(255, 142, 199, 0.16);
  --mint: #5ce6b8;
  --mint-soft: rgba(92, 230, 184, 0.16);
  --gold: #ffd166;
  --danger: #ff6b81;
  --radius: 14px;
  --radius-sm: 9px;
}
@media (prefers-color-scheme: light) {
  :root[data-theme="system"] {
    --bg: #f5f7fc;
    --bg-elev: #ffffff;
    --bg-card: #ffffff;
    --bg-input: #eef1f8;
    --border: rgba(18,24,44,0.1);
    --border-strong: rgba(18,24,44,0.2);
    --text: #15192b;
    --text-dim: #5c6682;
    --accent-soft: rgba(232, 92, 164, 0.12);
    --mint-soft: rgba(24, 179, 128, 0.12);
  }
}
:root[data-theme="light"] {
  --bg: #f5f7fc;
  --bg-elev: #ffffff;
  --bg-card: #ffffff;
  --bg-input: #eef1f8;
  --border: rgba(18,24,44,0.1);
  --border-strong: rgba(18,24,44,0.2);
  --text: #15192b;
  --text-dim: #5c6682;
  --accent-soft: rgba(232, 92, 164, 0.12);
  --mint-soft: rgba(24, 179, 128, 0.12);
}
* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--text);
  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
button, input, select, textarea {
  font: inherit;
  color: inherit;
}
.topbar {
  position: sticky;
  top: 0;
  z-index: 30;
  background: color-mix(in srgb, var(--bg-elev) 88%, transparent);
  backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--border);
}
.topbar-inner {
  max-width: 1080px;
  margin: 0 auto;
  padding: 12px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 11px;
  cursor: pointer;
}
.brand-badge {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, var(--accent), #8b7bff);
  display: grid;
  place-items: center;
  font-weight: 800;
  color: #111;
  font-size: 15px;
  overflow: hidden;
}
.brand-badge img { width: 100%; height: 100%; object-fit: cover; }
.brand-title { font-weight: 800; font-size: 17px; letter-spacing: -0.02em; }
.brand-sub { font-size: 12px; color: var(--text-dim); }
.top-actions { display: flex; gap: 8px; align-items: center; }

.container {
  max-width: 1080px;
  margin: 0 auto;
  padding: 20px 18px 96px;
}
.page { display: none; }
.page.active { display: block; }

.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 18px;
  margin-bottom: 16px;
}
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.card-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
}
.muted { color: var(--text-dim); font-size: 13px; }

.hero {
  background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 18%, var(--bg-card)), var(--bg-card));
  border: 1px solid var(--border);
  border-radius: 18px;
  padding: 24px 22px;
  margin-bottom: 18px;
}
.hero h1 { margin: 0 0 6px; font-size: 26px; letter-spacing: -0.03em; }
.hero p { margin: 0 0 16px; color: var(--text-dim); max-width: 680px; }
.hero-btns { display: flex; flex-wrap: wrap; gap: 10px; }

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 9px 15px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-elev);
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
  transition: transform .08s ease, background .15s ease, border-color .15s ease;
}
.btn:hover { border-color: var(--accent); text-decoration: none; }
.btn:active { transform: scale(0.98); }
.btn-primary {
  background: var(--accent);
  color: #14151f;
  border-color: transparent;
}
.btn-primary:hover { filter: brightness(1.06); }
.btn-mint {
  background: var(--mint-soft);
  border-color: color-mix(in srgb, var(--mint) 45%, transparent);
  color: var(--mint);
}
.btn-danger {
  background: rgba(255, 107, 129, 0.14);
  border-color: rgba(255, 107, 129, 0.4);
  color: var(--danger);
}
.btn-sm { padding: 6px 11px; font-size: 12px; }

.subtabs {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 16px;
  background: var(--bg-elev);
  padding: 5px;
  border-radius: 12px;
  border: 1px solid var(--border);
}
.subtab {
  flex: 1 1 auto;
  min-width: 110px;
  padding: 8px 14px;
  border-radius: 9px;
  border: none;
  background: transparent;
  color: var(--text-dim);
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
  text-align: center;
}
.subtab.active {
  background: var(--accent-soft);
  color: var(--accent);
}

.grid-2 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
  gap: 14px;
}
.grid-3 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-bottom: 12px;
}
.field label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-dim);
}
.input, select.input, textarea.input {
  width: 100%;
  padding: 9px 11px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--bg-input);
  color: var(--text);
  outline: none;
}
.input:focus { border-color: var(--accent); }
textarea.input { min-height: 82px; resize: vertical; }

.badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  background: var(--accent-soft);
  color: var(--accent);
}
.badge-mint { background: var(--mint-soft); color: var(--mint); }
.badge-gold { background: rgba(255, 209, 102, 0.16); color: var(--gold); }
.badge-dim { background: rgba(154, 163, 190, 0.14); color: var(--text-dim); }

.scroll-list {
  max-height: 460px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-right: 4px;
}
.row-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 13px;
  border-radius: 10px;
  background: var(--bg-elev);
  border: 1px solid var(--border);
}
.row-left {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
  flex: 1;
}
.jacket {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  object-fit: cover;
  flex-shrink: 0;
  background: var(--bg-input);
}
.marquee-wrap {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-weight: 600;
  font-size: 14px;
}
.rank-num {
  width: 30px;
  font-weight: 800;
  font-size: 14px;
  color: var(--text-dim);
  text-align: center;
  flex-shrink: 0;
}
.rank-num.top1 { color: var(--gold); }
.rank-num.top2 { color: #d8e1f0; }
.rank-num.top3 { color: #e2a478; }

.pp-result-box {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 10px;
  margin-top: 14px;
}
.stat-tile {
  background: var(--bg-elev);
  border: 1px solid var(--border);
  border-radius: 11px;
  padding: 12px;
}
.stat-label { font-size: 11px; color: var(--text-dim); text-transform: uppercase; font-weight: 700; }
.stat-value { font-size: 20px; font-weight: 800; margin-top: 3px; }
.stat-value.ap {
  background: linear-gradient(90deg, #ff8ec7, #7ce8ff, #8bffb8);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
.stat-value.fc { color: var(--mint); }

.bottom-nav {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 40;
  background: color-mix(in srgb, var(--bg-elev) 92%, transparent);
  backdrop-filter: blur(16px);
  border-top: 1px solid var(--border);
  display: flex;
  justify-content: center;
  padding: 6px 12px calc(6px + env(safe-area-inset-bottom));
}
.bottom-nav-inner {
  width: 100%;
  max-width: 560px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}
.nav-btn {
  border: none;
  background: transparent;
  color: var(--text-dim);
  padding: 8px 6px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
}
.nav-btn.active {
  background: var(--accent-soft);
  color: var(--accent);
}
.toast {
  position: fixed;
  bottom: 78px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--bg-card);
  border: 1px solid var(--accent);
  color: var(--text);
  padding: 9px 16px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  z-index: 60;
  box-shadow: 0 10px 30px rgba(0,0,0,0.35);
  display: none;
}
.toast.show { display: block; }
table.clean-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
table.clean-table th, table.clean-table td {
  text-align: left;
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
}
table.clean-table th {
  color: var(--text-dim);
  font-size: 11px;
  text-transform: uppercase;
}
</style>
</head>
<body>
<header class="topbar">
  <div class="topbar-inner">
    <div class="brand" id="brandHomeBtn">
      <div class="brand-badge"><img src="/assets/icon.png" alt="XX!" onerror="this.remove();this.parentElement.textContent='XX!'"></div>
      <div>
        <div class="brand-title" id="siteTitle">${safeTitle}</div>
        <div class="brand-sub" id="siteSubtitle">${safeSubtitle}</div>
      </div>
    </div>
    <div class="top-actions">
      <a class="btn btn-primary btn-sm" id="openSonolusTop" href="${escapeHtml(config.sonolusUrl)}" target="_blank" rel="noopener">Open in Sonolus</a>
    </div>
  </div>
</header>

<main class="container">
  <!-- HOME PAGE -->
  <section class="page active" id="page-home">
    <div class="hero">
      <h1 id="heroTitle">${safeTitle}</h1>
      <p id="heroDesc">${escapeHtml(config.description || '')}</p>
      <div class="hero-btns">
        <a class="btn btn-primary" id="heroSonolusBtn" href="${escapeHtml(config.sonolusUrl)}" target="_blank" rel="noopener">Play on Sonolus</a>
        <button class="btn" type="button" data-nav="ranked" data-subtab="standings">Ranked Standings</button>
        <button class="btn" type="button" data-nav="ranked" data-subtab="championship">XX! Championship</button>
        <button class="btn" type="button" data-nav="ranked" data-subtab="pp">PP Calculator</button>
      </div>
    </div>

    <div class="card" id="announcementBanner" style="display:none;border-color:var(--accent)">
      <div class="card-header" style="margin-bottom:6px">
        <span class="badge">Notice</span>
      </div>
      <div id="announcementText"></div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Live Multiplayer Rooms</h2>
          <button class="btn btn-sm" type="button" id="refreshHomeBtn">Refresh</button>
        </div>
        <div id="homeRoomsList" class="scroll-list"><div class="muted">Loading rooms…</div></div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Latest Posts &amp; Results</h2>
        </div>
        <div id="homePostsList" class="scroll-list"><div class="muted">Loading posts…</div></div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header"><h2 class="card-title">Server Rules</h2></div>
        <ul id="homeRulesList" style="margin:0;padding-left:18px;color:var(--text-dim);font-size:13px"></ul>
      </div>
      <div class="card">
        <div class="card-header"><h2 class="card-title">Quick Links</h2></div>
        <div id="homeLinksList" style="display:flex;flex-wrap:wrap;gap:8px"></div>
      </div>
    </div>
  </section>

  <!-- RANKED PAGE (Standings | Top performances | Championship | PP) -->
  <section class="page" id="page-ranked">
    <div class="subtabs" id="rankedSubtabs">
      <button class="subtab active" type="button" data-subtab="standings">Standings</button>
      <button class="subtab" type="button" data-subtab="performances">Top performances</button>
      <button class="subtab" type="button" data-subtab="championship">Championship</button>
      <button class="subtab" type="button" data-subtab="pp">PP</button>
    </div>

    <!-- SUBTAB: STANDINGS -->
    <div class="ranked-pane" id="pane-standings">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">!NDEX Ranked Standings</h2>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <select class="input" id="rankedSeasonSelect" style="width:auto;min-width:160px"></select>
            <button class="btn btn-sm" type="button" id="refreshStandingsBtn">Refresh</button>
          </div>
        </div>
        <div id="standingsList" class="scroll-list"><div class="muted">Loading standings…</div></div>
      </div>
    </div>

    <!-- SUBTAB: TOP PERFORMANCES -->
    <div class="ranked-pane" id="pane-performances" style="display:none">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Top Performances</h2>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <input class="input" id="perfHandleFilter" placeholder="Filter by handle (e.g. 163292)" style="width:200px">
            <button class="btn btn-sm btn-primary" type="button" id="filterPerfBtn">Filter</button>
          </div>
        </div>
        <div id="performancesList" class="scroll-list"><div class="muted">Loading top performances…</div></div>
      </div>
    </div>

    <!-- SUBTAB: CHAMPIONSHIP -->
    <div class="ranked-pane" id="pane-championship" style="display:none">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">XX! Championship</h2>
            <div class="muted">Official seasonal tournaments, chart pools, and participant SK!LL standings</div>
          </div>
          <select class="input" id="publicChampSelect" style="width:auto;min-width:190px"></select>
        </div>
        <div id="publicChampContent"><div class="muted">Loading championship editions…</div></div>
      </div>
    </div>

    <!-- SUBTAB: PP CALCULATOR -->
    <div class="ranked-pane" id="pane-pp" style="display:none">
      <div class="card" id="ppCalculatorPanel">
        <div class="card-header">
          <div>
            <h2 class="card-title">XX! PP Calculator</h2>
            <div class="muted">Calculate exact !NDEX Performance Points from chart constant and judgment breakdown</div>
          </div>
          <span class="badge badge-mint">!NDEX Formula</span>
        </div>

        <div class="grid-3">
          <div class="field">
            <label for="ppConstant">Chart Constant / Level</label>
            <input class="input" id="ppConstant" type="number" step="0.1" min="1" max="50" value="32.4">
          </div>
          <div class="field">
            <label for="ppNoteCount">Total Note Count</label>
            <input class="input" id="ppNoteCount" type="number" step="1" min="1" max="50000" value="1450">
          </div>
          <div class="field">
            <label for="ppDifficulty">Difficulty</label>
            <select class="input" id="ppDifficulty">
              <option value="APPEND">APPEND</option>
              <option value="MASTER" selected>MASTER</option>
              <option value="EXPERT">EXPERT</option>
              <option value="HARD">HARD</option>
              <option value="NORMAL">NORMAL</option>
              <option value="EASY">EASY</option>
            </select>
          </div>
        </div>

        <div class="grid-3">
          <div class="field">
            <label for="ppPerfect">PERFECT</label>
            <input class="input" id="ppPerfect" type="number" step="1" min="0" value="1435">
          </div>
          <div class="field">
            <label for="ppGreat">GREAT</label>
            <input class="input" id="ppGreat" type="number" step="1" min="0" value="15">
          </div>
          <div class="field">
            <label for="ppGood">GOOD</label>
            <input class="input" id="ppGood" type="number" step="1" min="0" value="0">
          </div>
          <div class="field">
            <label for="ppBad">BAD</label>
            <input class="input" id="ppBad" type="number" step="1" min="0" value="0">
          </div>
          <div class="field">
            <label for="ppMiss">MISS</label>
            <input class="input" id="ppMiss" type="number" step="1" min="0" value="0">
          </div>
          <div class="field">
            <label for="ppCombo">Max Combo</label>
            <input class="input" id="ppCombo" type="number" step="1" min="0" value="1450">
          </div>
        </div>

        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:4px">
          <button class="btn btn-primary" type="button" id="ppCalcBtn">Calculate PP</button>
          <button class="btn btn-sm" type="button" id="ppFillApBtn">Set All Perfect</button>
          <span class="muted" id="ppValidationMsg"></span>
        </div>

        <div class="pp-result-box" id="ppResultBox">
          <div class="stat-tile">
            <div class="stat-label">Total PP</div>
            <div class="stat-value fc" id="ppOutTotal">—</div>
          </div>
          <div class="stat-tile">
            <div class="stat-label">Accuracy</div>
            <div class="stat-value" id="ppOutAcc">—</div>
          </div>
          <div class="stat-tile">
            <div class="stat-label">Status</div>
            <div class="stat-value" id="ppOutClear">—</div>
          </div>
          <div class="stat-tile">
            <div class="stat-label">Base / Acc / Combo</div>
            <div class="stat-value" style="font-size:14px" id="ppOutParts">—</div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- SETTINGS PAGE -->
  <section class="page" id="page-settings">
    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Appearance &amp; Preferences</h2>
      </div>
      <div class="field" style="max-width:280px">
        <label for="themeSelect">Color Theme</label>
        <select class="input" id="themeSelect">
          <option value="system">System Default</option>
          <option value="dark">Dark</option>
          <option value="light">Light</option>
        </select>
      </div>
    </div>

    <!-- ADMIN AUTHENTICATION -->
    <div class="card" id="adminLoginCard">
      <div class="card-header">
        <h2 class="card-title">Administrator</h2>
        <span class="badge badge-dim" id="adminAuthStatus">Signed out</span>
      </div>
      <div id="adminLoginForm">
        <div class="grid-2">
          <div class="field">
            <label for="adminHandleInput">Host Handle</label>
            <input class="input" id="adminHandleInput" value="${hostHandle}">
          </div>
          <div class="field">
            <label for="adminPassInput">Admin Password</label>
            <input class="input" id="adminPassInput" type="password" placeholder="RANKING_ADMIN_KEY">
          </div>
        </div>
        <button class="btn btn-primary" type="button" id="adminLoginBtn">Sign in as Administrator</button>
      </div>
      <div id="adminLoggedInBar" style="display:none;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <div class="muted">Authenticated as <strong id="adminSignedHandle">${hostHandle}</strong></div>
        <button class="btn btn-danger btn-sm" type="button" id="adminLogoutBtn">Sign out</button>
      </div>
    </div>

    <!-- ADMIN WORKSPACE -->
    <div id="adminWorkspace" style="display:none">
      <div class="subtabs" id="adminSubtabs">
        <button class="subtab active" type="button" data-admintab="championship">Championship</button>
        <button class="subtab" type="button" data-admintab="users">User Directory</button>
        <button class="subtab" type="button" data-admintab="site">Site &amp; Posts</button>
      </div>

      <!-- ADMIN TAB 1: CHAMPIONSHIP -->
      <div class="admin-pane" id="admin-pane-championship">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Championship Editions</h2>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <select class="input" id="adminChampSelect" style="width:auto;min-width:190px"></select>
              <button class="btn btn-sm btn-mint" type="button" id="newChampBtn">+ New Edition</button>
              <button class="btn btn-sm btn-danger" type="button" id="deleteChampBtn">Delete</button>
            </div>
          </div>

          <div class="grid-3">
            <div class="field">
              <label for="edCode">Edition Code (e.g. W27)</label>
              <input class="input" id="edCode" placeholder="W27">
            </div>
            <div class="field">
              <label for="edName">Edition Name</label>
              <input class="input" id="edName" placeholder="WINTER 2027">
            </div>
            <div class="field">
              <label for="edStatus">Status</label>
              <select class="input" id="edStatus">
                <option value="upcoming">Upcoming</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div class="field">
            <label for="edTheme">Theme / Subtitle</label>
            <input class="input" id="edTheme" placeholder="e.g. Nightcord &amp; High-Speed Technical">
          </div>

          <div style="display:flex;gap:18px;flex-wrap:wrap;margin:10px 0 14px">
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;cursor:pointer">
              <input type="checkbox" id="edSetsEnabled"> Enable Sets A &amp; B (12 Qualification + 12 Group charts)
            </label>
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;cursor:pointer">
              <input type="checkbox" id="edBracketEnabled"> Enable Upper &amp; Lower Bracket Finals (8 Final charts)
            </label>
          </div>

          <h3 style="font-size:14px;margin:14px 0 8px">Phase Periods (Start / End)</h3>
          <div class="grid-3">
            <div class="field">
              <label>Spotlight Start</label>
              <input class="input" id="perSpotStart" type="datetime-local">
            </div>
            <div class="field">
              <label>Spotlight End</label>
              <input class="input" id="perSpotEnd" type="datetime-local">
            </div>
            <div class="field">
              <label>Qualification Start</label>
              <input class="input" id="perQualStart" type="datetime-local">
            </div>
            <div class="field">
              <label>Qualification End</label>
              <input class="input" id="perQualEnd" type="datetime-local">
            </div>
            <div class="field">
              <label>Finals Start</label>
              <input class="input" id="perFinStart" type="datetime-local">
            </div>
            <div class="field">
              <label>Finals End</label>
              <input class="input" id="perFinEnd" type="datetime-local">
            </div>
          </div>

          <h3 style="font-size:14px;margin:14px 0 8px">Groups &amp; Group Periods</h3>
          <div id="adminGroupsContainer"></div>
          <button class="btn btn-sm" type="button" id="addGroupBtn" style="margin-bottom:14px">+ Add Group</button>

          <h3 style="font-size:14px;margin:14px 0 8px">Chart Pools (Sonolus Level URLs)</h3>
          <div id="adminChartsContainer"></div>

          <div style="display:flex;gap:10px;margin-top:14px">
            <button class="btn btn-primary" type="button" id="saveEditionBtn">Save Edition Settings &amp; Charts</button>
          </div>
        </div>

        <!-- PARTICIPANTS & MANUAL SK!LL -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Participants &amp; Manual SK!LL Ratings</h2>
              <div class="muted">Add participants by handle (no Discord UID required), assign group/set, and set manual SK!LL rating</div>
            </div>
            <button class="btn btn-sm btn-mint" type="button" id="addParticipantBtn">+ Add Participant</button>
          </div>
          <div id="adminParticipantsContainer"></div>
          <button class="btn btn-primary" type="button" id="saveParticipantsBtn" style="margin-top:12px">Save Participants &amp; SK!LL</button>
        </div>

        <!-- PHASE RESULTS -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Participant Phase Results</h2>
              <div class="muted">Select a participant to record or edit scores &amp; placements per phase</div>
            </div>
            <select class="input" id="resultParticipantSelect" style="width:auto;min-width:200px"></select>
          </div>
          <div id="adminResultsContainer"></div>
          <div style="display:flex;gap:8px;margin-top:12px">
            <button class="btn btn-sm" type="button" id="addResultRowBtn">+ Add Result Entry</button>
            <button class="btn btn-primary" type="button" id="saveResultsBtn">Save Participant Results</button>
          </div>
        </div>
      </div>

      <!-- ADMIN TAB 2: SHARED USER DIRECTORY -->
      <div class="admin-pane" id="admin-pane-users" style="display:none">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Shared User Directory</h2>
              <div class="muted">Discord ID is required for Ranked Match (!NDEX) registration, optional for Championship-only players</div>
            </div>
            <button class="btn btn-sm btn-mint" type="button" id="addDirUserBtn">+ Add User</button>
          </div>
          <div id="adminUsersContainer"></div>
          <button class="btn btn-primary" type="button" id="saveDirUsersBtn" style="margin-top:12px">Save User Directory</button>
        </div>
      </div>

      <!-- ADMIN TAB 3: SITE & POSTS -->
      <div class="admin-pane" id="admin-pane-site" style="display:none">
        <div class="card">
          <div class="card-header"><h2 class="card-title">Website Configuration</h2></div>
          <div class="grid-2">
            <div class="field"><label>Server Title</label><input class="input" id="cfgTitle"></div>
            <div class="field"><label>Accent Color</label><input class="input" id="cfgAccent" type="color"></div>
          </div>
          <div class="field"><label>Subtitle</label><input class="input" id="cfgSubtitle"></div>
          <div class="field"><label>Description</label><textarea class="input" id="cfgDesc"></textarea></div>
          <div class="field"><label>Notice Banner (leave empty to hide)</label><input class="input" id="cfgAnnouncement"></div>
          <button class="btn btn-primary" type="button" id="saveSiteCfgBtn">Save Website Settings</button>
        </div>
      </div>
    </div>
  </section>
</main>

<nav class="bottom-nav">
  <div class="bottom-nav-inner">
    <button class="nav-btn active" type="button" data-page="home">
      <span>Home</span>
    </button>
    <button class="nav-btn" type="button" data-page="ranked">
      <span>Ranked</span>
    </button>
    <button class="nav-btn" type="button" data-page="settings">
      <span>Settings</span>
    </button>
  </div>
</nav>

<div class="toast" id="toast"></div>

<script id="boot-data" type="application/json">${initialJson}</script>
<script>
(() => {
  const boot = JSON.parse(document.getElementById('boot-data').textContent || '{}');
  let adminToken = localStorage.getItem('xx_admin_token') || '';
  let publicEditions = [];
  let adminEditions = [];
  let selectedAdminCode = '';
  let directoryUsers = [];

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function applyTheme(theme) {
    const val = ['system', 'dark', 'light'].includes(theme) ? theme : 'system';
    document.documentElement.setAttribute('data-theme', val);
    localStorage.setItem('xx_theme', val);
    if ($('themeSelect')) $('themeSelect').value = val;
  }
  applyTheme(localStorage.getItem('xx_theme') || 'system');
  $('themeSelect').addEventListener('change', (e) => applyTheme(e.target.value));

  function setPage(page, subtab) {
    document.querySelectorAll('.page').forEach((p) => p.classList.toggle('active', p.id === 'page-' + page));
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.page === page));

    if (page === 'ranked') {
      const targetSub = subtab || 'standings';
      setRankedSubtab(targetSub, false);
    } else {
      history.replaceState(null, '', page === 'home' ? '/' : '/' + page);
    }
  }

  function setRankedSubtab(subtab, pushUrl = true) {
    const valid = ['standings', 'performances', 'championship', 'pp'].includes(subtab) ? subtab : 'standings';
    document.querySelectorAll('#rankedSubtabs .subtab').forEach((b) => {
      b.classList.toggle('active', b.dataset.subtab === valid);
    });
    document.querySelectorAll('.ranked-pane').forEach((p) => {
      p.style.display = p.id === 'pane-' + valid ? 'block' : 'none';
    });
    if (pushUrl) {
      history.replaceState(null, '', valid === 'standings' ? '/ranked' : '/ranked/' + valid);
    }
    if (valid === 'standings') loadStandings();
    if (valid === 'performances') loadPerformances();
    if (valid === 'championship') loadPublicChampionships();
    if (valid === 'pp') runPPCalculation();
  }

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => setPage(btn.dataset.page));
  });
  $('brandHomeBtn').addEventListener('click', () => setPage('home'));
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => setPage(btn.dataset.nav, btn.dataset.subtab));
  });
  document.querySelectorAll('#rankedSubtabs .subtab').forEach((btn) => {
    btn.addEventListener('click', () => setRankedSubtab(btn.dataset.subtab));
  });

  // HOME DATA
  async function loadHome() {
    try {
      const res = await fetch('/api/site');
      const data = await res.json();
      const cfg = data.settings || boot.config || {};
      $('siteTitle').textContent = cfg.title || 'XX!';
      $('siteSubtitle').textContent = cfg.subtitle || '';
      $('heroTitle').textContent = cfg.title || 'XX!';
      $('heroDesc').textContent = cfg.description || '';
      if (cfg.announcement) {
        $('announcementBanner').style.display = 'block';
        $('announcementText').textContent = cfg.announcement;
      } else {
        $('announcementBanner').style.display = 'none';
      }
      $('homeRulesList').innerHTML = (cfg.rules || []).map((r) => '<li style="margin-bottom:6px">' + esc(r) + '</li>').join('') || '<li>No rules configured.</li>';
      $('homeLinksList').innerHTML = (cfg.links || []).map((l) => '<a class="btn btn-sm" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>').join('');

      const rooms = data.rooms || [];
      $('homeRoomsList').innerHTML = rooms.length
        ? rooms.map((r) => '<div class="row-item"><div class="row-left"><div style="min-width:0"><div class="marquee-wrap">' + esc(r.title) + '</div><div class="muted">' + esc(r.subtitle) + ' · Host: ' + esc(r.master) + '</div></div></div><span class="badge">Live</span></div>').join('')
        : '<div class="muted">No public rooms open right now.</div>';

      const posts = data.posts || [];
      $('homePostsList').innerHTML = posts.length
        ? posts.slice(0, 12).map((p) => '<div class="row-item"><div style="min-width:0;flex:1"><div style="display:flex;gap:6px;align-items:center;margin-bottom:3px"><span class="badge badge-dim">' + esc(p.category) + '</span><strong style="font-size:14px">' + esc(p.title) + '</strong></div><div class="muted" style="white-space:pre-line">' + esc(p.description) + '</div></div></div>').join('')
        : '<div class="muted">No posts published yet.</div>';
    } catch (e) {
      $('homeRoomsList').innerHTML = '<div class="muted">Could not load live server status.</div>';
    }
  }
  $('refreshHomeBtn').addEventListener('click', loadHome);

  // RANKED STANDINGS & PERFORMANCES
  async function loadSeasons() {
    try {
      const res = await fetch('/api/ranked/seasons');
      const data = await res.json();
      const seasons = data.seasons || [];
      $('rankedSeasonSelect').innerHTML = seasons.map((s) => '<option value="' + esc(s.id) + '">' + esc(s.label) + '</option>').join('');
    } catch {}
  }

  async function loadStandings() {
    const season = $('rankedSeasonSelect').value || '';
    $('standingsList').innerHTML = '<div class="muted">Loading standings…</div>';
    try {
      const res = await fetch('/api/ranked' + (season ? '?season=' + encodeURIComponent(season) : ''));
      const data = await res.json();
      const list = data.players || data.items || [];
      if (!list.length) {
        $('standingsList').innerHTML = '<div class="muted">No ranked standings recorded for this season yet.</div>';
        return;
      }
      $('standingsList').innerHTML = list.map((p, idx) => {
        const rank = p.rank || idx + 1;
        const topCls = rank === 1 ? 'top1' : rank === 2 ? 'top2' : rank === 3 ? 'top3' : '';
        return '<div class="row-item"><div class="row-left"><div class="rank-num ' + topCls + '">#' + rank + '</div><div><div class="marquee-wrap">' + esc(p.name || p.handle) + ' <span class="muted">#' + esc(p.handle) + '</span></div><div class="muted">!NDEX ' + esc(p.index) + ' · ' + esc(p.wins ?? 0) + 'W / ' + esc(p.losses ?? 0) + 'L</div></div></div><div style="text-align:right"><div style="font-weight:800;color:var(--mint)">' + Number(p.totalPP || 0).toFixed(2) + ' PP</div></div></div>';
      }).join('');
    } catch {
      $('standingsList').innerHTML = '<div class="muted">Standings unavailable.</div>';
    }
  }
  $('rankedSeasonSelect').addEventListener('change', loadStandings);
  $('refreshStandingsBtn').addEventListener('click', loadStandings);

  async function loadPerformances() {
    const season = $('rankedSeasonSelect').value || '';
    const handle = $('perfHandleFilter').value.trim();
    const qs = new URLSearchParams();
    if (season) qs.set('season', season);
    if (handle) qs.set('handle', handle);
    $('performancesList').innerHTML = '<div class="muted">Loading performances…</div>';
    try {
      const res = await fetch('/api/top-performance?' + qs.toString());
      const data = await res.json();
      const list = data.performances || data.items || [];
      if (!list.length) {
        $('performancesList').innerHTML = '<div class="muted">No performances found.</div>';
        return;
      }
      $('performancesList').innerHTML = list.map((item, idx) => {
        const img = item.coverUrl ? '<img class="jacket" src="' + esc(item.coverUrl) + '" alt="">' : '<div class="jacket"></div>';
        return '<div class="row-item"><div class="row-left"><div class="rank-num">#' + (idx + 1) + '</div>' + img + '<div style="min-width:0"><div class="marquee-wrap">' + esc(item.chartTitle || item.chartKey) + '</div><div class="muted">' + esc(item.name || item.handle) + ' #' + esc(item.handle) + ' · ' + esc(item.difficulty) + ' (' + esc(item.constant) + ')</div></div></div><div style="text-align:right"><div style="font-weight:800;color:var(--mint)">' + Number(item.pp || 0).toFixed(2) + ' PP</div><div class="muted">' + esc(item.perfect) + '-' + esc(item.great) + '-' + esc(item.good) + '-' + esc(item.miss) + '</div></div></div>';
      }).join('');
    } catch {
      $('performancesList').innerHTML = '<div class="muted">Could not load performances.</div>';
    }
  }
  $('filterPerfBtn').addEventListener('click', loadPerformances);

  // PUBLIC CHAMPIONSHIP
  async function loadPublicChampionships() {
    try {
      const res = await fetch('/api/championship');
      const data = await res.json();
      publicEditions = data.editions || [];
      if (!publicEditions.length) {
        $('publicChampSelect').innerHTML = '<option value="">No editions</option>';
        $('publicChampContent').innerHTML = '<div class="muted">No championship editions have been published yet.</div>';
        return;
      }
      const prev = $('publicChampSelect').value;
      $('publicChampSelect').innerHTML = publicEditions.map((e) => '<option value="' + esc(e.code) + '">' + esc(e.name) + ' (' + esc(e.code) + ')</option>').join('');
      if (prev && publicEditions.some((e) => e.code === prev)) $('publicChampSelect').value = prev;
      renderPublicEdition($('publicChampSelect').value);
    } catch {
      $('publicChampContent').innerHTML = '<div class="muted">Failed to load championship data.</div>';
    }
  }
  $('publicChampSelect').addEventListener('change', (e) => renderPublicEdition(e.target.value));

  function fmtDate(ts) {
    if (!ts) return 'TBD';
    try { return new Date(ts).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); } catch { return 'TBD'; }
  }

  function renderChartGroup(title, charts) {
    if (!charts || !charts.length) return '';
    return '<div style="margin-bottom:14px"><div style="font-weight:700;font-size:13px;margin-bottom:6px;color:var(--accent)">' + esc(title) + '</div><div class="scroll-list" style="max-height:260px">' +
      charts.map((c) => '<div class="row-item"><div><strong>' + esc(c.slot) + '</strong> · ' + esc(c.title || c.url || 'Unassigned') + '</div><div class="muted">' + (c.constant ? 'CC ' + esc(c.constant) : (c.playLevel ? 'Lvl ' + esc(c.playLevel) : '')) + '</div></div>').join('') +
      '</div></div>';
  }

  function renderPublicEdition(code) {
    const ed = publicEditions.find((e) => e.code === code) || publicEditions[0];
    if (!ed) return;
    const sortedParticipants = [...(ed.participants || [])].sort((a, b) => (b.skill ?? -1) - (a.skill ?? -1));

    const qualHtml = ed.settings?.setsEnabled
      ? renderChartGroup('Qualification — Set A', ed.charts?.qualification?.A) + renderChartGroup('Qualification — Set B', ed.charts?.qualification?.B)
      : renderChartGroup('Qualification Pool', ed.charts?.qualification?.A);

    const groupHtml = ed.settings?.setsEnabled
      ? renderChartGroup('Group Stage — Set A', ed.charts?.group?.A) + renderChartGroup('Group Stage — Set B', ed.charts?.group?.B)
      : renderChartGroup('Group Stage Pool', ed.charts?.group?.A);

    const finalHtml = ed.settings?.bracketEnabled
      ? renderChartGroup('Finals — Upper Bracket', ed.charts?.final?.upper) + renderChartGroup('Finals — Lower Bracket', ed.charts?.final?.lower)
      : renderChartGroup('Finals Pool', ed.charts?.final?.standard);

    $('publicChampContent').innerHTML =
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px">' +
        '<span class="badge">' + esc(ed.currentPhase || ed.status) + '</span>' +
        (ed.settings?.setsEnabled ? '<span class="badge badge-mint">Sets A &amp; B</span>' : '') +
        (ed.settings?.bracketEnabled ? '<span class="badge badge-gold">Upper / Lower Bracket</span>' : '') +
        (ed.theme ? '<span class="muted">' + esc(ed.theme) + '</span>' : '') +
      '</div>' +
      '<div class="grid-3" style="margin-bottom:16px">' +
        '<div class="stat-tile"><div class="stat-label">Spotlight</div><div style="font-size:12px;margin-top:4px">' + fmtDate(ed.periods?.spotlight?.start) + ' → ' + fmtDate(ed.periods?.spotlight?.end) + '</div></div>' +
        '<div class="stat-tile"><div class="stat-label">Qualification</div><div style="font-size:12px;margin-top:4px">' + fmtDate(ed.periods?.qualification?.start) + ' → ' + fmtDate(ed.periods?.qualification?.end) + '</div></div>' +
        '<div class="stat-tile"><div class="stat-label">Finals</div><div style="font-size:12px;margin-top:4px">' + fmtDate(ed.periods?.finals?.start) + ' → ' + fmtDate(ed.periods?.finals?.end) + '</div></div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div><h3 style="font-size:15px;margin:0 0 10px">Chart Pools</h3>' + qualHtml + groupHtml + finalHtml + '</div>' +
        '<div><h3 style="font-size:15px;margin:0 0 10px">Participants &amp; SK!LL (' + sortedParticipants.length + ')</h3>' +
        (sortedParticipants.length
          ? '<div class="scroll-list">' + sortedParticipants.map((p, i) =>
              '<div class="row-item"><div class="row-left"><div class="rank-num">#' + (i + 1) + '</div><div><strong>' + esc(p.displayName || p.handle) + '</strong> <span class="muted">#' + esc(p.handle) + '</span>' +
              '<div class="muted">' + (p.group ? 'Group ' + esc(p.group) : 'Unassigned') + (p.set ? ' · Set ' + esc(p.set) : '') + ' · ' + (p.results?.length || 0) + ' results</div></div></div>' +
              '<div style="font-weight:800;color:var(--accent)">' + (p.skill !== null && p.skill !== undefined ? Number(p.skill).toFixed(2) + ' SK!LL' : '—') + '</div></div>'
            ).join('') + '</div>'
          : '<div class="muted">No participants registered for this edition yet.</div>') +
        '</div>' +
      '</div>';
  }

  // PP CALCULATOR
  async function runPPCalculation() {
    const rating = Number($('ppConstant').value);
    const noteCount = Number($('ppNoteCount').value);
    const perfect = Number($('ppPerfect').value);
    const great = Number($('ppGreat').value);
    const good = Number($('ppGood').value);
    const bad = Number($('ppBad').value);
    const miss = Number($('ppMiss').value);
    const combo = Number($('ppCombo').value);
    const difficulty = $('ppDifficulty').value;

    $('ppValidationMsg').textContent = '';
    if (!Number.isFinite(rating) || rating <= 0 || !Number.isInteger(noteCount) || noteCount <= 0) {
      $('ppValidationMsg').textContent = 'Enter a valid chart constant and note count.';
      return;
    }
    if (perfect + great + good + bad + miss > noteCount) {
      $('ppValidationMsg').textContent = 'Judgment counts exceed total note count.';
      return;
    }

    try {
      const res = await fetch('/api/pp/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, noteCount, perfect, great, good, bad, miss, combo, difficulty }),
      });
      const data = await res.json();
      if (!res.ok) {
        $('ppValidationMsg').textContent = data.message || 'Invalid inputs.';
        return;
      }
      const r = data.result;
      $('ppOutTotal').textContent = data.formatted;
      $('ppOutAcc').textContent = (Number(r.accuracy || 0) * 100).toFixed(2) + '%';
      const clearEl = $('ppOutClear');
      clearEl.className = 'stat-value';
      if (r.isAllPerfect) {
        clearEl.textContent = 'ALL PERFECT';
        clearEl.classList.add('ap');
      } else if (r.isFullCombo) {
        clearEl.textContent = 'FULL COMBO';
        clearEl.classList.add('fc');
      } else {
        clearEl.textContent = 'CLEAR';
      }
      $('ppOutParts').textContent =
        Number(r.basePP || 0).toFixed(1) + ' / ' +
        Number(r.accuracyPP || 0).toFixed(1) + ' / ' +
        Number(r.comboPP || 0).toFixed(1);
    } catch {
      $('ppValidationMsg').textContent = 'Calculation request failed.';
    }
  }

  $('ppCalcBtn').addEventListener('click', runPPCalculation);
  $('ppFillApBtn').addEventListener('click', () => {
    const n = Math.max(1, Math.trunc(Number($('ppNoteCount').value) || 1000));
    $('ppPerfect').value = String(n);
    $('ppGreat').value = '0';
    $('ppGood').value = '0';
    $('ppBad').value = '0';
    $('ppMiss').value = '0';
    $('ppCombo').value = String(n);
    runPPCalculation();
  });
  ['ppConstant', 'ppNoteCount', 'ppDifficulty', 'ppPerfect', 'ppGreat', 'ppGood', 'ppBad', 'ppMiss', 'ppCombo'].forEach((id) => {
    $(id).addEventListener('input', runPPCalculation);
    $(id).addEventListener('change', runPPCalculation);
  });

  // ADMIN AUTH & MANAGEMENT
  function adminHeaders() {
    return {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + adminToken,
    };
  }

  async function checkAdminSession() {
    if (!adminToken) return setAdminUi(false);
    try {
      const res = await fetch('/api/admin/session', { headers: adminHeaders() });
      if (!res.ok) {
        adminToken = '';
        localStorage.removeItem('xx_admin_token');
        return setAdminUi(false);
      }
      const data = await res.json();
      setAdminUi(true, data.handle);
    } catch {
      setAdminUi(false);
    }
  }

  function setAdminUi(loggedIn, handle) {
    $('adminLoginForm').style.display = loggedIn ? 'none' : 'block';
    $('adminLoggedInBar').style.display = loggedIn ? 'flex' : 'none';
    $('adminWorkspace').style.display = loggedIn ? 'block' : 'none';
    $('adminAuthStatus').textContent = loggedIn ? 'Authenticated' : 'Signed out';
    $('adminAuthStatus').className = loggedIn ? 'badge badge-mint' : 'badge badge-dim';
    if (handle) $('adminSignedHandle').textContent = handle;
    if (loggedIn) {
      loadAdminChampionships();
      loadAdminUsers();
      loadAdminSiteCfg();
    }
  }

  $('adminLoginBtn').addEventListener('click', async () => {
    const handle = $('adminHandleInput').value.trim();
    const password = $('adminPassInput').value;
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ handle, password }),
      });
      const data = await res.json();
      if (!res.ok) return toast(data.message || 'Login failed');
      adminToken = data.token;
      localStorage.setItem('xx_admin_token', adminToken);
      $('adminPassInput').value = '';
      toast('Signed in as administrator');
      setAdminUi(true, data.handle);
    } catch {
      toast('Login request failed');
    }
  });

  $('adminLogoutBtn').addEventListener('click', () => {
    adminToken = '';
    localStorage.removeItem('xx_admin_token');
    setAdminUi(false);
    toast('Signed out');
  });

  document.querySelectorAll('#adminSubtabs .subtab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.admintab;
      document.querySelectorAll('#adminSubtabs .subtab').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.admin-pane').forEach((p) => {
        p.style.display = p.id === 'admin-pane-' + tab ? 'block' : 'none';
      });
    });
  });

  function tsToLocalInput(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function localInputToTs(val) {
    if (!val) return null;
    const ms = Date.parse(val);
    return Number.isFinite(ms) ? ms : null;
  }

  function makeEmptyEdition() {
    return {
      code: 'W27',
      name: 'WINTER 2027',
      theme: '',
      status: 'upcoming',
      settings: { setsEnabled: false, bracketEnabled: false },
      charts: {
        qualification: { A: ['Q1','Q2','Q3','Q4','Q5','Q6'].map((s) => ({ slot: s, url: '', title: '', playLevel: null, constant: null })), B: [] },
        group: { A: ['G1','G2','G3','G4','G5','G6'].map((s) => ({ slot: s, url: '', title: '', playLevel: null, constant: null })), B: [] },
        final: { standard: ['F1','F2','F3','F4'].map((s) => ({ slot: s, url: '', title: '', playLevel: null, constant: null })), upper: [], lower: [] },
      },
      groups: [
        { id: 'G1', name: 'Group A', set: '' },
        { id: 'G2', name: 'Group B', set: '' },
      ],
      periods: {
        spotlight: { start: null, end: null },
        qualification: { start: null, end: null },
        groups: [],
        finals: { start: null, end: null },
      },
      participants: [],
    };
  }

  async function loadAdminChampionships(selectCode) {
    const res = await fetch('/api/admin/championship', { headers: adminHeaders() });
    if (!res.ok) return;
    const data = await res.json();
    adminEditions = data.editions || [];
    if (!adminEditions.length) {
      const seed = makeEmptyEdition();
      adminEditions = [seed];
    }
    const target = selectCode || selectedAdminCode || adminEditions[0].code;
    $('adminChampSelect').innerHTML = adminEditions.map((e) => '<option value="' + esc(e.code) + '">' + esc(e.name) + ' (' + esc(e.code) + ')</option>').join('');
    if (adminEditions.some((e) => e.code === target)) {
      $('adminChampSelect').value = target;
    }
    selectedAdminCode = $('adminChampSelect').value;
    populateEditionEditor(adminEditions.find((e) => e.code === selectedAdminCode) || adminEditions[0]);
  }

  $('adminChampSelect').addEventListener('change', (e) => {
    selectedAdminCode = e.target.value;
    const ed = adminEditions.find((x) => x.code === selectedAdminCode);
    if (ed) populateEditionEditor(ed);
  });

  $('newChampBtn').addEventListener('click', () => {
    const freshEd = makeEmptyEdition();
    freshEd.code = 'NEW' + Math.floor(10 + Math.random() * 89);
    freshEd.name = 'NEW EDITION';
    adminEditions.unshift(freshEd);
    selectedAdminCode = freshEd.code;
    $('adminChampSelect').innerHTML = adminEditions.map((e) => '<option value="' + esc(e.code) + '">' + esc(e.name) + ' (' + esc(e.code) + ')</option>').join('');
    $('adminChampSelect').value = selectedAdminCode;
    populateEditionEditor(freshEd);
  });

  $('deleteChampBtn').addEventListener('click', async () => {
    if (!selectedAdminCode || !confirm('Delete edition ' + selectedAdminCode + '?')) return;
    const res = await fetch('/api/admin/championship/' + encodeURIComponent(selectedAdminCode), {
      method: 'DELETE',
      headers: adminHeaders(),
    });
    if (res.ok) {
      toast('Edition deleted');
      selectedAdminCode = '';
      loadAdminChampionships();
      loadPublicChampionships();
    } else {
      toast('Could not delete edition');
    }
  });

  function renderChartInputs(sectionTitle, bucketKey, list, slots) {
    const map = new Map((list || []).map((c) => [c.slot, c]));
    return '<div style="margin-bottom:12px;padding:10px;border:1px solid var(--border);border-radius:10px"><div style="font-weight:700;font-size:13px;margin-bottom:8px;color:var(--accent)">' + esc(sectionTitle) + '</div>' +
      slots.map((slot) => {
        const c = map.get(slot) || { slot, url: '', title: '', constant: '' };
        return '<div style="display:grid;grid-template-columns:52px 1.6fr 1fr 84px;gap:6px;margin-bottom:6px;align-items:center">' +
          '<strong>' + slot + '</strong>' +
          '<input class="input chart-url" data-bucket="' + bucketKey + '" data-slot="' + slot + '" placeholder="https://.../levels/..." value="' + esc(c.url || '') + '">' +
          '<input class="input chart-title" data-bucket="' + bucketKey + '" data-slot="' + slot + '" placeholder="Song title (optional)" value="' + esc(c.title || '') + '">' +
          '<input class="input chart-cc" data-bucket="' + bucketKey + '" data-slot="' + slot + '" type="number" step="0.1" placeholder="CC" value="' + esc(c.constant ?? '') + '">' +
        '</div>';
      }).join('') +
    '</div>';
  }

  function renderAdminCharts(ed) {
    const sets = $('edSetsEnabled').checked;
    const bracket = $('edBracketEnabled').checked;
    const qSlots = ['Q1','Q2','Q3','Q4','Q5','Q6'];
    const gSlots = ['G1','G2','G3','G4','G5','G6'];
    const fSlots = ['F1','F2','F3','F4'];

    let html = '';
    html += renderChartInputs(sets ? 'Qualification — Set A' : 'Qualification Pool', 'qual-A', ed.charts?.qualification?.A, qSlots);
    if (sets) html += renderChartInputs('Qualification — Set B', 'qual-B', ed.charts?.qualification?.B, qSlots);

    html += renderChartInputs(sets ? 'Group Stage — Set A' : 'Group Stage Pool', 'group-A', ed.charts?.group?.A, gSlots);
    if (sets) html += renderChartInputs('Group Stage — Set B', 'group-B', ed.charts?.group?.B, gSlots);

    if (bracket) {
      html += renderChartInputs('Finals — Upper Bracket', 'final-upper', ed.charts?.final?.upper, fSlots);
      html += renderChartInputs('Finals — Lower Bracket', 'final-lower', ed.charts?.final?.lower, fSlots);
    } else {
      html += renderChartInputs('Finals Pool', 'final-standard', ed.charts?.final?.standard, fSlots);
    }
    $('adminChartsContainer').innerHTML = html;
  }

  function renderAdminGroups(ed) {
    const sets = $('edSetsEnabled').checked;
    const groups = ed.groups || [];
    const periodMap = new Map((ed.periods?.groups || []).map((gp) => [gp.groupId, gp]));

    $('adminGroupsContainer').innerHTML = groups.map((g, idx) => {
      const gp = periodMap.get(g.id) || {};
      return '<div class="row-item" style="flex-wrap:wrap;margin-bottom:8px">' +
        '<input class="input grp-id" style="width:74px" value="' + esc(g.id) + '" placeholder="G1">' +
        '<input class="input grp-name" style="width:140px" value="' + esc(g.name) + '" placeholder="Group A">' +
        (sets ? '<select class="input grp-set" style="width:92px"><option value="A"' + (g.set !== 'B' ? ' selected' : '') + '>Set A</option><option value="B"' + (g.set === 'B' ? ' selected' : '') + '>Set B</option></select>' : '') +
        '<input class="input grp-start" type="datetime-local" style="width:185px" value="' + tsToLocalInput(gp.start) + '">' +
        '<input class="input grp-end" type="datetime-local" style="width:185px" value="' + tsToLocalInput(gp.end) + '">' +
        '<button class="btn btn-sm btn-danger" type="button" data-rm-grp="' + idx + '">Remove</button>' +
      '</div>';
    }).join('');

    $('adminGroupsContainer').querySelectorAll('[data-rm-grp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ed.groups.splice(Number(btn.dataset.rmGrp), 1);
        renderAdminGroups(ed);
      });
    });
  }

  function renderAdminParticipants(ed) {
    const sets = ed.settings?.setsEnabled;
    const list = ed.participants || [];
    $('adminParticipantsContainer').innerHTML = list.length
      ? list.map((p, idx) =>
          '<div class="row-item" style="flex-wrap:wrap;margin-bottom:8px">' +
            '<input class="input p-handle" style="width:110px" placeholder="Handle" value="' + esc(p.handle) + '">' +
            '<input class="input p-name" style="width:150px" placeholder="Display name" value="' + esc(p.displayName || '') + '">' +
            '<input class="input p-group" style="width:110px" placeholder="Group (e.g. A)" value="' + esc(p.group || '') + '">' +
            (sets ? '<select class="input p-set" style="width:90px"><option value="A"' + (p.set !== 'B' ? ' selected' : '') + '>Set A</option><option value="B"' + (p.set === 'B' ? ' selected' : '') + '>Set B</option></select>' : '') +
            '<input class="input p-skill" type="number" step="0.01" style="width:120px" placeholder="SK!LL Rating" value="' + esc(p.skill ?? '') + '">' +
            '<button class="btn btn-sm btn-danger" type="button" data-rm-part="' + idx + '">Remove</button>' +
          '</div>'
        ).join('')
      : '<div class="muted">No participants in this edition yet. Click "+ Add Participant".</div>';

    $('adminParticipantsContainer').querySelectorAll('[data-rm-part]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ed.participants.splice(Number(btn.dataset.rmPart), 1);
        renderAdminParticipants(ed);
        populateResultParticipantSelect(ed);
      });
    });
  }

  function populateResultParticipantSelect(ed) {
    const list = ed.participants || [];
    const prev = $('resultParticipantSelect').value;
    $('resultParticipantSelect').innerHTML = list.length
      ? list.map((p) => '<option value="' + esc(p.handle) + '">' + esc(p.displayName || p.handle) + ' (#' + esc(p.handle) + ')</option>').join('')
      : '<option value="">No participants</option>';
    if (prev && list.some((p) => p.handle === prev)) $('resultParticipantSelect').value = prev;
    renderAdminResults(ed);
  }

  function renderAdminResults(ed) {
    const handle = $('resultParticipantSelect').value;
    const p = (ed.participants || []).find((x) => x.handle === handle);
    if (!p) {
      $('adminResultsContainer').innerHTML = '<div class="muted">Save at least one participant above to manage phase results.</div>';
      return;
    }
    const results = p.results || [];
    $('adminResultsContainer').innerHTML = results.length
      ? results.map((r, idx) =>
          '<div class="row-item" style="flex-wrap:wrap;margin-bottom:8px">' +
            '<select class="input r-phase" style="width:140px">' +
              ['spotlight','qualification','group','final'].map((ph) => '<option value="' + ph + '"' + (r.phase === ph ? ' selected' : '') + '>' + ph.toUpperCase() + '</option>').join('') +
            '</select>' +
            '<input class="input r-chart" style="width:200px" placeholder="Chart URL or Slot" value="' + esc(r.chartUrl || '') + '">' +
            '<input class="input r-score" type="number" step="0.01" style="width:110px" placeholder="Score / PP" value="' + esc(r.score ?? '') + '">' +
            '<input class="input r-place" type="number" step="1" style="width:90px" placeholder="Place" value="' + esc(r.placement ?? '') + '">' +
            '<input class="input r-note" style="width:160px" placeholder="Note" value="' + esc(r.note || '') + '">' +
            '<button class="btn btn-sm btn-danger" type="button" data-rm-res="' + idx + '">Remove</button>' +
          '</div>'
        ).join('')
      : '<div class="muted">No results recorded for this participant yet.</div>';

    $('adminResultsContainer').querySelectorAll('[data-rm-res]').forEach((btn) => {
      btn.addEventListener('click', () => {
        p.results.splice(Number(btn.dataset.rmRes), 1);
        renderAdminResults(ed);
      });
    });
  }

  function populateEditionEditor(ed) {
    $('edCode').value = ed.code || '';
    $('edName').value = ed.name || '';
    $('edTheme').value = ed.theme || '';
    $('edStatus').value = ed.status || 'active';
    $('edSetsEnabled').checked = Boolean(ed.settings?.setsEnabled);
    $('edBracketEnabled').checked = Boolean(ed.settings?.bracketEnabled);
    $('perSpotStart').value = tsToLocalInput(ed.periods?.spotlight?.start);
    $('perSpotEnd').value = tsToLocalInput(ed.periods?.spotlight?.end);
    $('perQualStart').value = tsToLocalInput(ed.periods?.qualification?.start);
    $('perQualEnd').value = tsToLocalInput(ed.periods?.qualification?.end);
    $('perFinStart').value = tsToLocalInput(ed.periods?.finals?.start);
    $('perFinEnd').value = tsToLocalInput(ed.periods?.finals?.end);
    renderAdminGroups(ed);
    renderAdminCharts(ed);
    renderAdminParticipants(ed);
    populateResultParticipantSelect(ed);
  }

  $('edSetsEnabled').addEventListener('change', () => {
    const ed = adminEditions.find((x) => x.code === selectedAdminCode);
    if (ed) {
      ed.settings.setsEnabled = $('edSetsEnabled').checked;
      renderAdminGroups(ed);
      renderAdminCharts(ed);
      renderAdminParticipants(ed);
    }
  });
  $('edBracketEnabled').addEventListener('change', () => {
    const ed = adminEditions.find((x) => x.code === selectedAdminCode);
    if (ed) {
      ed.settings.bracketEnabled = $('edBracketEnabled').checked;
      renderAdminCharts(ed);
    }
  });
  $('addGroupBtn').addEventListener('click', () => {
    const ed = adminEditions.find((x) => x.code === selectedAdminCode);
    if (!ed) return;
    const nextIdx = (ed.groups?.length || 0) + 1;
    ed.groups.push({ id: 'G' + nextIdx, name: 'Group ' + String.fromCharCode(64 + nextIdx), set: 'A' });
    renderAdminGroups(ed);
  });
  $('addParticipantBtn').addEventListener('click', () => {
    const ed = adminEditions.find((x) => x.code === selectedAdminCode);
    if (!ed) return;
    ed.participants.push({ handle: '', displayName: '', group: '', set: 'A', skill: null, results: [] });
    renderAdminParticipants(ed);
  });
  $('resultParticipantSelect').addEventListener('change', () => {
    const ed = adminEditions.find((x) => x.code === selectedAdminCode);
    if (ed) renderAdminResults(ed);
  });
  $('addResultRowBtn').addEventListener('click', () => {
    const ed = adminEditions.find((x) => x.code === selectedAdminCode);
    const handle = $('resultParticipantSelect').value;
    const p = ed?.participants?.find((x) => x.handle === handle);
    if (!p) return toast('Select a saved participant first');
    p.results = p.results || [];
    p.results.push({ phase: 'qualification', chartUrl: '', score: null, placement: null, note: '' });
    renderAdminResults(ed);
  });

  function collectChartsFromDom(bucketKey, slots) {
    return slots.map((slot) => {
      const url = document.querySelector('.chart-url[data-bucket="' + bucketKey + '"][data-slot="' + slot + '"]')?.value.trim() || '';
      const title = document.querySelector('.chart-title[data-bucket="' + bucketKey + '"][data-slot="' + slot + '"]')?.value.trim() || '';
      const ccRaw = document.querySelector('.chart-cc[data-bucket="' + bucketKey + '"][data-slot="' + slot + '"]')?.value;
      const constant = ccRaw !== '' && ccRaw !== undefined ? Number(ccRaw) : null;
      return { slot, url, title, constant: Number.isFinite(constant) ? constant : null };
    });
  }

  $('saveEditionBtn').addEventListener('click', async () => {
    const code = $('edCode').value.trim().toUpperCase();
    const setsEnabled = $('edSetsEnabled').checked;
    const bracketEnabled = $('edBracketEnabled').checked;
    const qSlots = ['Q1','Q2','Q3','Q4','Q5','Q6'];
    const gSlots = ['G1','G2','G3','G4','G5','G6'];
    const fSlots = ['F1','F2','F3','F4'];

    const groupRows = [...$('adminGroupsContainer').querySelectorAll('.row-item')];
    const groups = groupRows.map((row) => ({
      id: row.querySelector('.grp-id').value.trim().toUpperCase(),
      name: row.querySelector('.grp-name').value.trim(),
      set: row.querySelector('.grp-set')?.value || '',
    })).filter((g) => g.id);

    const groupPeriods = groupRows.map((row) => ({
      groupId: row.querySelector('.grp-id').value.trim().toUpperCase(),
      start: localInputToTs(row.querySelector('.grp-start').value),
      end: localInputToTs(row.querySelector('.grp-end').value),
    })).filter((g) => g.groupId);

    const payload = {
      code,
      name: $('edName').value.trim() || code,
      theme: $('edTheme').value.trim(),
      status: $('edStatus').value,
      settings: { setsEnabled, bracketEnabled },
      groups,
      periods: {
        spotlight: { start: localInputToTs($('perSpotStart').value), end: localInputToTs($('perSpotEnd').value) },
        qualification: { start: localInputToTs($('perQualStart').value), end: localInputToTs($('perQualEnd').value) },
        groups: groupPeriods,
        finals: { start: localInputToTs($('perFinStart').value), end: localInputToTs($('perFinEnd').value) },
      },
      charts: {
        qualification: {
          A: collectChartsFromDom('qual-A', qSlots),
          B: setsEnabled ? collectChartsFromDom('qual-B', qSlots) : [],
        },
        group: {
          A: collectChartsFromDom('group-A', gSlots),
          B: setsEnabled ? collectChartsFromDom('group-B', gSlots) : [],
        },
        final: {
          standard: !bracketEnabled ? collectChartsFromDom('final-standard', fSlots) : [],
          upper: bracketEnabled ? collectChartsFromDom('final-upper', fSlots) : [],
          lower: bracketEnabled ? collectChartsFromDom('final-lower', fSlots) : [],
        },
      },
    };

    const existsOnServer = adminEditions.some((e) => e.code === selectedAdminCode && e.updatedAt);
    const url = existsOnServer ? '/api/admin/championship/' + encodeURIComponent(selectedAdminCode) : '/api/admin/championship';
    const method = existsOnServer ? 'PUT' : 'POST';

    const res = await fetch(url, { method, headers: adminHeaders(), body: JSON.stringify(payload) });
    const data = await res.json();
    if (!res.ok) return toast(data.message || 'Save failed');
    toast('Championship edition saved');
    await loadAdminChampionships(data.edition.code);
    loadPublicChampionships();
  });

  $('saveParticipantsBtn').addEventListener('click', async () => {
    const ed = adminEditions.find((x) => x.code === selectedAdminCode);
    if (!ed || !ed.updatedAt) return toast('Save the edition settings first before saving participants.');
    const rows = [...$('adminParticipantsContainer').querySelectorAll('.row-item')];
    const participants = rows.map((row) => {
      const handle = row.querySelector('.p-handle').value.trim();
      const prev = (ed.participants || []).find((x) => x.handle === handle);
      const skillRaw = row.querySelector('.p-skill').value;
      return {
        handle,
        displayName: row.querySelector('.p-name').value.trim(),
        group: row.querySelector('.p-group').value.trim(),
        set: row.querySelector('.p-set')?.value || '',
        skill: skillRaw !== '' ? Number(skillRaw) : null,
        results: prev?.results || [],
      };
    }).filter((p) => p.handle);

    const res = await fetch('/api/admin/championship/' + encodeURIComponent(ed.code) + '/participants', {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify({ participants }),
    });
    const data = await res.json();
    if (!res.ok) return toast(data.message || 'Failed saving participants');
    toast('Participants & SK!LL ratings saved');
    await loadAdminChampionships(ed.code);
    loadPublicChampionships();
  });

  $('saveResultsBtn').addEventListener('click', async () => {
    const ed = adminEditions.find((x) => x.code === selectedAdminCode);
    const handle = $('resultParticipantSelect').value;
    if (!ed || !handle) return toast('Select a participant');
    const rows = [...$('adminResultsContainer').querySelectorAll('.row-item')];
    const results = rows.map((row) => {
      const scoreRaw = row.querySelector('.r-score').value;
      const placeRaw = row.querySelector('.r-place').value;
      return {
        phase: row.querySelector('.r-phase').value,
        chartUrl: row.querySelector('.r-chart').value.trim(),
        score: scoreRaw !== '' ? Number(scoreRaw) : null,
        placement: placeRaw !== '' ? Number(placeRaw) : null,
        note: row.querySelector('.r-note').value.trim(),
      };
    });

    const res = await fetch('/api/admin/championship/' + encodeURIComponent(ed.code) + '/results', {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify({ handle, results }),
    });
    const data = await res.json();
    if (!res.ok) return toast(data.message || 'Failed saving results');
    toast('Participant results saved');
    await loadAdminChampionships(ed.code);
    loadPublicChampionships();
  });

  // SHARED USER DIRECTORY
  async function loadAdminUsers() {
    const res = await fetch('/api/admin/users', { headers: adminHeaders() });
    if (!res.ok) return;
    const data = await res.json();
    directoryUsers = data.users || [];
    renderAdminUsers();
  }

  function renderAdminUsers() {
    $('adminUsersContainer').innerHTML = directoryUsers.map((u, idx) =>
      '<div class="row-item" style="flex-wrap:wrap;margin-bottom:8px">' +
        '<input class="input u-handle" style="width:120px" placeholder="Handle" value="' + esc(u.handle) + '">' +
        '<input class="input u-name" style="width:160px" placeholder="Name" value="' + esc(u.name || '') + '">' +
        '<input class="input u-discord" style="width:200px" placeholder="Discord UID (optional)" value="' + esc(u.discordId || '') + '">' +
        '<button class="btn btn-sm btn-danger" type="button" data-rm-u="' + idx + '">Remove</button>' +
      '</div>'
    ).join('');
    $('adminUsersContainer').querySelectorAll('[data-rm-u]').forEach((btn) => {
      btn.addEventListener('click', () => {
        directoryUsers.splice(Number(btn.dataset.rmU), 1);
        renderAdminUsers();
      });
    });
  }

  $('addDirUserBtn').addEventListener('click', () => {
    directoryUsers.push({ handle: '', name: '', discordId: '' });
    renderAdminUsers();
  });

  $('saveDirUsersBtn').addEventListener('click', async () => {
    const rows = [...$('adminUsersContainer').querySelectorAll('.row-item')];
    const users = rows.map((row) => ({
      handle: row.querySelector('.u-handle').value.trim(),
      name: row.querySelector('.u-name').value.trim(),
      discordId: row.querySelector('.u-discord').value.trim(),
    })).filter((u) => u.handle);

    const res = await fetch('/api/admin/users', {
      method: 'PUT',
      headers: adminHeaders(),
      body: JSON.stringify({ users }),
    });
    const data = await res.json();
    if (!res.ok) return toast(data.message || 'Could not save user directory');
    directoryUsers = data.users || [];
    renderAdminUsers();
    toast('User directory saved');
  });

  // SITE SETTINGS
  async function loadAdminSiteCfg() {
    const res = await fetch('/api/site');
    if (!res.ok) return;
    const data = await res.json();
    const cfg = data.settings || {};
    $('cfgTitle').value = cfg.title || '';
    $('cfgAccent').value = cfg.accent || '#ff8ec7';
    $('cfgSubtitle').value = cfg.subtitle || '';
    $('cfgDesc').value = cfg.description || '';
    $('cfgAnnouncement').value = cfg.announcement || '';
  }

  $('saveSiteCfgBtn').addEventListener('click', async () => {
    const current = boot.config || {};
    const payload = {
      ...current,
      title: $('cfgTitle').value.trim(),
      accent: $('cfgAccent').value,
      subtitle: $('cfgSubtitle').value.trim(),
      description: $('cfgDesc').value.trim(),
      announcement: $('cfgAnnouncement').value.trim(),
    };
    const res = await fetch('/api/site', {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      toast('Website settings saved');
      loadHome();
    } else {
      toast('Failed saving website settings');
    }
  });

  // INITIAL ROUTE BOOTSTRAP
  (async () => {
    await loadSeasons();
    loadHome();
    checkAdminSession();

    const p = location.pathname.replace(/\/+$/, '') || '/';
    if (p === '/pp' || p === '/ranked/pp') {
      setPage('ranked', 'pp');
    } else if (p === '/championship' || p === '/ranked/championship' || p.startsWith('/championship/')) {
      setPage('ranked', 'championship');
    } else if (p === '/ranked/performances') {
      setPage('ranked', 'performances');
    } else if (p.startsWith('/ranked')) {
      setPage('ranked', 'standings');
    } else if (p === '/settings' || p === '/admin') {
      setPage('settings');
    } else {
      setPage('home');
    }
  })();
})();
</script>
</body>
</html>`
}
