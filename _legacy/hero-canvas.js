/**
 * GIDEON — Hero Particle Orb
 * Three.js interactive nucleus with mouse-reactive particles
 */
(function() {
  'use strict';
  
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;
  
  // ---- Setup ----
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.z = 4;
  
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  
  // ---- Mouse tracking ----
  const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
  
  document.addEventListener('mousemove', function(e) {
    mouse.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.targetY = (e.clientY / window.innerHeight - 0.5) * 2;
  });
  
  // ---- Particle Orb ----
  const PARTICLE_COUNT = 3500;
  const ORB_RADIUS = 1.5;
  
  // Geometry: sphere distribution
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const colors = new Float32Array(PARTICLE_COUNT * 3);
  const sizes = new Float32Array(PARTICLE_COUNT);
  const phases = new Float32Array(PARTICLE_COUNT); // for wave animation
  
  const violet = new THREE.Color('#7C3AED');
  const cyan = new THREE.Color('#06B6D4');
  const white = new THREE.Color('#F8FAFC');
  const tempColor = new THREE.Color();
  
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    // Distribute on sphere surface + some inside
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = ORB_RADIUS * (0.6 + Math.random() * 0.4);
    
    positions[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
    
    // Color: mix violet/cyan based on position, white at center
    const t = Math.random();
    if (t < 0.5) {
      tempColor.copy(violet).lerp(cyan, Math.random());
    } else if (t < 0.85) {
      tempColor.copy(violet).lerp(white, Math.random() * 0.3);
    } else {
      tempColor.copy(cyan).lerp(white, Math.random() * 0.3);
    }
    colors[i * 3]     = tempColor.r;
    colors[i * 3 + 1] = tempColor.g;
    colors[i * 3 + 2] = tempColor.b;
    
    sizes[i] = 0.02 + Math.random() * 0.03;
    phases[i] = Math.random() * Math.PI * 2;
  }
  
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('phase', new THREE.BufferAttribute(phases, 1));
  
  // Shader material
  const vertexShader = `
    attribute float size;
    attribute float phase;
    uniform float uTime;
    uniform float uMouse;
    varying vec3 vColor;
    varying float vAlpha;
    
    void main() {
      vColor = color;
      
      vec3 pos = position;
      float wave = sin(uTime * 1.5 + phase + pos.x * 2.0) * 0.08 * uMouse;
      pos += normalize(pos) * wave;
      
      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = size * (200.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
      
      float dist = length(position) / 1.5;
      vAlpha = 0.4 + (1.0 - dist) * 0.6;
    }
  `;
  
  const fragmentShader = `
    varying vec3 vColor;
    varying float vAlpha;
    
    void main() {
      vec2 center = gl_PointCoord - 0.5;
      float d = length(center);
      if (d > 0.5) discard;
      
      float glow = 1.0 - smoothstep(0.0, 0.5, d);
      gl_FragColor = vec4(vColor, glow * vAlpha);
    }
  `;
  
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMouse: { value: 0 }
    },
    vertexShader,
    fragmentShader,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  
  const particles = new THREE.Points(geometry, material);
  scene.add(particles);
  
  // ---- Core glow ----
  const coreGeo = new THREE.SphereGeometry(0.4, 32, 32);
  const coreMat = new THREE.MeshBasicMaterial({
    color: '#7C3AED',
    transparent: true,
    opacity: 0.15
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  scene.add(core);
  
  // ---- Constellation lines ----
  const LINE_COUNT = 80;
  const linePositions = new Float32Array(LINE_COUNT * 6);
  
  for (let i = 0; i < LINE_COUNT; i++) {
    const i1 = Math.floor(Math.random() * PARTICLE_COUNT);
    const i2 = Math.floor(Math.random() * PARTICLE_COUNT);
    
    linePositions[i * 6]     = positions[i1 * 3];
    linePositions[i * 6 + 1] = positions[i1 * 3 + 1];
    linePositions[i * 6 + 2] = positions[i1 * 3 + 2];
    linePositions[i * 6 + 3] = positions[i2 * 3];
    linePositions[i * 6 + 4] = positions[i2 * 3 + 1];
    linePositions[i * 6 + 5] = positions[i2 * 3 + 2];
  }
  
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  
  const lineMat = new THREE.LineBasicMaterial({
    color: '#7C3AED',
    transparent: true,
    opacity: 0.06,
    blending: THREE.AdditiveBlending
  });
  
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  scene.add(lines);
  
  // ---- Animation loop ----
  let time = 0;
  
  function animate() {
    requestAnimationFrame(animate);
    time += 0.016;
    
    // Smooth mouse follow
    mouse.x += (mouse.targetX - mouse.x) * 0.05;
    mouse.y += (mouse.targetY - mouse.y) * 0.05;
    
    // Rotate particles
    particles.rotation.y = time * 0.08 + mouse.x * 0.3;
    particles.rotation.x = Math.sin(time * 0.05) * 0.1 + mouse.y * 0.2;
    
    lines.rotation.y = particles.rotation.y;
    lines.rotation.x = particles.rotation.x;
    
    // Core pulse
    const pulse = 1 + Math.sin(time * 2) * 0.1;
    core.scale.set(pulse, pulse, pulse);
    coreMat.opacity = 0.1 + Math.sin(time * 1.5) * 0.05;
    
    // Update uniforms
    material.uniforms.uTime.value = time;
    material.uniforms.uMouse.value = 0.5 + Math.abs(mouse.x) * 0.5;
    
    // Slight camera drift
    camera.position.x = mouse.x * 0.3;
    camera.position.y = -mouse.y * 0.2;
    camera.lookAt(0, 0, 0);
    
    renderer.render(scene, camera);
  }
  
  animate();
  
  // ---- Resize ----
  window.addEventListener('resize', function() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
  
})();
