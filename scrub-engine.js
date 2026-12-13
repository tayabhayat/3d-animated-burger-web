/* ============================================================================
   NOIR & EMBER — 1080p Canvas Scroll-Scrub Engine
   Adapted from lets-scroll reference architecture (scrub-engine.js)
   ----------------------------------------------------------------------------
   - Stitches N WebP frame sequences into one seamless sticky HTML5 Canvas
   - Smooth inertial damping (lerp) + per-act linger dwell easing
   - High-DPI Retina scaling (devicePixelRatio) + sliding-window decode cache
   - Seamless #050505 studio edge blending + cross-clip seam dissolves
   ========================================================================== */

(function (global) {
  'use strict';

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smoothstep = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };
  const lingerEase = (x, L) => {
    L = clamp(L);
    const c = x - 0.5;
    return (1 - L) * x + L * (4 * c * c * c + 0.5);
  };

  function pad4(n) {
    return String(n).padStart(4, '0');
  }

  function mountLetsScroll(container, config) {
    if (!container || !config || !config.sections || !config.sections.length) return null;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const SECTIONS = config.sections;
    const N = SECTIONS.length;
    const LERP = reduce ? 1 : (config.lerp || 0.11);
    const SEAM_BLEND = config.seamBlendFrames != null ? config.seamBlendFrames : 6;
    const MAX_DPR = config.maxDpr || 2;

    // ---- Build flat frame manifest & weighted scroll segments ----
    const FRAMES = [];
    const SEGMENTS = [];
    let totalWeight = 0;

    SECTIONS.forEach((sec, si) => {
      const count = sec.frames;
      const startIdx = FRAMES.length;
      for (let f = 1; f <= count; f++) {
        FRAMES.push({
          si,
          localIdx: f - 1,
          url: `${sec.dir}/frame_${pad4(f)}.webp`,
          img: null,
          loaded: false,
          decoded: false,
        });
      }
      const endIdx = FRAMES.length - 1;
      const weight = sec.scroll || 1.5;
      const seg = {
        si,
        id: sec.id,
        label: sec.label,
        count,
        startIdx,
        endIdx,
        weight,
        linger: sec.linger || 0,
        startW: totalWeight,
        endW: totalWeight + weight,
      };
      totalWeight += weight;
      SEGMENTS.push(seg);
    });

    const TOTAL_FRAMES = FRAMES.length;

    // ---- Canvas & DOM Setup ----
    const canvas = config.canvas;
    const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
    const track = config.track;
    const scrollbarFill = config.scrollbarFill;
    const routeHost = config.routeHost;
    const scrollCue = config.scrollCue;

    // Build route progress dots
    const dots = [];
    if (routeHost) {
      SECTIONS.forEach((sec, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ne-route__dot';
        btn.setAttribute('aria-label', `Jump to ${sec.label}`);
        btn.innerHTML = `<span class="ne-route__tip">${sec.label}</span><i></i>`;
        btn.addEventListener('click', () => jumpTo(i));
        routeHost.appendChild(btn);
        dots.push(btn);
      });
    }

    // ---- Viewport & High-DPI Layout ----
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    let laidOutW = vw;
    let totalScrollPx = 1;
    let currentDrawRect = { x: 0, y: 0, w: vw, h: vh };

    function computeDrawRect() {
      const aspect = vw / vh;
      const frameAspect = 1920 / 1080;
      let scale;
      if (aspect >= frameAspect) {
        // Ultrawide or exact 16:9: preserve full height so burger crown/base never clip;
        // lateral edges melt seamlessly into #050505.
        scale = vh / 1080;
      } else if (aspect >= 0.85) {
        // Standard laptop/tablet (16:10, 4:3, square): cover vertically while keeping center burger clear
        scale = Math.max(vw / 1920, vh / 1080);
      } else {
        // Portrait mobile: keep the ~56% center burger column cleanly inside the phone width
        scale = Math.max(vw / 960, vh / 1700);
      }
      const w = 1920 * scale;
      const h = 1080 * scale;
      const x = (vw - w) * 0.5;
      const y = (vh - h) * 0.5;
      return { x, y, w, h };
    }

    function resizeCanvas() {
      vw = window.innerWidth;
      vh = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.max(1, Math.round(vw * dpr));
      canvas.height = Math.max(1, Math.round(vh * dpr));
      canvas.style.width = vw + 'px';
      canvas.style.height = vh + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      currentDrawRect = computeDrawRect();
    }

    function layout() {
      resizeCanvas();
      laidOutW = vw;
      SEGMENTS.forEach((seg) => {
        seg.startPx = seg.startW * vh;
        seg.endPx = seg.endW * vh;
      });
      totalScrollPx = Math.max(1, totalWeight * vh);
      if (track) {
        track.style.height = (totalScrollPx + vh) + 'px';
      }
      readScroll();
      dirty = true;
    }

    function jumpTo(sectionIndex, customOffset = 0.5) {
      const seg = SEGMENTS[clamp(sectionIndex, 0, N - 1)];
      if (!seg) return;
      const y = seg.startPx + (seg.endPx - seg.startPx) * customOffset;
      window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    }

    // ---- Preloader & Prioritized Concurrent Frame Loader ----
    let loadedCount = 0;
    let preloaderFinished = false;
    const CONCURRENCY = 20;

    function buildLoadOrder() {
      const order = [];
      const seen = new Uint8Array(TOTAL_FRAMES);
      const push = (idx) => {
        if (idx >= 0 && idx < TOTAL_FRAMES && !seen[idx]) {
          seen[idx] = 1;
          order.push(idx);
        }
      };
      // 1. Keyframes across all 6 clips (immediate scrubbing coverage)
      SEGMENTS.forEach((seg) => {
        const step = Math.max(1, Math.floor(seg.count / 12));
        for (let i = seg.startIdx; i <= seg.endIdx; i += step) push(i);
        push(seg.endIdx);
      });
      // 2. Complete Clip 1 first for instant hero smoothness
      for (let i = SEGMENTS[0].startIdx; i <= SEGMENTS[0].endIdx; i++) push(i);
      // 3. Remaining frames in order
      for (let i = 0; i < TOTAL_FRAMES; i++) push(i);
      return order;
    }

    function startPreload() {
      const queue = buildLoadOrder();
      let cursor = 0;

      function finishCheck() {
        const pct = Math.min(100, Math.round((loadedCount / TOTAL_FRAMES) * 100));
        if (config.onProgress) config.onProgress(pct, loadedCount, TOTAL_FRAMES);
        if (loadedCount >= TOTAL_FRAMES && !preloaderFinished) {
          preloaderFinished = true;
          dirty = true;
          if (config.onReady) config.onReady();
        }
      }

      function next() {
        if (cursor >= queue.length) return;
        const idx = queue[cursor++];
        const frame = FRAMES[idx];
        const img = new Image();
        img.decoding = 'async';

        const done = (ok) => {
          frame.loaded = ok;
          if (ok) frame.img = img;
          loadedCount++;
          finishCheck();
          next();
        };

        img.onload = () => done(true);
        img.onerror = () => done(false);
        img.src = frame.url;
      }

      for (let w = 0; w < CONCURRENCY; w++) next();
    }

    // ---- Sliding-Window GPU Decode Cache ----
    let lastWarmIdx = -1;
    function warmDecodeWindow(centerIdx) {
      if (Math.abs(centerIdx - lastWarmIdx) < 4) return;
      lastWarmIdx = centerIdx;
      const lo = Math.max(0, centerIdx - 14);
      const hi = Math.min(TOTAL_FRAMES - 1, centerIdx + 18);
      for (let i = lo; i <= hi; i++) {
        const f = FRAMES[i];
        if (f.loaded && !f.decoded && f.img && typeof f.img.decode === 'function') {
          f.decoded = true;
          f.img.decode().catch(() => {});
        }
      }
    }

    function getNearestLoadedFrame(idx) {
      idx = clamp(Math.round(idx), 0, TOTAL_FRAMES - 1);
      if (FRAMES[idx].loaded) return FRAMES[idx];
      for (let d = 1; d < 40; d++) {
        if (idx - d >= 0 && FRAMES[idx - d].loaded) return FRAMES[idx - d];
        if (idx + d < TOTAL_FRAMES && FRAMES[idx + d].loaded) return FRAMES[idx + d];
      }
      return null;
    }

    // ---- Scroll State & Timeline Mapping ----
    let targetW = 0;
    let dampedW = 0;
    let ticking = false;
    let dirty = true;
    let activeActIndex = -1;
    let lastReportedAct = -1;

    function weightToTimeline(w) {
      w = clamp(w, 0, totalWeight);
      let seg = SEGMENTS[N - 1];
      for (let i = 0; i < N; i++) {
        if (w <= SEGMENTS[i].endW || i === N - 1) {
          seg = SEGMENTS[i];
          break;
        }
      }
      const rawLocal = clamp((w - seg.startW) / seg.weight, 0, 1);
      const easedLocal = seg.linger ? lingerEase(rawLocal, seg.linger) : rawLocal;
      const floatFrame = seg.startIdx + easedLocal * (seg.count - 1);
      return { seg, rawLocal, easedLocal, floatFrame };
    }

    function readScroll() {
      const y = window.scrollY || window.pageYOffset || 0;
      targetW = clamp(y / Math.max(1, vh), 0, totalWeight);
      if (scrollbarFill) {
        scrollbarFill.style.transform = `scaleX(${clamp(y / totalScrollPx, 0, 1)})`;
      }
      if (scrollCue) {
        scrollCue.style.opacity = String(clamp(1 - y / (0.38 * vh), 0, 1));
      }
      dirty = true;
      ticking = false;
    }

    // ---- Canvas Rendering with #050505 Blending & Cross-Clip Seam Dissolve ----
    function drawEdgeFeather(rect) {
      // If scaled image is narrower or shorter than viewport (ultrawide / portrait),
      // feather the frame edges directly into #050505 so no rectangle ever appears.
      const { x, y, w, h } = rect;
      if (x > 0) {
        const edgeW = Math.min(140, w * 0.14);
        const gL = ctx.createLinearGradient(x, 0, x + edgeW, 0);
        gL.addColorStop(0, '#050505');
        gL.addColorStop(1, 'rgba(5,5,5,0)');
        ctx.fillStyle = gL;
        ctx.fillRect(x, Math.max(0, y), edgeW, Math.min(vh, h));

        const gR = ctx.createLinearGradient(x + w - edgeW, 0, x + w, 0);
        gR.addColorStop(0, 'rgba(5,5,5,0)');
        gR.addColorStop(1, '#050505');
        ctx.fillStyle = gR;
        ctx.fillRect(x + w - edgeW, Math.max(0, y), edgeW, Math.min(vh, h));
      }
      if (y > 0) {
        const edgeH = Math.min(120, h * 0.16);
        const gT = ctx.createLinearGradient(0, y, 0, y + edgeH);
        gT.addColorStop(0, '#050505');
        gT.addColorStop(1, 'rgba(5,5,5,0)');
        ctx.fillStyle = gT;
        ctx.fillRect(0, y, vw, edgeH);

        const gB = ctx.createLinearGradient(0, y + h - edgeH, 0, y + h);
        gB.addColorStop(0, 'rgba(5,5,5,0)');
        gB.addColorStop(1, '#050505');
        ctx.fillStyle = gB;
        ctx.fillRect(0, y + h - edgeH, vw, edgeH);
      }
    }

    function renderFrame(floatFrame, seg) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#050505';
      ctx.fillRect(0, 0, vw, vh);

      const baseIdx = Math.round(floatFrame);
      const frame = getNearestLoadedFrame(baseIdx);
      if (!frame || !frame.img) return;

      const { x, y, w, h } = currentDrawRect;

      // Anchor black floor to #050505 with 'lighten' over #050505 fill
      ctx.globalCompositeOperation = 'lighten';
      ctx.globalAlpha = 1;
      ctx.drawImage(frame.img, x, y, w, h);

      // Cross-clip seam dissolve across clip boundaries (zero visible cuts)
      if (SEAM_BLEND > 0) {
        const distToStart = floatFrame - seg.startIdx;
        const distToEnd = seg.endIdx - floatFrame;

        if (seg.si > 0 && distToStart < SEAM_BLEND) {
          const prevSeg = SEGMENTS[seg.si - 1];
          const prevFrame = getNearestLoadedFrame(prevSeg.endIdx);
          if (prevFrame && prevFrame.img) {
            const blendOut = (1 - smoothstep(distToStart / SEAM_BLEND)) * 0.5;
            if (blendOut > 0.005) {
              ctx.globalCompositeOperation = 'source-over';
              ctx.globalAlpha = blendOut;
              ctx.drawImage(prevFrame.img, x, y, w, h);
            }
          }
        } else if (seg.si < N - 1 && distToEnd < SEAM_BLEND) {
          const nextSeg = SEGMENTS[seg.si + 1];
          const nextFrame = getNearestLoadedFrame(nextSeg.startIdx);
          if (nextFrame && nextFrame.img) {
            const blendIn = (1 - smoothstep(distToEnd / SEAM_BLEND)) * 0.5;
            if (blendIn > 0.005) {
              ctx.globalCompositeOperation = 'source-over';
              ctx.globalAlpha = blendIn;
              ctx.drawImage(nextFrame.img, x, y, w, h);
            }
          }
        }
      }

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      drawEdgeFeather(currentDrawRect);
      warmDecodeWindow(baseIdx);
    }

    // ---- Main 60fps rAF Loop ----
    function tick() {
      const diff = targetW - dampedW;
      if (Math.abs(diff) > 0.00025) {
        dampedW += diff * LERP;
        dirty = true;
      } else if (dampedW !== targetW) {
        dampedW = targetW;
        dirty = true;
      }

      if (dirty) {
        dirty = false;
        const dampedInfo = weightToTimeline(dampedW);
        const targetInfo = weightToTimeline(targetW);

        renderFrame(dampedInfo.floatFrame, dampedInfo.seg);

        // Active section tracking for route rail & nav
        const nearAct = dampedInfo.seg.si;
        if (nearAct !== activeActIndex) {
          activeActIndex = nearAct;
          dots.forEach((d, idx) => d.classList.toggle('is-active', idx === nearAct));
        }

        if (config.onRender) {
          config.onRender({
            vw,
            vh,
            totalWeight,
            targetWeight: targetW,
            dampedWeight: dampedW,
            globalProgress: clamp(dampedW / totalWeight, 0, 1),
            activeAct: dampedInfo.seg.si,
            localProgress: dampedInfo.rawLocal,
            easedProgress: dampedInfo.easedLocal,
            targetAct: targetInfo.seg.si,
            targetLocalProgress: targetInfo.rawLocal,
            floatFrame: dampedInfo.floatFrame,
            drawRect: currentDrawRect,
            segments: SEGMENTS,
            actChanged: nearAct !== lastReportedAct,
          });
          lastReportedAct = nearAct;
        }
      }

      requestAnimationFrame(tick);
    }

    // ---- Listeners ----
    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(readScroll);
        }
      },
      { passive: true }
    );

    window.addEventListener('resize', () => {
      // Mobile hardening: ignore URL-bar height-only changes on touch devices
      if (coarse && window.innerWidth === laidOutW) {
        currentDrawRect = computeDrawRect();
        dirty = true;
        return;
      }
      layout();
    });

    window.addEventListener('orientationchange', () => setTimeout(layout, 80));

    layout();
    startPreload();
    requestAnimationFrame(tick);

    return {
      jumpTo,
      forceRender: () => {
        dirty = true;
      },
      getSegments: () => SEGMENTS,
    };
  }

  global.mountLetsScroll = mountLetsScroll;
})(window);

