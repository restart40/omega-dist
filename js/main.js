/* ============================================================
   OMEGA · MAIN — Ritual de carga · Cursor-instrumento ·
   Choreography de scroll (IO + rAF) · Activación
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- RITUAL DE CARGA ---------- */
  var loader = document.getElementById("loader");
  var wordEl = document.getElementById("loader-word");
  var countEl = document.getElementById("loader-count");
  var fillEl = document.getElementById("loader-fill");
  var WORDS = ["MEMORIA", "SEÑAL", "ÓRGANOS", "OMEGA"];

  function runLoader() {
    if (reduceMotion) { finishLoad(); return; }
    var p = 0, wi = 0;
    var iv = setInterval(function () {
      // easing no lineal: rápido-slow-slow-rápido
      p += Math.max(0.4, (100 - p) * 0.06) * (0.7 + Math.random() * 0.6);
      if (p > 100) p = 100;
      var shown = Math.min(Math.round(p), 100);
      countEl.textContent = String(shown).padStart(3, "0");
      fillEl.style.width = shown + "%";
      var targetWord = Math.min(Math.floor(p / 26), WORDS.length - 1);
      if (targetWord !== wi) {
        wi = targetWord;
        wordEl.textContent = WORDS[wi];
        wordEl.style.animation = "none";
        void wordEl.offsetWidth;               // reinicia animación
        wordEl.style.animation = "";
      }
      if (p >= 100) {
        clearInterval(iv);
        setTimeout(finishLoad, 350);
      }
    }, 55);
  }

  function finishLoad() {
    document.body.removeAttribute("data-loading");
    document.body.classList.add("ready");
    loader.classList.add("done");
    setTimeout(function () { loader.remove(); }, 1600);
  }

  window.addEventListener("load", function () {
    // espera mínima real de fuentes para evitar FOUT en display
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { setTimeout(runLoader, 120); });
    } else {
      runLoader();
    }
  });
  // red de seguridad: nunca colgar sin fuentes
  setTimeout(function () {
    if (document.body.hasAttribute("data-loading")) finishLoad();
  }, 4000);

  /* ---------- CURSOR INSTRUMENTO ---------- */
  var cursor = document.getElementById("cursor");
  if (cursor && !reduceMotion && window.matchMedia("(hover:hover)").matches) {
    var dot = cursor.querySelector(".cursor-dot");
    var ring = cursor.querySelector(".cursor-ring");
    var cx = -50, cy = -50, rx = -50, ry = -50;
    var target = { x: -50, y: -50 };

    window.addEventListener("pointermove", function (e) {
      target.x = e.clientX; target.y = e.clientY;
      var el = e.target.closest ? e.target.closest("a,button,.organ-name") : null;
      cursor.classList.toggle("is-link", !!el);
      var dCore = Math.hypot(e.clientX - coreX(), e.clientY - coreY());
      cursor.classList.toggle("is-hold", dCore < 110);
    }, { passive: true });

    function coreX() { return innerWidth * 0.68; }
    function coreY() { return innerHeight * 0.42; }

    (function loopCursor() {
      cx += (target.x - cx) * 0.35;  // punto: casi pegado
      cy += (target.y - cy) * 0.35;
      rx += (target.x - rx) * 0.16;  // anillo: masa mayor → lag
      ry += (target.y - ry) * 0.16;
      dot.style.transform = "translate(" + cx + "px," + cy + "px) translate(-50%,-50%)";
      ring.style.transform = "translate(" + rx + "px," + ry + "px) translate(-50%,-50%)";
      requestAnimationFrame(loopCursor);
    })();
  }

  /* ---------- MANIFIESTO: palabras que se encienden ---------- */
  var mText = document.getElementById("manifesto-text");
  if (mText) {
    var words = mText.textContent.trim().split(/\s+/);
    mText.innerHTML = words.map(function (w) {
      return '<span class="w">' + w + "</span>";
    }).join(" ");
    var spans = mText.querySelectorAll(".w");

    function paintManifesto() {
      var r = mText.getBoundingClientRect();
      var vh = innerHeight;
      // progreso: 0 cuando entra por abajo → 1 cuando su centro pasa 40% del viewport
      var prog = (vh * 0.85 - r.top) / (vh * 0.85);
      var lit = Math.floor(prog * spans.length);
      spans.forEach(function (s, i) { s.classList.toggle("on", i < lit); });
    }
    if (!reduceMotion) {
      window.addEventListener("scroll", paintManifesto, { passive: true });
      window.addEventListener("resize", paintManifesto);
    } else {
      spans.forEach(function (s) { s.classList.add("on"); });
    }
  }

  /* ---------- ÓRGANOS: entrada + evento al organismo ---------- */
  var organsEls = document.querySelectorAll(".organ");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var ioOrgans = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) en.target.classList.add("seen");
      });
    }, { threshold: 0.25 });
    organsEls.forEach(function (el) { ioOrgans.observe(el); });

    // nodo activo del canvas según órgano dominante en pantalla
    var ioActive = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var idx = parseInt(en.target.getAttribute("data-node"), 10);
          window.dispatchEvent(new CustomEvent("omega:organ", { detail: idx }));
        }
      });
    }, { threshold: 0.55 });
    organsEls.forEach(function (el) { ioActive.observe(el); });
  } else {
    organsEls.forEach(function (el) {
      el.classList.add("seen");
      window.dispatchEvent(new CustomEvent("omega:organ", {
        detail: parseInt(el.getAttribute("data-node"), 10)
      }));
    });
  }

  /* ---------- CIRCUITO: pasos en secuencia ---------- */
  var steps = document.querySelectorAll(".flow-step");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var ioSteps = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var delay = parseInt(en.target.getAttribute("data-i"), 10) || 0;
          setTimeout(function () { en.target.classList.add("seen"); }, delay * 140);
          ioSteps.unobserve(en.target);
        }
      });
    }, { threshold: 0.4 });
    steps.forEach(function (el, i) {
      el.setAttribute("data-i", String(i));
      ioSteps.observe(el);
    });
  } else {
    steps.forEach(function (el) { el.classList.add("seen"); });
  }

  /* ---------- ACTIVACIÓN: copiar con feedback físico ---------- */
  var cmdBtn = document.getElementById("copy-cmd");
  var copyLabel = document.getElementById("cmd-copy-label");
  if (cmdBtn) {
    var tId = null;
    cmdBtn.addEventListener("click", function () {
      var text = ".\\start-omega.ps1";
      function ok() {
        cmdBtn.classList.add("copied");
        copyLabel.textContent = "copiado";
        clearTimeout(tId);
        tId = setTimeout(function () {
          cmdBtn.classList.remove("copied");
          copyLabel.textContent = "copiar";
        }, 2000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(ok).catch(function () { legacy(); });
      } else { legacy(); }
      function legacy() {
        var ta = document.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); ok(); } catch (e) {}
        ta.remove();
      }
    });
  }

})();
