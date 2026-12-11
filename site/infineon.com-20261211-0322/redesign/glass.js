/* Presentation behaviour for the glass redesign. Also restores the few product-page
   interactions whose original scripts were never captured (tabs, show more, search). */
(function () {
  'use strict';
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* Site scripts read this global; the file that declares it on product pages was not captured. */
  if (!('pageTypeValue' in window)) window.pageTypeValue = '';

  /* Home page article art was captured under transformed names. */
  var LOCAL_ART = {
    'robotics-1.jpg': 'robotics-1.jpg_asset-680-2x1~q0i7u69c.webp',
    'aurix-rc1-visual-hi-res.jpg': 'aurix-rc1-visual-hi-res.jpg_asset-680-2x1~q0i7u69c.webp',
    'edge-ai.jpg': 'edge-ai.jpg_asset-680-2x1~q0i7u69c.webp'
  };
  function imageFailed(img) {
    if (!img || img.tagName !== 'IMG') return;
    var inPicture = img.parentNode && img.parentNode.tagName === 'PICTURE';
    var urls = inPicture ? img.parentNode.innerHTML : img.outerHTML;
    var key = Object.keys(LOCAL_ART).find(function (k) { return urls.indexOf(k) > -1; });
    var captured = /_ext\//.test(img.getAttribute('src') || '') && (img.srcset || inPicture);
    if ((key || captured) && !img.dataset.gTried) {
      img.dataset.gTried = '1';
      if (inPicture) $$('source', img.parentNode).forEach(function (s) { s.remove(); });
      img.removeAttribute('srcset');
      img.src = key ? '/_ext/assets.infineon.com/is/image/infineon/' + LOCAL_ART[key] : img.getAttribute('src');
      return;
    }
    img.classList.add('g-broken');
  }
  document.addEventListener('error', function (e) { imageFailed(e.target); }, true);

  /* Images that failed before this script ran. */
  function earlyFailures() {
    $$('img[src]').forEach(function (img) { if (img.complete && !img.naturalWidth && img.loading !== 'lazy') imageFailed(img); });
  }

  /* "2 more" tag expander on video cards. */
  function videoTags() {
    $$('.articlecarousel-container .more-details').forEach(function (m) {
      m.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); m.parentNode.classList.add('g-open'); });
    });
  }

  function header() {
    var set = function () { document.body.classList.toggle('g-scrolled', scrollY > 30); };
    set(); addEventListener('scroll', set, { passive: true });
  }

  function reveal() {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    var sel = '.cmp-productcarousel__headline,.cmp-productcarousel__container,.marketingeventscarousel .heading,.marketingeventscarousel .tab-comp,.marketingtabcards-component,.articles-card .card,.container-title-left,.offRampcareer-comp .wrapper,.categories-list .rowitems,.browse-title,.featureLabels-wrap>*,.tab-comp-vertical,.linkcollection-component .link-section,.expandableText,.packageCat-container li.group,.supportofframp-comp,footer .nav-list';
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting && en.boundingClientRect.top > 0) return;
        var el = en.target; io.unobserve(el); el.classList.add('g-in');
        setTimeout(function () { el.classList.remove('g-rv', 'g-in'); }, 1700);
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    var tag = function () {
      $$(sel).forEach(function (el) {
        if (el.dataset.gRv) return;
        el.dataset.gRv = '1';
        if (el.getBoundingClientRect().top < innerHeight * .9) return;
        var sib = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
        el.style.setProperty('--i', sib % 4);
        el.classList.add('g-rv'); io.observe(el);
      });
    };
    tag(); addEventListener('load', function () { setTimeout(tag, 600); });
  }

  function tabs() {
    $$('.functionTabbedContent .tab-comp-vertical').forEach(function (comp) {
      var links = $$('.nav-link-vertical', comp), panes = $$('.tab-pane', comp);
      if (!links.length || links.length !== panes.length) return;
      var show = function (i, focus) {
        links.forEach(function (l, n) {
          l.classList.toggle('active', n === i); l.tabIndex = n === i ? 0 : -1;
          l.setAttribute('aria-selected', String(n === i));
          if (n === i && focus) l.focus();
        });
        panes.forEach(function (p, n) { p.classList.toggle('active', n === i); p.classList.toggle('show', n === i); });
      };
      links.forEach(function (l, i) {
        l.setAttribute('role', 'tab'); $$('button', l).forEach(function (b) { b.tabIndex = -1; });
        l.addEventListener('click', function () { comp.closest('.functionTabbedContent').classList.add('g-touched'); show(i); });
        l.addEventListener('keydown', function (e) {
          var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
          if (d) { e.preventDefault(); show((i + d + links.length) % links.length, true); }
          else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(i); }
        });
      });
      show(Math.max(0, links.findIndex(function (l) { return l.classList.contains('active'); })));
    });
  }

  function showMore() {
    $$('.expandableText').forEach(function (box) {
      var text = box.querySelector('.expandtextData'), bar = box.querySelector('.toggleTextData');
      if (!text || !bar) return;
      if (text.scrollHeight < 200) { bar.classList.add('g-hide'); return; }
      text.classList.add('g-clamp');
      bar.addEventListener('click', function () { text.classList.remove('g-clamp'); bar.classList.add('g-hide'); });
    });
    $$('ul.package-families').forEach(function (ul) {
      var items = $$(':scope>li', ul), btns = $$('button', ul);
      if (!btns.length) return;
      var first = items.findIndex(function (li) { return li.querySelector('button'); });
      var extra = items.slice(first + 1);
      extra.forEach(function (li) { li.classList.add('g-hide'); });
      ul.appendChild(items[first]);
      btns[0].addEventListener('click', function () {
        extra.forEach(function (li) { if (!li.querySelector('button')) li.classList.remove('g-hide'); });
        items[first].classList.add('g-hide');
      });
    });
  }

  function packageSearch() {
    var input = document.querySelector('.packageCat-container input.search-placeholder');
    if (!input) return;
    input.addEventListener('input', function () {
      var q = input.value.trim().toLowerCase();
      $$('.packageCat-container li.group').forEach(function (li) {
        li.classList.toggle('g-hide', !!q && li.textContent.toLowerCase().indexOf(q) < 0);
      });
      $$('.packageCat-container .container-item').forEach(function (h) {
        var ul = h.nextElementSibling;
        h.classList.toggle('g-hide', !!ul && ul.matches('ul') && !ul.querySelector('li.group:not(.g-hide)'));
      });
    });
  }

  /* The original fills this bar from the page's own section headings. */
  function jumpNav() {
    var bar = document.querySelector('.product-subhero-container'), flag = document.getElementById('hidestickynav');
    if (!bar || (flag && flag.textContent.trim() === 'true')) return;
    var heads = $$('#Overview .headerText,.browse-title,.function-header,.linkcollection-component h2.headerText,.expandableText-title').filter(function (h) { return h.textContent.trim() && h.offsetParent; });
    if (heads.length < 2) return;
    var nav = document.createElement('nav'); nav.className = 'g-jump'; nav.setAttribute('aria-label', 'On this page');
    heads.forEach(function (h, i) {
      var a = document.createElement('a');
      if (!h.id) h.id = 'g-sec-' + i;
      a.href = '#' + h.id; a.textContent = h.textContent.trim();
      a.addEventListener('click', function (e) { e.preventDefault(); h.scrollIntoView(); });
      nav.appendChild(a);
    });
    bar.appendChild(nav);
  }

  /* Links whose real target was only ever filled in by scripts that were not captured. */
  function restoreLinks() {
    $$('a[data-attr-href]:not([href]),a[data-href]:not([href])').forEach(function (a) {
      a.href = a.dataset.attrHref || a.dataset.href;
      a.target = '_blank'; a.rel = 'noopener';
    });
    /* Addresses of Infineon's internal authoring system, which nobody outside can open. */
    $$('a[href^="http://content/"]').forEach(function (a) {
      var part = /\/part\.([^/]+)\.html$/.exec(a.getAttribute('href'));
      if (part) a.href = 'https://www.infineon.com/part/' + part[1];
    });
    $$('a[href*="//newweb-author.infineon.com/"][href$="/benefits.html"]').forEach(function (a) { a.href = 'https://www.infineon.com/benefits'; });
    $$('a[href^="https://www.newweb.infineon.com/"]').forEach(function (a) { a.href = 'https://www.infineon.com/myinfineon-benefits'; });
  }

  /* Share menu: the captured addresses are relative, which no social site accepts. */
  function share() {
    var page = location.origin + location.pathname, url = encodeURIComponent(page), title = encodeURIComponent(document.title);
    var set = function (id, href) { $$('[id="' + id + '"]').forEach(function (a) { a.href = href; a.rel = 'nofollow noopener'; }); };
    set('facebooklinkShare', 'https://www.facebook.com/sharer/sharer.php?u=' + url);
    set('linkedinlinkShare', 'https://www.linkedin.com/sharing/share-offsite/?url=' + url);
    $$('#emaillinkShare').forEach(function (a) { a.href = 'mailto:?subject=' + title + '&body=' + url; a.target = '_self'; });
    $$('#getCurrentURL').forEach(function (a) {
      var label = a.lastChild;
      var copy = function (e) {
        e.preventDefault();
        if (!navigator.clipboard) return;
        navigator.clipboard.writeText(page).then(function () {
          if (!label || label.nodeType !== 3) return;
          var was = label.data; label.data = was + ' ✓';
          setTimeout(function () { label.data = was; }, 1600);
        }, function (err) { console.warn('glass: copy', err); });
      };
      a.setAttribute('role', 'button'); a.tabIndex = 0; a.style.cursor = 'pointer';
      a.addEventListener('click', copy);
      a.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') copy(e); });
    });
  }

  function boot() { [restoreLinks, share, header, earlyFailures, videoTags, tabs, showMore, packageSearch, jumpNav, reveal].forEach(function (f) { try { f(); } catch (err) { console.warn('glass:', f.name, err); } }); }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();
})();
