/* ===================== SETTINGS =====================
   Each page shows a Google Sheet that is "Published to the web", exactly as
   it looks in Google Sheets (colours, bold, merged cells, column widths, links).
   The key is the part between /d/e/ and /pubhtml in the sheet's publish link.
   To swap a sheet, change its key here; nothing else needs to change. */
const SHEETS = {
  home:                  '2PACX-1vS5ov6jnp8paVZrvW3e8oNgL_o8Qun3WH8V57ZWnTW0IJvZgtd1wOh55k5OphBkYHQISVGVj4PbChdG',
  seminars:              '2PACX-1vT_O8lcVss_tGIEUKF1BFrtX-KiHajirBW3aGeP_kezLMumt7dTTUzXKopDUDAoWfSbMguz_yEeIfaZ',
  'learn-to-read-quran': '2PACX-1vS5bH-Qdd1pOIzpTNahBKTH6xQIsAcYij_0nFs8B3dygNFwANOnr-My_s7CKy0tUXgTmxe69pCMMk-A',
  'read-quran':          '2PACX-1vQM9Ts_FSQk0BjDgbxPhNAinuO1huuiOpLsxCACkr7YpjRJr-2U616S-rb6yZekJ2CMSIiowl1JxNfV',
  tutoring:              '2PACX-1vRqc_ETmk2hVI3sZWg5qVOB9kkEa9raUcu5dmIW_XZZtAzVQEmn9J5xlFM6W16oHK1zmpBynEYHXG73',
  'memorization-quran':  '2PACX-1vQEfmfPQrjoGaInfHE2dD9qfqESscpTIkKgNH514ecHfX39yvpHYn13vVVwW6FEqlPox7JNFnSQtVzo',
  'deen-classes':        '2PACX-1vR5sKsyNcPGsVyAHqQjd11UaCFlh7YNaS6QynR5aif45BPD52ZU_cUcGbgnRCaKZN1z6lo0l_LhIvl0',
};
const GID = '0'; // which tab of each sheet to show
/* Links in the sheets that point at the old site are pointed at this site. */
const OLD_SITE = /^https?:\/\/(www\.)?salamplus\.(tk|us)\//i;
/* ==================================================== */

const sheetUrl = key => `https://docs.google.com/spreadsheets/d/e/${key}/pubhtml/sheet?headers=false&gid=${GID}`;
const openUrl  = key => `https://docs.google.com/spreadsheets/d/e/${key}/pubhtml?gid=${GID}&single=true`;
const root = document.documentElement.dataset.root || './';

/* ---------- Navigation (mobile menu) ---------- */
const menuBtn = document.querySelector('.menu-btn');
const nav = document.getElementById('site-nav');
if (menuBtn && nav) {
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.focus(); }
  });
}

/* ---------- Copying the published sheet safely ----------
   The sheet's HTML is parsed inertly (DOMParser runs no scripts) and rebuilt
   element by element. Only table markup and text formatting are kept;
   anything else (scripts, images, forms, event handlers) is dropped. */
