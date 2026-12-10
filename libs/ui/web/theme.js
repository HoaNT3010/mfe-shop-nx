// Theme switch, shared by every browser-rendered MFE (load it in <head>, before CSS paints).
// The theme lives in a cookie: cookies on localhost are shared across ports, so the shop
// (:4000), the shell (:3000), the Deals iframe (:3003) and the portal (:4400) all see it.
// In production this would be a cookie on the parent domain (.shop.example).
(function () {
  // ?theme=harvest (or organic) also sets it, for opening one page directly.
  var asked = new URLSearchParams(location.search).get('theme');
  if (/^(organic|harvest)$/.test(asked || '')) document.cookie = 'ui_theme=' + asked + '; path=/; max-age=31536000; samesite=lax';
  var match = document.cookie.match(/(?:^|;\s*)ui_theme=([a-z-]+)/);
  if (match && match[1] !== 'organic') document.documentElement.setAttribute('data-theme', match[1]);
})();
