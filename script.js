// Scroll effects: parallax depth, words lighting up, timeline line. All off if the user asks for less motion.
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Copy email button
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

  // Highlight follows the pointer on cards and tiles
  document.querySelectorAll('.card, .diff__grid li').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--px', `${e.clientX - r.left}px`);
      el.style.setProperty('--py', `${e.clientY - r.top}px`);
    });
  });

  // Background colours change with the section in view
  const tones = [...document.querySelectorAll('[data-tone]')];
  if ('IntersectionObserver' in window && tones.length) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) document.body.dataset.tone = e.target.dataset.tone;
    }, { rootMargin: '-45% 0px -50% 0px' });
    tones.forEach((t) => io.observe(t));
  }

  if (reduce) return;

  // Split each reveal text into words
  const reveals = [...document.querySelectorAll('[data-reveal]')].map((el) => {
    const text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.innerHTML = text.split(/\s+/).map(w => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
    return { el, words: [...el.querySelectorAll('.w')] };
  });

  const depth = [...document.querySelectorAll('[data-speed]')];
  const timeline = document.querySelector('.timeline');
  let ticking = false;

  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));

  function frame() {
    ticking = false;
    const vh = window.innerHeight;

    // Parallax: each layer moves at its own speed against the scroll
    for (const el of depth) {
      const box = el.parentElement.getBoundingClientRect();
      if (box.bottom < -300 || box.top > vh + 300) continue;
      const d = box.top + box.height / 2 - vh / 2;
      el.style.transform = `translate3d(0, ${(d * parseFloat(el.dataset.speed)).toFixed(1)}px, 0)`;
    }

    // Words go from grey to ink as the text crosses the screen
    for (const { el, words } of reveals) {
      const r = el.getBoundingClientRect();
      const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.3));
      const on = Math.round(p * words.length * 1.15);
      words.forEach((w, i) => w.classList.toggle('on', i < on));
    }

    // Timeline line draws down
    if (timeline) {
      const r = timeline.getBoundingClientRect();
      timeline.style.setProperty('--draw', clamp((vh * 0.7 - r.top) / r.height).toFixed(3));
    }
  }

  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  frame();
})();