const KEEP = new Set(['WBR', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'COLGROUP', 'COL', 'DIV', 'SPAN', 'A', 'BR', 'B', 'I', 'U', 'S', 'STRONG', 'EM', 'P']);
const DROP = new Set(['SCRIPT', 'STYLE', 'IMG', 'SVG', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'INPUT', 'BUTTON', 'FORM', 'TEXTAREA', 'SELECT', 'TEMPLATE', 'NOSCRIPT', 'VIDEO', 'AUDIO', 'CANVAS']);
const KEEP_CLASS = /^(waffle|s\d+|softmerge|softmerge-inner)$/;
const UNSAFE_CSS = /url\s*\(|expression\s*\(|@import|behavior\s*:/i;

function cleanHref(raw) {
  try {
    let u = new URL(raw, 'https://docs.google.com/');
    // Google wraps sheet links as google.com/url?q=<real link>: unwrap it.
    if (/(^|\.)google\.com$/.test(u.hostname) && u.pathname === '/url' && u.searchParams.get('q')) u = new URL(u.searchParams.get('q'));
    if (!/^https?:$/.test(u.protocol)) return null;
    if (OLD_SITE.test(u.href)) return root + u.href.replace(OLD_SITE, '').replace(/^home\/?$/, '');
    return u.href;
  } catch { return null; }
}

function copyNode(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    // Allow a line break after "/" (e.g. "Notes/Description") so narrow screens
    // don't need to scroll sideways for one long word. Invisible otherwise.
    if (!node.data.includes('/') || node.parentElement?.closest('a')) return document.createTextNode(node.data);
    const frag = document.createDocumentFragment();
    node.data.split(/(?<=\/)/).forEach((part, i) => { if (i) frag.append(document.createElement('wbr')); frag.append(part); });
    return frag;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return null;
  const tag = node.tagName;
  if (DROP.has(tag)) return null;
  // Row numbers / frozen-pane bars from the Sheets viewer are not part of the content.
  if ((tag === 'TH' || tag === 'TD') && /row-header|freezebar/.test(node.className)) return null;
  if (!KEEP.has(tag)) {           // unknown wrapper: keep its contents, drop the tag
    const frag = document.createDocumentFragment();
    node.childNodes.forEach(c => { const x = copyNode(c); if (x) frag.append(x); });
    return frag;
  }
  const el = document.createElement(tag);
  for (const a of ['colspan', 'rowspan', 'dir']) if (node.hasAttribute(a)) el.setAttribute(a, node.getAttribute(a));
  const cls = [...node.classList].filter(c => KEEP_CLASS.test(c));
  if (cls.length) el.className = cls.join(' ');
  const style = node.getAttribute('data-style');
  if (style && !UNSAFE_CSS.test(style)) el.style.cssText = style;   // CSSOM, allowed by the CSP
  if (tag === 'A') {
    const href = cleanHref(node.getAttribute('href') || '');
    if (href) {
      el.href = href;
      if (/^https?:/i.test(href)) { el.target = '_blank'; el.rel = 'noopener noreferrer'; }
    }
  }
  node.childNodes.forEach(c => { const x = copyNode(c); if (x) el.append(x); });
  return el;
}

/* The sheet's own cell formats (.ritz .waffle .s0 { … }) are kept, scoped to
   this one sheet so two sheets' "s0" classes can't clash. */
function scopedStyles(cssText, scope) {
  const sheet = new CSSStyleSheet();
  const src = new CSSStyleSheet();
  try { src.replaceSync(cssText); } catch { return null; }
  const rules = [];
  for (const r of src.cssRules) {
    if (!(r instanceof CSSStyleRule) || UNSAFE_CSS.test(r.cssText)) continue;
    const sels = r.selectorText.split(',').map(s => s.trim()).filter(s => s.startsWith('.ritz .waffle'));
    if (!sels.length) continue;
    rules.push(`${sels.map(s => s.replace(/^\.ritz /, `${scope} `)).join(', ')} { ${r.style.cssText} }`);
  }
  sheet.replaceSync(rules.join('\n'));
  return sheet;
}

/* Make the sheet fit the page instead of scrolling sideways.
   Column widths become percentages of the sheet's own widths, so every column
   keeps its share of the space the editor gave it. When the page is narrower
   than the sheet, the whole table is scaled down a little (text, borders and
   padding together, never below MIN_SCALE) and cells are allowed to wrap. */
const MIN_SCALE = 0.85;   // usual smallest scale on phones
const FLOOR_SCALE = 0.65; // only if whole words would not fit otherwise
function fitToWidth(el, box) {
  const table = box.querySelector('table');
  const cols = [...table.querySelectorAll('thead th')];
  const widths = cols.map(th => parseFloat(th.style.width) || 0);
  const total = widths.reduce((a, b) => a + b, 0);
  if (!total) return;
  cols.forEach((th, i) => { th.style.width = (widths[i] / total * 100) + '%'; });

  const fit = () => {
    const avail = box.clientWidth;
    const narrow = avail < total;
    el.classList.toggle('narrow', narrow);
    if (!narrow) { table.style.zoom = ''; table.style.width = total + 'px'; return; }
    // Start at the proportional size. If whole words still need more room than
    // that, scale to exactly the table's narrowest possible width (not below FLOOR_SCALE).
    table.style.zoom = '';
    table.style.width = 'min-content';
    const minWidth = table.getBoundingClientRect().width;
    let scale = Math.min(1, Math.max(MIN_SCALE, avail / total));
    if (minWidth * scale > avail) scale = Math.max(FLOOR_SCALE, avail / minWidth);
    table.style.zoom = String(scale);
    table.style.width = (avail / scale) + 'px';   // zoomed units: lands exactly on the page width
  };
  fit();
  new ResizeObserver(fit).observe(box);
}

async function loadSheet(el) {
  const key = SHEETS[el.dataset.sheet];
  if (!key) return;
  const link = `<a href="${openUrl(key)}" target="_blank" rel="noopener noreferrer">open it in Google Sheets</a>`;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 15000);
    const res = await fetch(sheetUrl(key) + '&t=' + Date.now(), { cache: 'no-store', signal: ctl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    // Pull out the <style> blocks and rename style="" attributes before parsing,
    // so the browser never treats the sheet's styling as inline page styles
    // (which this page's Content-Security-Policy forbids).
    let html = await res.text();
    const cssText = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join('\n');
    html = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '').replace(/(<[^>]*?\s)style=/gi, '$1data-style=');
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const table = doc.querySelector('table.waffle');
    if (!table) throw new Error('no table in published sheet');

    const scope = `[data-sheet="${el.dataset.sheet}"]`;
    const css = scopedStyles(cssText, scope);
    if (css && 'adoptedStyleSheets' in document) document.adoptedStyleSheets = [...document.adoptedStyleSheets, css];

    const box = document.createElement('div');
    box.className = 'gsheet-scroll';
    box.tabIndex = 0;
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Schedule');
    box.append(copyNode(table));

    const foot = document.createElement('p');
    foot.className = 'gsheet-foot';
    foot.innerHTML = `<a href="${openUrl(key)}" target="_blank" rel="noopener noreferrer">View in Google Sheets</a>`;

    el.replaceChildren(box, foot);
    el.setAttribute('aria-busy', 'false');
    fitToWidth(el, box);
  } catch (err) {
    console.error(err);
    el.innerHTML = `<p class="sheet-msg">The schedule could not be loaded. Please refresh in a moment, or ${link}.</p>`;
  }
}

document.querySelectorAll('[data-sheet]').forEach(loadSheet);
