(function(){
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Hero load animation
  const hero = document.querySelector('.hero');
  if (hero) {
    // Stagger the word reveals
    const words = hero.querySelectorAll('.hero__headline .word > span');
    words.forEach((w, i) => { w.style.transitionDelay = (80 + i*90) + 'ms'; });
    requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-loaded')));
  }

  // ---- Header scroll state
  const header = document.getElementById('site-header');
  const onScroll = () => {
    if (window.scrollY > 12) header.classList.add('is-scrolled');
    else header.classList.remove('is-scrolled');
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive:true });

  // ---- Mobile nav
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('primary-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('is-open', !open);
    });
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      toggle.setAttribute('aria-expanded', 'false');
      nav.classList.remove('is-open');
    }));
  }

  // ---- IntersectionObserver reveals
  if (!reduced && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

    document.querySelectorAll('.reveal, .reveal-stagger, .reveal-img').forEach(el => io.observe(el));
  } else {
    document.querySelectorAll('.reveal, .reveal-stagger, .reveal-img').forEach(el => el.classList.add('is-in'));
  }

  // ---- Counter animation
  const counters = document.querySelectorAll('[data-count]');
  if (!reduced && counters.length && 'IntersectionObserver' in window) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const target = parseInt(el.getAttribute('data-count'), 10);
        const duration = 1600;
        const start = performance.now();
        const easeOut = t => 1 - Math.pow(1 - t, 3);
        const tick = (now) => {
          const t = Math.min(1, (now - start) / duration);
          const v = Math.round(easeOut(t) * target);
          el.textContent = v.toString();
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        co.unobserve(el);
      });
    }, { threshold: 0.4 });
    counters.forEach(c => co.observe(c));
  } else {
    counters.forEach(c => c.textContent = c.getAttribute('data-count'));
  }

  // ---- Hero parallax
  const heroBg = document.getElementById('hero-bg');
  if (heroBg && !reduced) {
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      // limit so we don't reveal edges
      const t = Math.min(y * 0.35, 240);
      heroBg.style.transform = 'translate3d(0,' + t + 'px,0) scale(1.08)';
      ticking = false;
    };
    heroBg.style.transform = 'scale(1.08)';
    window.addEventListener('scroll', () => {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive:true });
  }

  // ---- Smooth anchor offset for fixed header
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const headerH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-h'), 10) || 80;
      const top = target.getBoundingClientRect().top + window.scrollY - headerH + 1;
      window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    });
  });

  // ---- Year in footer
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();



// ---- FAQ accordion
document.querySelectorAll('.faq__item').forEach(item => {
  const q = item.querySelector('.faq__q');
  const body = item.querySelector('.faq__body');
  if (!q || !body) return;
  q.setAttribute('aria-expanded', 'false');
  q.addEventListener('click', () => {
    const open = item.classList.toggle('is-open');
    q.setAttribute('aria-expanded', String(open));
    if (open){
      body.style.maxHeight = body.scrollHeight + 'px';
    } else {
      body.style.maxHeight = '0px';
    }
  });
});

// ---- Portfolio filters
const filterBtns = document.querySelectorAll('.filter-btn');
const filterTargets = document.querySelectorAll('[data-cat]');
if (filterBtns.length && filterTargets.length){
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-filter');
      filterBtns.forEach(b => b.classList.toggle('is-active', b === btn));
      filterTargets.forEach(el => {
        const cats = (el.getAttribute('data-cat') || '').split(/\s+/);
        if (cat === 'all' || cats.includes(cat)){
          el.removeAttribute('data-hidden');
        } else {
          el.setAttribute('data-hidden', '');
        }
      });
    });
  });
}

// ---- Form: client-side validation + success state (Netlify-compatible)

