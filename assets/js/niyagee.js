/* NiyaGee 产品页的交互。版本和下载链接来自 assets/niyagee/release.js，由 tools/sync-niyagee.py 同步。 */
(() => {
  'use strict';

  const $ = (selector, from = document) => from.querySelector(selector);
  const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];
  const motion = document.documentElement.classList.contains('motion');
  const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
  const part = (p, from, to) => clamp((p - from) / (to - from));
  const inOut = t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const out = t => 1 - (1 - t) ** 3;
  const mix = (a, b, t) => a + (b - a) * t;

  /* 版本与下载 ------------------------------------------------------------ */

  const release = window.NIYAGEE_RELEASE;
  const agent = navigator.userAgent;
  const inApp = /MicroMessenger|\bQQ\//i.test(agent);
  const apple = /iPhone|iPad|iPod/.test(agent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const day = text => { const [y, m, d] = text.split('-').map(Number); return `${y} 年 ${m} 月 ${d} 日`; };
  const note = $('#get-note');

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  if (release) {
    $$('[data-version]').forEach(e => { e.textContent = release.version; });
    $$('[data-size]').forEach(e => { e.textContent = `${(release.size / 1e6).toFixed(0)} MB`; });
    $$('[data-date]').forEach(e => { e.textContent = day(release.date); });
    $$('[data-get]').forEach(e => { e.href = release.download; e.rel = 'nofollow'; });
    $('#sha').textContent = release.sha256;

    release.history.forEach((row, index) => {
      const latest = index === 0;
      const box = node(latest ? 'article' : 'details', 'rel');
      const head = node(latest ? 'div' : 'summary', 'rel-head');
      const time = node('time', '', day(row.date));
      time.dateTime = row.date;
      head.append(node('b', '', row.version), node('span', '', row.title), time);
      const list = node('ul');
      row.notes.forEach(text => list.append(node('li', '', text)));
      box.append(head, list);
      $('#history').append(box);
    });
  } else {
    note.textContent = '暂时取不到下载链接，请刷新页面再试。';
  }

  const ask = $('#ask');
  $$('[data-get]').forEach(button => button.addEventListener('click', event => {
    if (!release) return;
    if (inApp || apple) {
      event.preventDefault();
      if (!inApp) {
        $('#ask-h').textContent = '目前只有 Android 版';
        $('#ask-p').textContent = '请用 Android 12 及以上的手机打开本页下载。';
      }
      ask.showModal();
      return;
    }
    note.textContent = '正在开始下载。如果没有反应，请再点一次。';
    note.setAttribute('role', 'status');
  }));
  ask.addEventListener('click', event => { if (event.target === ask) ask.close(); });

  $('#copy').addEventListener('click', async event => {
    const button = event.currentTarget;
    try {
      await navigator.clipboard.writeText($('#sha').textContent);
      button.textContent = '已复制';
    } catch {
      getSelection().selectAllChildren($('#sha'));
      button.textContent = '已选中';
    }
    setTimeout(() => { button.textContent = '复制'; }, 1800);
  });
  $('#year').textContent = new Date().getFullYear();

  /* 风车：平时慢慢转，滚动或指针掠过时像被风吹了一下 ---------------------- */

  const wheels = $$('.wheel').map(host => ({ host, art: $('.spin', host), seen: false }));
  let wind = 0;
  let angle = 0;
  const gust = amount => { wind = Math.min(900, wind + amount); };

  if (motion) {
    const sight = new IntersectionObserver(entries => entries.forEach(entry => {
      wheels.find(w => w.host === entry.target).seen = entry.isIntersecting;
      wake();
    }));
    wheels.forEach(w => sight.observe(w.host));
    addEventListener('pointermove', event => {
      if (event.pointerType === 'mouse') gust(Math.hypot(event.movementX, event.movementY) * .9);
    }, { passive: true });
  }

  /* 首屏打开盒子 ---------------------------------------------------------- */

  const open = $('.open');
  const stage = $('.stage');
  const hero = $('.hero');
  const box = $('#box');
  const light = $('.light');
  const fill = $('.niche-fill', box);
  const wheel = $('#wheel');
  const stick = $('.stick', wheel);
  const inside = $('.inside');
  const pitch = $('.pitch');
  const names = [$('.name-l'), $('.name-r')];
  const size = {};
  let drawn = -1;

  function measure() {
    const vw = stage.clientWidth;
    const vh = stage.clientHeight;
    const b = box.offsetWidth;
    const w = wheel.offsetWidth;
    const phone = matchMedia('(max-width: 760px)').matches;
    const unit = b / 436;
    Object.assign(size, {
      vw, vh, b, w, phone,
      travel: Math.max(1, open.offsetHeight - vh),
      small: b * 160 / 436 / w,
      // 放大到盒子里的白色六边形盖住整个窗口为止
      cover: Math.max(vw / 226, (vh + .61 * vw) / 276) / unit,
      by: box.offsetTop + box.offsetHeight / 2,
      stick: 88 * unit,
    });
    drawn = -1;
  }

  function draw(p) {
    if (Math.abs(p - drawn) < .0002) return;
    drawn = p;
    const { vw, vh, b, w, phone, small, cover, by } = size;

    const zoom = part(p, 0, .56);
    const scale = cover ** (zoom ** 1.5);
    box.style.transform = `translateY(${mix(0, vh / 2 - by, zoom)}px) scale(${scale})`;
    box.style.visibility = p > .57 ? 'hidden' : '';
    fill.style.opacity = part(p, .2, .4);
    light.style.opacity = part(p, .53, .57);

    const away = part(p, .02, .42) ** 1.6;
    names.forEach((name, i) => {
      name.style.transform = phone ? `translateY(${away * vh * .4}px)` : `translateX(${(i ? 1 : -1) * away * vw * .5}px)`;
      name.style.opacity = 1 - part(p, .2, .4);
    });
    pitch.style.opacity = 1 - part(p, .05, .2);
    pitch.style.transform = `translateY(${part(p, .05, .2) * 28}px)`;
    pitch.style.visibility = p > .2 ? 'hidden' : '';

    // 风车先跟着盒子一起变大，再从盒子里移出来，停在文字旁边
    const t = inOut(part(p, .3, .76));
    const near = Math.min(1, small * scale);
    const k = near * (1 / near) ** t;
    const x = mix(0, phone ? 0 : vw * .225, t);
    const y = mix(mix(0, vh / 2 - by, zoom) - .055 * b * scale, (phone ? .69 : .45) * vh - by, t);
    wheel.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
    stick.style.transform = `scaleY(${mix(Math.min(size.stick * scale / near, vh), vh, t) / vh})`;

    const q = out(part(p, .6, .84));
    inside.style.opacity = q;
    inside.style.visibility = q > 0 ? 'visible' : '';
    inside.style.transform = `translateY(${(1 - q) * 56}px)`;
  }

  /* 工具页截图跟着右侧列表一起往下翻 -------------------------------------- */

  const list = $('.tools-list');
  const page = $('.tools-phone .page');
  function browse() {
    if (!page.offsetHeight) return;
    const box = list.getBoundingClientRect();
    const room = page.offsetHeight - page.parentElement.clientHeight + page.parentElement.clientHeight * .1;
    page.style.transform = `translateY(${-room * clamp((innerHeight * .4 - box.top) / (box.height - innerHeight * .4))}px)`;
  }

  let running = false;
  let last = 0;
  let shown = 0;
  let lastY = scrollY;
  function frame(now) {
    const dt = Math.min(50, now - last || 16);
    last = now;
    const goal = clamp(scrollY / size.travel);
    shown = Math.abs(goal - shown) < .0006 ? goal : mix(shown, goal, 1 - .88 ** (dt / 16.7 * 1.6));
    if (scrollY < size.travel + size.vh || drawn !== shown) draw(shown);
    browse();

    gust(Math.abs(scrollY - lastY) * 1.1);
    lastY = scrollY;
    wind *= .975 ** (dt / 16.7);
    angle = (angle + (38 + wind) * dt / 1000) % 360;
    let alive = shown !== goal;
    wheels.forEach(w => {
      if (!w.seen) return;
      alive = true;
      w.art.style.transform = `rotate(${angle}deg)`;
    });
    if (alive && !document.hidden) requestAnimationFrame(frame);
    else running = false;
  }
  function wake() {
    if (running || !motion) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  if (motion) {
    measure();
    shown = clamp(scrollY / size.travel);
    draw(shown);
    wheel.style.visibility = 'visible';
    wind = 760;
    wake();
    addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', () => { measure(); draw(shown); wake(); });
    document.addEventListener('visibilitychange', wake);
    // 键盘焦点落在首屏按钮上时，回到能看见它的位置
    hero.addEventListener('focusin', () => { if (scrollY > size.travel * .05 && scrollY < size.travel) scrollTo({ top: 0 }); });
  }

  /* 导航当前位置 ---------------------------------------------------------- */

  const links = $$('.dock nav a[href^="#"]:not(.dock-get)');
  const spots = [['tools', 'tools'], ['home', 'tools'], ['tuneflow', 'tools'], ['prolens', 'tools'], ['jadxmini', 'tools'], ['airplane', 'tools'], ['news', 'news'], ['top', ''], ['download', '']];
  const place = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const name = spots.find(s => s[0] === entry.target.id)[1];
    links.forEach(link => (link.hash === `#${name}` ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current')));
  }), { rootMargin: '-50% 0px -49% 0px' });
  spots.forEach(([id]) => place.observe(document.getElementById(id)));

  /* 首页小组件：日间 / 夜间 ------------------------------------------------ */

  const sky = $('#sky');
  sky.addEventListener('click', () => {
    const dark = $('#home').classList.toggle('dark');
    sky.setAttribute('aria-pressed', dark);
    $('span', sky).textContent = dark ? '回到日间' : '看看夜间';
  });

  /* 《风起时》：逐字歌词 -------------------------------------------------- */

  const words = [
    [['风', 0, 1.7], ['起', 1.7, 3.2], ['时', 3.2, 4.5]],
    [['天边', 4.5, 6.1], ['还留着', 6.1, 7.2], ['一点橘红', 7.2, 9.5]],
    [['纸风车', 9.5, 11], ['慢慢', 11, 12.3], ['转向', 12.3, 13.9], ['海面', 13.9, 15.5]],
    [['一朵云', 15.5, 17.2], ['越过', 17.2, 19], ['山脊', 19, 21]],
    [['窗台上', 21, 23], ['亮起了', 23, 24.5], ['灯', 24.5, 26]],
    [['夜色', 26, 27.6], ['正好', 27.6, 29.8]],
  ];
  const tune = $('#tuneflow');
  const play = $('#play');
  const clock = $('#clock');
  const lines = words.map(line => {
    const row = node('li');
    row.append(...line.map(word => node('span', '', word[0])));
    $('#lyrics').append(row);
    return row;
  });
  let song = null;
  function sing() {
    if (!song || song.paused) return;
    const now = song.currentTime;
    words.forEach((line, i) => {
      const on = now >= line[0][1] && now < line[line.length - 1][2];
      lines[i].classList.toggle('on', on);
      if (on) line.forEach((word, j) => lines[i].children[j].style.setProperty('--p', part(now, word[1], word[2]).toFixed(3)));
    });
    const left = Math.max(0, Math.round((song.duration || 29.8) - now));
    clock.textContent = `0:${String(left).padStart(2, '0')}`;
    requestAnimationFrame(sing);
  }
  function setPlaying(on) {
    tune.classList.toggle('playing', on);
    play.setAttribute('aria-label', on ? '暂停《风起时》' : '播放《风起时》');
    if (on) sing();
  }
  play.addEventListener('click', () => {
    if (!song) {
      song = new Audio('assets/niyagee/breeze.mp3');
      song.addEventListener('play', () => setPlaying(true));
      song.addEventListener('pause', () => setPlaying(false));
      song.addEventListener('ended', () => { song.currentTime = 0; clock.textContent = '0:29'; });
    }
    if (song.paused) song.play().catch(() => { clock.textContent = '无法播放'; });
    else song.pause();
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && song && !song.paused) song.pause();
  }).observe(tune);

  /* 胶片 ------------------------------------------------------------------ */

  const films = [
    ['honey', '日落', 'S 200'], ['coast', '晴海', 'C 100'], ['neon', '夜航', 'N 800'], ['pixel', '千禧', 'CCD'],
    ['fade', '旧梦', 'F 400'], ['mono', '银盐', 'B 320'], ['tape', '磁带', 'DV 97'], ['clean', '原色', 'STD'],
  ];
  const under = $('.frame-a');
  const over = $('.frame-b');
  const source = key => `assets/niyagee/shots/film-${key}.webp`;
  const picks = films.map(([key, name, code], index) => {
    const button = node('button');
    button.type = 'button';
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', index === 0);
    button.tabIndex = index === 0 ? 0 : -1;
    button.append(node('span', '', name), node('small', '', code));
    button.addEventListener('pointerenter', () => { new Image().src = source(key); }, { once: true });
    button.addEventListener('click', () => choose(index));
    button.addEventListener('keydown', event => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = (index + step + films.length) % films.length;
      picks[next].focus();
      choose(next);
    });
    $('#films').append(button);
    return button;
  });
  let turn = 0;
  async function choose(index) {
    const [key, name, code] = films[index];
    const mine = ++turn;
    picks.forEach((button, i) => { button.setAttribute('aria-checked', i === index); button.tabIndex = i === index ? 0 : -1; });
    $('#film-code').textContent = code;
    const next = new Image();
    next.src = source(key);
    try { await next.decode(); } catch { return; }
    if (mine !== turn) return;
    // 上一次还没淡完就先落定，再淡入新的一张
    if (over.classList.contains('in')) under.src = over.src;
    over.classList.remove('in');
    over.hidden = false;
    over.src = next.src;
    void over.offsetWidth;
    over.classList.add('in');
    under.alt = `海边小巷的照片，${key === 'clean' ? '没有套用胶片' : `套用了${name}胶片`}`;
  }

  /* Java / Smali ---------------------------------------------------------- */

  const code = $('#code');
  const tabs = [$('#tab-java'), $('#tab-smali')];
  function show(index) {
    code.classList.toggle('smali', index === 1);
    tabs.forEach((tab, i) => { tab.setAttribute('aria-selected', i === index); tab.tabIndex = i === index ? 0 : -1; });
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => show(index));
    tab.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      show(1 - index);
      tabs[1 - index].focus();
    });
  });

  /* 登机牌撕开一角；最后的盒子合上 ---------------------------------------- */

  new IntersectionObserver(([entry], self) => {
    if (!entry.isIntersecting) return;
    self.disconnect();
    setTimeout(() => entry.target.classList.add('torn'), 350);
  }, { threshold: .9 }).observe($('#ticket'));

  if (motion) {
    const end = $('#last-box');
    end.classList.add('apart');
    new IntersectionObserver(([entry], self) => {
      if (!entry.isIntersecting) return;
      self.disconnect();
      end.classList.remove('apart');
    }, { threshold: .45 }).observe(end);
  }
})();
