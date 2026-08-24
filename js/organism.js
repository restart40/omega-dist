/* ============================================================
   OMEGA · ORGANISM — Sistema nervioso artificial en canvas 2D
   Núcleo (memoria) + órganos conectados por fibras vivas.
   Física por masas: puntero rápido, señales medias, deriva lenta.
   Cero dependencias. Pausa al ocultar. Reduced-motion estático.
   ============================================================ */
(function () {
  "use strict";

  var canvas = document.getElementById("organism");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- estado global ---------- */
  var W = 0, H = 0, DPR = 1;
  var t = 0;                    // tiempo continuo
  var scrollY = 0, scrollDrift = 0;   // deriva ambiental (masa lenta)
  var mouse = { x: -9999, y: -9999 }; // objetivo puntero
  var smouse = { x: -9999, y: -9999}; // puntero suavizado (masa rápida)
  var holding = false, charge = 0;
  var activeNode = -1;          // órgano visible por scroll

  /* ---------- núcleo ---------- */
  var core = {
    bx: 0.68, by: 0.42,        // posición base (fracción)
    x: 0, y: 0,                // posición actual
    r: 26,
    breathe: 0
  };

  /* ---------- órganos (nodos satélite) ---------- */
  var organs = [
    { bx: 0.18, by: 0.30 },    // M·01 memoria (izq arriba)
    { bx: 0.86, by: 0.62 },    // I·02 inteligencia
    { bx: 0.24, by: 0.78 },    // H·03 manos
    { bx: 0.55, by: 0.16 },    // A·04 enjambre
    { bx: 0.90, by: 0.22 }     // G·05 imagen
  ];
  organs.forEach(function (o) {
    o.x = 0; o.y = 0; o.energy = 0;
  });

  /* ---------- señales que viajan por las fibras ---------- */
  var MAX_SIGNALS = 26;
  var signals = [];
  function spawnSignal(fromCore) {
    if (signals.length >= MAX_SIGNALS) return;
    var idx = (Math.random() * organs.length) | 0;
    if (!fromCore && Math.random() < 0.25) idx = activeNode >= 0 ? activeNode : idx;
    signals.push({
      node: idx,
      p: fromCore ? 0 : Math.random(),          // progreso 0..1
      dir: fromCore ? 1 : (Math.random() < 0.5 ? 1 : -1),
      speed: 0.0035 + Math.random() * 0.004,
      hue: Math.random() < 0.75 ? "186,120,255" : "6,182,212", // violeta / cian
      size: 1 + Math.random() * 1.6
    });
  }
  for (var i = 0; i < 14; i++) spawnSignal(false);

  /* ---------- curva de fibra (quadratic) ---------- */
  function fiberPoint(a, b, p) {
    // punto de control: perpendicular desplazada → arco orgánico
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    var dx = b.x - a.x, dy = b.y - a.y;
    var cx = mx - dy * 0.16, cy = my + dx * 0.16;
    var q = 1 - p;
    return {
      x: q * q * a.x + 2 * q * p * cx + p * p * b.x,
      y: q * q * a.y + 2 * q * p * cy + p * p * b.y
    };
  }

  /* ---------- resize ---------- */
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  /* ---------- entrada ---------- */
  window.addEventListener("pointermove", function (e) {
    mouse.x = e.clientX; mouse.y = e.clientY;
  }, { passive: true });

  window.addEventListener("pointerdown", function (e) {
    var d = dist(e.clientX, e.clientY, core.x, core.y);
    if (d < core.r * 4) holding = true;
  });
  window.addEventListener("pointerup", function () {
    if (holding && charge > 0.55) surge();
    holding = false;
  });
  window.addEventListener("pointerleave", function () { mouse.x = -9999; mouse.y = -9999; });

  function surge() {
    for (var k = 0; k < 12; k++) spawnSignal(true);
    core.breathe = 1.6; // latido fuerte
  }

  function dist(x1, y1, x2, y2) {
    var dx = x1 - x2, dy = y1 - y2; return Math.sqrt(dx * dx + dy * dy);
  }

  /* ---------- visibilidad de órganos por scroll ---------- */
  window.addEventListener("omega:organ", function (e) {
    activeNode = e.detail;
    if (activeNode >= 0) organs[activeNode].energy = 1;
  });

  window.addEventListener("scroll", function () {
    scrollY = window.scrollY || 0;
  }, { passive: true });

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) last = performance.now();
  });

  /* ---------- frame ---------- */
  var last = performance.now();
  function frame(now) {
    var dtms = Math.min(now - last, 50); last = now;
    t += dtms * 0.001;
    var dt = dtms / 16.7;

    update(dt);
    draw();

    if (!reduceMotion) requestAnimationFrame(frame);
  }

  function update(dt) {
    // masas distintas
    lerpTo(smouse, mouse, 0.14 * dt);            // cursor: masa ligera
    scrollDrift += (scrollY - scrollDrift) * 0.02 * dt; // cámara: masa pesada

    // núcleo respira + reacciona al puntero (masa media)
    var tx = core.bx * W;
    var ty = core.by * H - scrollDrift * 0.06;
    ty += Math.sin(t * 0.8) * 8;                  // respiración idle
    core.x += (tx - core.x) * (0.055 * dt);
    core.y += (ty - core.y) * (0.055 * dt);

    // puntero empuja el núcleo si se acerca
    var dc = dist(smouse.x, smouse.y, core.x, core.y);
    if (dc < 220 && dc > 0.001) {
      var f = (1 - dc / 220) * 26;
      core.x += ((smouse.x - core.x) / dc) * f * dt;
      core.y += ((smouse.y - core.y) / dc) * f * dt;
    }

    core.breathe *= 0.94;

    // órganos
    organs.forEach(function (o, i) {
      var ox = o.bx * W;
      var oy = o.by * H - scrollDrift * (0.03 + i * 0.008);
      oy += Math.sin(t * 0.6 + i * 1.7) * 6;      // deriva propia
      o.x += (ox - o.x) * (0.04 * dt);
      o.y += (oy - o.y) * (0.04 * dt);

      o.energy *= 0.985;
      // repulsión suave del puntero
      var d = dist(smouse.x, smouse.y, o.x, o.y);
      if (d < 140 && d > 0.001) {
        var fo = (1 - d / 140) * 14;
        o.x += ((smouse.x - o.x) / d) * fo * dt;
        o.y += ((smouse.y - o.y) / d) * fo * dt;
      }
    });

    // carga del hold
    charge = holding ? Math.min(charge + 0.016 * dt, 1) : Math.max(charge - 0.05 * dt, 0);

    // señales
    for (var s = signals.length - 1; s >= 0; s--) {
      var sig = signals[s];
      sig.p += sig.dir * sig.speed * (1 + charge * 2.2) * dt;
      if (sig.p > 1 || sig.p < 0) {
        if (sig.dir === 1) { sig.node = (Math.random() * organs.length) | 0; }
        sig.p = sig.dir === 1 ? 0 : 1;
        sig.hue = Math.random() < 0.75 ? "186,120,255" : "6,182,212";
      }
    }

    // reposición inicial tras primer resize
    if (!placed) place();
  }

  var placed = false;
  function place() {
    core.x = core.bx * W; core.y = core.by * H;
    organs.forEach(function (o) { o.x = o.bx * W; o.y = o.by * H; });
    placed = true;
  }

  /* ---------- dibujo ---------- */
  function draw() {
    ctx.clearRect(0, 0, W, H);

    // profundidad atmosférica: halo del núcleo
    var breath = core.r + Math.sin(t * 0.9) * 3 + core.breathe * 10;
    var g = ctx.createRadialGradient(core.x, core.y, 0, core.x, core.y, breath * 7);
    g.addColorStop(0, "rgba(124,58,237," + (0.16 + charge * 0.25) + ")");
    g.addColorStop(0.45, "rgba(124,58,237,.045)");
    g.addColorStop(1, "rgba(124,58,237,0)");
    ctx.fillStyle = g;
    ctx.fillRect(core.x - breath * 7, core.y - breath * 7, breath * 14, breath * 14);

    // fibras
    organs.forEach(function (o, i) {
      var hot = i === activeNode;
      var near = dist(smouse.x, smouse.y, midX(core, o), midY(core, o)) < 160;
      ctx.beginPath();
      ctx.moveTo(core.x, core.y);
      var mx = (core.x + o.x) / 2, my = (core.y + o.y) / 2;
      var dx = o.x - core.x, dy = o.y - core.y;
      ctx.quadraticCurveTo(mx - dy * 0.16, my + dx * 0.16, o.x, o.y);
      var alpha = 0.10 + o.energy * 0.35 + (hot ? 0.22 : 0) + (near ? 0.08 : 0) + charge * 0.15;
      ctx.strokeStyle = "rgba(139,132,180," + alpha.toFixed(3) + ")";
      ctx.lineWidth = hot ? 1.4 : 1;
      ctx.stroke();
    });

    // señales
    signals.forEach(function (sig) {
      var o = organs[sig.node];
      var pt = fiberPoint(core, o, sig.p);
      var fade = Math.sin(sig.p * Math.PI);       // nace y muere suave
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, sig.size + charge, 0, 6.2832);
      ctx.fillStyle = "rgba(" + sig.hue + "," + (0.85 * fade + charge * 0.15).toFixed(3) + ")";
      ctx.fill();
      // estela
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, (sig.size + charge) * 3, 0, 6.2832);
      ctx.fillStyle = "rgba(" + sig.hue + "," + (0.10 * fade).toFixed(3) + ")";
      ctx.fill();
    });

    // órganos: anillo + punto
    organs.forEach(function (o, i) {
      var hot = i === activeNode || o.energy > 0.25;
      var rr = hot ? 9 : 6;
      ctx.beginPath(); ctx.arc(o.x, o.y, rr, 0, 6.2832);
      ctx.fillStyle = hot ? "rgba(157,107,255,.95)" : "rgba(138,135,156,.65)";
      ctx.fill();
      if (hot) {
        ctx.beginPath(); ctx.arc(o.x, o.y, rr + 7, 0, 6.2832);
        ctx.strokeStyle = "rgba(157,107,255," + (0.35 * o.energy + 0.2).toFixed(3) + ")";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    });

    // núcleo: anillos concéntricos
    var R = core.r + Math.sin(t * 0.9) * 2.5 + core.breathe * 12;
    ctx.beginPath(); ctx.arc(core.x, core.y, R * 1.9 + charge * 22, 0, 6.2832);
    ctx.strokeStyle = "rgba(124,58,237," + (0.20 + charge * 0.4).toFixed(3) + ")";
    ctx.lineWidth = 1; ctx.stroke();

    ctx.beginPath(); ctx.arc(core.x, core.y, R, 0, 6.2832);
    ctx.fillStyle = "rgba(124,58,237," + (0.55 + charge * 0.45).toFixed(3) + ")";
    ctx.fill();

    ctx.beginPath(); ctx.arc(core.x, core.y, R * 0.38, 0, 6.2832);
    ctx.fillStyle = "rgba(232,230,240," + (0.85 + charge * 0.15).toFixed(3) + ")";
    ctx.fill();

    // anillo de carga (hold)
    if (charge > 0.01) {
      ctx.beginPath();
      ctx.arc(core.x, core.y, R * 1.9 + charge * 22, -Math.PI / 2, -Math.PI / 2 + 6.2832 * charge);
      ctx.strokeStyle = "rgba(16,185,129,.9)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  function midX(a, b) { return (a.x + b.x) / 2; }
  function midY(a, b) { return (a.y + b.y) / 2; }

  function lerpTo(obj, target, k) {
    obj.x += (target.x - obj.x) * k;
    obj.y += (target.y - obj.y) * k;
  }

  /* ---------- arranque ---------- */
  resize();
  window.addEventListener("resize", resize);

  if (reduceMotion) {
    placed = false; place();
    // un solo frame estático elegante
    t = 2; update(1); draw();
  } else {
    requestAnimationFrame(frame);
  }
})();
