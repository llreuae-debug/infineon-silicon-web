/* ==========================================================================
   Infineon — Two-Row Continuous Right-to-Left Product Showcase
   Reads all existing .cmp-productcarousel__card items dynamically.
   ========================================================================== */
(function () {
  'use strict';

  function buildMarquee() {
    var section = document.querySelector('.homepage .cmp-productcarousel');
    if (!section) return;
    var swiperEl = section.querySelector('.cmp-productcarousel__swiper');
    var trackEl = section.querySelector('.cmp-productcarousel__track');
    if (!swiperEl || !trackEl || section.dataset.gMarquee) return;

    var cards = Array.prototype.slice.call(trackEl.querySelectorAll('.cmp-productcarousel__card'));
    if (!cards.length) return;
    section.dataset.gMarquee = '1';

    // Destroy Swiper instance if AEM scripts attached one
    if (swiperEl.swiper && typeof swiperEl.swiper.destroy === 'function') {
      try { swiperEl.swiper.destroy(true, true); } catch (_) {}
    }

    // Build two rows using all available products; Row 2 is offset by half for visual variety
    var half = Math.ceil(cards.length / 2);
    var row1Cards = cards.slice();
    var row2Cards = cards.slice(half).concat(cards.slice(0, half));

    var wrap = document.createElement('div');
    wrap.className = 'g-marquee-wrap';

    function makeRow(list, rowIndex, speedPx, delaySec) {
      var row = document.createElement('div');
      row.className = 'g-marquee-row g-marquee-row--' + rowIndex;

      var track = document.createElement('div');
      track.className = 'g-marquee-track';

      // Set A (live accessible cards)
      var setA = document.createElement('div');
      setA.className = 'g-marquee-set';
      list.forEach(function (card) {
        var clone = card.cloneNode(true);
        clone.classList.add('g-marquee-card');
        setA.appendChild(clone);
      });

      // Set B (visual duplicate for seamless infinite loop)
      var setB = document.createElement('div');
      setB.className = 'g-marquee-set';
      setB.setAttribute('aria-hidden', 'true');
      list.forEach(function (card) {
        var clone = card.cloneNode(true);
        clone.classList.add('g-marquee-card');
        clone.querySelectorAll('a,button').forEach(function (el) { el.tabIndex = -1; });
        setB.appendChild(clone);
      });

      track.appendChild(setA);
      track.appendChild(setB);
      row.appendChild(track);

      // Compute exact duration from Set A width so speed stays 25-40 px/s across all viewports
      var updateSpeed = function () {
        var w = setA.getBoundingClientRect().width;
        if (w > 0) {
          var dur = (w / speedPx).toFixed(2) + 's';
          track.style.setProperty('--g-marquee-dur', dur);
          track.style.setProperty('--g-marquee-delay', delaySec + 's');
        }
      };

      // Prevent accidental link clicks if user drags on touch
      var startX = 0, startY = 0, moved = false;
      row.addEventListener('pointerdown', function (e) {
        startX = e.clientX; startY = e.clientY; moved = false;
        if (e.pointerType === 'touch') row.classList.add('g-paused');
      }, { passive: true });
      row.addEventListener('pointermove', function (e) {
        if (Math.abs(e.clientX - startX) > 8 || Math.abs(e.clientY - startY) > 8) moved = true;
      }, { passive: true });
      row.addEventListener('pointerup', function () {
        row.classList.remove('g-paused');
      }, { passive: true });
      row.addEventListener('pointercancel', function () {
        row.classList.remove('g-paused');
      }, { passive: true });
      row.addEventListener('click', function (e) {
        if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
      }, true);

      requestAnimationFrame(updateSpeed);
      window.addEventListener('resize', updateSpeed, { passive: true });

      return row;
    }

    wrap.appendChild(makeRow(row1Cards, 1, 32, 0));
    wrap.appendChild(makeRow(row2Cards, 2, 29, -8));

    swiperEl.innerHTML = '';
    swiperEl.classList.add('g-marquee-host');
    swiperEl.appendChild(wrap);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildMarquee);
  } else {
    buildMarquee();
  }
})();
