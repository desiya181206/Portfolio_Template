(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Theme toggle ---------- */
  const themeToggle = $('theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  /* ---------- Mobile menu ---------- */
  const navToggle = $('nav-toggle');
  const navMenu = $('nav-menu');
  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const open = navMenu.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    navMenu.querySelectorAll('a').forEach((a) =>
      a.addEventListener('click', () => {
        navMenu.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      })
    );
  }

  /* ---------- Scroll progress ---------- */
  const progress = $('scroll-progress');
  const updateProgress = () => {
    if (!progress) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
    progress.style.width = pct + '%';
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);
  updateProgress();

  /* ---------- Cursor spotlight ---------- */
  const glow = $('cursor-glow');
  if (glow && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let tx = 0, ty = 0, x = 0, y = 0, raf;
    const tick = () => {
      x += (tx - x) * 0.16;
      y += (ty - y) * 0.16;
      glow.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener('pointermove', (e) => {
      tx = e.clientX; ty = e.clientY;
      glow.classList.add('active');
      if (!raf) tick();
    });
    document.addEventListener('pointerleave', () => glow.classList.remove('active'));
  }

  /* ---------- Magnetic buttons ---------- */
  document.querySelectorAll('.magnetic').forEach((el) => {
    if (reduceMotion) return;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const mx = e.clientX - r.left - r.width / 2;
      const my = e.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${mx * 0.12}px, ${my * 0.18 - 2}px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  /* ---------- Reveal on scroll (with stagger) ---------- */
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  const applyStagger = (container) => {
    if (!container) return;
    const kids = container.querySelectorAll('.reveal, .project-card, .timeline-item');
    kids.forEach((el, i) => {
      el.classList.add('reveal');
      el.style.transitionDelay = `${Math.min(i * 90, 540)}ms`;
    });
  };

  const observeReveals = () =>
    document.querySelectorAll('.reveal:not(.in), .timeline:not(.in)')
      .forEach((el) => revealObserver.observe(el));

  /* ---------- Active nav ---------- */
  const navLinks = [...document.querySelectorAll('.nav-links a')];
  const sections = [...document.querySelectorAll('main section[id]')];
  if (sections.length && navLinks.length) {
    const activeObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = '#' + entry.target.id;
            navLinks.forEach((a) =>
              a.classList.toggle('active', a.getAttribute('href') === id)
            );
          }
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    sections.forEach((s) => activeObserver.observe(s));
  }

  /* ---------- Project card tilt ---------- */
  const attachTilt = (grid) => {
    if (!grid || reduceMotion) return;
    grid.querySelectorAll('.project-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform =
          `perspective(900px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-4px)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  };

  /* ---------- Counters ---------- */
  const animateCount = (el, target, suffix) => {
    if (reduceMotion) { el.textContent = target + suffix; return; }
    const dur = 1400;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const setupCounters = () => {
    const stats = document.querySelectorAll('.stat-value');
    if (!stats.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            animateCount(el, Number(el.dataset.value), el.dataset.suffix || '');
            io.unobserve(el);
          }
        });
      },
      { threshold: 0.5 }
    );
    stats.forEach((s) => io.observe(s));
  };

  /* ---------- Typewriter ---------- */
  const startTypewriter = (roles) => {
    const target = $('hero-role-text');
    if (!target || !roles || !roles.length) return;
    if (reduceMotion) { target.textContent = roles[0]; return; }

    let i = 0, j = 0, deleting = false;
    const type = () => {
      const word = roles[i];
      if (!deleting) {
        target.textContent = word.slice(0, ++j);
        if (j === word.length) {
          deleting = true;
          return setTimeout(type, 1600);
        }
        return setTimeout(type, 70);
      }
      target.textContent = word.slice(0, --j);
      if (j === 0) {
        deleting = false;
        i = (i + 1) % roles.length;
        return setTimeout(type, 400);
      }
      setTimeout(type, 40);
    };
    setTimeout(type, 500);
  };

  /* ---------- Helpers ---------- */
  const escapeHtml = (str) =>
    String(str == null ? '' : str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));

  /* ---------- Content rendering ---------- */
  async function loadContent() {
    let data;
    try {
      const res = await fetch('data/content.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
      data = await res.json();
    } catch (err) {
      console.error('Failed to load data/content.json:', err);
      document.body.classList.remove('is-loading');
      return;
    }

    document.title = `${data.name} — ${data.role}`;

    $('brand-mark').textContent = data.initials || '';
    $('brand-name').textContent = data.name;

    // Hero
    $('hero-greeting').textContent = data.greeting || "Hi, I'm";
    $('hero-name').textContent = data.name;
    $('hero-tagline').textContent = data.tagline || '';
    $('hero-badge-text').textContent = data.badge || 'Available for work';
    startTypewriter(data.roles && data.roles.length ? data.roles : [data.role]);

    // Stats
    const statsEl = $('hero-stats');
    if (statsEl && Array.isArray(data.stats)) {
      statsEl.innerHTML = data.stats.map((s) => `
        <div class="stat">
          <div class="stat-value" data-value="${Number(s.value) || 0}" data-suffix="${escapeHtml(s.suffix || '')}">0${escapeHtml(s.suffix || '')}</div>
          <div class="stat-label">${escapeHtml(s.label || '')}</div>
        </div>`).join('');
      setupCounters();
    }

    // About + avatar
    const avatar = $('avatar');
    if (avatar) { avatar.src = data.avatar || ''; avatar.alt = data.name || 'Profile photo'; }

    const aboutEl = $('about-text');
    if (aboutEl) {
      aboutEl.innerHTML = '';
      (Array.isArray(data.about) ? data.about : [data.about]).forEach((p) => {
        if (!p) return;
        const el = document.createElement('p');
        el.textContent = p;
        aboutEl.appendChild(el);
      });
    }

    // Skills (animated chips with staggered entry)
    const skillsEl = $('skills');
    if (skillsEl) {
      skillsEl.innerHTML = '';
      let delay = 0;
      Object.entries(data.skills || {}).forEach(([group, items]) => {
        const wrap = document.createElement('div');
        wrap.className = 'skill-group';
        const label = document.createElement('span');
        label.className = 'skill-group-label';
        label.textContent = group;
        wrap.appendChild(label);
        (items || []).forEach((item) => {
          const chip = document.createElement('span');
          chip.className = 'chip';
          chip.textContent = item;
          chip.style.animationDelay = `${delay}ms`;
          delay += 45;
          wrap.appendChild(chip);
        });
        skillsEl.appendChild(wrap);
      });
    }

    // Projects
    const grid = $('project-grid');
    if (grid) {
      grid.innerHTML = '';
      (data.projects || []).forEach((p) => {
        const card = document.createElement('article');
        card.className = 'project-card';
        card.innerHTML = `
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.description)}</p>
          <div class="project-tags">
            ${(p.tags || []).map((t) => `<span class="tag">${escapeHtml(t)}</span>`).join('')}
          </div>
          <a class="project-link" href="${escapeHtml(p.link)}" target="_blank" rel="noopener">
            View project
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none"
                 stroke="currentColor" stroke-width="2" stroke-linecap="round"
                 stroke-linejoin="round"><path d="M7 17L17 7M9 7h8v8"/></svg>
          </a>`;
        grid.appendChild(card);
      });
      applyStagger(grid);
      attachTilt(grid);
    }

    // Experience
    const timeline = $('timeline');
    if (timeline) {
      timeline.innerHTML = '';
      (data.experience || []).forEach((x) => {
        const item = document.createElement('div');
        item.className = 'timeline-item';
        item.innerHTML = `
          <h3>${escapeHtml(x.role)}</h3>
          <div class="timeline-meta">${escapeHtml(x.company)} · ${escapeHtml(x.period)}</div>
          <p>${escapeHtml(x.description)}</p>`;
        timeline.appendChild(item);
      });
      applyStagger(timeline);
    }

    // Contact
    const email = (data.contact && data.contact.email) || '';
    const emailBtn = $('contact-email-btn');
    if (emailBtn) { emailBtn.href = `mailto:${email}`; emailBtn.textContent = email || 'Email me'; }
    const heroEmailBtn = $('hero-email-btn');
    if (heroEmailBtn) heroEmailBtn.href = `mailto:${email}`;

    const socials = $('contact-socials');
    if (socials && data.contact) {
      socials.innerHTML = '';
      [['github', 'GitHub'], ['linkedin', 'LinkedIn'], ['twitter', 'Twitter / X']]
        .forEach(([key, label]) => {
          if (data.contact[key]) {
            const a = document.createElement('a');
            a.href = data.contact[key];
            a.target = '_blank';
            a.rel = 'noopener';
            a.textContent = label;
            socials.appendChild(a);
          }
        });
    }

    // Footer
    const yearEl = $('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
    const footerName = $('footer-name');
    if (footerName) footerName.textContent = data.name || '';

    observeReveals();
    requestAnimationFrame(() => document.body.classList.remove('is-loading'));
  }

  document.addEventListener('DOMContentLoaded', () => {
    observeReveals();
    loadContent();
  });
})();