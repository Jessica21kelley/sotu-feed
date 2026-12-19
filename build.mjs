// Turns the "Approved" tab of the Google Sheet into one JSON file per state,
// plus the display script, inside ./site (which GitHub Pages serves).
//
// Reads the sheet from SHEET_CSV_URL (a "Publish to web" CSV link).
// For local testing you can set SHEET_CSV_FILE to a CSV file instead.

import { mkdir, writeFile, copyFile, readFile } from 'node:fs/promises';

const STATES = ['Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut','Delaware',
  'Florida','Georgia','Hawaii','Idaho','Illinois','Indiana','Iowa','Kansas','Kentucky','Louisiana','Maine',
  'Maryland','Massachusetts','Michigan','Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada',
  'New Hampshire','New Jersey','New Mexico','New York','North Carolina','North Dakota','Ohio','Oklahoma',
  'Oregon','Pennsylvania','Rhode Island','South Carolina','South Dakota','Tennessee','Texas','Utah','Vermont',
  'Virginia','Washington','West Virginia','Wisconsin','Wyoming','Washington DC','National'];

const slug = s => String(s).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const MONTHS = ['january','february','march','april','may','june','july','august','september','october','november','december'];
const pad = n => String(n).padStart(2, '0');

// Accepts 2026-12-07, 12/7/2026, or December 7, 2026 (also "December 7th, 2026").
function toISO(value) {
  const v = String(value || '').trim();
  if (!v) return '';
  if (/^\d{5}(\.\d+)?$/.test(v)) { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(v)) * 86400000); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; } // Sheets date number, e.g. 46374 = 2026-12-18
  let m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return `${m[3]}-${pad(m[1])}-${pad(m[2])}`;
  m = v.toLowerCase().match(/^([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/);
  if (m) {
    const i = MONTHS.findIndex(name => name.startsWith(m[1].slice(0, 3)));
    if (i >= 0) return `${m[3]}-${pad(i + 1)}-${pad(m[2])}`;
  }
  return '';
}

function parseCSV(text) {
  const rows = []; let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c !== '\r') field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

async function loadCSV() {
  if (process.env.SHEET_CSV_FILE) return readFile(process.env.SHEET_CSV_FILE, 'utf8');
  const url = process.env.SHEET_CSV_URL;
  if (!url) throw new Error('SHEET_CSV_URL is not set. Add it under Settings > Secrets and variables > Actions > Variables.');
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`Could not download the sheet (HTTP ${res.status}). Check the Publish to web link.`);
  const text = await res.text();
  if (/^\s*<!doctype html|<html/i.test(text)) throw new Error('The sheet link returned a web page, not CSV. Choose "Comma-separated values (.csv)" when publishing.');
  return text;
}

const rows = parseCSV(await loadCSV());
const header = (rows.shift() || []).map(h => h.trim().toLowerCase());
const col = name => header.indexOf(name);
const C = { state: col('state'), date: col('date'), title: col('headline'), summary: col('summary'),
            event: col('event reported'), url: col('link') };
// Safeguard: if the published tab has an "Approved" column (for example, the Queue tab
// was published by mistake), only rows ticked TRUE are used.
const APPROVED = col('approved');
for (const [k, i] of Object.entries(C)) {
  if (i < 0 && k !== 'summary' && k !== 'event') throw new Error(`The Approved tab is missing the "${k}" column.`);
}

const byState = Object.fromEntries(STATES.map(s => [slug(s), []]));
let skipped = 0, unapproved = 0;
for (const r of rows) {
  const get = i => (i >= 0 ? (r[i] || '').trim() : '');
  if (APPROVED >= 0 && get(APPROVED).toUpperCase() !== 'TRUE') { unapproved++; continue; }
  const state = slug(get(C.state));
  const story = { date: toISO(get(C.date)), title: get(C.title), summary: get(C.summary),
                  event: toISO(get(C.event)), url: get(C.url) };
  if (!state && !story.title) continue;                       // blank line
  if (!byState[state] || !story.date || !story.title || !/^https?:\/\//.test(story.url)) { skipped++; continue; }
  if (!story.summary) delete story.summary;
  if (!story.event) delete story.event;
  byState[state].push(story);
}

await mkdir('site/data', { recursive: true });
const updated = new Date().toISOString();
let total = 0;
for (const [state, stories] of Object.entries(byState)) {
  stories.sort((a, b) => a.date.localeCompare(b.date));       // oldest first
  total += stories.length;
  await writeFile(`site/data/${state}.json`, JSON.stringify({ state, updated, stories }, null, 1));
}
await copyFile('sotu-feed.js', 'site/sotu-feed.js');
await copyFile('index.html', 'site/index.html');

if (APPROVED >= 0) console.log(`Note: the published tab has an Approved column; left out ${unapproved} row(s) not ticked. Publishing the Approved tab is recommended.`);
console.log(`Built ${Object.keys(byState).length} state files with ${total} stories.` +
            (skipped ? ` Skipped ${skipped} row(s) missing a known state, a date, a headline or a link.` : ''));
