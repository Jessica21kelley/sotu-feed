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
      '.sotu-feed .sotu-month{text-transform:uppercase;margin:2em 0 .25em;padding-bottom:.3em;border-bottom:2px solid currentColor;scroll-margin-top:110px}' +
      '.sotu-feed .sotu-bar + .sotu-month,.sotu-feed > .sotu-month:first-child{margin-top:.15em !important}' +
      '.sotu-feed article{scroll-margin-top:110px}' +
      '.sotu-feed .sotu-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.6em 1em;margin:0 0 1em}' +
      '.sotu-feed .sotu-jump{margin-left:auto;font:inherit;font-weight:700;color:inherit;background:transparent;border:2px solid currentColor;border-radius:4px;padding:.3em 2em .3em .6em;cursor:pointer;max-width:100%;' +
        '-webkit-appearance:none;appearance:none;background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);' +
        'background-position:calc(100% - 1.1em) 55%,calc(100% - .75em) 55%;background-size:.35em .35em;background-repeat:no-repeat}' +
      '.sotu-feed .sotu-jump option{color:#000;background:#fff}' +
      '.sotu-feed article{padding:1.25em 0;border-bottom:1px solid rgba(127,127,127,.35)}' +
      '.sotu-feed .sotu-day{font-size:1.6em;font-weight:700;line-height:1;margin:0 0 .4em}' +
      '.sotu-feed .sotu-title{font-weight:700;margin:0 0 .4em}' +
      '.sotu-feed p{margin:0 0 .5em}' +
      '.sotu-feed .sotu-event{opacity:.75}' +
      '.sotu-feed .sotu-more{font-weight:700}' +
      '.sotu-feed .sotu-latest{display:inline-block;font-weight:700}' +
      '.sotu-top{position:fixed;right:16px;bottom:20px;z-index:9999;display:flex;align-items:center;gap:.4em;' +
        'padding:.7em 1em;border:1px solid #000;border-radius:999px;background:#bd1111;color:#fff;font:inherit;font-weight:700;font-size:15px;line-height:1;' +
        'cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.35);opacity:0;transform:translateY(12px);pointer-events:none;transition:opacity .2s,transform .2s}' +
      '.sotu-top.sotu-show{opacity:1;transform:none;pointer-events:auto}' +
      '.sotu-top:hover,.sotu-top:focus{background:#8f0d0d}' +
      // Phones: sit above Safari's/Chrome's bottom toolbar so it isn't hidden behind it
      '@media (max-width:767px){.sotu-top{right:12px;bottom:calc(96px + env(safe-area-inset-bottom, 0px))}}' +
      '@media print{.sotu-top{display:none}}';
    var el = document.createElement('style');
    el.id = 'sotu-feed-css';
    el.textContent = css;
    document.head.appendChild(el);
  }

  function render(el, data) {
    var stories = (data.stories || []).slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    if (!stories.length) { el.innerHTML = ''; return; }
    var slug = String(data.state || 'feed').replace(/[^a-z0-9-]/gi, '');
    var id = 'sotu-latest-' + slug;
    var months = [];   // months on this page, oldest first
    stories.forEach(function (s) {
      var d = parse(s.date), key = MONTHS[d.getMonth()] + ' ' + d.getFullYear();
      if (months[months.length - 1] !== key) months.push(key);
    });
    var monthId = function (key) { return 'sotu-' + slug + '-' + key.toLowerCase().replace(/\s+/g, '-'); };

    // Top bar: "Jump to latest" on the left, a month menu on the right.
    var latest = stories.length > 8 ? '<a class="sotu-latest" href="#' + id + '">Jump to latest \u2193</a>' : '';
    var menu = months.length > 1
      ? '<select class="sotu-jump" aria-label="Jump to month"><option value="">Jump to month</option>' +
        months.map(function (k) { return '<option value="' + monthId(k) + '">' + esc(k) + '</option>'; }).join('') +
        '</select>'
      : '';
    var html = latest || menu ? '<div class="sotu-bar">' + latest + menu + '</div>' : '';
    var current = '';
    stories.forEach(function (s, i) {
      var d = parse(s.date), key = MONTHS[d.getMonth()] + ' ' + d.getFullYear();
      if (key !== current) { html += '<h2 class="sotu-month" id="' + monthId(key) + '">' + esc(key) + '</h2>'; current = key; }
      html += '<article' + (i === stories.length - 1 ? ' id="' + id + '"' : '') + '>' +
        '<p class="sotu-day">' + esc(label(d)) + '</p>' +
        '<h3 class="sotu-title">' + esc(s.title) + '</h3>' +
        (s.summary ? '<p>' + esc(s.summary) + '</p>' : '') +
        (s.event ? '<p class="sotu-event">Event Reported: ' + esc(longDate(parse(s.event))) + '</p>' : '') +
        '<a class="sotu-more" href="' + esc(s.url) + '" target="_blank" rel="noopener">READ MORE</a>' +
        '</article>';
    });
    el.innerHTML = html;
    addTopButton(el, stories.length > 8 || months.length > 1);
    var sel = el.querySelector('.sotu-jump');
    if (sel) sel.addEventListener('change', function () {
      var target = sel.value && document.getElementById(sel.value);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      sel.selectedIndex = 0;   // back to "Jump to month" so the same month can be picked again
    });
  }

  // Floating "Top" button: shows once you've scrolled down into the stories,
  // and takes you back to the top of the feed (Jump to latest / Jump to month).
  function addTopButton(el, worthIt) {
    if (!worthIt || document.querySelector('.sotu-top')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sotu-top';
    btn.setAttribute('aria-label', 'Back to top of the news');
    btn.innerHTML = '<span aria-hidden="true">\u2191</span> Top';
    document.body.appendChild(btn);
    btn.addEventListener('click', function () {
      var y = el.getBoundingClientRect().top + window.pageYOffset - 110;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    });
    var ticking = false;
    function update() {
      ticking = false;
      var r = el.getBoundingClientRect();
      var show = r.top < -300 && r.bottom > window.innerHeight * 0.5;
      btn.classList.toggle('sotu-show', show);
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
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
