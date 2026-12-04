/* ===================== SETTINGS =====================
   Each page's schedule lives in a Google Sheet that is "Published to the web".
   The key is the part between /d/e/ and /pubhtml in the sheet's publish link.
   To swap a sheet, change its key here; nothing else needs to change. */
const SHEETS = {
  home:                '2PACX-1vS5ov6jnp8paVZrvW3e8oNgL_o8Qun3WH8V57ZWnTW0IJvZgtd1wOh55k5OphBkYHQISVGVj4PbChdG',
  seminars:            '2PACX-1vT_O8lcVss_tGIEUKF1BFrtX-KiHajirBW3aGeP_kezLMumt7dTTUzXKopDUDAoWfSbMguz_yEeIfaZ',
  'learn-to-read-quran': '2PACX-1vS5bH-Qdd1pOIzpTNahBKTH6xQIsAcYij_0nFs8B3dygNFwANOnr-My_s7CKy0tUXgTmxe69pCMMk-A',
  'read-quran':        '2PACX-1vQM9Ts_FSQk0BjDgbxPhNAinuO1huuiOpLsxCACkr7YpjRJr-2U616S-rb6yZekJ2CMSIiowl1JxNfV',
  tutoring:            '2PACX-1vRqc_ETmk2hVI3sZWg5qVOB9kkEa9raUcu5dmIW_XZZtAzVQEmn9J5xlFM6W16oHK1zmpBynEYHXG73',
  'memorization-quran': '2PACX-1vQEfmfPQrjoGaInfHE2dD9qfqESscpTIkKgNH514ecHfX39yvpHYn13vVVwW6FEqlPox7JNFnSQtVzo',
  'deen-classes':      '2PACX-1vR5sKsyNcPGsVyAHqQjd11UaCFlh7YNaS6QynR5aif45BPD52ZU_cUcGbgnRCaKZN1z6lo0l_LhIvl0',
};
const GID = '0'; // tab inside each sheet

/* Class-table columns are matched by header text, so reordering or
   renaming columns in the sheet is fine as long as these words remain. */
const COLUMNS = {
  title:   /^title/i,
  link:    /zoom link|link|meeting/i,
  desc:    /notes|description/i,
  person:  /teacher|speaker|instructor/i,
  time:    /^time/i,
  date:    /^date|day/i,
  id:      /zoom id|meeting id|^id$/i,
};
/* Rows whose date/notes say one of these are shown greyed out with a label. */
const INACTIVE = /discontinued|not in session|out this week|cancel/i;
/* Links in the sheets that point at the old site are rewritten to this site. */
const OLD_SITE = /^https?:\/\/(www\.)?salamplus\.(tk|us)\//i;
/* ==================================================== */

const pubUrl = key => `https://docs.google.com/spreadsheets/d/e/${key}/pubhtml?gid=${GID}&single=true`;
const csvUrl = key => `https://docs.google.com/spreadsheets/d/e/${key}/pub?gid=${GID}&single=true&output=csv`;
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

/* ---------- Helpers ---------- */
// RFC 4180 CSV parser (quoted fields, embedded commas, quotes and line breaks)
function parseCSV(text) {
  const out = []; let row = [], f = '', q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
      else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(f); out.push(row); row = []; f = '';
    } else f += c;
  }
  if (f !== '' || row.length) { row.push(f); out.push(row); }
  return out;
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cell = s => String(s || '').replace(/[​-‏‪-‮ ]/g, ' ').trim();
const empty = r => r.every(c => !cell(c));
const ext = 'target="_blank" rel="noopener noreferrer"';

// Turn a URL from the sheet into a safe href (http/https only), or null.
function safeUrl(raw) {
  const s = cell(raw).replace(/[).,;]+$/, '');
  if (!s) return null;
  if (OLD_SITE.test(s)) return root + s.replace(OLD_SITE, '').replace(/^home\/?$/, '');
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : null;
  } catch { return null; }
}
function link(href, label) {
  const local = !/^https?:/i.test(href);
  return `<a href="${esc(href)}"${local ? '' : ' ' + ext}>${esc(label)}</a>`;
}

/* Free text from a sheet cell: escape, linkify, and turn the sheet's
   line breaks (and long runs of spaces used as line breaks) into paragraphs. */
