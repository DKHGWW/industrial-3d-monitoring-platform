/* ============================================================
   工业网络三维智能综合监控平台 — 前端演示逻辑
   纯原生 JS，无外部依赖，所有数据为模拟数据
   ============================================================ */
(function () {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const pad = n => String(n).padStart(2, '0');
  const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
  const fmt = (n, d = 1) => Number(n).toFixed(d);

  const C = { cyan: '#16d6e8', blue: '#3b82f6', green: '#22d39a', amber: '#f5a524', red: '#ff5b6e', purple: '#a06bff', text: '#dce7f7', text2: '#8fa3c0', text3: '#5e7292', line: 'rgba(120,160,220,.14)' };

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ============================================================
     数据模型
     ============================================================ */
  const statusColor = { ok: C.green, warn: C.amber, err: C.red };
  const statusText = { ok: '正常', warn: '注意', err: '告警' };

  // 设备 / 产线场景对象（三维场景共用）
  const devices = [
    { id: 'CNC-01', name: '数控机床 A-01', line: '产线一', gx: 0, gy: 0, h: 1.6, status: 'ok', temp: 52, load: 68, power: 24.5, vib: 1.2 },
    { id: 'CNC-02', name: '数控机床 A-02', line: '产线一', gx: 1, gy: 0, h: 1.5, status: 'ok', temp: 48, load: 55, power: 21.0, vib: 1.0 },
    { id: 'ROB-01', name: '机械臂 R-01', line: '产线一', gx: 2, gy: 0, h: 2.1, status: 'warn', temp: 71, load: 88, power: 33.2, vib: 3.4 },
    { id: 'CNC-03', name: '数控机床 B-01', line: '产线二', gx: 0, gy: 1, h: 1.6, status: 'ok', temp: 50, load: 62, power: 23.1, vib: 1.3 },
    { id: 'PRS-01', name: '液压压机 P-01', line: '产线二', gx: 1, gy: 1, h: 2.4, status: 'err', temp: 89, load: 96, power: 48.7, vib: 5.8 },
    { id: 'ROB-02', name: '机械臂 R-02', line: '产线二', gx: 2, gy: 1, h: 2.0, status: 'ok', temp: 55, load: 70, power: 30.4, vib: 1.6 },
    { id: 'CNV-01', name: '输送带 C-01', line: '产线三', gx: 0, gy: 2, h: 0.7, status: 'ok', temp: 38, load: 45, power: 12.3, vib: 0.8 },
    { id: 'INP-01', name: '检测台 I-01', line: '产线三', gx: 1, gy: 2, h: 1.1, status: 'ok', temp: 42, load: 52, power: 15.6, vib: 0.6 },
    { id: 'PACK-01', name: '包装机 K-01', line: '产线三', gx: 2, gy: 2, h: 1.4, status: 'warn', temp: 66, load: 79, power: 26.8, vib: 2.7 }
  ];

  const alarms = [
    { id: 'ALM-2401', lv: 'err', title: '液压压机 P-01 温度超限 (89℃)', src: 'PRS-01', time: '14:32:08', state: '未确认', cause: '冷却系统流量不足，建议检查冷却水阀门与泵运行状态。' },
    { id: 'ALM-2400', lv: 'warn', title: '机械臂 R-01 振动异常偏大', src: 'ROB-01', time: '14:28:41', state: '未确认', cause: '关节轴承磨损趋势上升，建议安排预测性维护检修。' },
    { id: 'ALM-2399', lv: 'warn', title: '包装机 K-01 负载持续偏高', src: 'PACK-01', time: '14:21:15', state: '未确认', cause: '上游来料节奏加快，建议协同调度降低产线三节拍。' },
    { id: 'ALM-2398', lv: 'info', title: '边缘节点 EDGE-03 心跳延迟抖动', src: 'EDGE-03', time: '14:15:02', state: '已确认', cause: '网络短时拥塞，已自动切换备用链路，业务未受影响。' },
    { id: 'ALM-2397', lv: 'info', title: '任务 T-1042 卸载至云端完成', src: 'SCHED', time: '14:09:37', state: '已确认', cause: '计算密集型任务按最低能耗策略卸载，执行成功。' }
  ];

  const edgeNodes = [
    { id: 'EDGE-01', ip: '192.168.10.11', health: 98, load: 62, role: '主节点', status: 'ok' },
    { id: 'EDGE-02', ip: '192.168.10.12', health: 95, load: 55, role: '工作节点', status: 'ok' },
    { id: 'EDGE-03', ip: '192.168.10.13', health: 87, load: 78, role: '工作节点', status: 'warn' },
    { id: 'EDGE-04', ip: '192.168.10.14', health: 99, load: 41, role: '备节点', status: 'ok' },
    { id: 'EDGE-05', ip: '192.168.10.15', health: 92, load: 66, role: '工作节点', status: 'ok' },
    { id: 'EDGE-06', ip: '192.168.10.16', health: 96, load: 58, role: '工作节点', status: 'ok' }
  ];

  const tasks = [
    { id: 'T-1051', name: '视觉质检推理', type: '计算密集', place: 'edge', latency: 42, status: '运行中' },
    { id: 'T-1050', name: '设备振动分析', type: '时延敏感', place: 'local', latency: 18, status: '运行中' },
    { id: 'T-1049', name: '能耗预测训练', type: '计算密集', place: 'cloud', latency: 128, status: '运行中' },
    { id: 'T-1048', name: '产线数据聚合', type: '数据密集', place: 'edge', latency: 55, status: '已完成' },
    { id: 'T-1047', name: '告警根因分析', type: '计算密集', place: 'cloud', latency: 96, status: '运行中' },
    { id: 'T-1046', name: '实时控制指令', type: '时延敏感', place: 'local', latency: 9, status: '运行中' },
    { id: 'T-1045', name: '历史数据归档', type: '数据密集', place: 'cloud', latency: 210, status: '已完成' }
  ];

  // 时序数据缓冲
  const series = {
    latency: Array.from({ length: 40 }, () => rand(95, 155)),
    utilization: Array.from({ length: 40 }, () => rand(45, 80)),
    energy: Array.from({ length: 40 }, () => rand(240, 340)),
    throughput: Array.from({ length: 40 }, () => rand(1200, 2400)),
    alarmTrend: Array.from({ length: 24 }, () => randInt(0, 9)),
    forecast: Array.from({ length: 24 }, (_, i) => rand(260, 360) + Math.sin(i / 3) * 30)
  };

  let strategy = 'balance';
  const strategyNames = { balance: '负载均衡', latency: '最小时延', energy: '最低能耗', qos: 'QoS 保障' };
  let selectedDevice = devices[0];
  let level = 'factory';
  let showHeat = true;
  let ackAlarmCount = 0;

  /* ============================================================
     通用 Canvas 工具
     ============================================================ */
  function fitCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 400, h = rect.height || 160;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ---------- 折线 / 面积图 ---------- */
  function lineChart(canvas, data, opt = {}) {
    const { ctx, w, h } = fitCanvas(canvas);
    const padL = 34, padR = 8, padT = 12, padB = 20;
    const cw = w - padL - padR, ch = h - padT - padB;
    const min = opt.min ?? Math.min(...data) * 0.85, max = opt.max ?? Math.max(...data) * 1.1;
    const color = opt.color || C.cyan;
    const grad = ctx.createLinearGradient(0, padT, 0, h - padB);
    grad.addColorStop(0, color + '55'); grad.addColorStop(1, color + '00');

    ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.fillStyle = C.text3; ctx.font = '10px sans-serif';
    for (let i = 0; i <= 3; i++) {
      const y = padT + ch / 3 * i;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      const val = max - (max - min) / 3 * i;
      ctx.textAlign = 'right'; ctx.fillText(fmt(val, opt.dec ?? 0), padL - 6, y + 3);
    }
    const pts = data.map((v, i) => ({ x: padL + cw * i / (data.length - 1), y: padT + ch * (1 - (v - min) / (max - min)) }));
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.lineTo(pts[pts.length - 1].x, h - padB); ctx.lineTo(pts[0].x, h - padB); ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
    const last = pts[pts.length - 1];
    ctx.beginPath(); ctx.arc(last.x, last.y, 3.5, 0, 7); ctx.fillStyle = color; ctx.fill();
    ctx.beginPath(); ctx.arc(last.x, last.y, 6.5, 0, 7); ctx.fillStyle = color + '40'; ctx.fill();
    if (opt.threshold != null) {
      const ty = padT + ch * (1 - (opt.threshold - min) / (max - min));
      ctx.setLineDash([4, 4]); ctx.strokeStyle = C.amber + '99'; ctx.beginPath();
      ctx.moveTo(padL, ty); ctx.lineTo(w - padR, ty); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C.amber; ctx.font = '9px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('阈值', padL + 4, ty - 3);
    }
  }

  /* ---------- 柱状图 ---------- */
  function barChart(canvas, items, opt = {}) {
    const { ctx, w, h } = fitCanvas(canvas);
    const padL = 30, padR = 8, padT = 12, padB = 24;
    const cw = w - padL - padR, ch = h - padT - padB;
    const max = Math.max(...items.map(i => i.value)) * 1.15 || 1;
    ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.fillStyle = C.text3; ctx.font = '10px sans-serif';
    for (let i = 0; i <= 3; i++) {
      const y = padT + ch / 3 * i;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(Math.round(max - max / 3 * i), padL - 5, y + 3);
    }
    const bw = cw / items.length, barW = Math.min(bw * 0.55, 34);
    items.forEach((it, i) => {
      const x = padL + bw * i + (bw - barW) / 2;
      const bh = ch * it.value / max, y = h - padB - bh;
      const g = ctx.createLinearGradient(0, y, 0, h - padB);
      const col = it.color || C.cyan;
      g.addColorStop(0, col); g.addColorStop(1, col + '55');
      ctx.fillStyle = g; roundRect(ctx, x, y, barW, bh, 3); ctx.fill();
      ctx.fillStyle = C.text2; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(it.label, x + barW / 2, h - 7);
    });
  }

  /* ---------- 环形图 ---------- */
  function donutChart(canvas, items, centerText) {
    const { ctx, w, h } = fitCanvas(canvas);
    const cx = w / 2, cy = h / 2, r = Math.min(w, h) / 2 - 12, ir = r * 0.62;
    const total = items.reduce((s, i) => s + i.value, 0) || 1;
    let a0 = -Math.PI / 2;
    items.forEach(it => {
      const a1 = a0 + it.value / total * Math.PI * 2;
      ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.arc(cx, cy, ir, a1, a0, true); ctx.closePath();
      ctx.fillStyle = it.color; ctx.fill();
      a0 = a1;
    });
    ctx.fillStyle = C.text; ctx.font = '600 20px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(centerText || total, cx, cy + 2);
    ctx.fillStyle = C.text3; ctx.font = '10px sans-serif';
    ctx.fillText('总计', cx, cy + 18);
    // 图例
    let ly = h - 4;
    ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
    const legend = items.map(i => ({ l: i.label, v: i.value, c: i.color }));
    const perRow = Math.min(legend.length, 3);
    const rowW = w / perRow;
    legend.forEach((it, i) => {
      const col = i % perRow, row = Math.floor(i / perRow);
      const x = col * rowW + 6, y = 16 + row * 16;
      ctx.fillStyle = it.c; ctx.fillRect(x, y - 8, 8, 8);
      ctx.fillStyle = C.text2; ctx.fillText(`${it.l} ${it.v}`, x + 12, y);
    });
  }

  /* ---------- 双折线（预测图） ---------- */
  function forecastChart(canvas, actual, predict) {
    const { ctx, w, h } = fitCanvas(canvas);
    const padL = 36, padR = 8, padT = 14, padB = 22;
    const cw = w - padL - padR, ch = h - padT - padB;
    const all = actual.concat(predict);
    const min = Math.min(...all) * 0.85, max = Math.max(...all) * 1.1;
    ctx.strokeStyle = C.line; ctx.fillStyle = C.text3; ctx.font = '10px sans-serif';
    for (let i = 0; i <= 3; i++) {
      const y = padT + ch / 3 * i;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(Math.round(max - (max - min) / 3 * i), padL - 5, y + 3);
    }
    const n = actual.length + predict.length;
    const X = i => padL + cw * i / (n - 1);
    const Y = v => padT + ch * (1 - (v - min) / (max - min));
    const drawLine = (data, offset, color, dash) => {
      ctx.beginPath();
      data.forEach((v, i) => i ? ctx.lineTo(X(i + offset), Y(v)) : ctx.moveTo(X(i + offset), Y(v)));
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
    };
    drawLine(actual, 0, C.cyan);
    drawLine([actual[actual.length - 1]].concat(predict), actual.length - 1, C.amber, [5, 4]);
    ctx.fillStyle = C.cyan; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('— 实际', padL + 4, 12);
    ctx.fillStyle = C.amber; ctx.fillText('- - 预测', padL + 54, 12);
  }

  /* ============================================================
     等轴测三维场景渲染
     ============================================================ */
  const sceneStates = {}; // 每个 canvas 的视角状态

  function getSceneState(canvas) {
    if (!sceneStates[canvas.id]) sceneStates[canvas.id] = { angle: -0.35, zoom: 1, dragging: false, lastX: 0, lastY: 0, hover: null };
    return sceneStates[canvas.id];
  }

  // 根据画布尺寸自适应瓦片大小，使场景在不同面板中都能充分铺开
  function getTile(w, h, st) { return Math.min(w / 7.5, h / 3) * st.zoom; }

  // 世界坐标 -> 屏幕坐标（先绕 Z 轴旋转，再做 2:1 等轴测投影）
  function project(gx, gy, gz, st, w, h) {
    const a = st.angle;
    const rx = gx * Math.cos(a) - gy * Math.sin(a);
    const ry = gx * Math.sin(a) + gy * Math.cos(a);
    const tile = getTile(w, h, st);
    const ox = w / 2, oy = h * 0.56;
    return { x: ox + (rx - ry) * tile * 0.5, y: oy + (rx + ry) * tile * 0.25 - gz * tile * 0.42 };
  }

  function face(ctx, pts, color, alpha = 1) {
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
    ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = .6; ctx.stroke();
  }

  function heatColor(status, load, heatOn) {
    if (!heatOn) return statusColor[status];
    if (load > 90) return C.red; if (load > 75) return C.amber; return C.green;
  }

  // 绘制一个立方体设备
  function drawMachine(ctx, dev, st, w, h, heatOn) {
    const s = 0.78;
    const tile = getTile(w, h, st);
    const x = dev.gx, y = dev.gy, hgt = dev.h;
    const base = [
      project(x - s, y - s, 0, st, w, h), project(x + s, y - s, 0, st, w, h),
      project(x + s, y + s, 0, st, w, h), project(x - s, y + s, 0, st, w, h)
    ];
    const top = base.map(p => ({ x: p.x, y: p.y - hgt * tile * .42 }));
    const col = heatColor(dev.status, dev.load, heatOn);
    // 底部光晕
    const c0 = project(x, y, 0, st, w, h);
    const gr = tile * 0.35;
    const g = ctx.createRadialGradient(c0.x, c0.y, 0, c0.x, c0.y, gr);
    g.addColorStop(0, col + '55'); g.addColorStop(1, col + '00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(c0.x, c0.y, gr, gr * 0.42, 0, 0, 7); ctx.fill();
    // 侧面
    face(ctx, [base[1], base[2], top[2], top[1]], shade(col, .62));
    face(ctx, [base[2], base[3], top[3], top[2]], shade(col, .45));
    // 顶面
    face(ctx, top, shade(col, .95));
    // 选中描边
    if (selectedDevice && selectedDevice.id === dev.id) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath();
      top.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.stroke();
    }
    // 标签
    ctx.fillStyle = C.text; ctx.font = `${clamp(Math.round(tile * 0.1), 9, 13)}px sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(dev.id, c0.x, top[0].y - 6);
    return { cx: c0.x, cy: (top[0].y + c0.y) / 2, id: dev.id, r: tile * 0.55 };
  }

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const r = clamp(Math.round((n >> 16 & 255) * f), 0, 255);
    const g = clamp(Math.round((n >> 8 & 255) * f), 0, 255);
    const b = clamp(Math.round((n & 255) * f), 0, 255);
    return `rgb(${r},${g},${b})`;
  }

  function drawFloor(ctx, st, w, h) {
    ctx.lineWidth = .8;
    ctx.strokeStyle = 'rgba(90,140,210,.13)';
    for (let i = -1; i <= 4; i++) {
      let a = project(i - 0.5, -1.5, 0, st, w, h), b = project(i - 0.5, 3.5, 0, st, w, h);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      a = project(-1.5, i - 0.5, 0, st, w, h); b = project(3.5, i - 0.5, 0, st, w, h);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }

  // 数据流粒子
  let particleT = 0;
  function drawParticles(ctx, st, w, h) {
    particleT += 0.004;
    for (let k = 0; k < 3; k++) {
      const t = (particleT * (1 + k * .2) + k * .33) % 1;
      const gy = k;
      const a = project(-0.6, gy, 0.25, st, w, h);
      const b = project(2.6, gy, 0.25, st, w, h);
      const x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t);
      ctx.fillStyle = C.cyan; ctx.globalAlpha = .8;
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    }
  }

  function renderScene(canvas, mode) {
    if (!canvas) return;
    const { ctx, w, h } = fitCanvas(canvas);
    const st = getSceneState(canvas);
    st.hits = [];

    // 背景网格（屏幕空间）
    ctx.strokeStyle = 'rgba(90,140,210,.05)'; ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    if (mode === 'cluster') { renderClusterScene(ctx, st, w, h); return; }

    drawFloor(ctx, st, w, h);
    const heatOn = mode === 'energy' ? true : showHeat;
    // 按 y+x 排序实现简单遮挡
    const sorted = [...devices].sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
    sorted.forEach(d => st.hits.push(drawMachine(ctx, d, st, w, h, heatOn)));
    drawParticles(ctx, st, w, h);

    // 标题角标
    ctx.fillStyle = C.text3; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
    const titles = { factory: '工厂全景 · 三级下钻', energy: '能耗热力视图 · 按负载着色', twin: '数字孪生 · ' + ({ factory: '工厂', line: '产线', device: '设备' }[level]) + '级' };
    ctx.fillText(titles[mode] || '', 12, 18);
  }

  function renderClusterScene(ctx, st, w, h) {
    const nodes = edgeNodes.map((n, i) => {
      const ang = i / edgeNodes.length * Math.PI * 2 + st.angle;
      const rx = w / 2 + Math.cos(ang) * Math.min(w, h) * 0.32;
      const ry = h / 2 + Math.sin(ang) * Math.min(w, h) * 0.30;
      return { ...n, x: rx, y: ry };
    });
    // 链路
    const cloud = { x: w / 2, y: h / 2 };
    nodes.forEach((n, i) => {
      ctx.beginPath(); ctx.moveTo(cloud.x, cloud.y); ctx.lineTo(n.x, n.y);
      ctx.strokeStyle = n.status === 'warn' ? C.amber + '88' : C.cyan + '55'; ctx.lineWidth = 1.3; ctx.stroke();
      nodes.forEach((m, j) => {
        if (j > i && (j - i) % 2 === 0) {
          ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y);
          ctx.strokeStyle = 'rgba(120,160,220,.14)'; ctx.lineWidth = 1; ctx.stroke();
        }
      });
    });
    // 中心云端
    ctx.beginPath(); ctx.arc(cloud.x, cloud.y, 24, 0, 7); ctx.fillStyle = 'rgba(22,214,232,.12)'; ctx.fill();
    ctx.strokeStyle = C.cyan; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = C.cyan; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('云端', cloud.x, cloud.y + 4);
    // 节点
    nodes.forEach(n => {
      const col = statusColor[n.status];
      ctx.beginPath(); ctx.arc(n.x, n.y, 20, 0, 7);
      ctx.fillStyle = 'rgba(15,23,40,.95)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(n.x, n.y, 25 + Math.sin(Date.now() / 400 + n.x) * 2, 0, 7);
      ctx.strokeStyle = col + '30'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = C.text; ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n.id.replace('EDGE-', 'E'), n.x, n.y + 3);
      ctx.fillStyle = col; ctx.font = '8px sans-serif'; ctx.fillText(n.load + '%', n.x, n.y + 16);
    });
    ctx.fillStyle = C.text3; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('边缘集群拓扑 · 一致性协议同步 · PTP 时序', 12, 18);
  }

  function bindSceneInteractions(canvas, onClick) {
    const st = getSceneState(canvas);
    canvas.addEventListener('mousedown', e => { st.dragging = true; st.lastX = e.offsetX; st.moved = 0; });
    window.addEventListener('mouseup', () => { st.dragging = false; });
    canvas.addEventListener('mousemove', e => {
      if (st.dragging) {
        const dx = e.offsetX - st.lastX; st.angle += dx * 0.006; st.lastX = e.offsetX; st.moved += Math.abs(dx);
      }
    });
    canvas.addEventListener('click', e => {
      if (st.moved > 4) return;
      if (st.hits) {
        const hit = st.hits.find(h => Math.hypot(h.cx - e.offsetX, h.cy - e.offsetY) < (h.r || 40));
        if (hit && onClick) onClick(hit.id);
      }
    });
    canvas.addEventListener('wheel', e => {
      e.preventDefault(); st.zoom = clamp(st.zoom * (e.deltaY < 0 ? 1.08 : .92), .55, 2.2);
    }, { passive: false });
  }

  /* ============================================================
     渲染：概览
     ============================================================ */
  function renderKpis(containerId, items) {
    const el = $(containerId); if (!el) return;
    el.innerHTML = items.map(i => `
      <div class="kpi-card" style="--accent:${i.color || C.cyan}">
        <div class="k-label"><span class="k-ico">${i.icon}</span>${i.label}</div>
        <div class="k-val">${i.value}${i.unit ? `<small>${i.unit}</small>` : ''}</div>
        <div class="k-foot">${i.foot || ''}</div>
      </div>`).join('');
  }

  function overviewKpiData() {
    return [
      { label: '接入节点规模', ico: '⌁', val: '1,248', unit: '点', foot: '<b>≥1000</b> 达标' },
      { label: '端到端时延', ico: '⏱', val: fmt(series.latency.at(-1), 0), unit: 'ms', foot: '目标 ≤ 200 ms' },
      { label: '平台可用性', ico: '◉', val: '99.97', unit: '%', foot: '≥ 99.9% 达标' },
      { label: '今日告警', ico: '⚠', val: String(alarms.filter(a => a.state === '未确认').length + ackAlarmCount), unit: '条', foot: '<b class="down">3</b> 待确认' },
      { label: '实时能耗', ico: 'ϟ', val: fmt(series.energy.at(-1), 1), unit: 'kW', foot: '<b>↓3.2%</b> 较昨日' }
    ];
  }

  function renderOverviewKpis() {
    const colors = [C.cyan, C.green, C.blue, C.amber, C.purple];
    $('#overviewKpis').innerHTML = overviewKpiData().map((d, i) => `
      <div class="kpi-card" style="--accent:${colors[i]}">
        <div class="k-label"><span class="k-ico">${d.ico}</span>${d.label}</div>
        <div class="k-val">${d.val}<small>${d.unit}</small></div>
        <div class="k-foot">${d.foot}</div>
      </div>`).join('');
  }

  function renderOverview() {
    renderOverviewKpis();
    renderScene($('#sceneOverview'), 'factory');
    lineChart($('#chartLatency'), series.latency, { color: C.cyan, threshold: 200, max: 220 });
    lineChart($('#chartUtil'), series.utilization, { color: C.green, min: 0, max: 100 });
    lineChart($('#chartEnergy'), series.energy, { color: C.amber });
    donutChart($('#chartTaskDist'), [
      { label: '本地', value: 3, color: C.blue },
      { label: '边缘', value: 4, color: C.green },
      { label: '云端', value: 3, color: C.purple }
    ], '10');
    renderOverviewAlarms();
  }

  function renderLegend(el) {
    if (!el) return;
    el.innerHTML = [
      ['正常', C.green], ['注意', C.amber], ['告警', C.red]
    ].map(([l, c]) => `<div class="lg"><i style="background:${c}"></i>${l}</div>`).join('');
  }

  function renderOverviewAlarms() {
    $('#overviewAlarms').innerHTML = alarms.slice(0, 4).map(a => `
      <div class="alarm-row ${a.lv}">
        <span class="a-lv" style="background:${statusColor[a.lv === 'info' ? 'ok' : a.lv] || C.blue}22;color:${a.lv === 'info' ? C.blue : statusColor[a.lv]}">${a.lv === 'err' ? '严重' : a.lv === 'warn' ? '警告' : '提示'}</span>
        <span class="a-txt">${a.title}</span>
        <span class="a-time">${a.time}</span>
      </div>`).join('');
  }

  /* ============================================================
     渲染：各模块
     ============================================================ */
  function kpiCards(container, items, defaultColor = C.cyan) {
    container.innerHTML = items.map(it => `
      <div class="kpi-card" style="--accent:${it.color || defaultColor}">
        <div class="k-label"><span class="k-ico">${it.ico || '◆'}</span>${it.label}</div>
        <div class="k-val">${it.value}<small>${it.unit || ''}</small></div>
        <div class="k-foot">${it.foot || ''}</div>
      </div>`).join('');
  }

  function renderIoT() {
    kpiCards($('#iotKpis'), [
      { label: '接入设备总数', ico: '⌁', value: '1,248', unit: '点', foot: '在线率 <b>99.4%</b>' },
      { label: '实时数据点', ico: '∿', value: '12.6', unit: 'k/s', foot: '边缘预处理后 <b>-68%</b>' },
      { label: '协议插件', ico: '⊞', value: '7', unit: '种', foot: '支持<b>热加载</b>' },
      { label: '时序入库延迟', ico: '⏱', value: '38', unit: 'ms', foot: '毫秒级查询' },
      { label: '数据完整率', ico: '✓', value: '99.98', unit: '%', foot: '清洗 · 去重 · 对齐' }
    ]);
    const protos = [
      ['OPC UA', 'OPC'], ['Modbus TCP', 'MB-T'], ['Modbus RTU', 'MB-R'], ['MQTT', 'MQTT'],
      ['Profinet', 'PN'], ['EtherNet/IP', 'EIP'], ['CAN', 'CAN'], ['HTTP/REST', 'API'], ['SIEMENS S7', 'S7']
    ];
    $('#protoGrid').innerHTML = protos.map((p, i) => `
      <div class="proto"><div class="p-ico">${p[1]}</div><div>
        <div class="p-name">${p[0]}</div>
        <div class="p-sub"><span class="dot ${i === 8 ? 'warn' : 'ok'}"></span>${i === 8 ? '待授权' : '已连接'}</div>
      </div></div>`).join('');
    $('#deviceCountTag').textContent = '共 ' + devices.length + ' 台核心设备';
    $('#deviceTable').innerHTML = `<thead><tr><th>设备编号</th><th>名称</th><th>所属产线</th><th>协议</th><th>温度</th><th>负载</th><th>状态</th></tr></thead><tbody>` +
      devices.map(d => `<tr><td class="mono">${d.id}</td><td>${d.name}</td><td>${d.line}</td><td>${pick(['OPC UA', 'Modbus TCP', 'Profinet'])}</td>
        <td class="mono">${d.temp}℃</td><td class="mono">${d.load}%</td>
        <td><span class="tag st-${d.status}">${statusText[d.status]}</span></td></tr>`).join('') + `</tbody>`;
  }

  function renderSchedule() {
    kpiCards($('#scheduleKpis'), [
      { label: '资源利用率', ico: '▤', value: '78.6', unit: '%', foot: '较上周期 <b>+3.1%</b>' },
      { label: '任务成功率', ico: '✓', value: '99.2', unit: '%', foot: '含抢占与回退' },
      { label: '平均调度时延', ico: '⏱', value: '12', unit: 'ms', foot: 'SLA 达标' },
      { label: '可调度资源', ico: '⊞', value: '6', unit: '节点', foot: 'CPU/GPU/NPU/带宽' },
      { label: '自动扩缩容', ico: '⤢', value: '4', unit: '次', foot: '本小时' }
    ]);
    $('#strategyTag').textContent = '当前策略：' + strategyNames[strategy];
    const pools = [
      { name: 'CPU 计算资源', used: 72, color: C.cyan },
      { name: 'GPU / NPU 算力', used: 86, color: C.purple },
      { name: '存储资源', used: 58, color: C.green },
      { name: '网络带宽', used: 64, color: C.blue },
      { name: '频谱 / 时隙', used: 41, color: C.amber }
    ];
    $('#resourcePool').innerHTML = pools.map(p => `
      <div class="res-item"><div class="res-head"><span>${p.name}</span><b>${p.used}%</b></div>
        <div class="res-seg-bar"><i style="width:${p.used}%;background:${p.color}"></i></div></div>`).join('');
    const logs = [
      ['14:31:02', '扩容', 'EDGE-03 负载 > 85%，自动新增 2 个计算实例', 'o'],
      ['14:28:44', '调度', 'T-1051 按最小时延策略迁移至 EDGE-01', ''],
      ['14:22:10', '回退', 'T-1043 执行异常，已回退至本地执行', 'o'],
      ['14:15:38', '抢占', '高优先级控制任务抢占低优先级归档任务资源', 'g'],
      ['14:09:21', '缩容', '产线二负载下降，释放 3 个空闲实例', 'g'],
      ['14:02:07', '调度', '资源池状态同步完成，一致性校验通过', '']
    ];
    $('#scheduleLog').innerHTML = logs.map(l => `<div class="log-row"><span class="l-time">${l[0]}</span>
      <span class="l-tag ${l[3]}">${l[1]}</span><span class="l-msg">${l[2]}</span></div>`).join('');
  }

  function renderOffload() {
    kpiCards($('#offloadKpis'), [
      { label: '运行中任务', ico: '⇄', value: '5', unit: '个', foot: '总计 7 个任务' },
      { label: '卸载成功率', ico: '✓', value: '98.7', unit: '%', foot: '异常自动回退' },
      { label: '平均端到端时延', ico: '⏱', value: '51', unit: 'ms', foot: '↓ 12% 环比' },
      { label: '决策时延', ico: '⚡', value: '18', unit: 'ms', foot: '≤ 50 ms 目标' },
      { label: '迁移中断时间', ico: '↺', value: '23', unit: 'ms', foot: '无缝迁移' }
    ]);
    $('#taskCountTag').textContent = '共 ' + tasks.length + ' 个任务';
    const placeText = { local: '本地执行', edge: '边缘节点', cloud: '云端' };
    $('#taskTable').innerHTML = `<thead><tr><th>任务编号</th><th>任务名称</th><th>类型</th><th>执行位置</th><th>端到端时延</th><th>状态</th><th>操作</th></tr></thead><tbody>` +
      tasks.map(t => `<tr><td class="mono">${t.id}</td><td>${t.name}</td><td>${t.type}</td>
        <td><span class="tag place-${t.place}">${placeText[t.place]}</span></td>
        <td class="mono">${t.latency} ms</td>
        <td><span class="tag st-${t.status === '运行中' ? 'ok' : 'info'}" style="color:${t.status === '运行中' ? C.green : C.text2}">${t.status}</span></td>
        <td><button class="act" onclick="window.__app.viewTask('${t.id}')">详情</button></td></tr>`).join('') + `</tbody>`;
    const board = [
      { n: '视觉质检推理', from: '端侧采集', to: 'edge', why: '时延敏感 + 算力需求高' },
      { n: '振动实时分析', from: '端侧采集', to: 'local', why: '超低时延，本地执行' },
      { n: '能耗预测训练', from: '边缘聚合', to: 'cloud', why: '计算密集，云端训练' },
      { n: '告警根因分析', from: '边缘预处理', to: 'cloud', why: '需全局数据关联' }
    ];
    $('#decisionBoard').innerHTML = board.map(b => `<div class="dec-row"><span class="d-task">${b.n}<br><small style="color:var(--text-3);font-size:10px">${b.why}</small></span>
      <span class="d-route">${b.from} <span class="d-arrow">→</span></span>
      <span class="d-place place-${b.to}">${{ edge: '边缘', local: '本地', cloud: '云端' }[b.to]}</span></div>`).join('');
    renderDAG();
  }

  function renderDAG() {
    const canvas = $('#dagCanvas'); if (!canvas) return;
    const { ctx, w, h } = fitCanvas(canvas);
    const nodes = [
      { x: w * .10, y: h * .50, l: '数据采集', c: C.blue },
      { x: w * .34, y: h * .25, l: '预处理', c: C.cyan },
      { x: w * .34, y: h * .72, l: '特征提取', c: C.cyan },
      { x: w * .60, y: h * .25, l: '边缘推理', c: C.green },
      { x: w * .60, y: h * .72, l: '云端训练', c: C.purple },
      { x: w * .87, y: h * .50, l: '决策输出', c: C.amber }
    ];
    const edges = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5]];
    edges.forEach(([a, b]) => {
      ctx.beginPath(); ctx.moveTo(nodes[a].x + 38, nodes[a].y); ctx.lineTo(nodes[b].x - 38, nodes[b].y);
      ctx.strokeStyle = 'rgba(22,214,232,.4)'; ctx.lineWidth = 1.5; ctx.stroke();
      // 流动粒子
      const t = (Date.now() / 1400) % 1;
      const px = lerp(nodes[a].x + 38, nodes[b].x - 38, t), py = lerp(nodes[a].y, nodes[b].y, t);
      ctx.beginPath(); ctx.arc(px, py, 2.5, 0, 7); ctx.fillStyle = C.cyan; ctx.fill();
    });
    nodes.forEach(n => {
      roundRect(ctx, n.x - 38, n.y - 17, 76, 34, 8);
      ctx.fillStyle = 'rgba(15,23,40,.95)'; ctx.fill(); ctx.strokeStyle = n.c; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = C.text; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n.l, n.x, n.y + 4);
    });
  }

  function renderEnergy() {
    kpiCards($('#energyKpis'), [
      { label: '实时总功率', ico: 'ϟ', value: '312.6', unit: 'kW', foot: '设备/节点/产线三级' },
      { label: '今日累计电量', ico: '▤', value: '5,842', unit: 'kWh', foot: '较昨日 <b>-4.2%</b>' },
      { label: '单位产出能耗', ico: '◈', value: '0.86', unit: 'kWh/件', foot: '优于基准 8%' },
      { label: '碳排放', ico: '☁', value: '3.24', unit: 'tCO₂', foot: '今日累计' },
      { label: '节能收益', ico: '￥', value: '1,280', unit: '元', foot: 'DVFS + 休眠调度' }
    ], C.amber);
    $('#energyFlow').innerHTML = devices.slice(0, 6).map(d => {
      const pct = clamp(d.power / 50 * 100, 8, 100);
      return `<div class="ef-node"><span class="ef-label">${d.id}</span>
        <div class="ef-track"><div class="ef-fill" style="width:${pct}%">${fmt(d.power)} kW</div></div>
        <span class="ef-val">${d.load}% 负载</span></div>`;
    }).join('');
    const suggests = [
      ['⚡', '液压压机 P-01 处于高负载高能耗区间，建议协同调度降低产线二节拍，预计节电 <b>12%</b>。'],
      ['ϟ', '夜间低负荷时段可启用 <b>DVFS 降频</b> 与节点休眠策略，预计节省 340 kWh/日。'],
      ['◈', '机械臂 R-02 能耗/产出比偏高，建议安排能效检修，避免空转损耗。'],
      ['☁', '已通过<b>批量合并执行</b>减少任务碎片，本小时降低云端能耗 8.3%。']
    ];
    $('#suggestList').innerHTML = suggests.map(s => `<div class="suggest"><span class="s-ico">${s[0]}</span><div>${s[1]}</div></div>`).join('');
  }

  function renderCluster() {
    kpiCards($('#clusterKpis'), [
      { label: '在线节点', ico: '⊞', value: '6', unit: '个', foot: '集群健康度 <b>94.5%</b>' },
      { label: '心跳正常率', ico: '♥', value: '99.6', unit: '%', foot: 'PTP 时序同步' },
      { label: '协同决策次数', ico: '⇄', value: '328', unit: '次', foot: '本小时' },
      { label: '故障转移', ico: '↺', value: '2', unit: '次', foot: 'RTO ≤ 30 s' },
      { label: '安全链路', ico: '🔒', value: '6/6', unit: '加密', foot: '鉴权 + TLS' }
    ]);
    $('#nodeHealth').innerHTML = edgeNodes.map(n => `<div class="nh-item">
      <div class="nh-ring" style="--p:${n.health}"><span>${n.health}</span></div>
      <div class="nh-info"><b>${n.id} <span class="tag st-${n.status}">${n.role}</span></b><small>${n.ip} · 负载 ${n.load}%</small></div>
    </div>`).join('');
    const logs = [
      ['14:30:12', '切换', 'EDGE-01 主节点心跳正常，主备状态同步完成', 'g'],
      ['14:24:50', '转移', 'EDGE-03 负载过高，3 个任务副本迁移至 EDGE-04', 'o'],
      ['14:18:03', '同步', '集群状态一致性校验通过（Raft 协议）', ''],
      ['14:11:27', '恢复', 'EDGE-02 网络抖动恢复，重新加入集群', 'g'],
      ['14:05:44', '鉴权', '新节点 EDGE-06 完成鉴权与证书签发', '']
    ];
    $('#clusterLog').innerHTML = logs.map(l => `<div class="log-row"><span class="l-time">${l[0]}</span>
      <span class="l-tag ${l[3]}">${l[1]}</span><span class="l-msg">${l[2]}</span></div>`).join('');
  }

  function renderAlarm() {
    kpiCards($('#alarmKpis'), [
      { label: '当前告警', ico: '⚠', value: String(alarms.filter(a => a.state === '未确认').length), unit: '条', foot: '未确认 <b>3</b> 条' },
      { label: '严重告警', ico: '⛔', value: '1', unit: '条', foot: '需立即处置' },
      { label: '平均响应', ico: '⏱', value: '0.6', unit: 's', foot: '≤ 1 s 目标' },
      { label: '告警收敛率', ico: '⤵', value: '42', unit: '%', foot: '抑制重复告警' },
      { label: '处置完成', ico: '✓', value: '18', unit: '条', foot: '今日累计' }
    ], C.red);
    $('#navAlarmCount').textContent = alarms.filter(a => a.state === '未确认').length;
    $('#alarmTable').innerHTML = `<thead><tr><th>编号</th><th>等级</th><th>告警内容</th><th>来源</th><th>时间</th><th>状态</th><th>操作</th></tr></thead><tbody>` +
      alarms.map(a => `<tr><td class="mono">${a.id}</td>
        <td><span class="tag" style="background:${a.lv === 'err' ? C.red : a.lv === 'warn' ? C.amber : C.blue}22;color:${a.lv === 'err' ? C.red : a.lv === 'warn' ? C.amber : C.blue}">${a.lv === 'err' ? '严重' : a.lv === 'warn' ? '警告' : '提示'}</span></td>
        <td>${a.title}</td><td class="mono">${a.src}</td><td class="mono">${a.time}</td>
        <td><span class="tag st-${a.state === '未确认' ? 'err' : 'ok'}">${a.state}</span></td>
        <td><button class="act" onclick="window.__app.viewAlarm('${a.id}')">处置预案</button></td></tr>`).join('') + `</tbody>`;
  }

  function renderIntegration() {
    const cards = [
      { ico: '↑', title: '北向接口', desc: '对接上层 MES / ERP 与第三方平台', chips: ['RESTful API', 'MQTT', 'WebSocket'], flow: ['平台', 'MES', 'ERP', '第三方'] },
      { ico: '↓', title: '南向接口', desc: '标准工业网关协议适配，边缘节点即接即用', chips: ['OPC UA', 'Modbus', 'Profinet', 'EtherNet/IP'], flow: ['网关', '边缘节点', '设备'] },
      { ico: '⇅', title: '数据开放', desc: '时序数据、告警、能耗、调度日志开放 API 与订阅推送', chips: ['时序数据 API', '告警订阅', '能耗 API', '调度日志'], flow: ['数据源', '开放 API', '订阅方'] },
      { ico: '⚙', title: '算法接口', desc: '预留资源调度、任务卸载、能耗预测算法模型替换与在线更新入口', chips: ['调度算法', '卸载策略', '能耗预测', '在线更新'], flow: ['模型仓库', '推理服务', '决策引擎'] }
    ];
    $('#integrationGrid').innerHTML = cards.map(c => `<div class="int-card">
      <h3><span class="i-ico">${c.ico}</span>${c.title}</h3>
      <div class="i-desc">${c.desc}</div>
      <div class="int-list">${c.chips.map(x => `<span class="int-chip"><i></i>${x}</span>`).join('')}</div>
      <div class="int-flow">${c.flow.map((n, i) => `${i ? '<span class="arr">→</span>' : ''}<span class="node">${n}</span>`).join('')}</div>
    </div>`).join('');
  }

  /* ============================================================
     弹窗
     ============================================================ */
  function openModal(title, html) {
    $('#modalTitle').textContent = title; $('#modalBody').innerHTML = html;
    $('#modalMask').classList.add('show');
  }
  function closeModal() { $('#modalMask').classList.remove('show'); }

  function viewDeviceDetail(id) {
    const d = devices.find(x => x.id === id); if (!d) return;
    openModal(d.name + ' · 设备详情', `
      <div class="dd-grid">
        <div class="dd-cell"><label>设备编号</label><b class="mono">${d.id}</b></div>
        <div class="dd-cell"><label>所属产线</label><b>${d.line}</b></div>
        <div class="dd-cell"><label>运行状态</label><b style="color:${statusColor[d.status]}">${statusText[d.status]}</b></div>
        <div class="dd-cell"><label>温度</label><b>${d.temp} ℃</b></div>
        <div class="dd-cell"><label>实时负载</label><b>${d.load} %</b></div>
        <div class="dd-cell"><label>功率</label><b>${fmt(d.power)} kW</b></div>
      </div>
      <div class="dd-bar"><div class="row"><span>负载率</span><span>${d.load}%</span></div>
        <div class="bar"><i style="width:${d.load}%;background:${statusColor[d.status]}"></i></div></div>
      <div class="dd-bar"><div class="row"><span>振动幅度</span><span>${fmt(d.vib)} mm/s</span></div>
        <div class="bar"><i style="width:${clamp(d.vib / 6 * 100, 5, 100)}%;background:${d.vib > 3 ? C.amber : C.green}"></i></div></div>
      <p style="margin-top:14px;font-size:11.5px;color:var(--text-3);line-height:1.6">
        该设备数据经边缘网关实时采集，映射至三维模型。支持在场景中定位、高亮与告警联动视频画面。</p>`);
  }

  function updateDeviceDetail() {
    const d = selectedDevice;
    $('#deviceStateTag').textContent = statusText[d.status];
    $('#deviceStateTag').style.color = statusColor[d.status];
    $('#deviceDetail').innerHTML = `
      <div class="dd-name">${d.name}</div>
      <div class="dd-grid">
        <div class="dd-cell"><label>温度</label><b>${d.temp} ℃</b></div>
        <div class="dd-cell"><label>负载</label><b>${d.load} %</b></div>
        <div class="dd-cell"><label>功率</label><b>${fmt(d.power)} kW</b></div>
        <div class="dd-cell"><label>振动</label><b>${fmt(d.vib)} mm/s</b></div>
      </div>
      <div class="dd-bar"><div class="row"><span>实时负载率</span><span>${d.load}%</span></div>
        <div class="bar"><i style="width:${d.load}%;background:${statusColor[d.status]}"></i></div></div>`;
  }

  /* ============================================================
     视图切换
     ============================================================ */
  const chartRenderers = {
    overview: () => {
      renderOverviewKpisDynamic();
      renderScene($('#sceneOverview'), 'factory');
      lineChart($('#chartLatency'), series.latency, { color: C.cyan, threshold: 200, max: 220 });
      lineChart($('#chartUtil'), series.utilization, { color: C.green, min: 0, max: 100 });
      lineChart($('#chartEnergy'), series.energy, { color: C.amber });
      donutChart($('#chartTaskDist'), [
        { label: '本地', value: 3, color: C.blue }, { label: '边缘', value: 4, color: C.green }, { label: '云端', value: 3, color: C.purple }
      ], '10');
    },
    twin: () => { renderScene($('#sceneTwin'), 'twin'); updateDeviceDetail(); },
    iot: () => { lineChart($('#chartThroughput'), series.throughput, { color: C.cyan, min: 0 }); },
    schedule: () => { barChart($('#chartSchedEval'), [
      { label: '<20ms', value: 34, color: C.green }, { label: '20-50', value: 42, color: C.cyan },
      { label: '50-100', value: 16, color: C.blue }, { label: '>100', value: 6, color: C.amber }
    ]); },
    offload: () => { renderDAG(); },
    energy: () => { renderScene($('#sceneEnergy'), 'energy'); forecastChart($('#chartForecast'), series.forecast.slice(0, 12), series.forecast.slice(12)); },
    cluster: () => { renderScene($('#sceneCluster'), 'cluster'); },
    alarm: () => {
      barChart($('#chartAlarmTrend'), series.alarmTrend.map((v, i) => ({ label: i % 4 === 0 ? pad(i) : '', value: v, color: v > 6 ? C.red : v > 3 ? C.amber : C.cyan })));
      donutChart($('#chartAlarmDist'), [
        { label: '严重', value: 1, color: C.red }, { label: '警告', value: 2, color: C.amber }, { label: '提示', value: 2, color: C.blue }
      ], '5');
    },
    integration: () => {}
  };

  function renderOverviewKpisDynamic() {
    renderOverviewKpis();
  }

  let currentView = 'overview';
  function switchView(view) {
    currentView = view;
    $$('.view').forEach(v => v.classList.remove('active'));
    const target = $('#view-' + view); if (target) target.classList.add('active');
    $$('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.view === view));
    requestAnimationFrame(() => { chartRenderers[view] && chartRenderers[view](); });
  }

  /* ============================================================
     事件绑定
     ============================================================ */
  function bindEvents() {
    $('#nav').addEventListener('click', e => {
      const btn = e.target.closest('.nav-item'); if (btn) switchView(btn.dataset.view);
    });
    $$('[data-goto]').forEach(el => el.addEventListener('click', () => switchView(el.dataset.goto)));

    // 时钟
    function tick() {
      const d = new Date();
      $('#clockTime').textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
      $('#clockDate').textContent = `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
    }
    tick(); setInterval(tick, 1000);

    // 场景交互
    bindSceneInteractions($('#sceneOverview'), id => { switchView('twin'); selectedDevice = devices.find(d => d.id === id); updateDeviceDetail(); });
    bindSceneInteractions($('#sceneTwin'), id => { selectedDevice = devices.find(d => d.id === id); updateDeviceDetail(); });
    bindSceneInteractions($('#sceneEnergy'), id => viewDeviceDetail(id));

    // 孪生层级
    $('#twinLevel').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('#twinLevel button').forEach(x => x.classList.toggle('active', x === b));
      level = b.dataset.level;
      renderScene($('#sceneTwin'), 'twin');
      toast('已切换至' + ({ factory: '工厂', line: '产线', device: '设备' }[level]) + '级视图');
    });
    $('#twinHeat').addEventListener('change', e => { showHeat = e.target.checked; renderScene($('#sceneTwin'), 'twin'); });
    $('#twinZoomIn').addEventListener('click', () => { const s = getSceneState($('#sceneTwin')); s.zoom = clamp(s.zoom * 1.15, .55, 2.2); renderScene($('#sceneTwin'), 'twin'); });
    $('#twinZoomOut').addEventListener('click', () => { const s = getSceneState($('#sceneTwin')); s.zoom = clamp(s.zoom * .85, .55, 2.2); renderScene($('#sceneTwin'), 'twin'); });
    $('#twinReset').addEventListener('click', () => { const s = getSceneState($('#sceneTwin')); s.zoom = 1; s.angle = -0.35; renderScene($('#sceneTwin'), 'twin'); });

    // 场景图例
    const legendHtml = `<div class="lg"><i style="background:${C.green}"></i>正常 &lt;75%</div>
      <div class="lg"><i style="background:${C.amber}"></i>偏高 75-90%</div>
      <div class="lg"><i style="background:${C.red}"></i>超限 &gt;90%</div>`;
    $('#sceneLegend').innerHTML = legendHtml; $('#twinLegend').innerHTML = legendHtml;

    // 设备列表
    $('#twinObjList').innerHTML = devices.map(d => `<div class="obj-item" onclick="window.__app.selectDevice('${d.id}')">
      <span class="dot ${d.status === 'ok' ? 'ok' : d.status === 'warn' ? 'warn' : 'err'}"></span>${d.name}
      <span class="st st-${d.status}">${statusText[d.status]}</span></div>`).join('');

    // 调度策略
    $('#strategySeg').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('#strategySeg button').forEach(x => x.classList.toggle('active', x === b));
      strategy = b.dataset.strategy;
      $('#strategyTag').textContent = '当前策略：' + strategyNames[strategy];
      toast('调度策略已切换为：' + strategyNames[strategy]);
    });

    // 新建任务
    $('#btnNewTask').addEventListener('click', () => {
      const id = 'T-' + (1052 + randInt(0, 40));
      tasks.unshift({ id, name: '新建分析任务', type: pick(['时延敏感', '计算密集', '数据密集']), place: pick(['local', 'edge', 'cloud']), latency: randInt(8, 120), status: '运行中' });
      renderOffload(); renderDAG(); toast('已创建任务 ' + id + ' 并下发卸载决策');
    });

    // 刷新
    $('#btnRefresh').addEventListener('click', () => { pushData(); refreshCharts(); toast('数据已刷新'); });

    // 全部确认
    $('#btnAckAll').addEventListener('click', () => {
      alarms.forEach(a => a.state = '已确认'); renderAlarm(); toast('全部告警已确认');
    });

    // 弹窗
    $('#modalClose').addEventListener('click', closeModal);
    $('#modalMask').addEventListener('click', e => { if (e.target === $('#modalMask')) closeModal(); });

    // 窗口尺寸变化
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => chartRenderers[currentView] && chartRenderers[currentView](), 120); });

    // 暴露给 inline onclick 的 API
    window.__app = {
      selectDevice: id => { selectedDevice = devices.find(d => d.id === id); updateDeviceDetail(); renderScene($('#sceneTwin'), 'twin'); },
      viewTask: id => { const t = tasks.find(x => x.id === id); if (t) openModal('任务 ' + t.id + ' 详情', `
        <div class="dd-grid">
          <div class="dd-cell"><label>任务名称</label><b>${t.name}</b></div>
          <div class="dd-cell"><label>任务类型</label><b>${t.type}</b></div>
          <div class="dd-cell"><label>执行位置</label><b>${{ local: '本地', edge: '边缘', cloud: '云端' }[t.place]}</b></div>
          <div class="dd-cell"><label>端到端时延</label><b>${t.latency} ms</b></div>
        </div>
        <p style="margin-top:14px;font-size:11.5px;color:var(--text-3);line-height:1.6">
        卸载决策引擎综合网络状况、节点负载与能耗成本动态选择执行位置；异常时自动回退到本地。</p>`); },
      viewAlarm: id => { const a = alarms.find(x => x.id === id); if (a) openModal('告警 ' + a.id + ' · 处置预案', `
        <div style="font-size:13px;line-height:1.7">
          <p><b>告警内容：</b>${a.title}</p>
          <p><b>来源：</b>${a.src}　<b>时间：</b>${a.time}</p>
          <p style="margin-top:10px;color:var(--amber)"><b>根因分析：</b></p>
          <p>${a.cause}</p>
          <p style="margin-top:10px;color:var(--green)"><b>联动处置预案：</b></p>
          <p>1. 自动关联三维场景定位并高亮设备；2. 联动视频画面确认现场状态；
          3. 通知运维工单系统派发检修任务；4. 协同资源调度降低相关产线负载。</p>
        </div>`); }
    };
  }

  /* ============================================================
     实时数据模拟
     ============================================================ */
  function pushData() {
    const push = (arr, val, min, max) => { arr.push(clamp(val, min, max)); if (arr.length > 40) arr.shift(); };
    push(series.latency, lerp(series.latency.at(-1), rand(90, 170), .4), 70, 195);
    push(series.utilization, lerp(series.utilization.at(-1), rand(40, 88), .4), 20, 95);
    push(series.energy, lerp(series.energy.at(-1), rand(240, 350), .4), 200, 380);
    push(series.throughput, lerp(series.throughput.at(-1), rand(1100, 2500), .4), 800, 2800);
    // 设备数据微扰
    devices.forEach(d => {
      d.temp = clamp(Math.round(d.temp + rand(-1.5, 1.5)), 30, 95);
      d.load = clamp(Math.round(d.load + rand(-3, 3)), 20, 99);
      d.power = clamp(d.power + rand(-.6, .6), 8, 55);
      d.vib = clamp(d.vib + rand(-.15, .15), .3, 6.2);
    });
  }

  function refreshCharts() {
    if (currentView === 'overview') chartRenderers.overview();
    else if (currentView === 'iot') chartRenderers.iot();
    else if (currentView === 'schedule') chartRenderers.schedule();
    else if (currentView === 'energy') chartRenderers.energy();
    else if (currentView === 'cluster') chartRenderers.cluster();
    else if (currentView === 'twin') chartRenderers.twin();
    else if (currentView === 'alarm') chartRenderers.alarm();
    else if (currentView === 'offload') chartRenderers.offload();
  }

  /* ============================================================
     初始化
     ============================================================ */
  function init() {
    // 首次静态渲染各模块数据
    renderIoT(); renderSchedule(); renderOffload(); renderEnergy();
    renderCluster(); renderAlarm(); renderIntegration();
    renderOverview(); updateDeviceDetail();
    bindEvents();
    switchView('overview');

    // 顶部 KPI
    $('#topNodes').textContent = '1,248';
    $('#topLatency').textContent = '142 ms';
    $('#topAvail').textContent = '99.97%';

    // 定时刷新
    setInterval(() => { pushData(); refreshCharts(); }, 2500);
    // 场景动画（常驻渲染当前视图场景）
    setInterval(() => {
      if (currentView === 'overview') renderScene($('#sceneOverview'), 'factory');
      else if (currentView === 'twin') renderScene($('#sceneTwin'), 'twin');
      else if (currentView === 'energy') renderScene($('#sceneEnergy'), 'energy');
      else if (currentView === 'cluster') renderScene($('#sceneCluster'), 'cluster');
    }, 60);
    // 告警趋势定时
    setInterval(() => {
      series.alarmTrend.shift(); series.alarmTrend.push(randInt(0, 9));
      if (currentView === 'alarm') chartRenderers.alarm();
    }, 5000);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
