/* Site Mirror: fall back to the original address if an archived file is missing. */
(function () {
  function restore(el) {
    if (!el || !el.getAttribute || el.__smTried) return;
    var url = el.getAttribute('data-mirror-src');
    if (!url) return;
    el.__smTried = 1;
    var tag = el.tagName;
    if (tag === 'LINK') { el.href = url; return; }
    if (tag === 'SOURCE') {
      /* A <source> cannot be re-selected in place, so the whole set is dropped
         and the sibling <img> or <video> is pointed at its own original. */
      var parent = el.parentNode;
      if (!parent) return;
      var picked = parent.querySelector('img, video');
      Array.prototype.forEach.call(parent.querySelectorAll('source'), function (s) { s.remove(); });
      if (picked) {
        var own = picked.getAttribute('data-mirror-src');
        picked.removeAttribute('srcset');
        if (own) { picked.__smTried = 1; picked.setAttribute('src', own); }
      }
      return;
    }
    if (el.hasAttribute('srcset')) el.removeAttribute('srcset');
    el.setAttribute('src', url);
  }
  addEventListener('error', function (e) { restore(e.target); }, true);
  /* Stylesheets and fonts report failure without bubbling an error event on
     every platform, so links are also checked once the document settles. */
  addEventListener('load', function () {
    Array.prototype.forEach.call(document.querySelectorAll('img[data-mirror-src]'), function (img) {
      if (img.complete && img.naturalWidth === 0) restore(img);
    });
  });
})();
