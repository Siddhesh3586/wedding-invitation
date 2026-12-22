'use strict';
/* WeddingInvite Studio — wedding invitation maker. Draft + RSVP in localStorage;
   guest link carries the whole invitation in the URL hash (no server). */

var FN_NAMES = ['Haldi', 'Sangeet', 'Reception'];
var THEMES = ['marigold', 'rose', 'emerald', 'midnight'];

function pad(n) { return String(n).padStart(2, '0'); }
function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

function sampleState(now) {
  var base = now ? new Date(now) : new Date();
  var wedding = new Date(base); wedding.setDate(wedding.getDate() + 45);
  var haldi = new Date(wedding); haldi.setDate(haldi.getDate() - 2);
  var sangeet = new Date(wedding); sangeet.setDate(sangeet.getDate() - 1);
  var reception = new Date(wedding); reception.setDate(reception.getDate() + 1);
  return {
    groom: 'Aarav', bride: 'Priya',
    blessing: 'Shri Ganeshaya Namah 🙏',
    hosts: 'Sharma parivaar aapko sadar aamantrit karta hai',
    date: isoDate(wedding), time: '19:00',
    venue: 'The Royal Lawns, Banquet Hall', city: 'Panvel, Maharashtra',
    message: 'Aapki upasthiti hi hamari sabse badi khushi hogi. Kripya samay par padhaarein.',
    theme: 'marigold',
    fns: [
      { on: true, date: isoDate(haldi), time: '10:00' },
      { on: true, date: isoDate(sangeet), time: '18:30' },
      { on: false, date: isoDate(reception), time: '19:30' }
    ]
  };
}

