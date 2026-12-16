// Page behaviour: progress bar, active nav, gentle reveals, parallax, background tone.
// Everything is optional. If this file fails, the page stays fully readable.
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));

  // ---- Copy email button
  const copy = document.getElementById('copy');
  const status = document.getElementById('copy-status');
  if (copy) {
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(copy.dataset.text);
        copy.textContent = 'Copied';
        status.textContent = 'Email copied';
      } catch {
        status.textContent = 'Copy failed. Select the email and copy it.';
      }
      setTimeout(() => { copy.textContent = 'Copy email'; }, 1800);
    });
  }

  // ---- Contact form: POST to data-endpoint if set (Formspree etc.), else open the email app
  const form = document.getElementById('cform');
  if (form) {
    const note = document.getElementById('cform-status');
    const send = form.querySelector('.cform__send');
    const say = (t, bad) => { note.textContent = t; note.classList.toggle('err', !!bad); };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = new FormData(form);
      if (f.get('company')) return;
      const name = String(f.get('name') || '').trim();
      const email = String(f.get('email') || '').trim();
      const msg = String(f.get('message') || '').trim();
      const fields = [['name', name], ['email', /^\S+@\S+\.\S+$/.test(email) ? email : ''], ['message', msg]];
      let first = null;
      for (const [k, v] of fields) {
        const el = form.elements[k];
        el.classList.toggle('bad', !v);
        if (!v && !first) first = el;
      }
      if (first) { say('Please fill the highlighted fields.', true); first.focus(); return; }
      const topic = String(f.get('topic') || '');
      const endpoint = form.dataset.endpoint;
      if (endpoint) {
        send.disabled = true; say('Sending...');
        try {
          const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ name, email, topic, message: msg }) });
          if (!r.ok) throw new Error(r.status);
          form.reset(); say('Sent. Thanks, I will reply soon.');
        } catch { say('Could not send. Please email raam.uix@gmail.com directly.', true); }
        send.disabled = false;
      } else {
        const body = `Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\n${msg}`;
        window.location.href = `mailto:raam.uix@gmail.com?subject=${encodeURIComponent('Portfolio message from ' + name)}&body=${encodeURIComponent(body)}`;
        say('Opening your email app. If nothing opens, write to raam.uix@gmail.com.');
      }
    });
    form.addEventListener('input', (e) => e.target.classList.remove('bad'));
  }

  // ---- Highlight follows the pointer on cards and tiles
  document.querySelectorAll('.card, .diff__grid li').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--px', `${e.clientX - r.left}px`);
      el.style.setProperty('--py', `${e.clientY - r.top}px`);
    });
  });

  // ---- Background colour follows the section in view
  const tones = [...document.querySelectorAll('[data-tone]')];
  if ('IntersectionObserver' in window && tones.length) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) document.body.dataset.tone = e.target.dataset.tone;
    }, { rootMargin: '-45% 0px -50% 0px' });
    tones.forEach((t) => io.observe(t));
  }

  // ---- Active link in the top bar
  const links = [...document.querySelectorAll('.bar__links a')];
  const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  if ('IntersectionObserver' in window) {
    const nav = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((a) => a.removeAttribute('aria-current'));
        const a = map.get(e.target.id);
        if (a) a.setAttribute('aria-current', 'true');
      }
    }, { rootMargin: '-40% 0px -55% 0px' });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) nav.observe(s); });
  }

  // ---- Words: split into spans so they can light up on scroll
  const reveals = [...document.querySelectorAll('[data-reveal]')].map((el) => {
    const text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.innerHTML = text.split(/\s+/).map((w) => `<span class="w${reduce ? ' on' : ''}" aria-hidden="true">${w}</span>`).join(' ');
    return { el, words: [...el.querySelectorAll('.w')] };
  });

  // ---- Gentle fade-up when blocks enter the screen (skipped for reduced motion)
  if (!reduce && 'IntersectionObserver' in window) {
    const items = [...document.querySelectorAll('.rv')];
    items.forEach((el, i) => el.style.setProperty('--d', `${(i % 3) * 70}ms`));
    document.documentElement.classList.add('rv-ready');
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach((el) => seen.observe(el));
  }

  // ---- Scroll-linked work: progress bar, parallax, word light-up, timeline line
  const bar = document.querySelector('.progress');
  const depth = reduce || window.innerWidth < 720 ? [] : [...document.querySelectorAll('[data-speed]')];
  const cards = reduce || window.innerWidth < 900 ? [] : [...document.querySelectorAll('.stack .card:not(.card--wide)')];
  const hero = document.querySelector('.hero');
  const heroPinned = !reduce && window.matchMedia('(min-width: 900px) and (min-height: 720px)').matches;
  const ghosts = reduce || window.innerWidth < 720 ? [] : [...document.querySelectorAll('.card__media')];
  const timeline = document.querySelector('.timeline');
  let ticking = false;

  function frame() {
    ticking = false;
    const vh = window.innerHeight;
    const max = document.documentElement.scrollHeight - vh;

    if (bar && max > 0) bar.style.transform = `scaleX(${clamp(window.scrollY / max).toFixed(4)})`;

    // Hero curtain: pinned while the page slides over; it fades and settles back
    if (hero && heroPinned) {
      const p = clamp(window.scrollY / vh);
      hero.style.opacity = clamp(1 - p * 1.25).toFixed(3);
      hero.style.transform = p > 0 ? `translate3d(0, ${(p * -40).toFixed(1)}px, 0) scale(${(1 - p * 0.05).toFixed(4)})` : '';
      hero.style.visibility = p >= 1 ? 'hidden' : '';
    }

    for (const el of depth) {
      if (heroPinned && el.closest('.hero')) {
        el.style.transform = `translate3d(0, ${(-window.scrollY * parseFloat(el.dataset.speed) * 1.4).toFixed(1)}px, 0)`;
        continue;
      }
      const box = el.parentElement.getBoundingClientRect();
      if (box.bottom < -300 || box.top > vh + 300) continue;
      const d = box.top + box.height / 2 - vh / 2;
      el.style.transform = `translate3d(0, ${(d * parseFloat(el.dataset.speed)).toFixed(1)}px, 0)`;
    }

    // Project stack: each card settles back as the next one slides over it
    for (let i = 0; i < cards.length - 1; i++) {
      const a = cards[i].getBoundingClientRect();
      const b = cards[i + 1].getBoundingClientRect();
      if (a.bottom < -100 || a.top > vh) continue;
      const dp = clamp(1 - (b.top - a.top - 17) / (a.height * 0.85));
      cards[i].style.transform = dp > 0 ? `scale(${(1 - dp * 0.05).toFixed(4)}) translateY(${(dp * -8).toFixed(1)}px)` : '';
      cards[i].style.setProperty('--dp', dp.toFixed(3));
    }

    // Project covers: the name inside each frame drifts against the scroll
    for (const m of ghosts) {
      const box = m.getBoundingClientRect();
      if (box.bottom < -200 || box.top > vh + 200) continue;
      const dp = parseFloat(m.parentElement.style.getPropertyValue('--dp')) || 0;
      m.style.setProperty('--ty', `${((box.top + box.height / 2 - vh / 2) * -0.14 - dp * 36).toFixed(1)}px`);
    }

    if (!reduce) {
      for (const { el, words } of reveals) {
        const r = el.getBoundingClientRect();
        const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.3));
        const on = Math.round(p * words.length * 1.15);
        words.forEach((w, i) => w.classList.toggle('on', i < on));
      }
    }

    if (timeline) {
      const r = timeline.getBoundingClientRect();
      timeline.style.setProperty('--draw', reduce ? 1 : clamp((vh * 0.7 - r.top) / r.height).toFixed(3));
    }
  }

  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  frame();
})();
