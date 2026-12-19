/**
 * State of The Union - news collector
 *
 * Lives inside your Google Sheet (Extensions > Apps Script).
 * Every 30 minutes it checks Google News for each state and adds new
 * stories to the "Queue" tab. Nothing goes on the website until you
 * tick "Approved" on a row.
 *
 * First time: choose "setup" from the function menu at the top and press Run.
 */

// ---- Things you can change -------------------------------------------------

// Words that make a story relevant. Edit freely.
const TOPIC = '("Black community" OR "African American" OR "Black residents" OR "Black-owned" OR NAACP OR HBCU OR "Black leaders")';

// How far back each check looks (Google News syntax: 1d, 2d, 7d ...).
const LOOKBACK = 'when:2d';

// Most new stories to add per state per check, so the queue stays manageable.
const MAX_PER_STATE = 5;

// Time zone used for story dates.
const TZ = 'America/New_York';

// ---------------------------------------------------------------------------

const STATES = ['Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut','Delaware',
  'Florida','Georgia','Hawaii','Idaho','Illinois','Indiana','Iowa','Kansas','Kentucky','Louisiana','Maine',
  'Maryland','Massachusetts','Michigan','Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada',
  'New Hampshire','New Jersey','New Mexico','New York','North Carolina','North Dakota','Ohio','Oklahoma',
  'Oregon','Pennsylvania','Rhode Island','South Carolina','South Dakota','Tennessee','Texas','Utah','Vermont',
  'Virginia','Washington','West Virginia','Wisconsin','Wyoming','Washington DC','National'];

const HEADERS = ['Approved','State','Date','Headline','Summary','Event Reported','Link','Source','Added'];

function query_(state) {
  if (state === 'National') return '("Black Americans" OR "African Americans" OR NAACP OR "Congressional Black Caucus")';
  if (state === 'Washington DC') return '("Washington, D.C." OR "D.C." OR "District of Columbia") ' + TOPIC;
  // Washington would otherwise match Washington, D.C. news.
  const place = state === 'Washington' ? '"Washington state"' : '"' + state + '"';
  return place + ' ' + TOPIC;
}

/** Run once. Builds the tabs, starts the 30-minute schedule, and does a first check. */
function setup() {
  const ss = SpreadsheetApp.getActive();

  const q = ss.getSheetByName('Queue') || ss.insertSheet('Queue');
  if (q.getLastRow() === 0) {
    q.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    q.setFrozenRows(1);
    q.setColumnWidth(4, 380);
    q.setColumnWidth(5, 380);
  }

  const a = ss.getSheetByName('Approved') || ss.insertSheet('Approved');
  a.clear();
  a.getRange(1, 1, 1, 6).setValues([['State','Date','Headline','Summary','Event Reported','Link']]).setFontWeight('bold');
  a.getRange('A2').setFormula('=IFERROR(FILTER(Queue!B2:G, Queue!A2:A=TRUE), "")');
  a.setFrozenRows(1);

  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'collect')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('collect').timeBased().everyMinutes(30).create();

  collect();
}

/** Adds a menu to the sheet so you can check for news on demand. */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('State of The U')
    .addItem('Check for news now', 'collect')
    .addToUi();
}

/** Checks every state and adds new stories to the Queue. */
function collect() {
  const ss = SpreadsheetApp.getActive();
  const q = ss.getSheetByName('Queue');
  if (!q) throw new Error('No "Queue" tab yet. Run setup first.');

  // What's already in the queue, per state, so nothing is added twice.
  const seen = new Set();
  const last = q.getLastRow();
  if (last > 1) {
    q.getRange(2, 2, last - 1, 6).getValues().forEach(r => {
      const state = String(r[0]);
      seen.add(state + '|' + norm_(r[2]));
      seen.add(state + '|' + String(r[5]));
    });
  }

  const requests = STATES.map(s => ({
    url: 'https://news.google.com/rss/search?q=' + encodeURIComponent(query_(s) + ' ' + LOOKBACK) +
         '&hl=en-US&gl=US&ceid=US:en',
    muteHttpExceptions: true
  }));
  const responses = UrlFetchApp.fetchAll(requests);

  const added = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
  const rows = [];

  responses.forEach((res, i) => {
    const state = STATES[i];
    if (res.getResponseCode() !== 200) return;
    let items;
    try {
      items = XmlService.parse(res.getContentText()).getRootElement().getChild('channel').getChildren('item');
    } catch (e) { return; }

    let count = 0;
    for (const it of items) {
      if (count >= MAX_PER_STATE) break;
      let title = (it.getChildText('title') || '').trim();
      const link = (it.getChildText('link') || '').trim();
      const source = (it.getChildText('source') || '').trim();
      if (source && title.endsWith(' - ' + source)) title = title.slice(0, -(source.length + 3)).trim();
      if (!title || !link) continue;

      const k1 = state + '|' + norm_(title), k2 = state + '|' + link;
      if (seen.has(k1) || seen.has(k2)) continue;
      seen.add(k1); seen.add(k2);

      const pub = new Date(it.getChildText('pubDate'));
      const date = isNaN(pub.getTime()) ? Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd')
                                        : Utilities.formatDate(pub, TZ, 'yyyy-MM-dd');
      rows.push([false, state, date, title, '', '', link, source, added]);
      count++;
    }
  });

  if (!rows.length) return;
  const start = q.getLastRow() + 1;
  q.getRange(start, 3, rows.length, 1).setNumberFormat('@');   // keep dates as plain text
  q.getRange(start, 6, rows.length, 1).setNumberFormat('@');
  q.getRange(start, 1, rows.length, HEADERS.length).setValues(rows);
  q.getRange(start, 1, rows.length, 1).insertCheckboxes();
}

function norm_(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