function encodeState(state) {
  var json = JSON.stringify(state);
  var b64 = btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decodeState(code) {
  try {
    var b64 = code.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var parsed = JSON.parse(decodeURIComponent(escape(atob(b64))));
    if (!parsed || typeof parsed !== 'object') return null;
    var s = sampleState();
    ['groom','bride','blessing','hosts','date','time','venue','city','message'].forEach(function (k) {
      if (typeof parsed[k] === 'string') s[k] = parsed[k].slice(0, 200);
    });
    if (THEMES.indexOf(parsed.theme) >= 0) s.theme = parsed.theme;
    if (Array.isArray(parsed.fns)) {
      s.fns = s.fns.map(function (f, i) {
        var p = parsed.fns[i] || {};
        return { on: !!p.on, date: typeof p.date === 'string' ? p.date : f.date, time: typeof p.time === 'string' ? p.time : f.time };
      });
    }
    return s;
  } catch (e) { return null; }
}

function fmtDate(iso, time) {
  if (!iso) return '';
  var d = new Date(iso + 'T' + (time || '00:00') + ':00');
  if (isNaN(d)) return '';
  return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
function fmtTime(time) {
  if (!time) return '';
  var parts = time.split(':'); var h = +parts[0]; var m = parts[1] || '00';
  var suffix = h >= 12 ? 'PM' : 'AM'; var h12 = h % 12 || 12;
  return h12 + ':' + m + ' ' + suffix;
}
function countdownParts(targetMs, nowMs) {
  var diff = targetMs - nowMs;
  if (diff <= 0) return { done: true, d: 0, h: 0, m: 0, s: 0 };
  var s = Math.floor(diff / 1000);
  return { done: false, d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
}
function whatsappText(state, url) {
  return '💍 *' + state.groom + ' weds ' + state.bride + '*\n' +
    'Aap sadar aamantrit hain!\n📅 ' + fmtDate(state.date, state.time) + ', ' + fmtTime(state.time) +
    '\n📍 ' + state.venue + ', ' + state.city +
    '\n\nPoora invitation + RSVP yahan hai:\n' + url;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { sampleState, encodeState, decodeState, fmtDate, fmtTime, countdownParts, whatsappText };
}

if (typeof document !== 'undefined') (function () {
  var $ = function (id) { return document.getElementById(id); };
  var DRAFT_KEY = 'shaadidost-draft-v1';
  var RSVP_KEY = 'shaadidost-rsvp-v1';
  var guestCode = (location.hash.match(/#i=([A-Za-z0-9\-_]+)/) || [])[1];
  var guestState = guestCode ? decodeState(guestCode) : null;
  var isGuest = !!guestState;
  var state = guestState || loadDraft() || sampleState();
  var toastTimer = null;

  function loadDraft() {
    try { var raw = localStorage.getItem(DRAFT_KEY); return raw ? decodeState(encodeState(JSON.parse(raw))) : null; }
    catch (e) { return null; }
  }
  function saveDraft() {
    if (isGuest) return;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(state)); } catch (e) {}
  }
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 3200);
  }
  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* petals */
  (function petals() {
    var wrap = document.querySelector('.petals');
    var colours = ['#e8a13a', '#d96a7b', '#c4932b', '#e58e9a'];
    for (var i = 0; i < 16; i++) {
      var p = document.createElement('span');
      p.className = 'petal';
      p.style.left = (Math.random() * 100) + 'vw';
      p.style.background = colours[i % colours.length];
      p.style.animationDuration = (9 + Math.random() * 9) + 's';
      p.style.animationDelay = (-Math.random() * 14) + 's';
      wrap.appendChild(p);
    }
  })();

  /* count-ups */
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var target = +el.dataset.count; var start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / 1100);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });

  var fields = ['groom', 'bride', 'blessing', 'hosts', 'date', 'time', 'venue', 'city', 'message'];
  function fillEditor() {
    fields.forEach(function (k) { $(k).value = state[k] || ''; });
    document.querySelectorAll('.fn').forEach(function (row, i) {
      row.querySelector('.fn-on').checked = !!state.fns[i].on;
      row.querySelector('.fn-date').value = state.fns[i].date || '';
      row.querySelector('.fn-time').value = state.fns[i].time || '';
    });
    document.querySelectorAll('[data-theme-pick]').forEach(function (b) {
      var active = b.dataset.themePick === state.theme;
      b.classList.toggle('active', active);
      b.setAttribute('aria-checked', active ? 'true' : 'false');
    });
  }
  function readEditor() {
    fields.forEach(function (k) { state[k] = $(k).value.trim(); });
    document.querySelectorAll('.fn').forEach(function (row, i) {
      state.fns[i] = {
        on: row.querySelector('.fn-on').checked,
        date: row.querySelector('.fn-date').value,
        time: row.querySelector('.fn-time').value
      };
    });
  }

  function render() {
    document.body.dataset.theme = state.theme;
    $('pBlessing').textContent = state.blessing || '🙏';
    $('pHosts').textContent = state.hosts;
    $('pGroom').textContent = state.groom || 'Dulha';
    $('pBride').textContent = state.bride || 'Dulhan';
    var when = fmtDate(state.date, state.time);
    $('pWhen').textContent = when ? when + (state.time ? ' · ' + fmtTime(state.time) : '') : 'Tareekh jald ghoshit hogi';
    $('pWhere').textContent = [state.venue, state.city].filter(Boolean).join(', ') || 'Venue jald ghoshit hoga';
    $('pMessage').textContent = state.message;
    var icons = ['🌼', '🎶', '🥂'];
    var active = state.fns.map(function (f, i) { return { f: f, i: i }; }).filter(function (x) { return x.f.on; });
    $('fnList').innerHTML = active.length ? active.map(function (x) {
      var d = fmtDate(x.f.date, x.f.time);
      return '<div class="fn-card"><b>' + icons[x.i] + ' ' + FN_NAMES[x.i] + '</b><span>' +
        esc(d || 'Tareekh jald') + (x.f.time ? '<br>' + fmtTime(x.f.time) : '') + '</span></div>';
    }).join('') : '<p class="fn-empty">Functions ki jaankari jald aayegi.</p>';
    document.title = (state.groom || 'Dulha') + ' weds ' + (state.bride || 'Dulhan') + ' — WeddingInvite Studio Invitation';
    tickCountdown();
  }

  function tickCountdown() {
    if (!state.date) { $('cdNote').textContent = ''; return; }
    var target = new Date(state.date + 'T' + (state.time || '00:00') + ':00').getTime();
    var p = countdownParts(target, Date.now());
    $('cdD').textContent = p.d; $('cdH').textContent = pad(p.h);
    $('cdM').textContent = pad(p.m); $('cdS').textContent = pad(p.s);
    $('cdNote').textContent = p.done ? '🎉 Shaadi ka din aa gaya!' :
      (p.d === 0 ? 'Aaj hi hai — taiyaar ho jao!' : 'Bas ' + p.d + ' din aur…');
  }
  setInterval(tickCountdown, 1000);

  function guestUrl() {
    return location.origin + location.pathname + '#i=' + encodeState(state);
  }
  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast(okMsg); }
      catch (e) { toast('Copy nahi hua — link: ' + text); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, fallback);
    } else fallback();
  }
  function share() {
    var url = guestUrl();
    if (navigator.share) {
      navigator.share({ title: state.groom + ' weds ' + state.bride, text: whatsappText(state, url), url: url })
        .catch(function () {});
    } else copyText(url, '🔗 Guest link copy ho gaya — WhatsApp pe chipka do!');
  }

  fields.forEach(function (k) {
    $(k).addEventListener('input', function () { readEditor(); render(); saveDraft(); });
  });
  document.querySelectorAll('.fn input').forEach(function (el) {
    el.addEventListener('input', function () { readEditor(); render(); saveDraft(); });
    el.addEventListener('change', function () { readEditor(); render(); saveDraft(); });
  });
  document.querySelectorAll('[data-theme-pick]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.theme = b.dataset.themePick; fillEditor(); render(); saveDraft();
      toast('Theme lag gaya: ' + b.textContent.trim().split('\n')[0]);
    });
  });

  $('copyLinkBtn').addEventListener('click', function () {
    copyText(guestUrl(), '🔗 Guest link copy ho gaya — mehmanon ko bhejo!');
  });
  $('shareTopBtn').addEventListener('click', share);
  $('whatsappBtn').addEventListener('click', function () {
    window.open('https://wa.me/?text=' + encodeURIComponent(whatsappText(state, guestUrl())), '_blank', 'noopener');
  });
  $('printBtn').addEventListener('click', function () { window.print(); });
  $('sampleBtn').addEventListener('click', function () {
    state = sampleState(); fillEditor(); render(); saveDraft();
    toast('Sample bhar diya — ab apne naam daal do ✍️');
  });
  $('resetBtn').addEventListener('click', function () {
    var blank = sampleState();
    ['groom','bride','hosts','venue','city','message'].forEach(function (k) { blank[k] = ''; });
    blank.fns.forEach(function (f) { f.on = false; });
    state = blank; fillEditor(); render(); saveDraft();
    toast('Saaf ho gaya — khaali card, tumhari marzi.');
  });
  $('makeOwnBtn').addEventListener('click', function () {
    location.hash = ''; location.reload();
  });

  /* RSVP */
  function loadRsvps() {
    try { return JSON.parse(localStorage.getItem(RSVP_KEY) || '[]'); } catch (e) { return []; }
  }
  function renderRsvps() {
    var list = loadRsvps();
    $('rsvpList').innerHTML = list.length ? list.map(function (r) {
      return '<div class="rsvp-item"><span>' + (r.coming ? '🎉' : '💐') + ' <b>' + esc(r.name) + '</b></span>' +
        '<small>' + (r.coming ? r.guests + ' log aayenge' : 'nahi aa payenge') + '</small></div>';
    }).join('') : '<p class="rsvp-empty">Abhi koi RSVP nahi — pehle tum batao!</p>';
  }
  function rsvp(coming) {
    var name = $('rsvpName').value.trim();
    if (!name) { toast('Pehle apna naam likho ✍️'); $('rsvpName').focus(); return; }
    var guests = +$('rsvpGuests').value || 1;
    var list = loadRsvps().filter(function (r) { return r.name.toLowerCase() !== name.toLowerCase(); });
    list.unshift({ name: name, coming: coming, guests: guests, at: Date.now() });
    try { localStorage.setItem(RSVP_KEY, JSON.stringify(list.slice(0, 30))); } catch (e) {}
    renderRsvps();
    var msg = coming
      ? 'Namaste! Main ' + name + ', ' + state.groom + '–' + state.bride + ' ki shaadi mein ' + guests + ' log aa rahe hain. 🎉'
      : 'Namaste, main ' + name + '. Khed hai, shaadi mein nahi aa paunga. Dher saari shubhkamnayein! 💐';
    copyText(msg, coming ? '🎉 RSVP save! Host ke liye message copy ho gaya.' : '💐 RSVP save! Message copy ho gaya.');
    $('rsvpName').value = '';
  }
  $('rsvpYes').addEventListener('click', function () { rsvp(true); });
  $('rsvpNo').addEventListener('click', function () { rsvp(false); });

  if (isGuest) {
    document.body.classList.add('guest');
    $('previewLabel').textContent = '💌 Aapko shaadi ka nimantran mila hai';
    $('makeOwnBtn').hidden = false;
    $('sampleNote').hidden = true;
  }
  fillEditor();
  render();
  renderRsvps();
})();
