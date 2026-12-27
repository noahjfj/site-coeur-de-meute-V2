/* =========================================================
   Cœur de Meute — cadeau de fidélité
   Le montant vient du lien envoyé par Elodie :
     cadeau.html?b=etoile  -> bon de 5 €
     cadeau.html?b=coeur   -> bon de 10 €
   (des mots plutôt que des chiffres, pour que le montant
   ne se voie pas dans le lien avant l'ouverture)
   ========================================================= */
(function () {
  'use strict';

  var BONS = {
    etoile: { montant: 5,  image: 'assets/img/bon-cadeau-5.png' },
    coeur:  { montant: 10, image: 'assets/img/bon-cadeau-10.png' }
  };

  var params = new URLSearchParams(window.location.search);
  var cle = (params.get('b') || window.location.hash.slice(1) || '').toLowerCase();
  var bon = BONS.hasOwnProperty(cle) ? BONS[cle] : null;

  var scene = document.getElementById('cdm-scene');
  var gift = document.getElementById('cdm-gift');
  var montantEl = document.getElementById('cdm-montant');
  var saveBtn = document.getElementById('cdm-btn-save');
  var replayBtn = document.getElementById('cdm-replay');
  var confettiBox = document.getElementById('cdm-confetti');
  var stage = document.getElementById('cdm-stage');
  var bonEl = document.getElementById('cdm-bon');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var timers = [];
  var opened = false;

  if (bon) {
    saveBtn.href = bon.image;
    saveBtn.setAttribute('download', 'bon-cadeau-coeur-de-meute-' + bon.montant + 'e.png');
  } else {
    // Lien incomplet : on garde le remerciement, sans montant.
    document.querySelector('.cdm-bon__montant').hidden = true;
    saveBtn.hidden = true;
  }

  function later(fn, ms) { timers.push(setTimeout(fn, reduce ? Math.min(ms, 60) : ms)); }

  function open() {
    if (opened) return;
    opened = true;
    gift.setAttribute('aria-hidden', 'true');
    if (navigator.vibrate) { try { navigator.vibrate(25); } catch (e) {} }

    scene.classList.add('cdm-is-shaking');
    later(function () {
      scene.classList.remove('cdm-is-shaking');
      scene.classList.add('cdm-is-untied');
    }, 560);
    later(function () {
      scene.classList.add('cdm-is-open');
      burst();
      if (navigator.vibrate) { try { navigator.vibrate([15, 40, 15]); } catch (e) {} }
    }, 1150);
    later(function () {
      scene.classList.add('cdm-is-rising');
      if (bon) countUp(bon.montant);
    }, 1400);
    later(function () {
      scene.classList.add('cdm-is-revealed');
      stage.style.height = (bonEl.offsetHeight + 24) + 'px';
    }, 2100);
    later(function () {
      scene.classList.add('cdm-is-done');
      if (!reduce) burst(18);
    }, 3200);
  }

  function countUp(target) {
    var start = null;
    var duration = reduce ? 1 : 1300;
    function step(t) {
      if (start === null) start = t;
      var p = Math.min(1, (t - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      montantEl.textContent = String(Math.round(target * eased));
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        montantEl.parentNode.classList.remove('cdm-montant-pop');
        void montantEl.offsetWidth;
        montantEl.parentNode.classList.add('cdm-montant-pop');
      }
    }
    requestAnimationFrame(step);
  }

  /* ---------- Confettis : coeurs, pattes, ronds, aux couleurs du site ---------- */
  var COLORS = ['#a65a43', '#c9a98a', '#8ea2b5', '#c98a62', '#8b6a52', '#2f3a4a'];
  var SHAPES = [
    '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.6 4.5c2.1 0 3.7 1.2 5.4 3.2 1.7-2 3.3-3.2 5.4-3.2 3.6 0 5.7 3.9 4.2 7.3C19.5 16.4 12 21 12 21z"/></svg>',
    '<svg viewBox="0 0 100 100"><g fill="currentColor"><ellipse cx="50" cy="66" rx="22" ry="19"/><ellipse cx="22" cy="40" rx="9" ry="12"/><ellipse cx="40" cy="24" rx="9" ry="12"/><ellipse cx="60" cy="24" rx="9" ry="12"/><ellipse cx="78" cy="40" rx="9" ry="12"/></g></svg>',
    '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="currentColor"/></svg>',
    '<svg viewBox="0 0 10 4"><rect width="10" height="4" rx="1.5" fill="currentColor"/></svg>'
  ];

  function burst(count) {
    if (reduce) return;
    count = count || 46;
    var r = gift.getBoundingClientRect();
    var ox = r.left + r.width / 2;
    var oy = r.top + r.height * 0.35;
    if (!r.width) { ox = window.innerWidth / 2; oy = window.innerHeight / 2; }

    for (var i = 0; i < count; i++) {
      var el = document.createElement('span');
      var size = 10 + Math.random() * 14;
      var shape = SHAPES[i % SHAPES.length];
      el.innerHTML = shape;
      el.style.width = size + 'px';
      el.style.height = size + 'px';
      el.style.color = COLORS[Math.floor(Math.random() * COLORS.length)];
      confettiBox.appendChild(el);

      var angle = (-90 + (Math.random() * 150 - 75)) * Math.PI / 180;
      var speed = 160 + Math.random() * 260;
      var dx = Math.cos(angle) * speed;
      var dy = Math.sin(angle) * speed;
      var fall = 260 + Math.random() * 320;
      var spin = (Math.random() * 2 - 1) * 540;
      var dur = 1600 + Math.random() * 1100;

      var anim = el.animate([
        { transform: 'translate(' + ox + 'px,' + oy + 'px) scale(.3) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + (ox + dx) + 'px,' + (oy + dy) + 'px) scale(1) rotate(' + (spin / 2) + 'deg)', opacity: 1, offset: 0.35 },
        { transform: 'translate(' + (ox + dx * 1.35) + 'px,' + (oy + dy + fall) + 'px) scale(.9) rotate(' + spin + 'deg)', opacity: 0 }
      ], { duration: dur, easing: 'cubic-bezier(.15,.7,.4,1)', fill: 'forwards' });
      anim.onfinish = (function (node) { return function () { node.remove(); }; })(el);
    }
  }

  function reset() {
    timers.forEach(clearTimeout);
    timers = [];
    scene.classList.remove('cdm-is-shaking', 'cdm-is-untied', 'cdm-is-open', 'cdm-is-rising', 'cdm-is-revealed', 'cdm-is-done');
    montantEl.textContent = '0';
    stage.style.height = '';
    gift.removeAttribute('aria-hidden');
    opened = false;
    window.scrollTo(0, 0);
  }

  gift.addEventListener('click', open);
  gift.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
  });

  /* Hauteur de l'écran mesurée en JavaScript (plus fiable que les unités vh
     dans certaines applis et anciens iPhone). Plafonnée pour ne jamais
     faire grandir une page affichée dans un cadre qui suit son contenu. */
  function setHeight() {
    var h = window.innerHeight || 620;
    h = Math.max(520, Math.min(h, 900));
    document.documentElement.style.setProperty('--cdm-app-h', h + 'px');
  }
  setHeight();
  window.addEventListener('resize', setHeight);
  window.addEventListener('orientationchange', setHeight);
  replayBtn.addEventListener('click', function () {
    reset();
    later(function () { gift.focus({ preventScroll: true }); }, 50);
  });
})();
