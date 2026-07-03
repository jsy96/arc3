// shim.js — maps the WeChat Mini Game `wx.*` API used by launcher.js onto
// standard browser APIs, so the same launcher runs in a browser / WebView.
window.wx = (function () {
  let _canvas = null;
  function canvas() {
    if (!_canvas) _canvas = document.getElementById('game-canvas');
    return _canvas;
  }
  function wrap(e) {
    e.preventDefault();
    const t = e.touches ? e.touches[0] : e;
    return { touches: [{ clientX: t.clientX, clientY: t.clientY }] };
  }
  return {
    createCanvas() { return canvas(); },
    onTouchStart(cb) {
      const c = canvas();
      c.addEventListener('touchstart', (e) => cb(wrap(e)), { passive: false });
      c.addEventListener('mousedown', (e) => cb(wrap(e))); // desktop debug
    },
    getSystemInfoSync() {
      return {
        windowWidth: window.innerWidth,
        windowHeight: window.innerHeight,
        pixelRatio: window.devicePixelRatio || 1,
        screenHeight: window.innerHeight,
        statusBarHeight: 0,
        safeArea: {
          top: 0, left: 0,
          right: window.innerWidth, bottom: window.innerHeight,
          width: window.innerWidth, height: window.innerHeight,
        },
      };
    },
    getStorageSync(key) {
      try { const v = localStorage.getItem(key); return v == null ? '' : JSON.parse(v); }
      catch (e) { return ''; }
    },
    setStorageSync(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
    },
  };
})();
