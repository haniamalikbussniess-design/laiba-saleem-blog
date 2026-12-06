/* Freelio Blog — main script
   Handles: mobile menu, dropdowns, search panel, header shadow,
   newsletter validation, scroll-reveal, footer year. */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- Header: scrolled state ---------- */
  var header = $('.site-header');
  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var toggle = $('#nav-toggle');
  var menu = $('#nav-menu');
  function setMenu(open) {
    if (!toggle || !menu) return;
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    toggle.querySelector('.i-open').style.display = open ? 'none' : 'block';
    toggle.querySelector('.i-close').style.display = open ? 'block' : 'none';
  }
  if (toggle && menu) {
    toggle.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setMenu(false); closeSearch(); closeDropdowns(); } });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.nav') && !e.target.closest('.search-panel')) { setMenu(false); closeSearch(); closeDropdowns(); }
    });
  }

  /* ---------- Dropdowns (click for touch, hover handled by CSS) ---------- */
  function closeDropdowns() {
    $$('.has-dropdown').forEach(function (d) {
      d.classList.remove('is-open');
      var b = $('button', d);
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  }
  $$('.has-dropdown > button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var parent = btn.parentElement;
      var willOpen = !parent.classList.contains('is-open');
      closeDropdowns();
      parent.classList.toggle('is-open', willOpen);
      btn.setAttribute('aria-expanded', String(willOpen));
    });
  });

  /* ---------- Search panel ---------- */
  var searchBtn = $('#search-toggle');
  var searchPanel = $('#search-panel');
  function closeSearch() {
    if (!searchPanel) return;
    searchPanel.classList.remove('is-open');
    if (searchBtn) searchBtn.setAttribute('aria-expanded', 'false');
  }
  if (searchBtn && searchPanel) {
    searchBtn.addEventListener('click', function () {
      var open = !searchPanel.classList.contains('is-open');
      searchPanel.classList.toggle('is-open', open);
      searchBtn.setAttribute('aria-expanded', String(open));
      if (open) { setMenu(false); var i = $('input', searchPanel); if (i) i.focus(); }
    });
  }

  /* ---------- Newsletter forms (validation) ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  $$('form[data-newsletter]').forEach(function (form) {
    var input = $('input[type="email"]', form);
    var msg = $('.form-msg', form);
    function show(text, type) {
      msg.textContent = text;
      msg.className = 'form-msg' + (type ? ' is-' + type : '');
      form.classList.toggle('is-invalid', type === 'error');
      input.setAttribute('aria-invalid', type === 'error' ? 'true' : 'false');
    }
    input.addEventListener('input', function () { if (form.classList.contains('is-invalid')) show('', ''); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var value = input.value.trim();
      if (!value) { show('Please enter your email address.', 'error'); input.focus(); return; }
      if (!EMAIL_RE.test(value)) { show('That email address doesn’t look right. Please check it and try again.', 'error'); input.focus(); return; }
      /* Demo behaviour: connect this to your email provider (Mailchimp, ConvertKit,
         Netlify Forms, etc.) by posting `value` to its endpoint here. */
      show('Thank you! You’re subscribed — check your inbox soon.', 'success');
      form.reset();
    });
  });

  /* ---------- Article filter + search (home page) ---------- */
  var rows = $$('#article-list .zigzag__row');
  var chips = $$('.chip[data-filter]');
  var noResults = $('#no-results');
  var state = { filter: 'all', q: '' };
  function applyFilter() {
    var shown = 0;
    rows.forEach(function (row) {
      var okCat = state.filter === 'all' || row.getAttribute('data-category') === state.filter;
      var hay = (row.getAttribute('data-title') || '').toLowerCase();
      var okQ = !state.q || state.q.toLowerCase().split(/\s+/).every(function (w) { return hay.indexOf(w) > -1; });
      var vis = okCat && okQ;
      row.hidden = !vis;
      if (vis) { row.classList.toggle('is-flip', shown % 2 === 1); row.classList.add('is-visible'); shown++; }
    });
    if (noResults) noResults.hidden = shown !== 0;
    chips.forEach(function (c) {
      var on = c.getAttribute('data-filter') === state.filter;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', String(on));
    });
  }
  function setFilter(f) { state.filter = f; applyFilter(); }
  if (rows.length) {
    chips.forEach(function (c) { c.addEventListener('click', function () { setFilter(c.getAttribute('data-filter')); }); });
    $$('[data-jump-filter]').forEach(function (a) {
      a.addEventListener('click', function () { state.q = ''; setFilter(a.getAttribute('data-jump-filter')); });
    });
    var sf = $('#search-form');
    if (sf) sf.addEventListener('submit', function (e) {
      e.preventDefault();
      state.q = $('#search-input').value.trim();
      state.filter = 'all';
      applyFilter();
      closeSearch();
      var t = $('#articles'); if (t) t.scrollIntoView({ behavior: 'smooth' });
    });
    applyFilter();
  }

  /* ---------- Search from other pages -> home ---------- */
  (function () {
    var sf2 = $('#search-form');
    if (sf2 && !rows.length) {
      sf2.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = $('#search-input').value.trim();
        window.location.href = '/' + (v ? '?q=' + encodeURIComponent(v) : '') + '#articles';
      });
    }
    if (rows.length) {
      var m = /[?&]q=([^&#]*)/.exec(window.location.search);
      if (m) {
        state.q = decodeURIComponent(m[1].replace(/\+/g, ' '));
        var si = $('#search-input'); if (si) si.value = state.q;
        applyFilter();
      }
    }
  })();

  /* ---------- Contact form (validation, demo only) ---------- */
  var cf = $('#contact-form');
  if (cf) {
    var cmsg = $('#contact-msg');
    var rules = {
      name: function (v) { return v.length >= 2 ? '' : 'Please enter your name.'; },
      email: function (v) { return !v ? 'Please enter your email address.' : (EMAIL_RE.test(v) ? '' : 'That email address doesn’t look right.'); },
      phone: function (v) { return !v || /^[+\d][\d\s()\-]{5,}$/.test(v) ? '' : 'Please enter a valid phone number.'; },
      subject: function (v) { return v.length >= 3 ? '' : 'Please add a short subject.'; },
      message: function (v) { return v.length >= 10 ? '' : 'Please write at least 10 characters.'; }
    };
    function check(input) {
      var wrap = input.closest('.field');
      var err = rules[input.name](input.value.trim());
      var old = $('.field__err', wrap); if (old) old.remove();
      wrap.classList.toggle('is-invalid', !!err);
      input.setAttribute('aria-invalid', err ? 'true' : 'false');
      if (err) { var p = document.createElement('p'); p.className = 'field__err'; p.textContent = err; wrap.appendChild(p); }
      return !err;
    }
    $$('input, textarea', cf).forEach(function (i) {
      i.addEventListener('blur', function () { if (i.value || i.required) check(i); });
      i.addEventListener('input', function () { if (i.closest('.field').classList.contains('is-invalid')) check(i); });
    });
    cf.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;
      $$('input, textarea', cf).forEach(function (i) { if (!check(i) && !firstBad) firstBad = i; });
      if (firstBad) { cmsg.className = 'form-msg is-error'; cmsg.textContent = 'Please fix the highlighted fields.'; firstBad.focus(); return; }
      var btn = $('button[type="submit"]', cf);
      var data = {
        name: $('#c-name').value.trim(), email: $('#c-email').value.trim(), phone: $('#c-phone').value.trim(),
        subject: $('#c-subject').value.trim(), message: $('#c-message').value.trim(),
        _subject: 'New website message: ' + $('#c-subject').value.trim(), _template: 'table', _captcha: 'false', _replyto: $('#c-email').value.trim()
      };
      btn.disabled = true; btn.textContent = 'Sending…';
      cmsg.className = 'form-msg'; cmsg.textContent = '';
      fetch('https://formsubmit.co/ajax/hania.malik.bussniess@gmail.com', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(data)
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (res && (res.success === true || res.success === 'true')) {
          cmsg.className = 'form-msg is-success';
          cmsg.textContent = 'Thank you! Your message has been sent.';
          cf.reset();
        } else { throw new Error('send failed'); }
      }).catch(function () {
        cmsg.className = 'form-msg is-error';
        cmsg.textContent = 'Sorry, your message could not be sent. Please email hania.malik.bussniess@gmail.com directly.';
      }).then(function () { btn.disabled = false; btn.textContent = 'Send Message'; });
    });
  }
  /* ---------- Scroll reveal ---------- */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Footer year ---------- */
  var y = $('#year');
  if (y) y.textContent = new Date().getFullYear();
})();
