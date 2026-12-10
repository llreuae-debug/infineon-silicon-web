let gtmAuth = document.getElementById("gtmAuth")?.value;
let gtmPreview = document.getElementById("gtmPreview")?.value;
let gtmCookiesWin = document.getElementById("gtmCookiesWin")?.value;
let analyticsId = document.getElementById("analyticsId")?.value;
let bundleVersion = document.getElementById("bundleVersion")?.value;

window.addEventListener('load', function () {
    if (!window.gtmLoaded) {
    window.gtmLoaded = true;
    (function (w, d, s, l, i, v) {
        w[l] = w[l] || []; w[l].push({
            'gtm.start':
                new Date().getTime(), event: 'gtm.js'
        }); var f = d.getElementsByTagName(s)[0],
            j = d.createElement(s), dl = l != 'dataLayer' ? '&l=' + l : ''; j.async = true; j.src =
                'https://tapi.infineon.com/tms?id=' + i + dl + '&gtm_auth='+gtmAuth+'&gtm_preview='+gtmPreview+'&gtm_cookies_win='+gtmCookiesWin+'&bundle_version='+v; f.parentNode.insertBefore(j, f);
    })(window, document, 'script', 'dataLayer', analyticsId, bundleVersion);
    }
});