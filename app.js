/* ==========================================================================
   NOIR & EMBER — 6-Act Scroll Choreography, Anatomy Pointers & Storefront UI
   ========================================================================== */

(function () {
  'use strict';

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smoothstep = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };

  // ---- 9 Exploded Anatomy Layers (Coordinates calibrated to frames/clip5) ----
  const ANATOMY_ITEMS = [
    {
      num: '01',
      name: 'Sesame Brioche Crown',
      spec: 'FERMENTED BUTTER · WHITE SESAME',
      side: 'left',
      frameX: 0.38,
      frameY: 0.14,
      anchorX: 0.44,
      anchorY: 0.14,
    },
    {
      num: '02',
      name: 'Smoked Ember Sauce',
      spec: 'CHARRED SHALLOT · BLACK GARLIC',
      side: 'right',
      frameX: 0.61,
      frameY: 0.27,
      anchorX: 0.56,
      anchorY: 0.27,
    },
    {
      num: '03',
      name: 'Pickled Red Onion',
      spec: 'CHAMPAGNE VINEGAR · 48H BRINE',
      side: 'left',
      frameX: 0.37,
      frameY: 0.41,
      anchorX: 0.42,
      anchorY: 0.41,
    },
    {
      num: '04',
      name: 'Heirloom Tomato',
      spec: 'BEEFSTEAK · SEA SALT FLAKE',
      side: 'right',
      frameX: 0.60,
      frameY: 0.53,
      anchorX: 0.55,
      anchorY: 0.53,
    },
    {
      num: '05',
      name: 'Butter Lettuce',
      spec: '38°F HYDRO-CHILLED · CRISP LEAF',
      side: 'left',
      frameX: 0.31,
      frameY: 0.62,
      anchorX: 0.37,
      anchorY: 0.62,
    },
    {
      num: '06',
      name: 'Crispy Bacon',
      spec: 'APPLEWOOD SMOKED · THICK CUT',
      side: 'right',
      frameX: 0.64,
      frameY: 0.72,
      anchorX: 0.57,
      anchorY: 0.72,
    },
    {
      num: '07',
      name: 'Aged Sharp Cheddar',
      spec: '24-MONTH VERMONT · TORCH MELT',
      side: 'left',
      frameX: 0.35,
      frameY: 0.79,
      anchorX: 0.43,
      anchorY: 0.79,
    },
    {
      num: '08',
      name: 'Dry-Aged Smash Patty',
      spec: '45-DAY PRIME CHUCK · 450°F SEAR',
      side: 'right',
      frameX: 0.64,
      frameY: 0.85,
      anchorX: 0.56,
      anchorY: 0.85,
    },
    {
      num: '09',
      name: 'Butter-Toasted Base',
      spec: 'CAST-IRON CLARIFIED CRUST',
      side: 'left',
      frameX: 0.33,
      frameY: 0.94,
      anchorX: 0.42,
      anchorY: 0.94,
    },
  ];

  // ---- DOM References ----
  const preloader = document.getElementById('ne-preloader');
  const preloaderFill = document.getElementById('ne-preloader-fill');
  const preloaderPct = document.getElementById('ne-preloader-pct');
  const actEls = Array.from(document.querySelectorAll('.ne-act'));
  const navLinks = Array.from(document.querySelectorAll('.ne-nav__link[data-nav]'));
  const anatomyStage = document.getElementById('ne-anatomy-stage');
  const anatomySvg = document.getElementById('ne-anatomy-svg');
  const anatomyTagsHost = document.getElementById('ne-anatomy-tags');

  // Build SVG lines + Glassmorphic Tags once
  const anatomyNodes = ANATOMY_ITEMS.map((item, idx) => {
    const svgNS = 'http://www.w3.org/2000/svg';
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('class', 'ne-pointer-line');

    const ring = document.createElementNS(svgNS, 'circle');
    ring.setAttribute('class', 'ne-pointer-ring');
    ring.setAttribute('r', '5.5');

    const dot = document.createElementNS(svgNS, 'circle');
    dot.setAttribute('class', 'ne-pointer-dot');
    dot.setAttribute('r', '2.5');

    anatomySvg.appendChild(path);
    anatomySvg.appendChild(ring);
    anatomySvg.appendChild(dot);

    const tag = document.createElement('div');
    tag.className = `ne-tag ne-tag--${item.side}`;
    tag.innerHTML = `
      <span class="ne-tag__num">${item.num}</span>
      <div class="ne-tag__info">
        <span class="ne-tag__name">${item.name}</span>
        <span class="ne-tag__spec">${item.spec}</span>
      </div>
    `;
    tag.addEventListener('mouseenter', () => path.classList.add('is-hot'));
    tag.addEventListener('mouseleave', () => path.classList.remove('is-hot'));
    anatomyTagsHost.appendChild(tag);

    return { item, idx, path, ring, dot, tag };
  });

  function updateAnatomyGeometry(state, masterOpacity) {
    if (masterOpacity <= 0.01) {
      anatomyStage.style.opacity = '0';
      anatomyStage.style.visibility = 'hidden';
      return;
    }

    anatomyStage.style.opacity = '1';
    anatomyStage.style.visibility = 'visible';

    const { vw, vh, drawRect, activeAct, localProgress } = state;
    const isMobile = vw <= 860;
    const pad = isMobile ? 14 : Math.max(24, Math.min(68, vw * 0.045));

    // Staggered reveal during Act 5 (index 4) explosion peak
    const revealBase = activeAct === 4 ? clamp((localProgress - 0.44) / 0.34, 0, 1) : 1;

    anatomyTagsHost.classList.toggle('is-mobile-grid', isMobile);

    anatomyNodes.forEach(({ item, idx, path, ring, dot, tag }) => {
      const staggerStart = idx * 0.055;
      const itemReveal =
        activeAct === 4
          ? smoothstep((revealBase - staggerStart) / (1 - staggerStart * 0.6))
          : 1;
      const opacity = masterOpacity * itemReveal;

      // Exact screen coordinates of the target layer on the rendered canvas frame
      const dotX = drawRect.x + item.anchorX * drawRect.w;
      const dotY = drawRect.y + item.anchorY * drawRect.h;

      ring.setAttribute('cx', dotX.toFixed(1));
      ring.setAttribute('cy', dotY.toFixed(1));
      ring.style.opacity = String(opacity);

      dot.setAttribute('cx', dotX.toFixed(1));
      dot.setAttribute('cy', dotY.toFixed(1));
      dot.style.opacity = String(opacity);

      if (isMobile) {
        // On portrait mobile, place tags in a clean bottom 2-column grid & hide long horizontal lines
        path.style.opacity = '0';
        tag.style.left = '';
        tag.style.top = '';
        tag.style.transform = `translateY(${((1 - itemReveal) * 8).toFixed(1)}px)`;
        tag.style.opacity = String(opacity);
        tag.style.pointerEvents = opacity > 0.45 ? 'auto' : 'none';
        return;
      }

      // Desktop / Tablet: Keep tags cleanly in outer rails, vertically aligned with their ingredient
      const minY = 92;
      const maxY = vh - 34;
      const tagY = clamp(dotY, minY, maxY);

      let tagX;
      if (item.side === 'left') {
        tagX = pad;
        tag.style.left = `${tagX}px`;
        tag.style.top = `${tagY}px`;
      } else {
        tagX = vw - pad;
        tag.style.left = `${tagX}px`;
        tag.style.top = `${tagY}px`;
      }

      const tagWidth = tag.offsetWidth || 230;
      const lineStartX = item.side === 'left' ? tagX + tagWidth + 8 : tagX - tagWidth - 8;
      const elbowX =
        item.side === 'left'
          ? Math.min(dotX - 18, lineStartX + (dotX - lineStartX) * 0.55)
          : Math.max(dotX + 18, lineStartX - (lineStartX - dotX) * 0.55);

      const d = `M ${lineStartX.toFixed(1)} ${tagY.toFixed(1)} L ${elbowX.toFixed(1)} ${tagY.toFixed(1)} L ${dotX.toFixed(1)} ${dotY.toFixed(1)}`;
      path.setAttribute('d', d);
      path.style.opacity = String(opacity);

      const slideX = item.side === 'left' ? (1 - itemReveal) * -14 : (1 - itemReveal) * 14;
      tag.style.opacity = String(opacity);
      tag.style.pointerEvents = opacity > 0.45 ? 'auto' : 'none';
      if (item.side === 'left') {
        tag.style.transform = `translate(${slideX.toFixed(1)}px, -50%)`;
      } else {
        tag.style.transform = `translate(calc(-100% + ${slideX.toFixed(1)}px), -50%)`;
      }
    });
  }

  function setActVisual(el, opacity, yShiftPx) {
    if (!el) return;
    if (opacity <= 0.005) {
      el.style.opacity = '0';
      el.style.visibility = 'hidden';
      el.style.pointerEvents = 'none';
    } else {
      el.style.opacity = opacity.toFixed(3);
      el.style.visibility = 'visible';
      el.style.pointerEvents = opacity > 0.35 ? 'auto' : 'none';
      el.style.transform = `translate3d(0, ${yShiftPx.toFixed(1)}px, 0)`;
    }
  }

  // ---- Mount Scrub Engine ----
  const engine = window.mountLetsScroll(document.getElementById('world'), {
    canvas: document.getElementById('ne-canvas'),
    track: document.getElementById('ne-track'),
    scrollbarFill: document.getElementById('ne-scrollbar-fill'),
    routeHost: document.getElementById('ne-route'),
    scrollCue: document.getElementById('ne-scrollcue'),
    lerp: 0.11,
    seamBlendFrames: 7,
    maxDpr: 2,
    sections: [
      { id: 'sear', label: '01 · The Sear', dir: './frames/clip1', frames: 240, scroll: 1.55, linger: 0.25 },
      { id: 'melt', label: '02 · The Melt', dir: './frames/clip2', frames: 190, scroll: 1.55, linger: 0.35 },
      { id: 'crunch', label: '03 · Crunch', dir: './frames/clip3', frames: 190, scroll: 1.55, linger: 0.35 },
      { id: 'crown', label: '04 · The Crown', dir: './frames/clip4', frames: 190, scroll: 1.55, linger: 0.35 },
      { id: 'anatomy', label: '05 · Anatomy', dir: './frames/clip5', frames: 190, scroll: 2.25, linger: 0.45 },
      { id: 'order', label: '06 · Order', dir: './frames/clip6', frames: 190, scroll: 1.85, linger: 0.35 },
    ],
    onProgress(pct) {
      const padded = String(pct).padStart(3, '0');
      if (preloaderPct) preloaderPct.textContent = `${padded}%`;
      if (preloaderFill) preloaderFill.style.transform = `scaleX(${pct / 100})`;
    },
    onReady() {
      document.body.classList.remove('is-loading');
      if (preloader) preloader.classList.add('is-done');
    },
    onRender(state) {
      const { activeAct, localProgress } = state;

      // Act 0 (Hero): greets immediately at 0, dissolves gracefully as patty lands
      let op0 = 0;
      if (activeAct === 0) {
        op0 = smoothstep(1 - (localProgress - 0.36) / 0.34);
      }
      setActVisual(actEls[0], op0, activeAct === 0 ? -localProgress * 22 : -22);

      // Acts 1, 2, 3: asymmetric left/right editorial blocks timed to visual beats
      [1, 2, 3].forEach((idx) => {
        let op = 0;
        let shift = 0;
        if (activeAct === idx) {
          const fadeIn = smoothstep((localProgress - 0.08) / 0.18);
          const fadeOut = smoothstep(1 - (localProgress - 0.78) / 0.18);
          op = Math.min(fadeIn, fadeOut);
          shift = (0.5 - localProgress) * 26;
        }
        setActVisual(actEls[idx], op, shift);
      });

      // Act 4 (Exploded Anatomy): header + 9 SVG pointers reveal as burger separates
      let op4Header = 0;
      let op4Anatomy = 0;
      if (activeAct === 4) {
        op4Header = Math.min(
          smoothstep((localProgress - 0.14) / 0.2),
          smoothstep(1 - (localProgress - 0.90) / 0.10)
        );
        op4Anatomy = smoothstep((localProgress - 0.42) / 0.18);
      } else if (activeAct === 5 && localProgress < 0.22) {
        // Hold briefly as Act 6 begins before snapping closed
        const fadeOut = smoothstep(1 - localProgress / 0.20);
        op4Header = fadeOut * 0.8;
        op4Anatomy = fadeOut;
      }
      setActVisual(actEls[4], op4Header, 0);
      updateAnatomyGeometry(state, op4Anatomy);

      // Act 5 (Final Assembly & Order CTA): reveals as burger snaps closed
      let op5 = 0;
      if (activeAct === 5) {
        op5 = smoothstep((localProgress - 0.56) / 0.24);
      }
      setActVisual(actEls[5], op5, (1 - op5) * 18);

      // Sync top nav active highlight
      navLinks.forEach((btn) => {
        const key = btn.getAttribute('data-nav');
        if (key === 'craft') btn.classList.toggle('is-active', activeAct >= 1 && activeAct <= 4);
        if (key === 'locations') btn.classList.toggle('is-active', activeAct === 5);
      });
    },
  });

  // Safety fallback: if any network stall occurs, ensure preloader never permanently traps user
  setTimeout(() => {
    if (document.body.classList.contains('is-loading')) {
      document.body.classList.remove('is-loading');
      if (preloader) preloader.classList.add('is-done');
    }
  }, 15000);

  // ==========================================================================
  // INTERACTIVE MENU DRAWER, PICKUP BAG & RESERVATION MODAL
  // ==========================================================================
  const MENU_DATA = [
    {
      group: 'Signature Smash Burgers',
      items: [
        {
          id: 'sig-noir',
          name: 'The Signature Noir',
          price: 18,
          desc: '45-day dry-aged prime chuck, torched 24-month Vermont cheddar, applewood bacon, ember aioli, sesame brioche.',
        },
        {
          id: 'double-obsidian',
          name: 'Double Obsidian Wagyu',
          price: 24,
          desc: 'Twin lacy-edge A5 Wagyu smash patties, smoked Gruyère, black truffle dijonnaise, charred onion jam.',
        },
        {
          id: 'ember-marrow',
          name: 'Bone Marrow & Peppercorn',
          price: 22,
          desc: 'Roasted bone marrow butter glaze, Tellicherry crust, aged sharp cheddar, pickled shallot rings.',
        },
      ],
    },
    {
      group: 'Cast-Iron Sides',
      items: [
        {
          id: 'tallow-frites',
          name: 'Duck-Fat Pommes Frites',
          price: 9,
          desc: 'Triple-cooked Kennebec potatoes, rosemary sea salt, warm smoked ember aioli.',
        },
        {
          id: 'shishito',
          name: 'Blistered Shishito Peppers',
          price: 11,
          desc: 'Cast-iron blistered, yuzu kosho tare, toasted white sesame.',
        },
      ],
    },
    {
      group: 'Elixirs & Shakes',
      items: [
        {
          id: 'bourbon-shake',
          name: 'Smoked Bourbon Vanilla Shake',
          price: 12,
          desc: 'Tahitian vanilla bean custard, smoked maple caramel, sea salt.',
        },
        {
          id: 'yuzu-spritz',
          name: 'Yuzu & Charred Rosemary Spritz',
          price: 10,
          desc: 'Cold-pressed Japanese yuzu, charred garden rosemary, mineral tonic.',
        },
      ],
    },
  ];

  const bag = new Map(); // id -> { item, qty }
  bag.set('sig-noir', { item: MENU_DATA[0].items[0], qty: 1 });

  const backdrop = document.getElementById('ne-backdrop');
  const menuDrawer = document.getElementById('ne-menu-drawer');
  const menuBody = document.getElementById('ne-menu-body');
  const bagSummaryLabel = document.getElementById('ne-bag-label');
  const bagSummaryTotal = document.getElementById('ne-bag-total');

  const orderModal = document.getElementById('ne-order-modal');
  const modalTitle = document.getElementById('ne-modal-title');
  const modalEyebrow = document.getElementById('ne-modal-eyebrow');
  const orderForm = document.getElementById('ne-order-form');
  const orderLinesEl = document.getElementById('ne-order-lines');
  const orderConfirmEl = document.getElementById('ne-order-confirm');
  const orderSubmitBtn = document.getElementById('ne-order-submit');

  let modalMode = 'pickup'; // 'pickup' | 'reserve'

  function findMenuItem(id) {
    for (const g of MENU_DATA) {
      const found = g.items.find((x) => x.id === id);
      if (found) return found;
    }
    return null;
  }

  function bagTotals() {
    let count = 0;
    let total = 0;
    bag.forEach(({ item, qty }) => {
      count += qty;
      total += item.price * qty;
    });
    return { count, total };
  }

  function renderBagSummary() {
    const { count, total } = bagTotals();
    if (bagSummaryLabel) {
      bagSummaryLabel.textContent = `${count} ${count === 1 ? 'ITEM' : 'ITEMS'} IN PICKUP BAG`;
    }
    if (bagSummaryTotal) {
      bagSummaryTotal.textContent = `$${total.toFixed(2)}`;
    }
  }

  function renderMenuDrawer() {
    if (!menuBody) return;
    menuBody.innerHTML = MENU_DATA.map(
      (group) => `
      <div class="ne-menu-group">
        <div class="ne-menu-group__label">${group.group}</div>
        ${group.items
          .map(
            (item) => `
          <div class="ne-menu-item">
            <div>
              <h4 class="ne-menu-item__name">${item.name}</h4>
              <p class="ne-menu-item__desc">${item.desc}</p>
            </div>
            <div class="ne-menu-item__right">
              <span class="ne-menu-item__price">$${item.price}</span>
              <button type="button" class="ne-add-btn" data-add-id="${item.id}">+ Add</button>
            </div>
          </div>`
          )
          .join('')}
      </div>`
    ).join('');

    menuBody.querySelectorAll('[data-add-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-add-id');
        const item = findMenuItem(id);
        if (!item) return;
        const entry = bag.get(id) || { item, qty: 0 };
        entry.qty += 1;
        bag.set(id, entry);
        renderBagSummary();
        const prev = btn.textContent;
        btn.textContent = 'Added ✓';
        setTimeout(() => (btn.textContent = prev), 700);
      });
    });
  }

  function renderOrderLines() {
    if (!orderLinesEl) return;
    if (modalMode === 'reserve') {
      orderLinesEl.style.display = 'none';
      return;
    }
    orderLinesEl.style.display = 'flex';
    const entries = Array.from(bag.values());
    if (!entries.length) {
      orderLinesEl.innerHTML = `<div class="ne-order-line"><span>Your pickup bag is empty.</span></div>`;
      return;
    }
    const { total } = bagTotals();
    orderLinesEl.innerHTML =
      entries
        .map(
          ({ item, qty }) => `
        <div class="ne-order-line">
          <span>${item.name}</span>
          <span>
            <button type="button" class="ne-qty-btn" data-qty="${item.id}:-1">-</button>
            ${qty}
            <button type="button" class="ne-qty-btn" data-qty="${item.id}:1">+</button>
            &nbsp;$${(item.price * qty).toFixed(0)}
          </span>
        </div>`
        )
        .join('') +
      `<div class="ne-order-line" style="margin-top:6px;padding-top:8px;border-top:1px solid rgba(245,242,235,0.12);color:var(--ember-bright)">
        <span>TOTAL DUE AT PICKUP</span>
        <span>$${total.toFixed(2)}</span>
      </div>`;

    orderLinesEl.querySelectorAll('[data-qty]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [id, deltaStr] = btn.getAttribute('data-qty').split(':');
        const delta = Number(deltaStr);
        const entry = bag.get(id);
        if (!entry) return;
        entry.qty += delta;
        if (entry.qty <= 0) bag.delete(id);
        renderBagSummary();
        renderOrderLines();
      });
    });
  }

  function closeOverlays() {
    backdrop.classList.remove('is-open');
    menuDrawer.classList.remove('is-open');
    orderModal.classList.remove('is-open');
    menuDrawer.setAttribute('aria-hidden', 'true');
    orderModal.setAttribute('aria-hidden', 'true');
  }

  function openMenuDrawer() {
    closeOverlays();
    backdrop.classList.add('is-open');
    menuDrawer.classList.add('is-open');
    menuDrawer.setAttribute('aria-hidden', 'false');
    renderBagSummary();
  }

  function openOrderModal(mode = 'pickup') {
    modalMode = mode;
    closeOverlays();
    if (orderConfirmEl) orderConfirmEl.hidden = true;
    if (orderForm) orderForm.hidden = false;

    const slotLabel = document.getElementById('ne-slot-label');
    if (mode === 'reserve') {
      modalEyebrow.textContent = 'SOHO FLAGSHIP · CHEF COUNTER';
      modalTitle.textContent = 'Reserve a Table';
      if (slotLabel) slotLabel.textContent = 'SEATING TIME (PARTY OF 2–4)';
      if (orderSubmitBtn) orderSubmitBtn.textContent = 'CONFIRM RESERVATION';
    } else {
      modalEyebrow.textContent = 'EXPRESS SOHO KITCHEN';
      modalTitle.textContent = 'Order for Pickup';
      if (slotLabel) slotLabel.textContent = 'PICKUP WINDOW';
      if (orderSubmitBtn) orderSubmitBtn.textContent = 'PLACE PICKUP ORDER';
    }
    renderOrderLines();
    backdrop.classList.add('is-open');
    orderModal.classList.add('is-open');
    orderModal.setAttribute('aria-hidden', 'false');
  }

  // Bind controls
  renderMenuDrawer();
  renderBagSummary();

  backdrop.addEventListener('click', closeOverlays);
  document.getElementById('ne-drawer-close').addEventListener('click', closeOverlays);
  document.getElementById('ne-modal-close').addEventListener('click', closeOverlays);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeOverlays();
  });

  document.getElementById('ne-logo-top').addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.querySelectorAll('[data-open-menu]').forEach((el) => {
    el.addEventListener('click', openMenuDrawer);
  });

  document.querySelectorAll('[data-open-pickup]').forEach((el) => {
    el.addEventListener('click', () => openOrderModal('pickup'));
  });

  document.querySelectorAll('[data-open-reserve]').forEach((el) => {
    el.addEventListener('click', () => openOrderModal('reserve'));
  });

  document.querySelectorAll('[data-jump-act]').forEach((el) => {
    el.addEventListener('click', () => {
      const idx = Number(el.getAttribute('data-jump-act'));
      const offset = Number(el.getAttribute('data-jump-offset') || '0.5');
      if (engine) engine.jumpTo(idx, offset);
    });
  });

  document.getElementById('ne-drawer-checkout').addEventListener('click', () => {
    openOrderModal('pickup');
  });

  if (orderForm) {
    orderForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const guest = document.getElementById('ne-guest-name').value.trim() || 'Guest';
      const slot = document.getElementById('ne-time-slot').value;
      const code = 'NE-' + Math.floor(100 + Math.random() * 899);

      orderForm.hidden = true;
      orderConfirmEl.hidden = false;
      orderConfirmEl.innerHTML =
        modalMode === 'reserve'
          ? `<div class="ne-micro"><span class="ne-micro__rule"></span>CONFIRMED · ${code}</div>
             <p class="ne-body" style="color:var(--bone);margin-top:12px;">
               Your chef counter seating for <strong>${guest}</strong> at <strong>${slot}</strong> is confirmed at 412 Mercer Street, SoHo.
             </p>`
          : `<div class="ne-micro"><span class="ne-micro__rule"></span>TICKET · ${code}</div>
             <p class="ne-body" style="color:var(--bone);margin-top:12px;">
               <strong>${guest}</strong>, your order is firing on the 450°F cast iron. Ready for pickup at <strong>${slot}</strong> — 412 Mercer Street.
             </p>`;
    });
  }
})();

