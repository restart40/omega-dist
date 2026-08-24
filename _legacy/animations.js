/**
 * GIDEON — GSAP Animations
 * Cinematic scroll animations + interactivity
 */
(function() {
  'use strict';

  gsap.registerPlugin(ScrollTrigger);

  // ---- Scroll Progress ----
  gsap.to('.scroll-progress-fill', {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: true }
  });

  // ---- Hero Entrance ----
  var heroTl = gsap.timeline({ delay: 0.3 });
  heroTl.from('.hero-badge', { opacity: 0, y: 20, duration: 0.6 });
  heroTl.from('.hero-title', { opacity: 0, y: 40, duration: 0.8, ease: 'power3.out' }, '-=0.2');
  heroTl.from('.hero-subtitle', { opacity: 0, y: 20, duration: 0.6 }, '-=0.3');
  heroTl.from('.hero-actions', { opacity: 0, y: 20, duration: 0.5 }, '-=0.2');
  heroTl.from('.hero-metrics', { opacity: 0, y: 20, duration: 0.5 }, '-=0.2');

  // ---- HUD Cards Entrance ----
  gsap.from('.hud-card', {
    opacity: 0,
    y: 60,
    rotationX: 10,
    stagger: 0.15,
    duration: 0.8,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.hud-grid', start: 'top 75%', end: 'bottom 20%', toggleActions: 'play none none reverse' }
  });

  // ---- Layer Panels (Scrollytelling) ----
  document.querySelectorAll('.layer-panel').forEach(function(panel, i) {
    var tl = gsap.timeline({
      scrollTrigger: {
        trigger: panel,
        start: 'top 80%',
        end: 'bottom 20%',
        toggleActions: 'play none none reverse'
      }
    });

    tl.from(panel.querySelector('.layer-number'), { opacity: 0, x: -50, duration: 0.5 });
    tl.from(panel.querySelector('.layer-tag'), { opacity: 0, y: 10, duration: 0.3 }, '-=0.2');
    tl.from(panel.querySelector('.layer-title'), { opacity: 0, y: 30, duration: 0.5 }, '-=0.1');
    tl.from(panel.querySelector('.layer-desc'), { opacity: 0, y: 20, duration: 0.4 }, '-=0.2');
    tl.from(panel.querySelectorAll('.layer-metric'), { opacity: 0, y: 15, stagger: 0.1, duration: 0.3 }, '-=0.1');

    if (panel.querySelector('.layer-orb')) {
      tl.from(panel.querySelector('.layer-orb'), { opacity: 0, scale: 0.5, duration: 0.8, ease: 'elastic.out(1, 0.5)' }, '-=0.8');
    }
  });

  // ---- Autonomy Slider ----
  var slider = document.getElementById('autonomy-slider');
  var valueEl = document.getElementById('autonomy-value');
  var statusEl = document.getElementById('autonomy-status');
  var previewEl = document.getElementById('autonomy-preview');

  if (slider) {
    slider.addEventListener('input', function() {
      var v = parseInt(this.value);
      valueEl.textContent = v + '%';
      valueEl.className = v === 100 ? 'autonomy-value full' : 'autonomy-value';
      statusEl.textContent = v === 100 ? '[AUTONOMOUS_MODE]' : v > 50 ? '[SEMI_AUTONOMOUS]' : '[MANUAL_MODE]';
      statusEl.className = v > 50 ? 'autonomy-status autonomous' : 'autonomy-status manual';

      previewEl.className = v === 100 ? 'autonomy-preview full' : 'autonomy-preview';

      previewEl.querySelectorAll('.autonomy-preview-line').forEach(function(line) {
        var threshold = parseInt(line.getAttribute('data-threshold'));
        line.className = v >= threshold ? 'autonomy-preview-line active' : 'autonomy-preview-line';
      });
    });
  }

  // ---- CTA Section ----
  gsap.from('.cta-terminal', {
    opacity: 0,
    y: 40,
    duration: 0.8,
    scrollTrigger: { trigger: '.section-cta', start: 'top 70%' }
  });

})();
