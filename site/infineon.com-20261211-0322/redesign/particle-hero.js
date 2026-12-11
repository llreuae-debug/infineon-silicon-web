/* ==========================================================================
   Infineon Silicon — Interactive 3D WebGL Particle Hero
   Three.js + Custom GLSL Shaders | Monochrome #050505 | Adaptive 60fps
   ========================================================================== */
(function () {
  'use strict';

  var THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.min.js';

  function initMagneticCTA(hero) {
    if (!matchMedia('(hover:hover)').matches || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    hero.querySelectorAll('.banner-left-side .gap').forEach(function (btn) {
      var raf = 0;
      btn.addEventListener('pointermove', function (e) {
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0;
          var r = btn.getBoundingClientRect();
          var dx = (e.clientX - (r.left + r.width * 0.5)) * 0.22;
          var dy = (e.clientY - (r.top + r.height * 0.5)) * 0.28;
          btn.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';
        });
      });
      btn.addEventListener('pointerleave', function () {
        btn.style.transform = '';
      });
    });
  }

  function supportsWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (_) {
      return false;
    }
  }

  function loadThree(cb) {
    if (window.THREE) return cb(window.THREE);
    var s = document.createElement('script');
    s.src = THREE_CDN;
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.onload = function () { if (window.THREE) cb(window.THREE); };
    s.onerror = function () { /* graceful static fallback */ };
    document.head.appendChild(s);
  }

  function buildHeroParticles(hero, THREE) {
    var w = hero.clientWidth || window.innerWidth;
    var h = hero.clientHeight || window.innerHeight;
    var isMobile = w < 768;
    var isTablet = w >= 768 && w < 1024;
    var COUNT = isMobile ? 2800 : (isTablet ? 5600 : 9600);

    var canvasWrap = document.createElement('div');
    canvasWrap.className = 'g-particle-stage';
    canvasWrap.setAttribute('aria-hidden', 'true');
    hero.insertBefore(canvasWrap, hero.firstChild);

    var renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.setClearColor(0x050505, 1);
    canvasWrap.appendChild(renderer.domElement);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 100);
    camera.position.set(0, 0.2, isMobile ? 13.5 : 10.8);

    // Precompute 3 formation targets per particle: Scatter, Wave, Silicon Chip
    var posScatter = new Float32Array(COUNT * 3);
    var posWave = new Float32Array(COUNT * 3);
    var posChip = new Float32Array(COUNT * 3);
    var aPhase = new Float32Array(COUNT);
    var aSize = new Float32Array(COUNT);
    var aSignal = new Float32Array(COUNT);
    var aLayer = new Float32Array(COUNT);

    // Offset chip slightly right on desktop so left editorial copy breathes
    var chipCenterX = isMobile ? 0.0 : 1.65;
    var chipCenterY = isMobile ? 0.7 : -0.1;

    for (var i = 0; i < COUNT; i++) {
      var i3 = i * 3;
      var u = Math.random();
      var v = Math.random();

      // 1. Scattered microscopic cloud
      var theta = u * Math.PI * 2;
      var phi = Math.acos(2 * v - 1);
      var rad = 2.5 + Math.pow(Math.random(), 0.7) * 7.5;
      posScatter[i3]     = rad * Math.sin(phi) * Math.cos(theta) * 1.45;
      posScatter[i3 + 1] = rad * Math.cos(phi) * 0.85;
      posScatter[i3 + 2] = (Math.random() - 0.5) * 6.5 - 1.0;

      // 2. Flowing 3D wave ribbon
      var wx = (u - 0.5) * 16.0;
      var wz = (v - 0.5) * 7.5;
      var wy = Math.sin(wx * 0.48 + wz * 0.35) * 1.15 + Math.cos(wz * 0.8) * 0.45;
      posWave[i3]     = wx;
      posWave[i3 + 1] = wy - 0.25;
      posWave[i3 + 2] = wz - 0.8;

      // 3. Silicon Microchip / Die Architecture
      var role = Math.random();
      var cx = 0, cy = 0, cz = 0, sig = 0;

      if (role < 0.34) {
        // Central silicon die core (dense micro-grid)
        var gx = Math.floor(Math.random() * 24) / 23 - 0.5;
        var gy = Math.floor(Math.random() * 24) / 23 - 0.5;
        cx = gx * 2.5 + (Math.random() - 0.5) * 0.04;
        cy = gy * 2.5 + (Math.random() - 0.5) * 0.04;
        cz = (Math.random() - 0.5) * 0.22;
        sig = (Math.abs(gx) < 0.18 || Math.abs(gy) < 0.18) ? 0.85 : 0.25;
      } else if (role < 0.56) {
        // Concentric package substrate / bond-pad rings
        var ring = 1 + Math.floor(Math.random() * 3);
        var half = 1.45 + ring * 0.48;
        var side = Math.floor(Math.random() * 4);
        var t = (Math.random() - 0.5) * 2 * half;
        if (side === 0) { cx = t; cy = half; }
        else if (side === 1) { cx = t; cy = -half; }
        else if (side === 2) { cx = half; cy = t; }
        else { cx = -half; cy = t; }
        cz = (ring - 2) * 0.12 + (Math.random() - 0.5) * 0.05;
        sig = 0.55;
      } else if (role < 0.86) {
        // Radiating signal traces / bus interconnects (4 cardinal + 4 diagonal)
        var busIdx = Math.floor(Math.random() * 16);
        var angle = (busIdx / 16) * Math.PI * 2;
        var dist = 1.55 + Math.random() * 3.9;
        // Orthogonal Manhattan bend for authentic PCB/IC routing feel
        var bend = dist > 2.8 ? 0.35 * ((busIdx % 2 === 0) ? 1 : -1) : 0;
        cx = Math.cos(angle) * dist + Math.cos(angle + 1.57) * bend;
        cy = Math.sin(angle) * dist + Math.sin(angle + 1.57) * bend;
        cz = (Math.random() - 0.5) * 0.14;
        sig = 1.0; // high signal carrier
      } else {
        // Ambient depth dust surrounding the die
        var aAng = Math.random() * Math.PI * 2;
        var aRad = 3.2 + Math.random() * 5.2;
        cx = Math.cos(aAng) * aRad;
        cy = Math.sin(aAng) * aRad * 0.72;
        cz = (Math.random() - 0.5) * 4.5 - 1.2;
        sig = 0.0;
      }

      // Apply subtle 3D isometric tilt to the silicon die
      var tiltX = -0.34;
      var tiltY = -0.26;
      var ty1 = cy * Math.cos(tiltX) - cz * Math.sin(tiltX);
      var tz1 = cy * Math.sin(tiltX) + cz * Math.cos(tiltX);
      var tx2 = cx * Math.cos(tiltY) + tz1 * Math.sin(tiltY);
      var tz2 = -cx * Math.sin(tiltY) + tz1 * Math.cos(tiltY);

      posChip[i3]     = tx2 + chipCenterX;
      posChip[i3 + 1] = ty1 + chipCenterY;
      posChip[i3 + 2] = tz2;

      aPhase[i] = Math.random() * Math.PI * 2;
      aSize[i]  = 0.7 + Math.pow(Math.random(), 2.2) * 2.4;
      aSignal[i] = sig;
      aLayer[i] = Math.random();
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posScatter, 3));
    geo.setAttribute('aWave', new THREE.BufferAttribute(posWave, 3));
    geo.setAttribute('aChip', new THREE.BufferAttribute(posChip, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(aPhase, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
    geo.setAttribute('aSignal', new THREE.BufferAttribute(aSignal, 1));
    geo.setAttribute('aLayer', new THREE.BufferAttribute(aLayer, 1));

    var uniforms = {
      uTime:       { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uMouse:      { value: new THREE.Vector2(99, 99) },
      uMouseActive:{ value: 0 },
      uRipplePos:  { value: new THREE.Vector2(0, 0) },
      uRippleTime: { value: -10 },
      uBurstPos:   { value: new THREE.Vector2(0, 0) },
      uBurstTime:  { value: -10 },
      uScroll:     { value: 0 }
    };

    var vertexShader = [
      'attribute vec3 aWave;',
      'attribute vec3 aChip;',
      'attribute float aPhase;',
      'attribute float aSize;',
      'attribute float aSignal;',
      'attribute float aLayer;',
      'uniform float uTime;',
      'uniform float uPixelRatio;',
      'uniform vec2 uMouse;',
      'uniform float uMouseActive;',
      'uniform vec2 uRipplePos;',
      'uniform float uRippleTime;',
      'uniform vec2 uBurstPos;',
      'uniform float uBurstTime;',
      'uniform float uScroll;',
      'varying float vAlpha;',
      'varying float vSignalGlow;',
      'varying float vLayer;',
      '',
      '// Compact 3D organic noise approximation',
      'vec3 organicOffset(vec3 p, float t, float ph) {',
      '  float nx = sin(p.y * 0.7 + t * 0.65 + ph) * cos(p.z * 0.5 + t * 0.4);',
      '  float ny = cos(p.x * 0.6 + t * 0.55 + ph) * sin(p.z * 0.6 + t * 0.45);',
      '  float nz = sin(p.x * 0.5 + p.y * 0.5 + t * 0.5 + ph);',
      '  return vec3(nx, ny, nz);',
      '}',
      '',
      'void main() {',
      '  float t = uTime;',
      '  // Timeline: 0-1s fade in | 1-3s wave | 3-5s chip | 5-7s signals | 7-9s dissolve | 9s+ seamless loop',
      '  float introFade = smoothstep(0.0, 1.1, t);',
      '  float loopT = t < 9.0 ? t : 1.0 + mod(t - 9.0, 10.0);',
      '',
      '  float wWave = smoothstep(0.8, 2.6, loopT) * (1.0 - smoothstep(3.0, 4.6, loopT));',
      '  float wChip = smoothstep(2.8, 4.8, loopT) * (1.0 - smoothstep(7.0, 8.8, loopT));',
      '  float wScatter = max(0.0, 1.0 - wWave - wChip);',
      '',
      '  // Continuous organic wave motion',
      '  vec3 wavePos = aWave;',
      '  wavePos.y += sin(aWave.x * 0.55 + t * 0.9) * 0.42 + cos(aWave.z * 0.7 + t * 0.6) * 0.25;',
      '  wavePos.z += sin(aWave.x * 0.3 + t * 0.5) * 0.35;',
      '',
      '  // Subtle breathing on chip + dissolve turbulence',
      '  vec3 noiseVec = organicOffset(aChip, t, aPhase);',
      '  vec3 chipPos = aChip + noiseVec * (0.04 + 0.35 * (1.0 - wChip));',
      '  vec3 scatterPos = position + noiseVec * 0.65;',
      '',
      '  vec3 pos = scatterPos * wScatter + wavePos * wWave + chipPos * wChip;',
      '',
      '  // Scroll transition: lift upward & disperse slightly',
      '  pos.y += uScroll * 4.2;',
      '  pos.z -= uScroll * 2.5;',
      '  pos += noiseVec * (uScroll * 1.4);',
      '',
      '  // Mouse subtle attraction & proximity response',
      '  vec2 toMouse = uMouse - pos.xy;',
      '  float mDist = length(toMouse);',
      '  float mInfluence = exp(-mDist * 0.48) * uMouseActive;',
      '  pos.xy += toMouse * mInfluence * 0.28;',
      '  pos.z += mInfluence * 0.65;',
      '',
      '  // Soft cursor ripple',
      '  float rAge = t - uRippleTime;',
      '  if (rAge > 0.0 && rAge < 2.2) {',
      '    float rDist = length(pos.xy - uRipplePos);',
      '    float ring = exp(-pow(rDist - rAge * 4.2, 2.0) * 1.8) * (1.0 - rAge / 2.2);',
      '    pos.z += ring * 0.55;',
      '  }',
      '',
      '  // Click dispersion pulse',
      '  float bAge = t - uBurstTime;',
      '  if (bAge > 0.0 && bAge < 2.4) {',
      '    vec2 bDir = pos.xy - uBurstPos;',
      '    float bDist = length(bDir) + 0.001;',
      '    float bWave = exp(-bDist * 0.38) * sin(bAge * 3.14159 / 2.4);',
      '    pos.xy += normalize(bDir) * bWave * 1.35;',
      '    pos.z += bWave * 0.9;',
      '  }',
      '',
      '  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);',
      '  gl_Position = projectionMatrix * mvPosition;',
      '',
      '  // Signal pulse racing through chip traces (peaks around 5-7s and on loop)',
      '  float signalWindow = smoothstep(4.6, 5.4, loopT) * (1.0 - smoothstep(7.2, 8.4, loopT));',
      '  float pulse = 0.5 + 0.5 * sin(length(aChip.xy - vec2(' + chipCenterX.toFixed(2) + ',' + chipCenterY.toFixed(2) + ')) * 3.4 - t * 5.2 + aPhase * 0.4);',
      '  vSignalGlow = aSignal * signalWindow * pow(pulse, 3.0);',
      '',
      '  float depthScale = clamp(12.0 / max(1.5, -mvPosition.z), 0.45, 2.6);',
      '  gl_PointSize = aSize * depthScale * uPixelRatio * (1.0 + vSignalGlow * 0.65 + mInfluence * 0.35);',
      '',
      '  float scrollFade = clamp(1.0 - uScroll * 1.15, 0.0, 1.0);',
      '  vAlpha = introFade * scrollFade * (0.28 + 0.55 * aLayer + vSignalGlow * 0.45 + mInfluence * 0.25);',
      '  vLayer = aLayer;',
      '}'
    ].join('\n');

    var fragmentShader = [
      'varying float vAlpha;',
      'varying float vSignalGlow;',
      'varying float vLayer;',
      '',
      'void main() {',
      '  vec2 uv = gl_PointCoord - vec2(0.5);',
      '  float d = length(uv);',
      '  if (d > 0.5) discard;',
      '',
      '  // Soft luminous core + subtle halo',
      '  float core = smoothstep(0.5, 0.06, d);',
      '  float glow = pow(core, 1.85);',
      '',
      '  // Monochrome white & silver palette',
      '  vec3 silver = vec3(0.68, 0.71, 0.75);',
      '  vec3 pureWhite = vec3(1.0, 1.0, 1.0);',
      '  vec3 col = mix(silver, pureWhite, clamp(vLayer * 0.65 + vSignalGlow * 0.9, 0.0, 1.0));',
      '',
      '  gl_FragColor = vec4(col, glow * vAlpha);',
      '}'
    ].join('\n');

    var mat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    var points = new THREE.Points(geo, mat);
    scene.add(points);

    // Damped mouse state
    var targetMouse = new THREE.Vector2(0, 0);
    var currentMouse = new THREE.Vector2(0, 0);
    var mouseActive = 0;
    var lastRipple = 0;

    function toWorldPlane(clientX, clientY) {
      var rect = hero.getBoundingClientRect();
      var nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      var ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
      var aspect = rect.width / Math.max(1, rect.height);
      var halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
      return { x: nx * halfH * aspect, y: ny * halfH };
    }

    function onPointerMove(e) {
      var p = toWorldPlane(e.clientX, e.clientY);
      targetMouse.set(p.x, p.y);
      mouseActive = 1;
      var now = uniforms.uTime.value;
      if (now - lastRipple > 0.22) {
        uniforms.uRipplePos.value.set(p.x, p.y);
        uniforms.uRippleTime.value = now;
        lastRipple = now;
      }
    }

    function onPointerLeave() { mouseActive = 0; }

    function onClick(e) {
      if (e.target && e.target.closest('a,button,.banner-ctroller-section')) return;
      var p = toWorldPlane(e.clientX, e.clientY);
      uniforms.uBurstPos.value.set(p.x, p.y);
      uniforms.uBurstTime.value = uniforms.uTime.value;
    }

    function onScroll() {
      var rect = hero.getBoundingClientRect();
      var p = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height * 0.85)));
      uniforms.uScroll.value = p;
      hero.style.setProperty('--hero-scroll', p.toFixed(3));
    }

    function onResize() {
      var nw = hero.clientWidth || window.innerWidth;
      var nh = hero.clientHeight || window.innerHeight;
      camera.aspect = nw / nh;
      camera.position.z = nw < 768 ? 13.5 : 10.8;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(nw, nh);
      uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
    }

    hero.addEventListener('pointermove', onPointerMove, { passive: true });
    hero.addEventListener('pointerleave', onPointerLeave, { passive: true });
    hero.addEventListener('click', onClick);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    var clock = new THREE.Clock();
    var isVisible = true;

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        isVisible = entries[0].isIntersecting;
      }, { threshold: 0.02 });
      io.observe(hero);
    }

    renderer.setAnimationLoop(function () {
      if (document.hidden || !isVisible) {
        clock.getDelta();
        return;
      }
      var dt = Math.min(clock.getDelta(), 0.05);
      uniforms.uTime.value += dt;

      // Exponential damping for mouse & subtle camera parallax
      var damp = 1 - Math.exp(-6 * dt);
      currentMouse.lerp(targetMouse, damp);
      uniforms.uMouse.value.copy(currentMouse);
      uniforms.uMouseActive.value += (mouseActive - uniforms.uMouseActive.value) * damp;

      camera.position.x += (currentMouse.x * 0.035 - camera.position.x) * damp;
      camera.position.y += (0.2 + currentMouse.y * 0.025 - camera.position.y) * damp;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    });

    function cleanup() {
      renderer.setAnimationLoop(null);
      hero.removeEventListener('pointermove', onPointerMove);
      hero.removeEventListener('pointerleave', onPointerLeave);
      hero.removeEventListener('click', onClick);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
    }
    window.addEventListener('pagehide', cleanup, { once: true });
  }

  function boot() {
    var hero = document.querySelector('.homepage .herobanner.add-gaps');
    if (!hero) return;
    initMagneticCTA(hero);

    if (matchMedia('(prefers-reduced-motion:reduce)').matches || !supportsWebGL()) {
      hero.classList.add('g-particle-fallback');
      return;
    }
    loadThree(function (THREE) {
      buildHeroParticles(hero, THREE);
    });
  }

  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();
})();