function richText(raw) {
  const text = cell(raw).replace(/\r/g, '')
    .replace(/(^|\n)[ \t]*[-•][ \t]+(?=\S)/g, '$1• ');   // "-        Free classes" -> "• Free classes"
  const lines = text.split(/\n| {3,}/).map(l => l.trim()).filter(l => !/^[-•]$/.test(l));
  const paras = [];
  let cur = [];
  for (const l of lines) {
    if (!l) { if (cur.length) { paras.push(cur); cur = []; } continue; }
    cur.push(l);
  }
  if (cur.length) paras.push(cur);
  const fmt = l => esc(l).replace(/https?:\/\/[^\s<]+/g, m => {
    const raw = m.replace(/&amp;/g, '&');
    const href = safeUrl(raw);
    return href ? link(href, raw) : m;
  });
  return paras.map(p => `<p>${p.map(fmt).join('<br>')}</p>`).join('');
}

function joinLabel(href) {
  if (/zoom\.us/i.test(href)) return 'Join on Zoom';
  if (/meet\.google/i.test(href)) return 'Join on Google Meet';
  return 'Join class';
}

/* ---------- Renderer: class / seminar tables ---------- */
function renderClasses(rows) {
  const h = rows.findIndex(r => r.some(c => /zoom link/i.test(c)) || (r.some(c => COLUMNS.title.test(cell(c))) && r.some(c => COLUMNS.person.test(cell(c)))));
  if (h < 0) return null;

  const head = rows[h].map(cell);
  const idx = {};
  const used = new Set();
  for (const [k, re] of Object.entries(COLUMNS)) {
    const i = head.findIndex((t, j) => t && re.test(t) && !used.has(j));
    idx[k] = i; if (i >= 0) used.add(i);
  }
  const personLabel = idx.person >= 0 ? head[idx.person] : 'Teacher';
  const get = (r, k) => (idx[k] >= 0 ? cell(r[idx[k]]) : '');

  // Everything above the header: a title line, then notes (the "Notes" label row is skipped).
  const above = rows.slice(0, h).filter(r => !empty(r)).map(r => r.map(cell).filter(Boolean));
  const title = above.length ? above[0][0] : '';
  const notes = above.slice(1).flat().filter(t => !/^notes:?$/i.test(t));

  const items = rows.slice(h + 1).filter(r => !empty(r)).map(r => {
    let name = get(r, 'title'), desc = get(r, 'desc');
    if (!name) { name = desc; desc = ''; }
    if (desc && desc.toLowerCase() === name.toLowerCase()) desc = '';
    return { name, desc, href: safeUrl(get(r, 'link')), person: get(r, 'person'), time: get(r, 'time'), date: get(r, 'date'), id: get(r, 'id') };
  }).filter(it => it.name || it.person);

  const card = it => {
    const inactive = INACTIVE.test(it.date) || INACTIVE.test(it.desc) || INACTIVE.test(it.name);
    const status = inactive ? (it.date.match(INACTIVE) || it.desc.match(INACTIVE) || it.name.match(INACTIVE))[0] : '';
    const dl = [];
    if (it.person) dl.push(`<dt>${esc(personLabel)}</dt><dd>${esc(it.person)}</dd>`);
    if (it.date && !(inactive && INACTIVE.test(it.date) && it.date.length < 20)) dl.push(`<dt>Day</dt><dd>${esc(it.date)}</dd>`);
    if (it.time) dl.push(`<dt>Time</dt><dd>${esc(it.time)}</dd>`);
    if (it.id && it.id !== '-') dl.push(`<dt>Meeting ID</dt><dd>${esc(it.id)}</dd>`);
    const btn = it.href && !inactive ? `<a class="btn" href="${esc(it.href)}" ${ext}>${joinLabel(it.href)}</a>` : '';
    return `<li class="card${inactive ? ' inactive' : ''}">
      <h3>${esc(it.name || 'Class')}${status ? ` <span class="badge">${esc(status)}</span>` : ''}</h3>
      ${it.desc ? `<div class="desc">${richText(it.desc)}</div>` : ''}
      ${dl.length ? `<dl>${dl.join('')}</dl>` : ''}
      ${btn}
    </li>`;
  };

  return `${title ? `<h2 class="sheet-title">${esc(title)}</h2>` : ''}
    ${notes.length ? `<div class="sheet-notes">${notes.map(richText).join('')}</div>` : ''}
    ${items.length ? `<ol class="cards">${items.map(card).join('')}</ol>` : '<p class="sheet-msg">No classes are listed right now.</p>'}`;
}

