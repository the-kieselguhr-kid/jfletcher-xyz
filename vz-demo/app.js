/* Verizon onboarding demo: hash router + state. Classic script, works under file:// */
(function () {
  'use strict';
  var KEY = 'vzOnboardingDemo';
  var DEFAULTS = { email: 'vza.shopper1.2026@gmail.com', textme: '572-997-XXXX', password: 'Verizon2026', acct: '', pin: '' };
  var ROUTES = {
    '/thanks': { screen: 'thanks' },
    '/thanks-b': { screen: 'thanks', b: true },
    '/register': { screen: 'register' },
    '/terms': { screen: 'register', terms: true },
    '/app': { screen: 'app' },
    '/activate': { screen: 'activate' },
    '/activating': { screen: 'activating' },
    '/home': { screen: 'home' }
  };
  var TITLES = { thanks: 'Thanks for your order', register: 'Create your account', app: 'Get the My Verizon app',
    activate: 'Activate your line', activating: 'Your line is activating', home: 'My Verizon' };

  function load() {
    var s = {};
    try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; }
    for (var k in DEFAULTS) if (!(k in s)) s[k] = DEFAULTS[k];
    return s;
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  var state = load();

  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // Shared promos block (01A + 07)
  var tpl = document.getElementById('tpl-promos');
  $$('[data-slot="promos"]').forEach(function (slot) { slot.appendChild(tpl.content.cloneNode(true)); });

  function firstName() { return 'Chris'; }
  function bindAll() {
    $$('[data-store]').forEach(function (el) {
      var k = el.getAttribute('data-store');
      if (state[k] !== undefined && el.value !== state[k]) el.value = state[k];
    });
    $$('[data-bind]').forEach(function (el) {
      var k = el.getAttribute('data-bind');
      var v = k === 'first' ? firstName() : (state[k] || DEFAULTS[k] || '');
      if (el.textContent !== v) el.textContent = v;
    });
  }
  document.addEventListener('input', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-store');
    if (!k) return;
    state[k] = e.target.value; save(state);
    $$('[data-store="' + k + '"]').forEach(function (el) { if (el !== e.target) el.value = e.target.value; });
  });

  // Initial ?v=b support
  var params = new URLSearchParams(location.search);
  var hash0 = location.hash.replace(/^#/, '');
  if ((params.get('v') || '').toLowerCase() === 'b' && (!hash0 || hash0 === '/' || hash0 === '/thanks')) {
    history.replaceState(null, '', '#/thanks-b');
  }

  var timer = null, tick = null;
  function clearTimers() { clearTimeout(timer); clearInterval(tick); timer = tick = null; }

  function render() {
    var path = location.hash.replace(/^#/, '') || '/thanks';
    var r = ROUTES[path];
    if (!r || location.hash !== '#' + path) { if (!r) path = '/thanks'; r = ROUTES[path]; history.replaceState(null, '', location.pathname + location.search + '#' + path); }
    clearTimers();
    document.body.classList.remove('nav-open');
    $$('.gh__burger').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    $$('.screen').forEach(function (s) { s.hidden = s.getAttribute('data-screen') !== r.screen; });
    document.body.classList.toggle('is-b', !!r.b);
    document.body.classList.toggle('show-terms', !!r.terms);
    document.body.setAttribute('data-route', path.slice(1));
    $$('.abtoggle a').forEach(function (a) { a.classList.toggle('on', (a.getAttribute('data-v') === 'b') === !!r.b); });
    document.title = (TITLES[r.screen] || 'Verizon') + (r.b ? ' (B)' : '') + ' | Verizon onboarding demo';
    $$('.activated-msg').forEach(function (m) { m.hidden = !state.activated; });
    bindAll();
    window.scrollTo(0, 0);

    if (r.screen === 'activating') {
      state.activated = true; save(state);
      var n = 4, c = document.querySelector('.js-count');
      if (c) c.textContent = n;
      tick = setInterval(function () { n = Math.max(0, n - 1); if (c) c.textContent = n; }, 1000);
      timer = setTimeout(function () { location.hash = '#/home'; }, 4000);
    }
    if (r.terms) {
      var card = document.querySelector('.modal__card');
      card.setAttribute('tabindex', '-1');
      setTimeout(function () { card.focus({ preventScroll: true }); }, 50);
    }
  }

  // Forms: no validation, just continue
  document.addEventListener('submit', function (e) {
    var f = e.target, go = f.getAttribute('data-go');
    e.preventDefault();
    $$('[data-store]', f).forEach(function (el) { state[el.getAttribute('data-store')] = el.value; });
    save(state);
    if (go) location.hash = go;
  });

  var toastEl = document.querySelector('.toast'), toastT;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.hidden = true; }, 2600);
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a, button');
    if (!a) return;
    if (a.hasAttribute('data-restart')) {
      e.preventDefault();
      try { localStorage.removeItem(KEY); sessionStorage.clear(); } catch (x) {}
      state = load();
      $$('[data-store]').forEach(function (el) { el.value = state[el.getAttribute('data-store')] || ''; });
      if (location.search) { location.href = location.pathname + '#/thanks'; return; }
      if (location.hash === '#/thanks') render(); else location.hash = '#/thanks';
      return;
    }
    if (a.classList.contains('gh__burger')) {
      var open = document.body.classList.toggle('nav-open');
      a.setAttribute('aria-expanded', String(open));
      return;
    }
    if (a.classList.contains('showpw')) {
      var pw = document.getElementById('pw');
      var show = pw.type === 'password';
      pw.type = show ? 'text' : 'password'; a.textContent = show ? 'Hide' : 'Show';
      return;
    }
    if (a.classList.contains('js-text')) {
      var inp = a.parentNode.querySelector('input') || a.closest('.qrbox__form, .scan__body').querySelector('input');
      toast('Link sent to ' + ((inp && inp.value) || 'your phone') + ' (demo)');
      return;
    }
    if (a.tagName === 'A') {
      var href = a.getAttribute('href');
      if (href === '#' || href === '' || href === null) { e.preventDefault(); return; }
      if (href.charAt(0) === '#' && href.charAt(1) !== '/') {
        e.preventDefault();
        var t = document.getElementById(href.slice(1));
        if (t) { t.setAttribute('tabindex', '-1'); t.focus(); }
      }
    }
  });
  // Esc closes the terms modal back to register
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.body.classList.contains('show-terms')) location.hash = '#/register';
  });
  document.querySelector('.modal').addEventListener('click', function (e) {
    if (e.target === this) location.hash = '#/register';
  });

  window.addEventListener('hashchange', render);
  render();
})();
