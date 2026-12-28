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
  var hint = document.getElementById('cdm-hint');
  var hintText = document.getElementById('cdm-hint-text');
  var paws = hint.querySelectorAll('.cdm-paws i');
  var bonInner = document.getElementById('cdm-bon-inner');
  var canvas = document.getElementById('cdm-scratch');
  var timers = [];
  var taps = 0;
  var opened = false;
  var scratched = false;
  var HINTS = ["Touchez le paquet pour l'ouvrir", 'Encore 2 fois !', 'Encore une fois !'];

  if (bon) {
    saveBtn.href = bon.image;
    saveBtn.setAttribute('download', 'bon-cadeau-coeur-de-meute-' + bon.montant + 'e.png');
    montantEl.textContent = String(bon.montant);
  } else {
    // Lien incomplet : on garde le remerciement, sans montant ni grattage.
    document.getElementById('cdm-gratter').hidden = true;
    saveBtn.hidden = true;
  }

  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function buzz(p) { if (navigator.vibrate) { try { navigator.vibrate(p); } catch (e) {} } }

  /* ---------- 1. Ouvrir le paquet en 3 taps ---------- */
  function tap() {
    if (opened) return;
    taps += 1;
    gift.classList.remove('cdm-tap-1', 'cdm-tap-2', 'cdm-tap-3');
    void gift.offsetWidth;                       // relance l'animation
    gift.classList.add('cdm-tap-' + taps);
    gift.style.setProperty('--cdm-charge', String(taps));
    scene.classList.add('cdm-has-tapped');
    if (paws[taps - 1]) paws[taps - 1].classList.add('cdm-on');
    buzz(taps * 12);
    puff(6 + taps * 4);
    if (taps < 3) {
      hintText.textContent = HINTS[taps];
      return;
    }
    open();
  }

  function open() {
    opened = true;
    scene.classList.remove('cdm-ready');
    gift.setAttribute('aria-hidden', 'true');
    scene.classList.add('cdm-is-untied');
    later(function () {
      scene.classList.add('cdm-is-open');
      burst(46);
      buzz([20, 40, 30]);
    }, 420);
    later(function () { scene.classList.add('cdm-is-rising'); }, 700);
    later(function () {
      smooth(function () {
        scene.classList.add('cdm-is-revealed');
        stage.style.height = (bonEl.offsetHeight + 24) + 'px';
      }, 1050, 'cubic-bezier(.22,1.18,.36,1)');
      if (bon) {
        setupScratch();
        hintText.textContent = 'Grattez la carte avec le doigt';
        hint.classList.add('cdm-hint--scratch');
      } else {
        finish();
      }
    }, 1450);
  }

  /* La page change de mise en page (titre retiré, boutons ajoutés) :
     on compense le déplacement pour que le bon glisse sans jamais sauter. */
  function stageCenter() { var r = stage.getBoundingClientRect(); return r.top + r.height / 2; }
  function smooth(change, ms, easing) {
    var before = stageCenter();
    change();
    var dy = before - stageCenter();
    if (Math.abs(dy) < 1 || !bonEl.animate) return;
    [bonEl, stage.querySelector('.cdm-rays')].forEach(function (el) {
      try {
        el.animate([{ translate: '0 ' + dy + 'px' }, { translate: '0 0' }], { duration: ms, easing: easing || 'cubic-bezier(.22,1,.36,1)' });
      } catch (e) {}
    });
  }

  /* ---------- 2. Gratter pour découvrir le montant ---------- */
  var ctx, dpr, last = null, moves = 0;
  function setupScratch() {
    paintScratch();
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }
  // La couche à gratter est peinte dès le départ : le montant reste caché
  // pendant que le bon sort du paquet.
  function paintScratch() {
    // offsetWidth : la vraie taille, même si la carte est encore en train de grandir
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.offsetWidth * dpr);
    canvas.height = Math.round(canvas.offsetHeight * dpr);
    ctx = canvas.getContext('2d');
    var w = canvas.width, h = canvas.height;
    var g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#c9a98a'); g.addColorStop(.5, '#e2cbb4'); g.addColorStop(1, '#c98a62');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // petites pattes claires
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    for (var y = 10 * dpr; y < h; y += 26 * dpr) {
      for (var x = ((y / dpr) % 52 ? 22 : 8) * dpr; x < w; x += 34 * dpr) paw(x, y, 5 * dpr);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 ' + Math.round(15 * dpr) + 'px "Open Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Grattez ici', w / 2, h / 2);
    canvas.classList.remove('cdm-gone');
  }
  function paw(x, y, s) {
    ctx.beginPath(); ctx.ellipse(x, y + s * .5, s * .9, s * .75, 0, 0, Math.PI * 2); ctx.fill();
    [[-1, -.5], [-.4, -1.1], [.4, -1.1], [1, -.5]].forEach(function (d) {
      ctx.beginPath(); ctx.ellipse(x + d[0] * s, y + d[1] * s, s * .32, s * .42, 0, 0, Math.PI * 2); ctx.fill();
    });
  }
  function pos(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height };
  }
  function down(e) {
    if (scratched) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    last = pos(e);
    scratchAt(last, last);
  }
  function move(e) {
    if (!last || scratched) return;
    e.preventDefault();
    var p = pos(e);
    scratchAt(last, p);
    last = p;
    if (moves % 2 === 0) dust(e.clientX, e.clientY);
    if (++moves % 6 === 0) check();
  }
  function up() { if (last) { last = null; check(); } }
  function scratchAt(a, b) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 34 * dpr;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x + .1, b.y); ctx.stroke();
  }
  function check() {
    if (scratched) return;
    var w = canvas.width, h = canvas.height, step = Math.max(4, Math.round(8 * dpr));
    var data = ctx.getImageData(0, 0, w, h).data, clear = 0, total = 0;
    for (var y = 0; y < h; y += step) {
      for (var x = 0; x < w; x += step) { total++; if (data[(y * w + x) * 4 + 3] < 40) clear++; }
    }
    if (clear / total > 0.45) reveal();
  }
  function reveal() {
    scratched = true;
    canvas.classList.add('cdm-gone');
    montantEl.parentNode.classList.remove('cdm-montant-pop');
    void montantEl.offsetWidth;
    montantEl.parentNode.classList.add('cdm-montant-pop');
    buzz([30, 50, 30, 50, 60]);
    burst(60, bonEl);
    later(finish, 500);
  }

  /* petits grains dorés qui tombent sous le doigt */
  function dust(x, y) {
    if (!document.body.animate) return;
    for (var i = 0; i < 2; i++) {
      var d = document.createElement('span');
      d.className = 'cdm-dust';
      d.style.background = ['#c9a98a', '#e2cbb4', '#c98a62'][Math.floor(Math.random() * 3)];
      document.body.appendChild(d);
      var dx = (Math.random() * 2 - 1) * 26, dy = 30 + Math.random() * 40;
      var a = d.animate([
        { transform: 'translate(' + x + 'px,' + y + 'px) scale(1)', opacity: 1 },
        { transform: 'translate(' + (x + dx) + 'px,' + (y + dy) + 'px) scale(.4)', opacity: 0 }
      ], { duration: 600 + Math.random() * 300, easing: 'cubic-bezier(.3,.6,.6,1)', fill: 'forwards' });
      a.onfinish = (function (n) { return function () { n.remove(); }; })(d);
    }
  }

  function finish() {
    smooth(function () { scene.classList.add('cdm-is-done'); }, 700);
    hint.classList.remove('cdm-hint--scratch');
    later(function () { burst(24); }, 400);
    floatHearts();
  }

  /* ---------- 3. Le bon bouge et brille sous le doigt ---------- */
  function tilt(e) {
    if (reduce || !scene.classList.contains('cdm-is-done')) return;
    var r = bonInner.getBoundingClientRect();
    var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    px = Math.max(0, Math.min(1, px)); py = Math.max(0, Math.min(1, py));
    bonInner.style.transform = 'rotateX(' + ((.5 - py) * 16).toFixed(2) + 'deg) rotateY(' + ((px - .5) * 18).toFixed(2) + 'deg)';
    bonInner.style.setProperty('--cdm-gx', (px * 100).toFixed(1) + '%');
    bonInner.style.setProperty('--cdm-gy', (py * 100).toFixed(1) + '%');
  }
  function untilt() { bonInner.style.transform = ''; }
  bonEl.addEventListener('pointermove', tilt);
  bonEl.addEventListener('pointerdown', tilt);
  bonEl.addEventListener('pointerleave', untilt);
  bonEl.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') untilt(); });

  /* petits cœurs qui montent doucement */
  function floatHearts() {
    var n = 0;
    (function one() {
      if (!scene.classList.contains('cdm-is-done') || n++ > 14) return;
      var el = document.createElement('span');
      el.className = 'cdm-float';
      el.innerHTML = SHAPES[n % 2 ? 0 : 1];
      el.style.left = (5 + Math.random() * 90) + '%';
      el.style.color = COLORS[Math.floor(Math.random() * 4)];
      var size = 12 + Math.random() * 14;
      el.style.width = el.style.height = size + 'px';
      document.body.appendChild(el);
      var drift = (Math.random() * 2 - 1) * 60;
      var a = el.animate([
        { transform: 'translate(0,0) rotate(0)', opacity: 0 },
        { opacity: .8, offset: .15 },
        { transform: 'translate(' + drift + 'px,' + (-window.innerHeight - 60) + 'px) rotate(' + (drift / 2) + 'deg)', opacity: 0 }
      ], { duration: 5200 + Math.random() * 2500, easing: 'ease-out', fill: 'forwards' });
      a.onfinish = function () { el.remove(); };
      timers.push(setTimeout(one, 450));
    })();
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

  function puff(count) {
    burst(count, gift, 0.45);
  }

  function burst(count, from, power) {
    count = count || 46;
    power = power || 1;
    var r = (from || gift).getBoundingClientRect();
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
      var speed = (160 + Math.random() * 260) * power;
      var dx = Math.cos(angle) * speed;
      var dy = Math.sin(angle) * speed;
      var fall = (260 + Math.random() * 320) * power;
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
    scene.classList.remove('cdm-is-untied', 'cdm-is-open', 'cdm-is-rising', 'cdm-is-revealed', 'cdm-is-done', 'cdm-has-tapped');
    scene.classList.add('cdm-ready');
    gift.classList.remove('cdm-tap-1', 'cdm-tap-2', 'cdm-tap-3', 'cdm-press');
    gift.style.setProperty('--cdm-charge', '0');
    for (var i = 0; i < paws.length; i++) paws[i].classList.remove('cdm-on');
    taps = 0; scratched = false; last = null; moves = 0;
    hintText.textContent = HINTS[0];
    hint.classList.remove('cdm-hint--scratch');
    canvas.classList.remove('cdm-gone');
    if (bon) paintScratch();
    untilt();
    stage.style.height = '';
    gift.removeAttribute('aria-hidden');
    opened = false;
    window.scrollTo(0, 0);
  }

  gift.addEventListener('click', tap);

  /* le paquet s'écrase un peu sous le doigt */
  function press() { if (!opened) gift.classList.add('cdm-press'); }
  function release() { gift.classList.remove('cdm-press'); }
  gift.addEventListener('pointerdown', press);
  gift.addEventListener('pointerup', release);
  gift.addEventListener('pointerleave', release);
  gift.addEventListener('pointercancel', release);

  /* après chaque secousse, le paquet se remet à sautiller pour appeler le doigt */
  gift.addEventListener('animationend', function (e) {
    if (e.target !== gift || opened) return;
    if (/^gift-shake/.test(e.animationName)) gift.classList.remove('cdm-tap-1', 'cdm-tap-2', 'cdm-tap-3');
  });

  /* l'arrivée (logo, phrase, paquet qui tombe) puis le paquet s'anime */
  later(function () { if (!opened) scene.classList.add('cdm-ready'); }, 1900);
  gift.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); }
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
  if (bon) {
    paintScratch();
    // repeindre quand la police est chargée (texte « Grattez ici » net)
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!opened) paintScratch(); });
  }
  window.addEventListener('resize', setHeight);
  window.addEventListener('orientationchange', setHeight);
  replayBtn.addEventListener('click', function () {
    reset();
    later(function () { gift.focus({ preventScroll: true }); }, 50);
  });
})();
