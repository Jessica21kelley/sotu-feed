/*
 * State of The Union - news feed embed
 *
 * On a Squarespace page, add a Code Block containing:
 *   <div class="sotu-feed" data-state="california"></div>
 *   <script src="https://YOUR-GITHUB-NAME.github.io/sotu-feed/sotu-feed.js" defer></script>
 *
 * data-state is the state name in lowercase with dashes: "new-york", "north-carolina", "national".
 * The feed uses your site's own fonts and colors.
 */
(function () {
  var script = document.currentScript;
  var base = script && script.src ? script.src.replace(/[^\/]*(\?.*)?$/, '') : '';
  var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function parse(d) { var p = d.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function ord(n) {
    var t = n % 100, o = n % 10;
    return n + (t > 10 && t < 14 ? 'th' : o === 1 ? 'st' : o === 2 ? 'nd' : o === 3 ? 'rd' : 'th');
  }
  function longDate(d) { return MONTHS[d.getMonth()] + ' ' + ord(d.getDate()) + ', ' + d.getFullYear(); }
  function label(d) { return (d.getMonth() + 1) + '.' + ('0' + d.getDate()).slice(-2); }

  function addStyles() {
    if (document.getElementById('sotu-feed-css')) return;
    var css =
      '.sotu-feed .sotu-month{text-transform:uppercase;margin:2em 0 .25em;padding-bottom:.3em;border-bottom:2px solid currentColor}' +
      '.sotu-feed .sotu-latest + .sotu-month,.sotu-feed > .sotu-month:first-child{margin-top:.15em !important}' +
      '.sotu-feed article{padding:1.25em 0;border-bottom:1px solid rgba(127,127,127,.35)}' +
      '.sotu-feed .sotu-day{font-size:1.6em;font-weight:700;line-height:1;margin:0 0 .4em}' +
      '.sotu-feed .sotu-title{font-weight:700;margin:0 0 .4em}' +
      '.sotu-feed p{margin:0 0 .5em}' +
      '.sotu-feed .sotu-event{opacity:.75}' +
      '.sotu-feed .sotu-more{font-weight:700}' +
      '.sotu-feed .sotu-latest{display:inline-block;margin:0 0 1em;font-weight:700}';
    var el = document.createElement('style');
    el.id = 'sotu-feed-css';
    el.textContent = css;
    document.head.appendChild(el);
  }

  function render(el, data) {
    var stories = (data.stories || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    if (!stories.length) { el.innerHTML = ''; return; }
    var id = 'sotu-latest-' + esc(data.state);
    var html = stories.length > 8 ? '<a class="sotu-latest" href="#' + id + '">Jump to latest ↓</a>' : '';
    var current = '';
    stories.forEach(function (s, i) {
      var d = parse(s.date), key = MONTHS[d.getMonth()] + ' ' + d.getFullYear();
      if (key !== current) { html += '<h2 class="sotu-month">' + esc(key) + '</h2>'; current = key; }
      html += '<article' + (i === stories.length - 1 ? ' id="' + id + '"' : '') + '>' +
        '<p class="sotu-day">' + esc(label(d)) + '</p>' +
        '<h3 class="sotu-title">' + esc(s.title) + '</h3>' +
        (s.summary ? '<p>' + esc(s.summary) + '</p>' : '') +
        (s.event ? '<p class="sotu-event">Event Reported: ' + esc(longDate(parse(s.event))) + '</p>' : '') +
        '<a class="sotu-more" href="' + esc(s.url) + '" target="_blank" rel="noopener">READ MORE</a>' +
        '</article>';
    });
    el.innerHTML = html;
  }

  function load(el) {
    el.setAttribute('data-ready', '1');
    var state = (el.getAttribute('data-state') || '').trim().toLowerCase();
    if (!state) return;
    // Refresh at most every 10 minutes so visitors get new stories without waiting on caches.
    var bust = Math.floor(Date.now() / 600000);
    fetch(base + 'data/' + encodeURIComponent(state) + '.json?v=' + bust)
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) { render(el, data); })
      .catch(function () { /* leave the block empty rather than show an error */ });
  }

  function init() {
    addStyles();
    var els = document.querySelectorAll('.sotu-feed:not([data-ready])');
    for (var i = 0; i < els.length; i++) load(els[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
