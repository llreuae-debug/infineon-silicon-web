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
    var groups = $$('.packageCat-container li.group');
    var countEl = document.createElement('div');
    countEl.className = 'g-pkg-count';
    countEl.setAttribute('aria-live', 'polite');
    var box = input.closest('.col-md-4') || input.parentNode;
    if (box) box.appendChild(countEl);
    var update = function () {
      var q = input.value.trim().toLowerCase();
      var visible = 0;
      groups.forEach(function (li) {
        var hide = !!q && li.textContent.toLowerCase().indexOf(q) < 0;
        li.classList.toggle('g-hide', hide);
        if (!hide) visible++;
      });
      $$('.packageCat-container .container-item').forEach(function (h) {
        var ul = h.nextElementSibling;
        h.classList.toggle('g-hide', !!ul && ul.matches('ul') && !ul.querySelector('li.group:not(.g-hide)'));
      });
      countEl.textContent = q ? (visible + ' of ' + groups.length + ' package groups') : (groups.length + ' package groups');
    };
    update();
    input.addEventListener('input', update);
  }

  /* The original fills this bar from the page's own section headings. */
  function jumpNav() {
    var bar = document.querySelector('.product-subhero-container'), flag = document.getElementById('hidestickynav');
    if (!bar || (flag && flag.textContent.trim() === 'true')) return;
    var heads = $$('#Overview .headerText,.browse-title,.function-header,.linkcollection-component h2.headerText,.expandableText-title').filter(function (h) { return h.textContent.trim() && h.offsetParent; });
    if (heads.length < 2) return;
    var nav = document.createElement('nav'); nav.className = 'g-jump'; nav.setAttribute('aria-label', 'On this page');
    var links = heads.map(function (h, i) {
      var a = document.createElement('a');
      if (!h.id) h.id = 'g-sec-' + i;
      a.href = '#' + h.id; a.textContent = h.textContent.trim();
      a.addEventListener('click', function (e) { e.preventDefault(); h.scrollIntoView(); });
      nav.appendChild(a);
      return a;
    });
    bar.appendChild(nav);
    var spy = function () {
      var active = 0;
      for (var i = 0; i < heads.length; i++) {
        if (heads[i].getBoundingClientRect().top <= 180) active = i;
      }
      links.forEach(function (a, i) { a.classList.toggle('g-active', i === active); });
    };
    spy();
    addEventListener('scroll', spy, { passive: true });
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
    $$('a[data-attr-href=""]:not([href]),a.link-hover:not([href]):not([data-attr-href])').forEach(function (a) {
      if (!a.textContent.trim()) { a.setAttribute('aria-hidden', 'true'); a.tabIndex = -1; }
    });
    $$('a[href="#bannerSection"][role="button"]').forEach(function (a) {
      a.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); a.click(); } });
    });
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

  /* Interactive 3D perspective tilt + specular glare on picture frames. */
  function tilt3d() {
    if (!matchMedia('(hover:hover)').matches || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    var sel = '.cmp-productcarousel__image-wrapper,.marketingeventscarousel .image-container,.articlecarousel-container .image-container,.articles-card .card-img,.packageCat-container .img-container';
    var bind = function (el) {
      if (el.dataset.g3d) return;
      el.dataset.g3d = '1';
      el.classList.add('g-3d-frame');
      var host = el.closest('.cmp-productcarousel__card,a.card,.card,li.group') || el;
      var raf = 0;
      host.addEventListener('pointermove', function (e) {
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0;
          var r = el.getBoundingClientRect();
          if (!r.width || !r.height) return;
          var x = (e.clientX - r.left) / r.width;
          var y = (e.clientY - r.top) / r.height;
          el.style.setProperty('--rx', ((0.5 - y) * 7).toFixed(2) + 'deg');
          el.style.setProperty('--ry', ((x - 0.5) * 9).toFixed(2) + 'deg');
          el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
          el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        });
      });
      host.addEventListener('pointerleave', function () {
        el.style.removeProperty('--rx');
        el.style.removeProperty('--ry');
        el.style.removeProperty('--mx');
        el.style.removeProperty('--my');
      });
    };
    $$(sel).forEach(bind);
    addEventListener('load', function () { setTimeout(function () { $$(sel).forEach(bind); }, 500); });
  }

  /* Ensure mobile menu, search, dropdown Escape, and horizontal tabs work reliably. */
  function interactiveAuditFixes() {
    var toggler = document.querySelector('header .navbar-toggler');
    var navCollapse = document.getElementById('navbarSupportedContent');
    if (toggler && navCollapse) {
      toggler.addEventListener('click', function () {
        setTimeout(function () {
          var isOpen = navCollapse.classList.contains('show');
          if (!navCollapse.classList.contains('collapsing')) {
            toggler.setAttribute('aria-expanded', String(isOpen));
          }
        }, 50);
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      $$('header .secondary-navigation-submenu').forEach(function (m) { m.style.display = 'none'; });
      $$('header .dropdown-menu.show,header .dropdown-toggle.show').forEach(function (d) { d.classList.remove('show'); });
      if (navCollapse && navCollapse.classList.contains('show') && toggler) {
        navCollapse.classList.remove('show');
        toggler.setAttribute('aria-expanded', 'false');
        toggler.focus();
      }
    });

    $$('.main-searchHeader-search input').forEach(function (inp) {
      var submitSearch = function () {
        var q = inp.value.trim();
        if (!q) {
          inp.setAttribute('aria-invalid', 'true');
          inp.placeholder = 'Enter keyword or part number...';
          inp.focus();
          return;
        }
        inp.removeAttribute('aria-invalid');
        location.href = 'https://www.infineon.com/cms/en/search.html#q=' + encodeURIComponent(q);
      };
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); submitSearch(); }
      });
      var icon = inp.parentNode && inp.parentNode.querySelector('.icon,button');
      if (icon) {
        icon.style.cursor = 'pointer';
        icon.addEventListener('click', submitSearch);
      }
    });

    $$('.marketingeventscarousel .js-tab-buttons,.marketingtabcards-component .nav-tabs').forEach(function (bar) {
      var items = $$('.nav-link-function,.nav-link', bar);
      items.forEach(function (el, idx) {
        el.addEventListener('keydown', function (e) {
          var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!d) return;
          e.preventDefault();
          var next = items[(idx + d + items.length) % items.length];
          if (next) { next.focus(); next.click(); }
        });
      });
    });
  }

  /* 3D cursor tilt & specular reflection on footer social buttons + accessibility cleanup. */
  function footer3dSocial() {
    var btns = $$('footer.footer-container .link-right a');
    if (!btns.length) return;
    btns.forEach(function (btn) {
      if (btn.getAttribute('aria-hidden') === 'true' && btn.getAttribute('aria-label')) {
        btn.removeAttribute('aria-hidden');
      }
      if (!matchMedia('(hover:hover)').matches || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        var x = (e.clientX - r.left) / Math.max(1, r.width);
        var y = (e.clientY - r.top) / Math.max(1, r.height);
        btn.style.setProperty('--frx', ((0.5 - y) * 18).toFixed(1) + 'deg');
        btn.style.setProperty('--fry', ((x - 0.5) * 18).toFixed(1) + 'deg');
        btn.style.setProperty('--fx', (x * 100).toFixed(1) + '%');
        btn.style.setProperty('--fy', (y * 100).toFixed(1) + '%');
      });
      btn.addEventListener('pointerleave', function () {
        btn.style.removeProperty('--frx');
        btn.style.removeProperty('--fry');
        btn.style.removeProperty('--fx');
        btn.style.removeProperty('--fy');
      });
    });
  }

  function boot() { [restoreLinks, share, header, earlyFailures, videoTags, tabs, showMore, packageSearch, jumpNav, reveal, tilt3d, interactiveAuditFixes, footer3dSocial].forEach(function (f) { try { f(); } catch (err) { console.warn('glass:', f.name, err); } }); }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();
})();
