// 同一高斯余弦曲面的连续截面。固定 y，沿 x 绘制 f(x,y)，斜投影到屏幕。
(() => {
  const canvas = document.querySelector('.wave-surface canvas');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const hero = canvas.closest('.hero-wave');
  const actions = hero.querySelector('.hero-actions');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // 标题本身进入视口时播放一次。移出后回到白字，鼠标可再次触发。
  const title = hero.querySelector('.hm-bottom');
  const sweep = () => {
    if (!reduced.matches) title.classList.add('is-sweeping');
  };
  const resetTitle = () => title.classList.remove('is-sweeping');
  new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio >= .85) sweep();
    else if (!entry.isIntersecting) resetTitle();
  }, {threshold:[0, .85]}).observe(title);
  title.addEventListener('animationend', resetTitle);
  title.addEventListener('animationcancel', resetTitle);
  title.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') sweep();
  });
  const { cos, sin, exp, min, max, round } = Math;
  const clamp = v => max(0, min(1, v));
  let width, height, mobile, visible = false, id = 0, last = 0;
  let time = 0, section = .48, target = 0, pointerTime = -10;
  let points, profile, spread, bend, ripple;
  let pointerX = .5, cursor = .5, pressure = 0;
  let leftEdge, rightEdge, clearance, intro;
  const sectionShape = x => exp(-.5 * x * x) * cos(2 * x);

  function prepare() {
    // 只在尺寸变化时读取布局，按两颗按钮的外侧边缘为截面留白。
    const bounds = canvas.getBoundingClientRect();
    const text = document.createRange();
    text.selectNodeContents(hero.querySelector('.hero-intro'));
    const rect = text.getBoundingClientRect();
    intro = { left:rect.left - bounds.left, right:rect.right - bounds.left, bottom:rect.bottom - bounds.top };
    leftEdge = (actions.firstElementChild.getBoundingClientRect().left - bounds.left) / width;
    rightEdge = (actions.lastElementChild.getBoundingClientRect().right - bounds.left) / width;
    clearance = (actions.getBoundingClientRect().bottom - bounds.top + (mobile ? 13 : 22)) / height;
    points = Math.ceil(width / 5);
    profile = new Float32Array(points + 1);
    spread = new Float32Array(points + 1);
    bend = new Float32Array(points + 1);
    ripple = new Float32Array(points + 1);
  }

  // 散射光的中心位于曲面内部，长轴顺着局部切线，不沿边缘描光。
  function halo(near, phase, enter) {
    const u = near ? .79 + .13 * sin(phase) : .12 + .07 * cos(phase);
    const k = round(u * points);
    const pitch = (profile[k + 1] - profile[k - 1]) * height * points / (2 * width);
    const radius = min(width * .48, height * .78);
    ctx.save();
    ctx.translate(width * u, height * (profile[k] + (mobile ? .045 : .095)));
    ctx.rotate(Math.atan(pitch));
    ctx.scale(radius, radius * .62);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, '#286aff');
    gradient.addColorStop(.44, '#164fda99');
    gradient.addColorStop(1, '#14347900');
    ctx.globalAlpha = enter * (near ? .64 + .06 * cos(phase) : .24);
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  // 在相邻采样点间插值，让标记沿波面连续移动。角度按数学坐标系向上为正。
  function drawAngle(enter) {
    const idle = .74 + .09 * clamp((width - 960) / 320) + .045 * sin(.43 * time);
    const u = idle + (max(.09, min(.91, cursor)) - idle) * pressure;
    const i = Math.floor(u * points), f = u * points - i;
    const x = width * u, y = height * ((1 - f) * profile[i] + f * profile[i + 1]);
    const slope = ((1 - f) * (profile[i - 1] - profile[i + 1])
      + f * (profile[i] - profile[i + 2])) * height * points / (2 * width);
    const angle = Math.atan(slope);
    const length = 64;
    const side = angle > 0 ? -1 : 1;
    const proximity = pressure * clamp(1 - Math.hypot(pointerX * width - x, target * height - y) / 160);
    const labelX = -38 * Math.tanh(2 * slope);
    const labelY = -18;
    // 分别检查说明文字和按钮附近的留白，避免在平板上遮住文案。
    const room = max(leftEdge*width-x-length, x-rightEdge*width-length,
      y + labelY - 16 - clearance*height);
    const textRoom = max(intro.left - x - length, x - intro.right - length, y + labelY - 16 - intro.bottom);
    const opacity = enter * clamp(room / 28) * clamp(textRoom / 24) * (.57 + .34 * pressure);
    if (opacity < .01) return;
    ctx.save();
    ctx.translate(x,y);
    // 以波面本身为角的一边，仅在指针靠近时补出水平基准与短弧。
    ctx.lineWidth = .85;
    if (proximity > .01) {
      ctx.globalAlpha = opacity * proximity * clamp(Math.abs(angle) * 5);
      const fade = ctx.createLinearGradient(0, 0, side * length, 0);
      fade.addColorStop(0, '#acc9f5');
      fade.addColorStop(1, '#acc9f500');
      ctx.strokeStyle = fade;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(side * length, 0);
      ctx.stroke();
      const start = side < 0 ? Math.PI : 0;
      ctx.beginPath();
      ctx.arc(0, 0, 23, start, start - angle, angle > 0);
      ctx.stroke();
    }
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = '#c5dbff';
    ctx.fillStyle = '#101b31';
    ctx.beginPath();
    ctx.arc(0,0,3,0,2*Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c0d3f6';
    ctx.font = 'italic 16px "Times New Roman", serif';
    ctx.textAlign = 'center';
    const degrees = round(angle * 180 / Math.PI);
    ctx.fillText('θ = ' + degrees + '°',labelX,labelY);
    ctx.restore();
  }

  function surface(near) {
    const progress = reduced.matches ? 1 : clamp((time - (near ? .22 : 0)) / (near ? 2 : 1.75));
    const enter = 1 - (1 - progress) ** 3;
    const phase = near ? .69 * time - 1.2 : .39 * time + 2.1;
    const rows = round(min(mobile ? 25 : 67, height / (mobile ? 29 : 16)) * (near ? 1 : .77));
    const step = width / points;
    const slice = near ? section : .51 + .23 * sin(phase) - section * .14;
    let center = near ? 1.095 + .075 * slice : -.17 + .05 * slice + .032 * cos(phase);
    const scale = near ? .56 : .64;
    let base = near ? (mobile ? .85 : .706) + .036 * slice : (mobile ? .865 : .79);
    const amplitude = near ? (mobile ? .22 : .54) : (mobile ? .23 : .4);
    const gain = amplitude * exp(-.5 * slice * slice);
    // 先横移取景，再用小幅纵移补齐间距，避免窄屏曲线穿过按钮。
    const edge = near ? rightEdge : leftEdge;
    const heightAtEdge = () => base - gain * sectionShape((edge - center) / scale);
    const shift = max(0, clearance - heightAtEdge());
    center += near ? min(.1, shift * .74) : -min(.08, shift);
    base += max(0, clearance - heightAtEdge());
    base += (near ? .1 : .055) * (1 - enter);
    // 相邻截面沿投影方向舒展、收束，转折处加密。每条线等宽，无高光描边。
    const depth = mobile ? .51 : 1;
    const fold = near ? .43 + .09 * section + .1 * sin(phase) : .63 + .12 * cos(phase);
    for (let i = 0; i <= points; i++) {
      const u = i / points;
      const distance = (u - cursor) / .125;
      const touch = pressure * exp(-distance * distance);
      const wave = (near ? 8 : -6) * u - phase;
      // 只在两侧抬高轮廓，给中间的文字和按钮留出空间。
      const margin = near ? u - rightEdge : leftEdge - u;
      const free = clamp(margin / .22);
      const lift = .036 * sin(wave) + .048 * touch;
      // 右侧出画前逐渐放缓上升坡度，保持边缘高度与中部留白。
      const shoulder = near && !mobile ? clamp((u - .76) / .24) : 0;
      const sample = u + .12 * shoulder ** 3 * (1 - shoulder);
      profile[i] = base - gain * sectionShape((sample - center) / scale)
        - depth * free * free * (3 - 2 * free) * lift;
      const delta = u - fold;
      spread[i] = depth * (.167 + (near ? 1.53 : 1.24) * delta * delta) * (1 + .22 * touch);
      // 两个不同频率的振动改变线距。限制振幅，避免相邻的线交叉成亮带。
      bend[i] = spread[i] * (.15 * sin(7 * delta + .78 * sin(phase)) + .045 * sin(wave));
      ripple[i] = spread[i] * .042 * cos(1.7 * wave + 2 * touch);
    }
    ctx.save();
    // 像纸面排线一样遮挡背面，交汇处不叠加亮度。
    if (near) {
      ctx.fillStyle = '#080b10';
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let i = 0; i <= points; i++) ctx.lineTo(i * step, height * profile[i]);
      ctx.lineTo(width, height);
      ctx.fill();
    }
    halo(near, phase, enter);
    ctx.strokeStyle = near ? '#638ff8' : '#4f71b4';
    ctx.lineWidth = mobile ? .78 : .84;
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      const twist = sin(Math.PI * t);
      const pulse = sin(2 * Math.PI * t);
      // 入场时线条从两侧依次展开，收笔后保留连续的曲面运动。
      const reveal = clamp((progress - .32 * t) / .68);
      if (!reveal) break;
      const count = round(points * (1 - (1 - reveal) ** 3));
      ctx.globalAlpha = (near ? .84 : .62) * (.86 + .14 * twist) * min(1, reveal * 4);
      ctx.beginPath();
      for (let i = near ? points - count : 0; i <= (near ? points : count); i++) {
        ctx.lineTo(i * step, height * (profile[i] + t * spread[i] + twist * bend[i] + pulse * ripple[i]));
      }
      ctx.stroke();
    }
    ctx.restore();
    if (near && !mobile) drawAngle(clamp((progress - .65) / .35));
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    surface(false);
    surface(true);
  }

  function tick(now) {
    const elapsed = now - last;
    if (elapsed >= 1000 / 32) {
      const dt = min(.08, elapsed / 1000);
      last = now;
      time += dt;
      const auto = .5 + .47 * sin(time * .48 - 1.4);
      // 鼠标静止后柔和地恢复自动扫描，不要求用户操作。
      const influence = clamp((pointerTime + 2.8 - time) / 1.6);
      section += (auto + (target - auto) * influence - section) * (1 - exp(-dt * 3.4));
      cursor += (pointerX - cursor) * (1 - exp(-dt * 7));
      pressure += (influence - pressure) * (1 - exp(-dt * 5));
      draw();
    }
    id = requestAnimationFrame(tick);
  }

  function update() {
    cancelAnimationFrame(id);
    hero.classList.toggle('in-view', visible && !document.hidden);
    if (!visible || document.hidden) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = min(devicePixelRatio, 2, 2600 / width);
    canvas.width = round(width * dpr);
    canvas.height = round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mobile = width <= 760;
    if (mobile || reduced.matches) {
      pressure = 0;
      pointerTime = -10;
    }
    if (reduced.matches) section = .38;
    prepare();
    draw();
    last = performance.now();
    if (!reduced.matches) id = requestAnimationFrame(tick);
  }

  hero.addEventListener('pointermove', event => {
    if (mobile || reduced.matches || event.pointerType !== 'mouse') return;
    const bounds = canvas.getBoundingClientRect();
    target = clamp((event.clientY - bounds.top) / height);
    pointerX = clamp((event.clientX - bounds.left) / width);
    if (time - pointerTime > 2.8) cursor = pointerX;
    pointerTime = time;
  });
  hero.addEventListener('pointerleave', () => { pointerTime = min(pointerTime, time - 1.2); });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(canvas);
  const resize = new ResizeObserver(update);
  resize.observe(canvas);
  resize.observe(hero.querySelector('.hero-content'));
  reduced.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
})();
