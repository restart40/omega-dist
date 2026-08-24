/* ============================================================
   OMEGA · PANEL — Health checks reales + UI reactiva
   Fetch HEAD a localhost cada 10s. Sin estados falsos.
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Configuración de servicios ---------- */
  var services = [
    { id: "nicolles-catalogo",    name: "NICOLLES Catálogo",   port: 8000,  path: "/",       warn: null },
    { id: "nicolles-msc2",        name: "NICOLLES MSC2",       port: 3000,  path: "/",       warn: null },
    { id: "shadowbroker",         name: "Shadowbroker",        port: 27015, path: "/",       warn: "Requiere Rust / privacy-core.dll" },
    { id: "fooocus",              name: "Fooocus",             port: 11434, path: "/",       warn: "Requiere conda + GPU >2GB" },
    { id: "guideon-computer-use", name: "GUIDEON Computer Use",port: 5000,  path: "/health", warn: null },
    { id: "pypi-feed",            name: "PyPI Feed",           port: 8123,  path: "/",       warn: null }
  ];

  var CHECK_INTERVAL = 10000;
  var TIMEOUT_MS = 2500;
  var isLocal = location.protocol === "file:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";

  /* ---------- Elementos DOM ---------- */
  var statusDot = document.getElementById("status-dot");
  var statusText = document.getElementById("status-text");

  /* ---------- Utilidades ---------- */
  function setPlateState(plate, state, msg) {
    // state: "checking" | "live" | "offline" | "warn"
    plate.classList.remove("checking", "live", "offline", "warn");
    plate.classList.add(state);
    var indicator = plate.querySelector(".status-indicator");
    var textEl = plate.querySelector(".status-text");
    if (indicator) indicator.setAttribute("data-state", state);
    if (textEl) textEl.textContent = msg;
  }

  function updateGlobalStatus(results) {
    var live = results.filter(function (r) { return r.state === "live"; }).length;
    var total = results.length;
    var warn = results.filter(function (r) { return r.state === "warn"; }).length;

    statusDot.className = "status-dot " + (live === total ? "live" : (live > 0 ? "partial" : "offline"));
    if (live === total) {
      statusText.textContent = "Todos los servicios operativos (" + live + "/" + total + ")";
    } else if (live > 0) {
      statusText.textContent = live + "/" + total + " servicios activos" + (warn ? " · " + warn + " con advertencia" : "");
    } else {
      statusText.textContent = "Ningún servicio detectado en local";
    }
  }

  /* ---------- Health check individual ---------- */
  function checkService(svc) {
    var plate = document.querySelector('.service-plate[data-service="' + svc.id + '"]');
    if (!plate) return Promise.resolve({ id: svc.id, state: "offline", msg: "Plate no encontrado" });

    if (!isLocal) {
      setPlateState(plate, "warn", "Solo funciona en local (file:// o localhost)");
      return Promise.resolve({ id: svc.id, state: "warn", msg: "No local" });
    }

    setPlateState(plate, "checking", "Verificando...");

    var url = "http://localhost:" + svc.port + svc.path;
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, TIMEOUT_MS);

    return fetch(url, { method: "HEAD", mode: "no-cors", signal: controller.signal, cache: "no-store" })
      .then(function () {
        clearTimeout(timeout);
        var state = svc.warn ? "warn" : "live";
        var msg = svc.warn ? "⚠ " + svc.warn : "● En línea";
        setPlateState(plate, state, msg);
        return { id: svc.id, state: state, msg: msg };
      })
      .catch(function (err) {
        clearTimeout(timeout);
        var isAbort = err.name === "AbortError";
        var msg = isAbort ? "⏱ Timeout (" + TIMEOUT_MS + "ms)" : "✗ Sin respuesta";
        setPlateState(plate, "offline", msg);
        return { id: svc.id, state: "offline", msg: msg };
      });
  }

  /* ---------- Ciclo de verificación ---------- */
  function runChecks() {
    var promises = services.map(checkService);
    Promise.all(promises).then(updateGlobalStatus);
  }

  /* ---------- Inicialización ---------- */
  function init() {
    // Primera pasada inmediata
    runChecks();
    // Repetir
    setInterval(runChecks, CHECK_INTERVAL);

    // Indicador visual de que estamos en local o no
    if (!isLocal) {
      statusDot.classList.add("warn");
      statusText.textContent = "Modo remoto: los enlaces apuntan a localhost (no funcionarán aquí)";
    }
  }

  // Esperar a que el DOM esté listo (organism.js ya se carga antes)
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();