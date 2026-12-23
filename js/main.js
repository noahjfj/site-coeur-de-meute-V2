// Bannière : devient translucide quand on fait défiler la page
const header = document.getElementById('site-header');
const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Menu mobile
const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('site-nav');
toggle.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') === 'true';
  toggle.setAttribute('aria-expanded', String(!open));
  nav.classList.toggle('is-open', !open);
});

// Année du copyright
document.getElementById('year').textContent = new Date().getFullYear();

// Galerie : visionneuse plein écran
const lightbox = document.getElementById('lightbox');
if (lightbox) {
  const img = lightbox.querySelector('img');
  const close = () => { lightbox.hidden = true; img.src = ''; };

  // Délégation : fonctionne aussi pour les photos ajoutées depuis l'administration
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.gallery__open');
    if (!btn) return;
    img.src = btn.dataset.full;
    img.alt = btn.querySelector('img').alt;
    lightbox.hidden = false;
  });

  lightbox.addEventListener('click', (e) => { if (e.target !== img) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}

// Sous-menu « Nos services »
document.querySelectorAll('.sub-toggle').forEach((btn) => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.has-sub');
    const open = item.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', String(open));
  });
});

document.addEventListener('click', (e) => {
  document.querySelectorAll('.has-sub.is-open').forEach((item) => {
    if (!item.contains(e.target) && window.matchMedia('(min-width: 1081px)').matches) {
      item.classList.remove('is-open');
      item.querySelector('.sub-toggle').setAttribute('aria-expanded', 'false');
    }
  });
});

// Marché de Noël : compte à rebours, puis le bandeau disparaît tout seul une fois l'événement passé
document.querySelectorAll('[data-event-end]').forEach((box) => {
  if (Date.now() > Date.parse(box.dataset.eventEnd)) { box.hidden = true; return; }
  const out = box.querySelector('[data-countdown]');
  if (!out) return;
  const start = Date.parse(out.dataset.countdown);
  const day = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const days = Math.round((day(start) - day(Date.now())) / 86400000);
  out.textContent = Date.now() >= start ? 'C’est maintenant, venez nous voir !' : days === 0 ? 'C’est aujourd’hui !' : days === 1 ? 'C’est demain !' : `Plus que ${days} jours`;
});

// Vidéo de fin d'année : affichée seulement entre deux dates (aperçu possible avec ?apercu-video)
document.querySelectorAll('[data-show-from]').forEach((box) => {
  const now = Date.now();
  const from = Date.parse(box.dataset.showFrom);
  const until = box.dataset.showUntil ? Date.parse(box.dataset.showUntil) : Infinity;
  const preview = new URLSearchParams(location.search).has('apercu-video');
  box.hidden = !(preview || (now >= from && now <= until));
});
