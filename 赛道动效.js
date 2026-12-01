// Canvas visual scenes adapted from the supplied code_artifact-2.html.
(() => {
  'use strict';
  function seededRandom(seed) {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453123;
    return x - Math.floor(x);
  }

  function evalCubicBezier(x0, y0, x1, y1, x2, y2, x3, y3, t) {
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    return {
      x: mt2 * mt * x0 + 3 * mt2 * t * x1 + 3 * mt * t2 * x2 + t2 * t * x3,
      y: mt2 * mt * y0 + 3 * mt2 * t * y1 + 3 * mt * t2 * y2 + t2 * t * y3,
    };
  }

  function evalQuadBezier(x0, y0, x1, y1, x2, y2, t) {
    const mt = 1 - t;
    return {
      x: mt * mt * x0 + 2 * mt * t * x1 + t * t * x2,
      y: mt * mt * y0 + 2 * mt * t * y1 + t * t * y2,
    };
  }

  function drawConcentricDashedRings(ctx, cx, cy, radii, dash, strokeStyle, rotation) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation || 0);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 0.9;
    ctx.setLineDash(dash);
    for (let i = 0; i < radii.length; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, radii[i], 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSubtleMathAxes(ctx, cx, cy, w, h, color, tickCount) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(16, cy);
    ctx.lineTo(w - 16, cy);
    ctx.moveTo(cx, 16);
    ctx.lineTo(cx, h - 16);
    ctx.stroke();

    const stepX = (w - 48) / tickCount;
    ctx.beginPath();
    for (let i = 0; i <= tickCount; i++) {
      const tx = 24 + i * stepX;
      ctx.moveTo(tx, cy - 3);
      ctx.lineTo(tx, cy + 3);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawMathAnnotation(ctx, x, y, text, color, align) {
    ctx.save();
    ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }


  // =========================================================================
  // 动效 1：Synapse™ — 多叶利萨如拓扑流形扭结 + 明显动态背景数学公式
  // =========================================================================
  const SYNAPSE_DUST = Array.from({ length: 42 }, (_, i) => ({
    x: seededRandom(i * 11 + 3),
    y: seededRandom(i * 17 + 7),
    r: 0.7 + seededRandom(i * 23 + 13) * 1.15,
    phase: seededRandom(i * 29 + 19) * Math.PI * 2,
    speed: 0.4 + seededRandom(i * 31 + 2) * 0.9,
  }));

  // 背景错落分布的 5 组大小不同数学公式（带独立漂移、缩放与动态闪烁节拍）
  const SYNAPSE_BG_FORMULAS = [
    { x: 0.17, y: 0.23, size: 13.5, text: '∇²φ + k²φ = 0',  phase: 0.4, speed: 1.15, driftX: 22, driftY: 14 },
    { x: 0.81, y: 0.27, size: 10.5, text: '∫ₘ ω = ∫_∂ₘ η',  phase: 1.7, speed: 1.45, driftX: 18, driftY: 16 },
    { x: 0.18, y: 0.78, size: 15.5, text: 'e^(iπ) + 1 = 0', phase: 2.8, speed: 0.95, driftX: 24, driftY: 12 },
    { x: 0.78, y: 0.79, size: 12.0, text: 'det(A − λI) = 0', phase: 4.1, speed: 1.30, driftX: 20, driftY: 15 },
    { x: 0.50, y: 0.14, size: 9.5,  text: 'ℒ(q, q̇) = T − V', phase: 5.2, speed: 1.60, driftX: 26, driftY: 10 },
  ];

  /**
   * 计算 Synapse 多叶拓扑流形曲线在参数 theta 与层级 frac 上的投影坐标
   */
  function getSynapseManifoldPoint(theta, time, frac, cx, cy, rx, ry) {
    // 形态在「双叶蝴蝶结」与「三叶扭结流形」之间平滑呼吸过渡
    const morph = 0.5 + 0.5 * Math.sin(time * 0.48);
    const layerOffset = (frac - 0.5) * 0.48;
    const scale = 0.74 + frac * 0.36;

    // 3D 空间中的扭结轨迹
    const p1 = theta + time * 0.28 + layerOffset * 0.6;
    const p2 = theta * 2 - time * 0.42 + layerOffset * 1.1;
    const p3 = theta * 3 + time * 0.35 - layerOffset * 0.8;

    const x3 = (Math.cos(p1) * (0.78 + 0.24 * Math.cos(p2)) + morph * 0.22 * Math.sin(p3)) * scale;
    const y3 = (Math.sin(p1) * (0.64 + 0.28 * Math.sin(p2)) - (1 - morph) * 0.24 * Math.cos(p2)) * scale;
    const z3 = Math.sin(p2 + time * 0.3) * 0.45 + Math.cos(p3) * 0.25;

    // 轻度透视缩放，营造优雅的 3D 翻折丝带立体感
    const persp = 1 / (1.32 - z3 * 0.34);
    return {
      x: cx + x3 * rx * persp,
      y: cy + y3 * ry * persp,
      z: z3,
    };
  }

  function renderSynapse(ctx, w, h, time, homeCard) {


    const cx = w * 0.5;
    const cy = h * 0.5;
    const minDim = Math.min(w, h);

    // 2. 精致渐隐点阵网格底纹
    ctx.save();
    const gridStep = 24;
    for (let gx = gridStep * 0.5; gx < w; gx += gridStep) {
      for (let gy = gridStep * 0.5; gy < h; gy += gridStep) {
        const dx = (gx - cx) / (w * 0.52);
        const dy = (gy - cy) / (h * 0.52);
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 1.15) continue;
        const alpha = (1 - dist / 1.15) * 0.17;
        ctx.fillStyle = `rgba(92, 178, 255, ${alpha.toFixed(3)})`;
        ctx.fillRect(gx - 0.6, gy - 0.6, 1.2, 1.2);
      }
    }
    ctx.restore();

    // 3. 三层极细同心虚线轨道
    drawConcentricDashedRings(
      ctx,
      cx,
      cy,
      [minDim * 0.21, minDim * 0.34, minDim * 0.46],
      [2, 5],
      'rgba(104, 188, 255, 0.15)',
      time * 0.045
    );

    // 4. 柔和呼吸的漂浮微粒
    for (let i = 0; i < SYNAPSE_DUST.length; i++) {
      const d = SYNAPSE_DUST[i];
      const px = d.x * w + Math.sin(time * d.speed * 0.55 + d.phase) * 9;
      const py = d.y * h + Math.cos(time * d.speed * 0.45 + d.phase) * 7;
      const alpha = 0.14 + 0.26 * (0.5 + 0.5 * Math.sin(time * d.speed * 1.4 + d.phase));
      ctx.beginPath();
      ctx.arc(px, py, d.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(148, 214, 255, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    // 4.5 背景大小不一的 5 组强动态数学公式（明显漂移 + 缩放呼吸 + 高亮脉冲与扫描标框）
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < SYNAPSE_BG_FORMULAS.length; i++) {
      const f = SYNAPSE_BG_FORMULAS[i];
      const fx = f.x * w + Math.sin(time * f.speed * 0.65 + f.phase) * f.driftX;
      const fy = f.y * h + Math.cos(time * f.speed * 0.52 + f.phase * 1.3) * f.driftY;
      const wave = 0.5 + 0.5 * Math.sin(time * f.speed * 1.55 + f.phase);
      // 脉冲高亮与明显缩放呼吸
      const pulse = Math.pow(wave, 1.8);
      const scale = 0.88 + 0.24 * wave;
      const alpha = 0.16 + 0.48 * pulse;

      ctx.save();
      ctx.translate(fx, fy);
      ctx.scale(scale, scale);

      // 高亮峰值时浮现极细定位括号，增强动态数学仪式感
      if (pulse > 0.55) {
        const bracketAlpha = (pulse - 0.55) * 0.72;
        const halfW = f.text.length * f.size * 0.34;
        const halfH = f.size * 0.75;
        ctx.strokeStyle = `rgba(128, 214, 255, ${bracketAlpha.toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-halfW + 4, -halfH);
        ctx.lineTo(-halfW, -halfH);
        ctx.lineTo(-halfW, halfH);
        ctx.lineTo(-halfW + 4, halfH);
        ctx.moveTo(halfW - 4, -halfH);
        ctx.lineTo(halfW, -halfH);
        ctx.lineTo(halfW, halfH);
        ctx.lineTo(halfW - 4, halfH);
        ctx.stroke();
      }

      ctx.font = `500 ${f.size}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.fillStyle = `rgba(164, 224, 255, ${alpha.toFixed(3)})`;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
    ctx.restore();

    // 5. 多层 3D 翻折利萨如拓扑流形丝带 + 跨层相位耦合连线
    const rx = homeCard ? w * 0.34 : Math.min(w * 0.25, h * 0.3);
    const ry = h * (homeCard ? 0.36 : 0.42);
    const layers = 8;
    const samples = 160;
    const layerPts = [];

    ctx.save();
    for (let l = 0; l < layers; l++) {
      const frac = l / (layers - 1);
      const pts = [];
      ctx.beginPath();
      for (let s = 0; s <= samples; s++) {
        const theta = (s / samples) * Math.PI * 2;
        const pt = getSynapseManifoldPoint(theta, time, frac, cx, cy, rx, ry);
        pts.push(pt);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.closePath();
      layerPts.push(pts);

      const grad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
      const alpha = 0.22 + (1 - Math.abs(frac - 0.5) * 1.35) * 0.58;
      grad.addColorStop(0.0, `rgba(202, 240, 255, ${(alpha * 0.95).toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(56, 174, 255, ${alpha.toFixed(3)})`);
      grad.addColorStop(1.0, `rgba(42, 102, 248, ${(alpha * 0.85).toFixed(3)})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = l === 3 || l === 4 ? 1.45 : 0.9;
      ctx.stroke();
    }

    // 5.5 跨层拓扑相位耦合经线（在首尾层之间连结形成规整丝带网格质感）
    const chordCount = 24;
    ctx.lineWidth = 0.65;
    for (let c = 0; c < chordCount; c++) {
      const idx = Math.floor(((c / chordCount) * samples + time * 12) % samples);
      const pStart = layerPts[0][idx];
      const pEnd = layerPts[layers - 1][idx];
      const depthAlpha = 0.08 + 0.16 * (0.5 + 0.5 * pStart.z);
      ctx.strokeStyle = `rgba(130, 212, 255, ${depthAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(pStart.x, pStart.y);
      ctx.lineTo(pEnd.x, pEnd.y);
      ctx.stroke();
    }
    ctx.restore();

    // 6. 沿流形主轨道穿梭的高亮信号节点与数学标注
    const nodeSpecs = [
      { theta: time * 1.15, frac: 0.45, label: 'Φ(t)' },
      { theta: time * 1.15 + Math.PI * 0.67, frac: 0.62, label: '∇ψ' },
      { theta: time * 1.15 + Math.PI * 1.34, frac: 0.28, label: 'λₙ' },
    ];
    for (let n = 0; n < nodeSpecs.length; n++) {
      const sp = nodeSpecs[n];
      const pt = getSynapseManifoldPoint(sp.theta, time, sp.frac, cx, cy, rx, ry);

      const glow = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 11);
      glow.addColorStop(0, 'rgba(220, 246, 255, 0.96)');
      glow.addColorStop(0.45, 'rgba(66, 184, 255, 0.48)');
      glow.addColorStop(1, 'rgba(66, 184, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      drawMathAnnotation(ctx, pt.x + 7, pt.y - 5, sp.label, 'rgba(186, 232, 255, 0.86)', 'left');
    }

    // 右上角主方程标注
    drawMathAnnotation(ctx, w - 16, 20, '∂ψ/∂t = -iĤψ', 'rgba(136, 210, 255, 0.68)', 'right');
  }

  // =========================================================================
  // 动效 2：NeuroDiffusion™ — 多形态演化 5 组主层流束 + 反向交织副束 + 脉冲信号 + 22 组动态数值
  // =========================================================================
  const NEURO_BUNDLE_COUNT = 5;
  const NEURO_STRANDS_PER_BUNDLE = 13;

  const NEURO_READOUTS = Array.from({ length: 22 }, (_, i) => ({
    bundleIdx: i % NEURO_BUNDLE_COUNT,
    strandIdx: Math.floor(seededRandom(i * 19 + 3) * NEURO_STRANDS_PER_BUNDLE),
    tOffset: seededRandom(i * 31 + 11),
    speed: 0.055 + seededRandom(i * 43 + 7) * 0.06,
    baseVal: 40 + seededRandom(i * 53 + 17) * 560,
  }));

  const NEURO_PULSES = Array.from({ length: 18 }, (_, i) => ({
    bundleIdx: i % NEURO_BUNDLE_COUNT,
    strandIdx: Math.floor(seededRandom(i * 29 + 5) * NEURO_STRANDS_PER_BUNDLE),
    tOffset: seededRandom(i * 41 + 13),
    speed: 0.16 + seededRandom(i * 59 + 19) * 0.18,
  }));

  function renderNeuroDiffusion(ctx, w, h, time) {


    // 中心节点随双频谐波轻柔漫游
    const cx = w * 0.47 + Math.sin(time * 0.42) * w * 0.04 + Math.cos(time * 0.23) * w * 0.02;
    const cy = h * 0.51 + Math.cos(time * 0.48) * h * 0.035;
    const minDim = Math.min(w, h);
    const span = Math.max(w * 0.58, minDim * 0.86);

    // 1. 三层同心虚线圆 + 十字极坐标微标尺
    drawConcentricDashedRings(
      ctx,
      cx,
      cy,
      [minDim * 0.17, minDim * 0.31, minDim * 0.46],
      [2.5, 4.5],
      'rgba(148, 206, 255, 0.23)',
      time * 0.045
    );

    // 形态演化因子：在「相空间旋涡」「双极蝶形扩张」「大跨度 S 形层流」间平滑流转
    const regimeMorph = 0.5 + 0.5 * Math.sin(time * 0.38);
    const butterflyMorph = 0.5 + 0.5 * Math.cos(time * 0.29 + 1.1);

    // 2. 5 组非对称主层流曲线束 + 反向细密回流副丝带（加色辉光）
    const storedCurves = Array.from({ length: NEURO_BUNDLE_COUNT }, () => []);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let b = 0; b < NEURO_BUNDLE_COUNT; b++) {
      const baseSector = (b * Math.PI * 2) / NEURO_BUNDLE_COUNT;
      const baseExit =
        baseSector +
        time * 0.12 +
        Math.sin(time * 0.52 + b * 1.35) * (0.42 + 0.28 * regimeMorph);

      // 弯曲旋涡与 S 形反弯动态交替
      const dirSign = b % 2 === 0 ? 1 : -1;
      const swirl = dirSign * (0.55 + 0.58 * regimeMorph + 0.24 * Math.sin(time * 0.64 + b * 1.7));
      const sCurveFlip = (0.35 - 0.95 * butterflyMorph) * dirSign;

      for (let s = 0; s < NEURO_STRANDS_PER_BUNDLE; s++) {
        const frac = s / (NEURO_STRANDS_PER_BUNDLE - 1); // 0 ~ 1
        const centered = frac - 0.5;

        // 每组线束长度与张开角独立呼吸，形成错落有致的有机轮廓
        const reachBreath = 0.78 + 0.26 * Math.sin(time * 0.58 + b * 1.9 + frac * 1.4);
        const dist = span * (0.54 + 0.48 * frac) * reachBreath;

        const exitAngle = baseExit + centered * (0.06 + 0.14 * butterflyMorph);
        const midAngle = baseExit + swirl * 0.58 + centered * (0.42 + 0.28 * regimeMorph);
        const endAngle = baseExit + swirl + sCurveFlip * 0.45 + centered * (0.86 + 0.22 * Math.sin(time * 0.5 + b));

        const x0 = cx;
        const y0 = cy;
        const x1 = cx + Math.cos(exitAngle) * dist * (0.30 + 0.14 * butterflyMorph);
        const y1 = cy + Math.sin(exitAngle) * dist * (0.30 + 0.14 * butterflyMorph);
        const x2 = cx + Math.cos(midAngle) * dist * 0.72;
        const y2 = cy + Math.sin(midAngle) * dist * 0.72;
        const x3 = cx + Math.cos(endAngle) * dist;
        const y3 = cy + Math.sin(endAngle) * dist;

        storedCurves[b].push({ x0, y0, x1, y1, x2, y2, x3, y3 });

        const alpha = 0.18 + (1 - Math.abs(centered) * 1.15) * 0.27;
        const grad = ctx.createLinearGradient(x0, y0, x3, y3);
        grad.addColorStop(0.0, `rgba(186, 244, 255, ${(alpha * 1.4).toFixed(3)})`);
        grad.addColorStop(0.32, `rgba(48, 174, 255, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.72, `rgba(44, 102, 255, ${(alpha * 0.85).toFixed(3)})`);
        grad.addColorStop(1.0, `rgba(98, 92, 250, ${(alpha * 0.32).toFixed(3)})`);

        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(x1, y1, x2, y2, x3, y3);
        ctx.strokeStyle = grad;
        ctx.lineWidth = s === 6 ? 1.25 : 0.9;
        ctx.stroke();
      }

      // 2.5 反向交织的细密回流副丝带（丰富空间层次，勾勒闭合相空间回环感）
      for (let sub = 0; sub < 4; sub++) {
        const subFrac = sub / 3;
        const subCentered = subFrac - 0.5;
        const loopAngle = baseExit - dirSign * (0.85 + subCentered * 0.55) + Math.sin(time * 0.4 + b) * 0.3;
        const loopDist = span * (0.34 + 0.22 * subFrac) * (0.85 + 0.2 * butterflyMorph);

        const lx1 = cx + Math.cos(baseExit + subCentered * 0.2) * loopDist * 0.55;
        const ly1 = cy + Math.sin(baseExit + subCentered * 0.2) * loopDist * 0.55;
        const lx2 = cx + Math.cos(loopAngle) * loopDist * 1.15;
        const ly2 = cy + Math.sin(loopAngle) * loopDist * 1.15;
        const lx3 = cx + Math.cos(loopAngle - dirSign * 0.55) * loopDist * 0.68;
        const ly3 = cy + Math.sin(loopAngle - dirSign * 0.55) * loopDist * 0.68;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.bezierCurveTo(lx1, ly1, lx2, ly2, lx3, ly3);
        ctx.strokeStyle = `rgba(92, 206, 255, ${(0.11 + 0.08 * (1 - subFrac)).toFixed(3)})`;
        ctx.lineWidth = 0.75;
        ctx.stroke();
      }
    }

    // 2.8 沿主层流束高速穿梭的发光信号脉冲粒
    for (let p = 0; p < NEURO_PULSES.length; p++) {
      const pulse = NEURO_PULSES[p];
      const curve = storedCurves[pulse.bundleIdx][pulse.strandIdx];
      if (!curve) continue;
      const t = (pulse.tOffset + time * pulse.speed) % 1;
      const pt = evalCubicBezier(curve.x0, curve.y0, curve.x1, curve.y1, curve.x2, curve.y2, curve.x3, curve.y3, t);
      const fade = Math.sin(t * Math.PI);
      if (fade <= 0.05) continue;

      const glow = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 6);
      glow.addColorStop(0, `rgba(220, 250, 255, ${(0.85 * fade).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(64, 182, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. 中心炽亮青白核心节点 + 动态脉冲光环
    const corePulse = 1 + 0.14 * Math.sin(time * 2.4);
    const coreGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 26 * corePulse);
    coreGlow.addColorStop(0, 'rgba(235, 252, 255, 0.98)');
    coreGlow.addColorStop(0.28, 'rgba(84, 210, 255, 0.72)');
    coreGlow.addColorStop(0.65, 'rgba(34, 118, 255, 0.24)');
    coreGlow.addColorStop(1, 'rgba(34, 118, 255, 0)');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, 26 * corePulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // 4. 沿曲线平滑滑动的 22 组等宽浮点数值标签
    ctx.save();
    ctx.font = '500 9.5px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < NEURO_READOUTS.length; i++) {
      const item = NEURO_READOUTS[i];
      const curve = storedCurves[item.bundleIdx][item.strandIdx];
      if (!curve) continue;

      const t = 0.16 + ((item.tOffset + time * item.speed) % 0.72);
      const pt = evalCubicBezier(curve.x0, curve.y0, curve.x1, curve.y1, curve.x2, curve.y2, curve.x3, curve.y3, t);
      if (pt.x < 10 || pt.x > w - 42 || pt.y < 14 || pt.y > h - 12) continue;

      const fade = Math.sin(((t - 0.16) / 0.72) * Math.PI);
      const alpha = 0.34 + 0.6 * fade;
      const val = (item.baseVal + Math.sin(time * 1.8 + i) * 28 + t * 110).toFixed(1);

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(218, 244, 255, ${alpha.toFixed(3)})`;
      ctx.fill();

      ctx.fillStyle = `rgba(196, 228, 255, ${(alpha * 0.92).toFixed(3)})`;
      ctx.fillText(val, pt.x + 4.5, pt.y);
    }
    ctx.restore();
  }

  // =========================================================================
  // 动效 3：Cortex™ — 双股交错科技蓝粒子流河 + 精细大小层次 + 数学特征元素
  // =========================================================================
  const CORTEX_PALETTE = [
    [156, 232, 255], // 冰晶浅蓝
    [62,  196, 255], // 霓虹天蓝
    [34,  136, 255], // 电光湛蓝
    [68,  104, 252], // 深邃钴蓝
    [214, 244, 255], // 极光高光白蓝
  ];

  const CORTEX_PARTICLES = Array.from({ length: 1850 }, (_, i) => {
    const r1 = seededRandom(i * 13 + 1);
    const r2 = seededRandom(i * 29 + 7);
    const r3 = seededRandom(i * 47 + 19);
    const r4 = seededRandom(i * 61 + 31);
    const r5 = seededRandom(i * 83 + 41);

    // 82% 粒子紧束在双股交错主线内，18% 散落为外围星云
    const isNebula = r4 > 0.82;
    const gSpread = (seededRandom(i * 97 + 5) + seededRandom(i * 101 + 11) + seededRandom(i * 107 + 17) - 1.5) * 0.52;
    const stream = i % 2; // 0: 冰晶天蓝主线，1: 电光钴蓝主线

    // 精细化三档粒子尺寸：微粒(78%) / 中粒子(20.5%) / 发光大节点(1.5%)
    let tier = 0;
    let radius = 0.72 + r5 * 0.55;
    if (r5 > 0.985) {
      tier = 2; // 约 1.5% 克制点缀的发光节点
      radius = 2.0 + (r5 - 0.985) * 42;
    } else if (r5 > 0.78) {
      tier = 1; // 中等粒子
      radius = 1.25 + (r5 - 0.78) * 2.1;
    }

    // 两条主线在蓝色系内略作色相区分，交错层次更清晰
    const colorIdx = stream === 0
      ? (r2 < 0.55 ? 0 : r2 < 0.85 ? 1 : 4)
      : (r2 < 0.5 ? 2 : r2 < 0.85 ? 3 : 1);

    return {
      u: r1,
      speed: (isNebula ? 0.018 : 0.042) + r2 * 0.036,
      stream,
      offset: isNebula ? (r3 - 0.5) * 1.45 : gSpread * 0.16,
      phase: r3 * Math.PI * 2,
      colorIdx,
      tier,
      radius,
      isNebula,
    };
  });

  function getCortexRiverY(u, time, h, stream) {
    // 两条独立且大跨度交错缠绕的主线河道
    if (stream === 0) {
      const yNorm =
        0.50 +
        0.25 * Math.sin(u * Math.PI * 2.15 - time * 0.44) +
        0.07 * Math.cos(u * Math.PI * 3.3 + time * 0.36);
      return yNorm * h;
    }
    const yNorm =
      0.50 -
      0.24 * Math.sin(u * Math.PI * 2.15 - time * 0.44 + 0.58) -
      0.08 * Math.sin(u * Math.PI * 1.65 + time * 0.38);
    return yNorm * h;
  }

  function renderCortex(ctx, w, h, time) {


    // 1. 极淡数学网格标尺
    drawSubtleMathAxes(ctx, w * 0.5, h * 0.5, w, h, 'rgba(64, 148, 255, 0.11)', 10);

    // 2. 两条交错主线的虚线拟合轨迹中心线
    ctx.save();
    ctx.lineWidth = 0.85;
    ctx.setLineDash([3, 5]);
    const steps = 68;
    for (let s = 0; s < 2; s++) {
      ctx.strokeStyle = s === 0 ? 'rgba(136, 218, 255, 0.26)' : 'rgba(72, 138, 255, 0.26)';
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * w;
        const y = getCortexRiverY(u, time, h, s);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    // 3. 绘制 1,850 颗蓝色系多尺度粒子
    for (let i = 0; i < CORTEX_PARTICLES.length; i++) {
      const p = CORTEX_PARTICLES[i];
      const u = (p.u + time * p.speed) % 1;
      const x = u * w;
      const centerY = getCortexRiverY(u, time, h, p.stream);
      const waveJitter = Math.sin(time * 1.3 + p.phase + u * 8) * h * 0.016;
      const y = centerY + p.offset * h * 0.52 + waveJitter;
      if (y < -6 || y > h + 6) continue;

      const col = CORTEX_PALETTE[p.colorIdx];
      const pulse = 0.65 + 0.35 * Math.sin(time * 2.2 + p.phase);
      const alpha = p.isNebula ? 0.24 + 0.28 * pulse : 0.48 + 0.46 * pulse;

      if (p.tier === 2) {
        // 发光大节点：柔和光晕 + 清晰内核
        const glowR = p.radius * 2.7;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, glowR);
        glow.addColorStop(0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${(alpha * 0.72).toFixed(3)})`);
        glow.addColorStop(1, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(x, y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    // 4. 沿双主线分布的十字采样特征点与数学标注
    const markers = [
      { u: 0.24, stream: 0, label: '∫f(x)dx' },
      { u: 0.54, stream: 1, label: '∇·E' },
      { u: 0.78, stream: 0, label: 'σ(t)' },
    ];
    ctx.save();
    ctx.strokeStyle = 'rgba(176, 232, 255, 0.72)';
    ctx.lineWidth = 0.9;
    for (let m = 0; m < markers.length; m++) {
      const mk = markers[m];
      const mx = mk.u * w;
      const my = getCortexRiverY(mk.u, time, h, mk.stream);
      ctx.beginPath();
      ctx.moveTo(mx - 5, my);
      ctx.lineTo(mx + 5, my);
      ctx.moveTo(mx, my - 5);
      ctx.lineTo(mx, my + 5);
      ctx.stroke();
      drawMathAnnotation(ctx, mx + 7, my - 7, mk.label, 'rgba(176, 230, 255, 0.76)', 'left');
    }
    ctx.restore();

    drawMathAnnotation(ctx, w - 16, 20, 'Ψ(x,t) = Σ cₙ·e^(iωₙt)', 'rgba(130, 204, 255, 0.62)', 'right');
  }

  // =========================================================================
  // 动效 4：Portal™ — 规整对称科技蓝透镜力场弧线 + 三层同心虚线圆 + 16 组遥测节点读数
  // =========================================================================
  const PORTAL_TELEMETRY = Array.from({ length: 16 }, (_, i) => ({
    group: i % 2, // 0: 水平透镜弧线，1: 垂直透镜弧线
    arcIdx: Math.floor(i / 2) % 7,
    tOffset: seededRandom(i * 23 + 9),
    speed: 0.045 + seededRandom(i * 37 + 15) * 0.045,
    baseVal: 80 + seededRandom(i * 59 + 27) * 780,
  }));

  function renderPortal(ctx, w, h, time) {


    const cx = w * 0.5;
    const cy = h * 0.5;
    const minDim = Math.min(w, h);
    const breathe = 1 + 0.06 * Math.sin(time * 0.85);

    // 1. 三层同心虚线圆（科技蓝标尺）
    drawConcentricDashedRings(
      ctx,
      cx,
      cy,
      [minDim * 0.17, minDim * 0.31, minDim * 0.45],
      [2.5, 4.5],
      'rgba(150, 212, 255, 0.22)',
      -time * 0.035
    );

    // 2. 纵横对称科技蓝透镜力场弧线
    const arcCount = 7;
    const hSpan = w * 0.44 * breathe;
    const vSpan = h * 0.45 * breathe;
    const hCurves = [];
    const vCurves = [];

    ctx.save();
    // 水平力场透镜弧组（左极点 -> 右极点）
    for (let i = 0; i < arcCount; i++) {
      const norm = (i / (arcCount - 1)) * 2 - 1;
      const bend = norm * h * 0.46 * (0.88 + 0.14 * Math.sin(time * 0.72 + norm * 1.2));
      const x0 = cx - hSpan;
      const y0 = cy;
      const x1 = cx + Math.sin(time * 0.5 + i) * w * 0.025;
      const y1 = cy + bend;
      const x2 = cx + hSpan;
      const y2 = cy;

      hCurves.push({ x0, y0, x1, y1, x2, y2 });

      const alpha = 0.22 + (1 - Math.abs(norm) * 0.55) * 0.36;
      const grad = ctx.createLinearGradient(x0, cy, x2, cy);
      grad.addColorStop(0.0, `rgba(42, 148, 255, ${(alpha * 0.45).toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(102, 214, 255, ${alpha.toFixed(3)})`);
      grad.addColorStop(1.0, `rgba(42, 148, 255, ${(alpha * 0.45).toFixed(3)})`);

      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x1, y1, x2, y2);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.0;
      ctx.stroke();
    }

    // 垂直力场透镜弧组（上极点 -> 下极点）
    for (let i = 0; i < arcCount; i++) {
      const norm = (i / (arcCount - 1)) * 2 - 1;
      const bend = norm * w * 0.42 * (0.88 + 0.14 * Math.cos(time * 0.68 + norm * 1.1));
      const x0 = cx;
      const y0 = cy - vSpan;
      const x1 = cx + bend;
      const y1 = cy + Math.cos(time * 0.52 + i) * h * 0.025;
      const x2 = cx;
      const y2 = cy + vSpan;

      vCurves.push({ x0, y0, x1, y1, x2, y2 });

      const alpha = 0.20 + (1 - Math.abs(norm) * 0.55) * 0.32;
      const grad = ctx.createLinearGradient(cx, y0, cx, y2);
      grad.addColorStop(0.0, `rgba(38, 118, 248, ${(alpha * 0.42).toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(88, 194, 255, ${alpha.toFixed(3)})`);
      grad.addColorStop(1.0, `rgba(38, 118, 248, ${(alpha * 0.42).toFixed(3)})`);

      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x1, y1, x2, y2);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 0.95;
      ctx.stroke();
    }
    ctx.restore();

    // 3. 16 组沿弧线平滑游走的冰蓝遥测圆点与动态数值读数
    ctx.save();
    ctx.font = '500 9.5px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < PORTAL_TELEMETRY.length; i++) {
      const item = PORTAL_TELEMETRY[i];
      const curve = item.group === 0 ? hCurves[item.arcIdx] : vCurves[item.arcIdx];
      if (!curve) continue;

      const t = 0.12 + ((item.tOffset + time * item.speed) % 0.76);
      const pt = evalQuadBezier(curve.x0, curve.y0, curve.x1, curve.y1, curve.x2, curve.y2, t);
      if (pt.x < 12 || pt.x > w - 42 || pt.y < 14 || pt.y > h - 12) continue;

      const fade = Math.sin(((t - 0.12) / 0.76) * Math.PI);
      const alpha = 0.38 + 0.58 * fade;
      const val = (item.baseVal + Math.sin(time * 1.4 + i) * 35 + t * 90).toFixed(1);

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 1.9, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(224, 245, 255, ${alpha.toFixed(3)})`;
      ctx.fill();

      ctx.fillStyle = `rgba(198, 232, 255, ${(alpha * 0.9).toFixed(3)})`;
      ctx.fillText(val, pt.x + 4.5, pt.y);
    }
    ctx.restore();

    // 4. 极坐标数学标尺标注
    const rOuter = minDim * 0.45;
    drawMathAnnotation(ctx, cx + rOuter + 7, cy, '0', 'rgba(130, 204, 255, 0.58)', 'left');
    drawMathAnnotation(ctx, cx, cy - rOuter - 8, 'π/2', 'rgba(130, 204, 255, 0.58)', 'center');
    drawMathAnnotation(ctx, cx - rOuter - 7, cy, 'π', 'rgba(130, 204, 255, 0.58)', 'right');
    drawMathAnnotation(ctx, w - 16, 20, 'r(θ) = a·cos(θ)', 'rgba(122, 198, 255, 0.58)', 'right');
  }

  // =========================================================================

  // The reference has four scenes. The fifth track uses a spectrum on the same visual system.
  const spectrumPoints=Array.from({length:128}, (_,i)=>({
    wave:seededRandom(i*21+2),phase:seededRandom(i*61+7)*Math.PI*2,
    jitter:seededRandom(i*41+7)-0.5, strength:seededRandom(i*95+3)
  }));
  function renderSpectrum(ctx,w,h,time){
    const x=w*0.5,y=h*0.52,r=Math.min(w,h)*0.43;
    drawSubtleMathAxes(ctx,x,y,w,h,'rgba(92,159,255,.22)',12);
    drawConcentricDashedRings(ctx,x,y,[r*.36,r*.7,r],[2,5],'rgba(128,191,255,.28)',time*.09);
    for(const point of spectrumPoints){
      const angle=point.phase+time*(.10+point.wave*.26);
      const radius=r*(.28+point.wave*.7);
      const px=x+Math.cos(angle)*radius*1.4;
      const py=y+Math.sin(angle)*radius*.62+point.jitter*r*.3;
      ctx.strokeStyle='rgba(55,137,255,'+(.05+point.strength*.24)+')';
      ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px,y);ctx.stroke();
      ctx.fillStyle=point.strength>.78?'#e6f4ff':'#70b8ff';
      ctx.beginPath();ctx.arc(px,py,.6+point.strength*1.5,0,Math.PI*2);ctx.fill();
    }
    drawMathAnnotation(ctx,w-12,14,'F(λ) / F₀','rgba(161,205,255,.68)','right');
  }
  const scenes=[renderSynapse,renderNeuroDiffusion,renderCortex,renderPortal,renderSpectrum];
  window.renderEventTrack=function (track,ctx,width,height,time,homeCard) {
    const scene=scenes[track];
    if(!scene||!width||!height)return;
    ctx.save();
    const isApplyCard=!homeCard && height<=160;
    const baseApplyScale=Math.min(0.68, width/340, height/205);
    const scale=isApplyCard
      ? (track===2 ? baseApplyScale*0.76 : baseApplyScale)
      : Math.min(1,width/180,height/90);
    if(!homeCard && !isApplyCard) ctx.translate(0,-height*(track===1?.12:.055));
    if(isApplyCard) ctx.globalAlpha=0.84;
    ctx.scale(scale,scale);
    scene(ctx,width/scale,height/scale,time,homeCard);
    ctx.restore();
  };
})();
