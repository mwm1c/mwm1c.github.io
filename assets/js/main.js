(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const navToggle = document.querySelector('.nav-toggle');
  const siteNav = document.querySelector('.site-nav');

  const closeNav = () => {
    if (!navToggle || !siteNav) return;
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', '打开导航菜单');
    siteNav.classList.remove('is-open');
  };

  if (navToggle && siteNav) {
    navToggle.addEventListener('click', () => {
      const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!isOpen));
      navToggle.setAttribute('aria-label', isOpen ? '打开导航菜单' : '关闭导航菜单');
      siteNav.classList.toggle('is-open', !isOpen);
    });
    siteNav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeNav));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeNav();
    });
    document.addEventListener('click', event => {
      if (!siteNav.contains(event.target) && !navToggle.contains(event.target)) closeNav();
    });
  }

  const revealItems = document.querySelectorAll('[data-reveal]');
  if (reducedMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach(item => item.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -30px' });
    revealItems.forEach(item => {
      const bounds = item.getBoundingClientRect();
      if (bounds.top < window.innerHeight && bounds.bottom > 0) item.classList.add('is-visible');
      else revealObserver.observe(item);
    });
  }

  const progressBar = document.querySelector('.reading-progress span');
  const backToTop = document.querySelector('.back-to-top');
  let scrollTicking = false;

  const updateScrollUI = () => {
    const scrollTop = window.scrollY;
    const scrollRange = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar) progressBar.style.transform = `scaleX(${scrollRange > 0 ? Math.min(scrollTop / scrollRange, 1) : 0})`;
    if (backToTop) backToTop.classList.toggle('is-visible', scrollTop > 600);
    updateActiveHeading();
    scrollTicking = false;
  };

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      window.requestAnimationFrame(updateScrollUI);
      scrollTicking = true;
    }
  }, { passive: true });

  if (backToTop) {
    backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' }));
  }

  const article = document.querySelector('.post-content');
  const readingTime = document.querySelector('[data-reading-time]');
  if (article && readingTime) {
    const text = article.textContent || '';
    const chineseCharacters = (text.match(/[\u3400-\u9fff]/g) || []).length;
    const latinWords = (text.replace(/[\u3400-\u9fff]/g, ' ').match(/[a-zA-Z0-9_]+/g) || []).length;
    const minutes = Math.max(1, Math.ceil(chineseCharacters / 400 + latinWords / 200));
    readingTime.textContent = `约 ${minutes} 分钟阅读`;
  }

  document.querySelectorAll('.post-content div.highlighter-rouge').forEach((block, index) => {
    const code = block.querySelector('code');
    if (!code) return;
    block.classList.add('code-block');
    const languageClass = [...block.classList].find(name => name.startsWith('language-'));
    const language = languageClass ? languageClass.replace('language-', '') : 'code';
    const header = document.createElement('div');
    header.className = 'code-header';

    const label = document.createElement('span');
    label.className = 'code-language';
    label.textContent = language;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-code';
    button.textContent = '复制代码';
    button.setAttribute('aria-label', `复制第 ${index + 1} 段代码`);
    button.addEventListener('click', async () => {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(code.textContent);
        } else {
          const textarea = document.createElement('textarea');
          textarea.value = code.textContent;
          textarea.style.position = 'fixed';
          textarea.style.opacity = '0';
          document.body.appendChild(textarea);
          textarea.select();
          const copied = document.execCommand('copy');
          textarea.remove();
          if (!copied) throw new Error('copy failed');
        }
        button.textContent = '已复制 ✓';
        button.classList.add('is-copied');
        window.setTimeout(() => {
          button.textContent = '复制代码';
          button.classList.remove('is-copied');
        }, 1800);
      } catch {
        button.textContent = '复制失败';
      }
    });

    header.append(label, button);
    block.prepend(header);
  });

  const toc = document.querySelector('#post-toc');
  const tocPanel = document.querySelector('.toc-panel');
  let tocLinks = [];
  let headings = [];

  if (toc && article) {
    headings = [...article.querySelectorAll('h2, h3')];
    if (!headings.length && tocPanel) tocPanel.hidden = true;
    headings.forEach((heading, index) => {
      if (!heading.id) heading.id = `section-${index + 1}`;
      const link = document.createElement('a');
      link.href = `#${encodeURIComponent(heading.id)}`;
      link.textContent = heading.textContent;
      link.className = heading.tagName === 'H3' ? 'toc-h3' : 'toc-h2';
      toc.appendChild(link);
    });
    tocLinks = [...toc.querySelectorAll('a')];
  }

  function updateActiveHeading() {
    if (!headings.length) return;
    let activeIndex = 0;
    headings.forEach((heading, index) => {
      if (heading.getBoundingClientRect().top <= 150) activeIndex = index;
    });
    tocLinks.forEach((link, index) => {
      link.classList.toggle('is-active', index === activeIndex);
      if (index === activeIndex) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  const canvas = document.querySelector('#starfield');
  if (canvas) {
    const context = canvas.getContext('2d');
    let stars = [];
    let width = 0;
    let height = 0;
    let animationFrame = 0;
    let pointerX = 0;
    let pointerY = 0;

    const createStars = () => {
      const count = Math.min(180, Math.max(55, Math.floor(width * height / 8500)));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.15 + .2,
        alpha: Math.random() * .65 + .15,
        phase: Math.random() * Math.PI * 2,
        depth: Math.random() * .8 + .2,
        violet: Math.random() > .88
      }));
    };

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      createStars();
      if (reducedMotion) drawStars(0);
    };

    const drawStars = time => {
      context.clearRect(0, 0, width, height);
      stars.forEach(star => {
        const twinkle = reducedMotion ? 1 : .7 + Math.sin(time * .0007 + star.phase) * .3;
        const offsetX = pointerX * star.depth * 9;
        const offsetY = pointerY * star.depth * 9;
        context.globalAlpha = star.alpha * twinkle;
        context.fillStyle = star.violet ? '#aab5ff' : '#dce9ff';
        context.beginPath();
        context.arc(star.x + offsetX, star.y + offsetY, star.radius, 0, Math.PI * 2);
        context.fill();
      });
      context.globalAlpha = 1;
      if (!reducedMotion) animationFrame = window.requestAnimationFrame(drawStars);
    };

    if (!reducedMotion && window.matchMedia('(pointer: fine)').matches) {
      window.addEventListener('pointermove', event => {
        pointerX = event.clientX / Math.max(width, 1) - .5;
        pointerY = event.clientY / Math.max(height, 1) - .5;
      }, { passive: true });
    }

    document.addEventListener('visibilitychange', () => {
      if (reducedMotion) return;
      if (document.hidden) window.cancelAnimationFrame(animationFrame);
      else animationFrame = window.requestAnimationFrame(drawStars);
    });
    window.addEventListener('resize', resizeCanvas, { passive: true });
    resizeCanvas();
    if (!reducedMotion) animationFrame = window.requestAnimationFrame(drawStars);
  }

  updateScrollUI();
})();