/* ---------- Renderer: weekly schedule grid (home sheet) ---------- */
const DAYS = { M: 'Monday', MO: 'Monday', T: 'Tuesday', TU: 'Tuesday', W: 'Wednesday', WE: 'Wednesday', TH: 'Thursday', F: 'Friday', FR: 'Friday', SA: 'Saturday', SU: 'Sunday' };
const isTime = s => /^\d{1,2}(:\d{2})?\s*[ap]\.?m\.?$/i.test(cell(s));

function renderSchedule(rows) {
  const t = rows.findIndex(r => r.filter(isTime).length >= 2);
  if (t < 0) return null;
  const times = rows[t].map((c, i) => (isTime(c) ? i : -1)).filter(i => i >= 0);
  const dayCol = rows[t].findIndex((c, i) => i < times[0] && rows.slice(t + 1).some(r => DAYS[cell(r[i]).toUpperCase()]));

  const head = rows.slice(0, t).filter(r => !empty(r)).map(r => r.map(cell).filter(Boolean).join(' '));
  let end = t + 1;
  const days = [];
  while (end < rows.length && (empty(rows[end]) || DAYS[cell(rows[end][dayCol]).toUpperCase()])) {
    const r = rows[end++];
    if (empty(r)) continue;
    days.push({ name: DAYS[cell(r[dayCol]).toUpperCase()], slots: times.map(i => cell(r[i])) });
  }
  const after = rows.slice(end).filter(r => !empty(r)).map(r => r.map(cell).filter(Boolean).join(' '));

  const timeLabels = times.map(i => cell(rows[t][i]));
  const table = `<div class="table-wrap"><table class="schedule">
    <thead><tr><th scope="col"><span class="skip">Day</span></th>${timeLabels.map(x => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead>
    <tbody>${days.map(d => `<tr><th scope="row">${esc(d.name)}</th>${d.slots.map(s => `<td${s ? ' class="on"' : ''}>${esc(s)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
  const active = days.filter(d => d.slots.some(Boolean));
  const list = `<ul class="day-list">${active.map(d => `<li><strong>${esc(d.name)}</strong>${d.slots.map((s, i) => s ? `<div>${esc(timeLabels[i])}: ${esc(s)}</div>` : '').join('')}</li>`).join('') || '<li>No classes are scheduled right now.</li>'}</ul>`;

  return `${head.map((x, i) => i === 0 ? `<h2 class="sheet-title center">${esc(x)}</h2>` : `<h3 class="center">${esc(x)}</h3>`).join('')}
    ${table}${list}
    ${after.length ? `<div class="sheet-notes after">${after.map(richText).join('')}</div>` : ''}`;
}

/* Fallback for a sheet with a shape neither renderer knows: a plain list of its text. */
function renderPlain(rows) {
  const lines = rows.filter(r => !empty(r)).map(r => r.map(cell).filter(Boolean).join(' · '));
  return `<div class="sheet-notes">${lines.map(richText).join('')}</div>`;
}

/* ---------- Load ---------- */
async function loadSheet(el) {
  const key = SHEETS[el.dataset.sheet];
  if (!key) return;
  const fallback = `<p class="sheet-msg">The schedule could not be loaded. Please refresh in a moment, or <a href="${esc(pubUrl(key))}" ${ext}>open it in Google Sheets</a>.</p>`;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 15000);
    const res = await fetch(csvUrl(key) + '&t=' + Date.now(), { cache: 'no-store', signal: ctl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const rows = parseCSV(await res.text());
    if (!rows.length) throw new Error('empty sheet');
    el.innerHTML = renderClasses(rows) || renderSchedule(rows) || renderPlain(rows);
    el.setAttribute('aria-busy', 'false');
  } catch (err) {
    console.error(err);
    el.innerHTML = fallback;
  }
}

document.querySelectorAll('[data-sheet]').forEach(loadSheet);
