// 我的队伍：沿双纽线展开的平行曲线，前后两段在交点处穿过。
(() => {
  const canvas = document.querySelector('.manage-hero-motion');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const { PI, sin, cos } = Math;
  const steps = 160;
  const points = Array.from({ length:2 * steps + 1 }, (_, i) => {
    const a = PI * i / steps;
    return { a, x:-146 * cos(a), baseY:62 * sin(2 * a), z:sin(a),
      dx:146 * sin(a), dy:124 * cos(2 * a), y:0, u:0, v:0 };
  });
  let visible = false, frame = 0, last = 0, time = 0;

  function draw() {
    const cssWidth = canvas.clientWidth;
    if (!cssWidth) return;
    const width = canvas.width;
    const height = canvas.height;
    const scale = width / 400;
    const phase = time * .46;
    const count = cssWidth < 240 ? 14 : 26;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.translate(width / 2, height / 2);
    ctx.scale(scale, scale);
    ctx.rotate(-.155 + .04 * sin(phase * .6));

    // 沿曲线法向展开截面，改变扭转角，让线束疏密连续变化。
    const tilt = 9 * cos(phase * .72);
    for (const p of points) {
      const slope = p.dy + tilt * cos(p.a);
      const span = (10 + 17 * cos(2 * p.a - phase)) / Math.hypot(p.dx, slope);
      p.y = p.baseY + tilt * p.z;
      p.u = -slope * span;
      p.v = p.dx * span;
    }

    function trace(start, offset, direction = 1) {
      for (let i = 0; i <= steps; i++) {
        const p = points[start + i * direction];
        ctx.lineTo(p.x + offset * p.u, p.y + offset * p.v);
      }
    }

    // 先绘背面，再用半透明底压暗交叠部分，保持交点清楚。
    for (const start of [steps, 0]) {
      const front = start === 0;
      ctx.beginPath();
      trace(start, -1);
      trace(start + steps, 1, -1);
      ctx.closePath();
      ctx.globalAlpha = front ? .84 : .45;
      ctx.fillStyle = front ? '#132e5c' : '#18366a';
      ctx.fill('evenodd');

      const ink = ctx.createLinearGradient(-174, 0, 174, 0);
      ink.addColorStop(0, '#5184df');
      ink.addColorStop(.22, '#b9d8ff');
      ink.addColorStop(.52, front ? '#80b3ff' : '#4c78ce');
      ink.addColorStop(.79, '#c1ddff');
      ink.addColorStop(1, '#6595ed');
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(.78, 220 / cssWidth);
      for (let j = 0; j <= count; j++) {
        const s = 2 * j / count - 1;
        ctx.beginPath();
        trace(start, s);
        ctx.globalAlpha = (front ? .73 : .51) * (.78 + .22 * cos(3 * s + phase));
        ctx.stroke();
      }
    }
  }

  function tick(now) {
    if (!last || now - last >= 1000 / 32) {
      if (last) time += Math.min(.08, (now - last) / 1000);
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!visible || document.hidden) return;
    if (reduced.matches) draw();
    else frame = requestAnimationFrame(tick);
  }

  new ResizeObserver(() => {
    const width = canvas.clientWidth;
    if (!width) return;
    canvas.width = Math.round(width * Math.min(devicePixelRatio, 2));
    canvas.height = Math.round(canvas.width * .6);
    draw();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
})();