// ---- Form Preventivo (Formspree)
const quoteForm = document.querySelector('form[data-form="quote"]');
if (quoteForm){
  quoteForm.addEventListener('submit', (e) => {
    // Honeypot anti-spam (Formspree usa il campo "_gotcha")
    const hp = quoteForm.querySelector('[name="_gotcha"]');
    if (hp && hp.value){
      e.preventDefault();
      return;
    }
    // Disabilita il bottone per evitare doppi invii e dà feedback all'utente
    const submitBtn = quoteForm.querySelector('[type="submit"]');
    if (submitBtn){
      submitBtn.disabled = true;
      submitBtn.dataset.originalText = submitBtn.innerHTML;
      submitBtn.innerHTML = 'Invio in corso...';
    }
    // Niente preventDefault: l'invio prosegue verso Formspree, che dopo
    // l'elaborazione fa il redirect a grazie.html (campo _next nel form).
  });
}

// ---- Set active nav item based on current path
(() => {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const file = path.split('/').pop() || '';
  document.querySelectorAll('.nav a').forEach(a => {
    const href = a.getAttribute('href') || '';
    const hrefFile = href.replace(/^\//, '').split('/').pop();
    if (
      (href === '/' && (path === '/' || file === 'index.html')) ||
      (hrefFile && hrefFile === file && hrefFile !== '')
    ){
      a.classList.add('is-active');
    }
  });
})();
// ---- Cookie / GDPR banner
  (() => {
    const storageKey = 'gds_cookie_consent_v1';

    if (localStorage.getItem(storageKey)) return;

    const banner = document.createElement('section');
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-live', 'polite');
    banner.setAttribute('aria-label', 'Informativa cookie');

    banner.innerHTML = `
      <div class="cookie-banner__icon" aria-hidden="true">
        <svg viewBox="0 0 48 48" fill="none">
          <circle cx="24" cy="24" r="18" stroke="currentColor" stroke-width="3"/>
          <circle cx="18" cy="18" r="2.5" fill="currentColor"/>
          <circle cx="29" cy="16" r="2.2" fill="currentColor"/>
          <circle cx="30" cy="29" r="2.7" fill="currentColor"/>
          <circle cx="19" cy="31" r="2" fill="currentColor"/>
          <path d="M35.5 10.5c-2.5 1.2-4.2 3.7-4.2 6.6 0 4.1 3.3 7.4 7.4 7.4.7 0 1.4-.1 2.1-.3" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
        </svg>
      </div>

      <div class="cookie-banner__content">
        <h2 class="cookie-banner__title">Cookie e privacy</h2>
        <p class="cookie-banner__text">
          Usiamo cookie tecnici necessari al funzionamento del sito e, se attivati, strumenti di miglioramento solo previo consenso.
          Puoi accettare oppure continuare con i soli cookie necessari.
        </p>

        <div class="cookie-banner__links">
          <a href="privacy-policy.html">Privacy Policy</a>
          <a href="cookie-policy.html">Cookie Policy</a>
        </div>

        <div class="cookie-banner__actions">
          <button class="cookie-btn cookie-btn--primary" type="button" data-cookie-accept>
            Accetta
          </button>
          <button class="cookie-btn cookie-btn--secondary" type="button" data-cookie-essential>
            Solo necessari
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(banner);

    requestAnimationFrame(() => {
      banner.classList.add('is-visible');
    });

    const saveChoice = (choice) => {
      localStorage.setItem(storageKey, JSON.stringify({
        choice,
        date: new Date().toISOString()
      }));

      banner.classList.remove('is-visible');

      setTimeout(() => {
        banner.remove();
      }, 300);
    };

    banner.querySelector('[data-cookie-accept]').addEventListener('click', () => {
      saveChoice('accepted');
    });

    banner.querySelector('[data-cookie-essential]').addEventListener('click', () => {
      saveChoice('essential');
    });
  })();
})();
// ================================================================
// PORTFOLIO v2 — Modale progetto + lightbox single-foto
// Da inserire DENTRO la IIFE di script.js, prima della "})();" finale.
// ================================================================
(() => {
  const modal = document.getElementById('pmodal');
  if (!modal) return;

  const projects = document.querySelectorAll('.portfolio-all .project');
  if (!projects.length) return;

  const photoEl   = modal.querySelector('.pmodal__photo');
  const counterEl = modal.querySelector('.pmodal__counter');
  const thumbsEl  = modal.querySelector('.pmodal__thumbs');
  const prevBtn   = modal.querySelector('.pmodal__nav--prev');
  const nextBtn   = modal.querySelector('.pmodal__nav--next');
  const closeBtn  = modal.querySelector('.pmodal__close');
  const catEl     = modal.querySelector('.pmodal__cat');
  const titleEl   = modal.querySelector('.pmodal__title');
  const metaEl    = modal.querySelector('.pmodal__meta');
  const descEl    = modal.querySelector('.pmodal__desc');

  let currentPhotos = [];
  let currentIndex  = 0;
  let lastFocused   = null;

  const CAT_LABELS = {
    'residenziale':   'Residenziale',
    'industriale':    'Industriale & commerciale',
    'tinteggiature':  'Tinteggiature'
  };

  function openModal(project) {
    lastFocused = document.activeElement;
    const isSingle = project.dataset.photos === '1';
    const projectId = project.dataset.project;
    const cat = (project.dataset.cat || '').split(/\s+/)[0];

    if (isSingle) {
      // Lightbox singola: prendiamo solo l'immagine della card
      const cardImg = project.querySelector('.project__img img');
      currentPhotos = [{
        src: cardImg ? cardImg.src : '',
        alt: cardImg ? cardImg.alt : ''
      }];
      modal.classList.add('pmodal--single');
    } else {
      // Modale completa: cerchiamo il template dati
      const tpl = document.querySelector(`template.project-data[data-for="${projectId}"]`);
      modal.classList.remove('pmodal--single');

      if (tpl) {
        const content = tpl.content;
        // Foto
        currentPhotos = Array.from(content.querySelectorAll('.pd-photos img')).map(img => ({
          src: img.getAttribute('src'),
          alt: img.getAttribute('alt') || ''
        }));
        // Testo
        const titleNode = content.querySelector('.pd-title');
        const metaNode  = content.querySelector('.pd-meta');
        const descNode  = content.querySelector('.pd-desc');

        titleEl.textContent = titleNode ? titleNode.textContent : '';
        metaEl.textContent  = metaNode  ? metaNode.textContent  : '';
        descEl.innerHTML    = descNode  ? `<p>${descNode.textContent}</p>` : '';
        catEl.textContent   = CAT_LABELS[cat] || '';
      } else {
        // Fallback se manca il template: usiamo la foto della card
        const cardImg = project.querySelector('.project__img img');
        currentPhotos = [{
          src: cardImg ? cardImg.src : '',
          alt: cardImg ? cardImg.alt : ''
        }];
        const t = project.querySelector('.project__title');
        const z = project.querySelector('.project__zone');
        titleEl.textContent = t ? t.textContent : '';
        metaEl.textContent  = z ? z.textContent : '';
        descEl.innerHTML    = '';
        catEl.textContent   = CAT_LABELS[cat] || '';
      }
    }

    // Render thumbs
    thumbsEl.innerHTML = '';
    if (currentPhotos.length > 1) {
      currentPhotos.forEach((p, i) => {
        const t = document.createElement('button');
        t.type = 'button';
        t.className = 'pmodal__thumb' + (i === 0 ? ' is-active' : '');
        t.setAttribute('aria-label', `Mostra foto ${i + 1}`);
        const im = document.createElement('img');
        im.src = p.src;
        im.alt = '';
        im.loading = 'lazy';
        t.appendChild(im);
        t.addEventListener('click', () => goTo(i));
        thumbsEl.appendChild(t);
      });
    }

    currentIndex = 0;
    showPhoto(0);

    // Open
    modal.classList.add('is-open');
    document.body.classList.add('pmodal-lock');
    requestAnimationFrame(() => modal.classList.add('is-visible'));
    modal.setAttribute('aria-hidden', 'false');
    closeBtn.focus();
  }

  function showPhoto(i) {
    if (!currentPhotos.length) return;
    currentIndex = (i + currentPhotos.length) % currentPhotos.length;
    const p = currentPhotos[currentIndex];
    photoEl.src = p.src;
    photoEl.alt = p.alt;
    if (counterEl) counterEl.textContent = `${currentIndex + 1} / ${currentPhotos.length}`;
    // update thumb states
    thumbsEl.querySelectorAll('.pmodal__thumb').forEach((th, idx) => {
      th.classList.toggle('is-active', idx === currentIndex);
    });
  }

  function goTo(i)   { showPhoto(i); }
  function next()    { showPhoto(currentIndex + 1); }
  function prev()    { showPhoto(currentIndex - 1); }

  function closeModal() {
    modal.classList.remove('is-visible');
    modal.setAttribute('aria-hidden', 'true');
    setTimeout(() => {
      modal.classList.remove('is-open', 'pmodal--single');
      document.body.classList.remove('pmodal-lock');
      photoEl.src = '';
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    }, 300);
  }

  // --- Wire up clicks on projects ---
  projects.forEach(project => {
    project.addEventListener('click', (e) => {
      e.preventDefault();
      openModal(project);
    });
  });

  // --- Controls ---
  if (prevBtn) prevBtn.addEventListener('click', prev);
  if (nextBtn) nextBtn.addEventListener('click', next);
  closeBtn.addEventListener('click', closeModal);

  // Click sul backdrop (fuori da .pmodal__inner) chiude
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  // Tastiera
  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeModal();
    if (e.key === 'ArrowRight' && !modal.classList.contains('pmodal--single')) next();
    if (e.key === 'ArrowLeft'  && !modal.classList.contains('pmodal--single')) prev();
  });

  // Swipe touch su mobile
  let touchStartX = null;
  modal.addEventListener('touchstart', (e) => {
    if (modal.classList.contains('pmodal--single')) return;
    touchStartX = e.touches[0].clientX;
  }, { passive: true });
  modal.addEventListener('touchend', (e) => {
    if (touchStartX === null || modal.classList.contains('pmodal--single')) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 50) {
      if (dx < 0) next(); else prev();
    }
    touchStartX = null;
  });
})();

/* ================================================================
   RESTYLING 2027 — motion
   ================================================================ */
(function(){
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onScroll = fn => {
    let t = false;
    window.addEventListener('scroll', () => { if (!t) { t = true; requestAnimationFrame(() => { fn(); t = false; }); } }, { passive: true });
    fn();
  };

  // ---- Titoli divisi in righe (sui <br/>) che salgono una alla volta
  const heads = document.querySelectorAll('[data-split], .section-head__title');
  heads.forEach(h => {
    if (h.classList.contains('is-split')) return;
    const parts = h.innerHTML.split(/<br\s*\/?>/i).map(p => p.trim()).filter(Boolean);
    h.innerHTML = parts.map((p, i) => '<span class="split-line" style="--i:' + i + '"><span>' + p + '</span></span>').join('');
    h.classList.add('is-split');
  });
  if (reduced || !('IntersectionObserver' in window)) {
    heads.forEach(h => h.classList.add('is-in'));
  } else {
    const so = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); so.unobserve(e.target); }
    }), { threshold: .35 });
    heads.forEach(h => so.observe(h));
  }

  // ---- Header: sparisce scendendo, torna appena risali
  const header = document.getElementById('site-header');
  const nav = document.getElementById('primary-nav');
  if (header && !reduced) {
    let lastY = window.scrollY;
    onScroll(() => {
      const y = window.scrollY;
      const open = nav && nav.classList.contains('is-open');
      if (!open && y > 400 && y > lastY + 4) header.classList.add('is-hidden');
      else if (y < lastY - 4 || y < 400) header.classList.remove('is-hidden');
      lastY = y;
    });
  }

  // ---- Metodo: la linea tra le fasi si riempie e la fase raggiunta si accende
  const process = document.querySelector('.process');
  if (process) {
    const steps = [...process.querySelectorAll('.step')];
    if (reduced) { process.style.setProperty('--p', '100%'); steps.forEach(s => s.classList.add('is-active')); }
    else onScroll(() => {
      const r = process.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (window.innerHeight * .8 - r.top) / (r.height * .9)));
      process.style.setProperty('--p', (p * 100).toFixed(1) + '%');
      steps.forEach((s, i) => s.classList.toggle('is-active', p >= (i / steps.length) + .02));
    });
  }

  // ---- CTA finale: la scritta GDS sullo sfondo scorre piano
  const fc = document.querySelector('.final-cta');
  if (fc && !reduced) onScroll(() => {
    const r = fc.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (window.innerHeight - r.top) / (window.innerHeight + r.height)));
    fc.style.setProperty('--px', ((p - .5) * -140).toFixed(1) + 'px');
  });

  // ---- Recensioni: stesso movimento della landing bagno.
  // Scorrimento continuo (un giro in ~46 s), si ferma col mouse sopra,
  // si trascina a mano, il set è duplicato per non finire mai.
  const track = document.getElementById('reviewsTrack');
  const viewport = document.querySelector('.reviews__viewport');
  if (track && viewport) {
    const cycleMs = 46000;
    let setW = 0, offset = 0, dragging = false, hovering = false, sx = 0, so = 0, last = null;
    const measure = () => { setW = track.scrollWidth / 2; };
    const apply = () => {
      if (!setW) return;
      const n = ((offset % setW) + setW) % setW;
      track.style.transform = 'translate3d(-' + n + 'px,0,0)';
    };
    const tick = ts => {
      if (last === null) last = ts;
      const dt = ts - last; last = ts;
      if (!dragging && !hovering && !reduced && setW) { offset += (setW / cycleMs) * dt; apply(); }
      requestAnimationFrame(tick);
    };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    requestAnimationFrame(tick);
    viewport.addEventListener('pointerenter', () => { hovering = true; });
    viewport.addEventListener('pointerleave', () => { hovering = false; });
    track.addEventListener('pointerdown', e => {
      dragging = true; sx = e.clientX; so = offset;
      try { track.setPointerCapture(e.pointerId); } catch (err) {}
    });
    track.addEventListener('pointermove', e => {
      if (!dragging) return;
      offset = so - (e.clientX - sx); apply();
    });
    const end = () => { dragging = false; };
    track.addEventListener('pointerup', end);
    track.addEventListener('pointercancel', end);
    // trackpad orizzontale: evita che il browser lo legga come "torna indietro"
    viewport.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); offset += e.deltaX; apply();
    }, { passive: false });
  }
})();

/* ================================================================
   RESTYLING 2027 — effetti UX (round 3)
   ================================================================ */
(function(){
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;
  const fine = window.matchMedia('(pointer: fine) and (min-width: 961px)');
  const loop = fn => {
    let t = false;
    const run = () => { fn(); t = false; };
    window.addEventListener('scroll', () => { if (!t) { t = true; requestAnimationFrame(run); } }, { passive: true });
    window.addEventListener('resize', run);
    run();
  };
  const vh = () => window.innerHeight;

  // 2) Parallasse foto servizi (solo desktop con mouse)
  const imgs = [...document.querySelectorAll('.service__img img')];
  if (imgs.length) loop(() => {
    if (!fine.matches) { imgs.forEach(i => i.style.removeProperty('--py')); return; }
    imgs.forEach(img => {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh()) return;
      const p = (r.top + r.height / 2 - vh() / 2) / (vh() / 2 + r.height / 2); // -1..1
      img.style.setProperty('--py', (p * -9).toFixed(2) + 'px');
    });
  });

  // 4a) Sfondo della pagina che cambia tinta tra le sezioni chiare
  const flow = [
    ['#target', '#eef0f2'], ['#servizi', '#fafafa'], ['#metodo', '#f6f7f8'],
    ['#recensioni', '#ffffff'], ['#bonus', '#ffffff']
  ].map(([s, c]) => [document.querySelector(s), c]).filter(([el]) => el);
  if (flow.length) {
    document.body.classList.add('has-flow');
    let current = '';
    loop(() => {
      const mid = vh() * .5;
      let col = flow[0][1];
      flow.forEach(([el, c]) => { if (el.getBoundingClientRect().top < mid) col = c; });
      if (col !== current) {
        current = col;
        document.body.style.backgroundColor = col;
        document.body.style.setProperty('--flow-bg', col);
      }
    });
  }

  // 4b) Sezioni scure che si aprono entrando
  const darks = [...document.querySelectorAll('#numeri, .final-cta')];
  darks.forEach(d => d.classList.add('is-flow'));
  if (darks.length) loop(() => {
    darks.forEach(d => {
      const top = d.getBoundingClientRect().top;
      // k = 1 quando la sezione affiora dal fondo, 0 quando il suo bordo arriva a un terzo dello schermo
      const k = Math.max(0, Math.min(1, (top - vh() * .33) / (vh() * .67)));
      d.style.setProperty('--k', k.toFixed(3));
    });
  });

  // 6) Recensioni: inclinazione mentre si trascinano
  const track = document.getElementById('reviewsTrack');
  if (track) {
    let down = false, lastX = 0, lastT = 0, tilt = 0, raf = 0;
    const set = v => track.style.setProperty('--tilt', v.toFixed(2) + 'deg');
    track.addEventListener('pointerdown', e => { down = true; lastX = e.clientX; lastT = performance.now(); track.classList.add('is-dragging'); });
    track.addEventListener('pointermove', e => {
      if (!down) return;
      const now = performance.now();
      const v = (e.clientX - lastX) / Math.max(1, now - lastT); // px/ms
      lastX = e.clientX; lastT = now;
      tilt = tilt * .7 + Math.max(-3, Math.min(3, v * 4)) * .3;
      cancelAnimationFrame(raf); raf = requestAnimationFrame(() => set(tilt));
    });
    const end = () => {
      if (!down) return;
      down = false; tilt = 0;
      track.classList.remove('is-dragging'); set(0);
    };
    track.addEventListener('pointerup', end);
    track.addEventListener('pointercancel', end);
    track.style.setProperty('--tilt', '0deg');
    // le card ereditano --tilt dal binario
  }
})();

/* ================================================================
   RESTYLING 2027 — altre pagine e pulsanti (round 4)
   ================================================================ */
(function(){
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Testata delle pagine interne: titolo che sale riga per riga all'apertura
  const ph = document.querySelector('.page-hero');
  if (ph) {
    const t = ph.querySelector('.page-hero__title');
    if (t && !t.classList.contains('is-split')) {
      const parts = t.innerHTML.split(/<br\s*\/?>/i).map(p => p.trim()).filter(Boolean);
      t.innerHTML = parts.map((p, i) => '<span class="split-line" style="--i:' + i + '"><span>' + p + '</span></span>').join('');
      t.classList.add('is-split');
    }
    const go = () => { ph.classList.add('is-loaded'); t && t.classList.add('is-in'); };
    if (reduced) go(); else requestAnimationFrame(() => requestAnimationFrame(go));
  }

  // Servizi: le righe ricevono is-in quando entrano (per lo zoom della foto) + parallasse leggero
  const rows = [...document.querySelectorAll('.service-row')];
  if (rows.length && 'IntersectionObserver' in window) {
    const ro = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); ro.unobserve(e.target); } }), { threshold: .2 });
    rows.forEach(r => ro.observe(r));
  } else rows.forEach(r => r.classList.add('is-in'));
  const fine = window.matchMedia('(pointer: fine) and (min-width: 961px)');
  if (rows.length && !reduced) {
    let tk = false;
    const upd = () => {
      tk = false;
      if (!fine.matches) return;
      rows.forEach(r => {
        const box = r.querySelector('.service-row__img'); if (!box) return;
        const b = box.getBoundingClientRect(), vh = window.innerHeight;
        if (b.bottom < 0 || b.top > vh) return;
        const p = (b.top + b.height / 2 - vh / 2) / (vh / 2 + b.height / 2);
        box.querySelector('img').style.setProperty('--py', (p * -14).toFixed(2) + 'px');
      });
    };
    window.addEventListener('scroll', () => { if (!tk) { tk = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  // Sezioni scure che si aprono: in fondo alla pagina devono risultare sempre aperte
  const darks = [...document.querySelectorAll('.section--dark.is-flow')];
  if (darks.length) {
    const atEnd = () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) darks.forEach(d => d.style.setProperty('--k', '0'));
    };
    window.addEventListener('scroll', () => requestAnimationFrame(atEnd), { passive: true });
    atEnd();
  }

  // Pulsanti: leggera attrazione verso il cursore (solo desktop con mouse)
  if (!reduced && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.btn').forEach(b => {
      const strength = b.classList.contains('header__cta') ? 4 : 7;
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        b.style.setProperty('--mx', (x * strength).toFixed(1) + 'px');
        b.style.setProperty('--my', (y * strength * .6).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
    });
  }
})();
