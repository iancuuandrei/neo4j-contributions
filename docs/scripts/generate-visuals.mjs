#!/usr/bin/env node
/**
 * Generates publication-grade 2x Retina dark & light PNG visuals for the
 * Neo4j Database Engine Contributions portfolio branch (portfolio/contributions).
 *
 * Usage:
 *   node docs/scripts/generate-visuals.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUT_DIR = path.resolve(__dirname, '..', 'assets');
const CACHE_DIR = path.join(os.tmpdir(), 'neo4j-contrib-icons-cache');
const TMP_HTML = path.join(os.tmpdir(), `neo4j-visual-render-${process.pid}.html`);

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(CACHE_DIR, { recursive: true });

function findBrowser() {
  if (process.env.CHROME_BIN && fs.existsSync(process.env.CHROME_BIN)) return process.env.CHROME_BIN;
  const candidates = process.platform === 'win32'
    ? [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      ]
    : ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'];
  for (const p of candidates) if (fs.existsSync(p)) return p;
  throw new Error('Could not find Chrome/Chromium/Edge binary. Set CHROME_BIN.');
}

function loadFontsCss() {
  const customPath = process.env.FONTS_CSS_PATH;
  if (customPath && fs.existsSync(customPath)) {
    return fs.readFileSync(customPath, 'utf8').replace(/url\(([^)]+)\)/g, (_m, rel) => {
      const clean = rel.replace(/^['"]|['"]$/g, '');
      const abs = path.resolve(path.dirname(customPath), clean);
      if (!fs.existsSync(abs)) return _m;
      return `url(data:font/woff2;base64,${fs.readFileSync(abs).toString('base64')})`;
    });
  }
  return `@import url('https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600&family=Hanken+Grotesk:wght@500;600;700;800&display=swap');`;
}

const CHROME = findBrowser();
const FONTS_CSS = loadFontsCss();

// Official Neo4j Needle Design System Minimalistic Matte Palette
const PALETTES = {
  light: {
    paper: '#F8FAFC',
    sheet: '#FFFFFF',
    subtle: '#F1F5F9',
    ink: '#0F172A',
    ink2: '#334155',
    muted: '#64748B',
    rule: '#E2E8F0',
    ruleStrong: '#CBD5E1',
    accent: '#018BFF',
    baltic: '#014063',
    accentSoft: '#EBF5FF',
    accentBorder: '#93C5FD',
    green: '#059669',
    greenSoft: '#ECFDF5',
    greenBorder: '#A7F3D0',
    amber: '#D97706',
  },
  dark: {
    paper: '#111214',
    sheet: '#17191D',
    subtle: '#1D2026',
    ink: '#F4F4F0',
    ink2: '#B5B8C1',
    muted: '#828692',
    rule: '#262930',
    ruleStrong: '#383D47',
    accent: '#38A3FF',
    baltic: '#7CC4FA',
    accentSoft: '#122238',
    accentBorder: '#244C7E',
    green: '#34D399',
    greenSoft: '#0D261F',
    greenBorder: '#1E5B48',
    amber: '#F59E0B',
  },
};

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const BRAND_ICON_URLS = {
  neo4jWordmark: ['https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/neo4j/neo4j-original-wordmark.svg'],
  neo4j: ['https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/neo4j/neo4j-original.svg'],
  java: ['https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/java/java-original.svg'],
  scala: ['https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/scala/scala-original.svg'],
  git: ['https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/git/git-original.svg'],
  github: ['https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/github/github-original.svg'],
};

const BRAND_SVG_RAW = {};

async function ensureIcons() {
  for (const [key, urls] of Object.entries(BRAND_ICON_URLS)) {
    const fp = path.join(CACHE_DIR, `${key}.svg`);
    if (!fs.existsSync(fp)) {
      for (const u of urls) {
        try {
          const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } });
          if (!r.ok) continue;
          const txt = await r.text();
          if (txt.includes('<svg')) { fs.writeFileSync(fp, txt, 'utf8'); break; }
        } catch {}
      }
    }
    if (fs.existsSync(fp)) BRAND_SVG_RAW[key] = fs.readFileSync(fp, 'utf8');
  }
}

function adaptSvg(key, svg, theme) {
  const dark = theme === 'dark';
  if ((key === 'neo4j' || key === 'neo4jWordmark') && dark) {
    return svg.replace(/fill="#000"/gi, 'fill="#FFFFFF"');
  }
  if (key === 'github' && dark) {
    return svg.replace(/#181616/gi, '#FFFFFF');
  }
  return svg;
}

function brandLogo(key, theme, size = 24) {
  const raw = BRAND_SVG_RAW[key];
  if (!raw) return '';
  let svg = adaptSvg(key, raw, theme);
  if (key === 'neo4jWordmark') {
    svg = svg.replace('viewBox="0 0 128 128"', 'viewBox="0 40 128 48"');
    const uri = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
    return `<img src="${uri}" style="height:${size}px;width:auto;display:inline-block;vertical-align:middle;flex-shrink:0;" alt="Neo4j"/>`;
  }
  const uri = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
  return `<img src="${uri}" width="${size}" height="${size}" style="display:inline-block;vertical-align:middle;object-fit:contain;flex-shrink:0;" alt=""/>`;
}

function pageShell(theme, width, height, bodyHtml) {
  const c = PALETTES[theme];
  return `<!doctype html><html><head><meta charset="utf-8"/><style>
${FONTS_CSS}
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: ${width}px; height: ${height}px; overflow: hidden; background: transparent; font-family: 'Geist', 'Hanken Grotesk', -apple-system, sans-serif; color: ${c.ink}; -webkit-font-smoothing: antialiased; }
.canvas { width: ${width}px; height: ${height}px; background: ${c.paper}; border: 1px solid ${c.rule}; border-radius: 16px; padding: 38px 42px 34px; display: flex; flex-direction: column; }
.h1 { font-family: 'Hanken Grotesk', 'Geist', sans-serif; font-size: 29px; font-weight: 700; letter-spacing: -0.035em; line-height: 1.15; color: ${c.ink}; }
.sub { margin-top: 8px; font-size: 13.5px; color: ${c.muted}; line-height: 1.4; }
.rule { height: 1px; background: ${c.rule}; width: 100%; }
.mono { font-family: 'Geist Mono', monospace; font-variant-numeric: tabular-nums; }
.num { font-family: 'Hanken Grotesk', 'Geist', sans-serif; font-variant-numeric: tabular-nums; }
.accent { color: ${c.accent}; }
</style></head><body><div class="canvas">${bodyHtml}</div></body></html>`;
}

function renderPng(html, outFile, width, height) {
  fs.writeFileSync(TMP_HTML, html, 'utf8');
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--force-device-scale-factor=2', `--window-size=${width},${height}`,
    `--screenshot=${outFile}`, 'file:///' + TMP_HTML.replace(/\\/g, '/'),
  ], { stdio: 'pipe' });
}

// 1. HERO BANNER (1200x570 @2x)
function buildHero(theme) {
  const c = PALETTES[theme];
  const kpi = (big, title, sub, color = c.accent) => `
    <div style="background:${c.sheet};border:1px solid ${c.ruleStrong};border-radius:12px;padding:16px 17px;min-width:0;">
      <div class="num" style="font-size:30px;font-weight:700;letter-spacing:-0.04em;color:${color};line-height:1.05;white-space:nowrap;">${esc(big)}</div>
      <div style="font-size:13px;font-weight:700;color:${c.ink};margin-top:8px;white-space:nowrap;">${esc(title)}</div>
      <div class="mono" style="font-size:10.3px;color:${c.muted};margin-top:4px;white-space:nowrap;">${esc(sub)}</div>
    </div>`;

  const body = `
  <div style="display:flex;flex-direction:column;justify-content:space-between;flex:1;">
    <div style="display:flex;align-items:center;justify-content:space-between;">
      <div style="display:flex;align-items:center;gap:14px;">
        ${brandLogo('neo4jWordmark', theme, 44)}
        <span class="mono" style="font-size:12px;font-weight:700;color:${c.accent};background:${c.accentSoft};border:1px solid ${c.accentBorder};border-radius:6px;padding:4px 10px;">Upstream Contributions</span>
      </div>
      <div style="display:flex;align-items:center;gap:10px;font-size:13px;color:${c.muted};">
        <span style="display:inline-flex;align-items:center;gap:6px;color:${c.ink2};font-weight:600;">${brandLogo('java', theme, 20)}${brandLogo('scala', theme, 18)}Java &amp; Scala</span>
        <span>&middot;</span>
        <span>neo4j/neo4j</span>
        <span>&middot;</span>
        <span>Same-SHA Benchmarks</span>
      </div>
    </div>

    <div style="margin-top:26px;">
      <div style="font-family:'Hanken Grotesk','Geist',sans-serif;font-size:56px;font-weight:700;letter-spacing:-0.045em;line-height:1.06;color:${c.ink};">
        Faster shortest-path traversal.<br/>Safer <span class="accent">Cypher query planning</span>.
      </div>
      <div style="margin-top:14px;font-size:17.5px;color:${c.ink2};line-height:1.45;max-width:1080px;">
        Upstream database-engine performance and correctness contributions to Neo4j Community &mdash; covering StatefulShortestPath (PPBFS), shortest-path specialization (FindShortestPaths), runtime fallback execution, and Cypher planner edge cases.
      </div>
    </div>

    <div style="margin-top:26px;padding-top:20px;border-top:1px solid ${c.rule};display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;">
      ${kpi('2 landed', 'Shipped in Neo4j 2026.10', '#13972 merged · #13970 adopted', c.green)}
      ${kpi('~21× faster', 'Pipelined fallback fix', '~8.4 s → ~0.4 s · PR #13972', c.accent)}
      ${kpi('3 open PRs', 'Cypher planner & runtime', '#13973 · #13978 · #13979', c.accent)}
      ${kpi('>90 s → 52 ms', 'PPBFS WALK bookkeeping', 'LiveJournal LIMIT 75 · #13968', c.baltic)}
    </div>
  </div>`;
  return pageShell(theme, 1200, 570, body);
}

// 2. VALIDATED SPEEDUPS & PLANNER PRs OVERVIEW (1200x560 @2x)
function buildImpact(theme) {
  const c = PALETTES[theme];

  const barRow = (pr, title, status, statusColor, pct, metric, sub) => `
    <div style="display:flex;flex-direction:column;gap:5px;">
      <div style="display:flex;align-items:baseline;justify-content:space-between;gap:10px;">
        <div style="display:flex;align-items:baseline;gap:8px;">
          <span class="mono" style="font-size:11.5px;font-weight:700;color:${statusColor};">${esc(pr)}</span>
          <span style="font-size:13px;font-weight:700;color:${c.ink};">${esc(title)}</span>
        </div>
        <span class="mono" style="font-size:11px;font-weight:700;color:${statusColor};">${esc(metric)}</span>
      </div>
      <div style="height:10px;border-radius:5px;background:${c.subtle};overflow:hidden;">
        <div style="width:${pct}%;height:100%;border-radius:5px;background:${statusColor};"></div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:10.5px;color:${c.muted};">
        <span>${esc(sub)}</span>
        <span class="mono" style="font-weight:600;color:${statusColor};">${esc(status)}</span>
      </div>
    </div>`;

  const prCard = (pr, title, metric, sub, highlight = false) => `
    <div style="background:${highlight ? c.accentSoft : c.sheet};border:1px solid ${highlight ? c.accentBorder : c.ruleStrong};border-radius:10px;padding:13px 15px;">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span style="font-size:13px;font-weight:700;color:${c.ink};">${esc(title)}</span>
        <span class="mono" style="font-size:11px;font-weight:700;color:${c.accent};">${esc(pr)}</span>
      </div>
      <div class="mono" style="font-size:11.5px;font-weight:600;color:${highlight ? c.accent : c.ink2};margin-top:5px;">${esc(metric)}</div>
      <div style="font-size:10.8px;color:${c.muted};margin-top:3px;">${esc(sub)}</div>
    </div>`;

  const body = `
  <div class="h1">Validated engine speedups &amp; upstream planner fixes.</div>
  <div class="sub">Paired same-SHA benchmarks on fresh JVMs (exact upstream baseline SHA vs baseline + 1 isolated patch) · memory trade-offs disclosed</div>
  <div class="rule" style="margin:18px 0 18px;"></div>

  <div style="display:grid;grid-template-columns:1.22fr 1px 0.78fr;gap:26px;flex:1;align-items:stretch;">
    <!-- Left: 5 Speedups -->
    <div style="display:flex;flex-direction:column;justify-content:space-between;">
      <div style="font-size:10.5px;font-weight:700;letter-spacing:0.05em;color:${c.muted};margin-bottom:4px;">PERFORMANCE BENCHMARKS (SAME-SHA PAIRED RUNS)</div>
      <div style="display:flex;flex-direction:column;gap:14px;flex:1;justify-content:center;">
        ${barRow('#13972', 'Pipelined Runtime Fallback Execution Model', 'MERGED 2026.10', c.green, 100, '~21× faster', 'Community pipelined fallback ~8.4 s → ~0.4 s; matches slotted plan')}
        ${barRow('#13968', 'PPBFS WALK Post-Saturation Bookkeeping', 'PROPOSED', c.accent, 84, '6–7× web · >90 s → 52 ms', '93.5–96.8% post-saturation work cut; LiveJournal LIMIT 75')}
        ${barRow('#13970', 'SSP → FSP Specialization (Simple QPP)', 'ADOPTED 2026.10', c.green, 76, '5.49× tree · 6.47× stacked', 'Existing FindShortestPaths unchanged (1.00×)')}
        ${barRow('#13966', 'Direct PPBFS Product-State Lookup', 'PROPOSED', c.accent, 68, '5.29× CA · 4.37× PA', 'Deep traversals; disclosed +1 MiB memory gate shift')}
        ${barRow('#13966', 'Deferred PPBFS Product-State Indexing', 'PROPOSED', c.baltic, 60, '4.37× PA · 4.10× CA', 'd250+ deep traversals; Hetionet ~1.0× (+2 MiB gate shift)')}
      </div>
    </div>

    <div style="background:${c.rule};"></div>

    <!-- Right: 3 Open Correctness PRs -->
    <div style="display:flex;flex-direction:column;justify-content:space-between;">
      <div style="font-size:10.5px;font-weight:700;letter-spacing:0.05em;color:${c.muted};margin-bottom:10px;">CORRECTNESS &amp; PLANNER PRs (OPEN UPSTREAM)</div>
      <div style="display:flex;flex-direction:column;gap:11px;flex:1;justify-content:center;">
        ${prCard('PR #13973', 'Optional COUNT Hoist', '3,978 → 18 nested COUNT evaluations', 'Eliminated by plan construction · 17/17 new regression tests', true)}
        ${prCard('PR #13978', 'Range Cardinality Overflow', 'size(range(0, 2^31−1)): 0 → 2^31', 'Eliminates truncated property prefixes on large ranges')}
        ${prCard('PR #13979', 'keys() Read Eagerization', '3 wrong rows → exact {0,0,2,2}', 'Verified on slotted & pipelined · 506 planner + 7 E2E tests')}
      </div>
      <div style="margin-top:12px;padding:10px 12px;border-radius:8px;background:${c.subtle};border:1px solid ${c.rule};font-size:11px;color:${c.ink2};display:flex;align-items:center;gap:8px;">
        ${brandLogo('git', theme, 16)}
        <span>Isolated <span class="mono">contrib/*</span> &amp; <span class="mono">fix/*</span> branches · docs never mixed into PRs</span>
      </div>
    </div>
  </div>`;
  return pageShell(theme, 1200, 560, body);
}

// 3. METHODOLOGY & BRANCH ISOLATION (1200x340 @2x)
function buildWorkflow(theme) {
  const c = PALETTES[theme];
  const node = (step, title, l1, l2, hl = false) => `
    <div style="flex:1;background:${hl ? c.accentSoft : c.sheet};border:${hl ? `1.5px solid ${c.accent}` : `1px solid ${c.ruleStrong}`};border-radius:11px;padding:15px 16px;">
      <div class="mono" style="font-size:11px;font-weight:700;color:${hl ? c.accent : c.muted};margin-bottom:6px;">${esc(step)}</div>
      <div style="font-size:14px;font-weight:700;color:${c.ink};margin-bottom:6px;">${esc(title)}</div>
      <div style="font-size:11.5px;color:${c.ink2};line-height:1.45;">${esc(l1)}</div>
      <div style="font-size:10.8px;color:${c.muted};margin-top:3px;">${esc(l2)}</div>
    </div>`;

  const arrow = (col) => `
    <div style="display:flex;align-items:center;justify-content:center;width:28px;flex-shrink:0;">
      <svg width="28" height="14" viewBox="0 0 28 14">
        <line x1="2" y1="7" x2="20" y2="7" stroke="${col}" stroke-width="1.8"/>
        <polygon points="18,3 26,7 18,11" fill="${col}"/>
      </svg>
    </div>`;

  const body = `
  <div class="h1">Same-SHA benchmark &amp; isolated branch methodology.</div>
  <div class="sub">Portfolio docs stay strictly on portfolio/contributions so every upstream pull request contains one clean, reviewable diff</div>
  <div class="rule" style="margin:16px 0 20px;"></div>

  <div style="display:flex;align-items:stretch;flex:1;">
    ${node('BASELINE', 'upstream/neo4j', 'Pinned exact upstream SHA', 'Fresh JVM baseline measurement')}
    ${arrow(c.ink2)}
    ${node('LAB', 'research/*', 'JFR & counter instrumentation', 'Real graphs: LJ, Skitter, Web, Hetionet')}
    ${arrow(c.accent)}
    ${node('CANDIDATE', 'contrib/* · fix/*', '1 isolated production patch', 'Same-SHA paired delta vs baseline', true)}
    ${arrow(c.green)}
    ${node('UPSTREAM', 'neo4j/neo4j PR', 'Clean reviewable upstream PR', 'Portfolio docs never mixed in')}
  </div>`;
  return pageShell(theme, 1200, 340, body);
}

await ensureIcons();
for (const theme of ['dark', 'light']) {
  renderPng(buildHero(theme), path.join(OUT_DIR, `hero-banner-${theme}.png`), 1200, 570);
  renderPng(buildImpact(theme), path.join(OUT_DIR, `impact-overview-${theme}.png`), 1200, 560);
  renderPng(buildWorkflow(theme), path.join(OUT_DIR, `workflow-isolation-${theme}.png`), 1200, 340);
  console.log(`Generated Neo4j Contributions ${theme} visuals`);
}
if (fs.existsSync(TMP_HTML)) fs.unlinkSync(TMP_HTML);
