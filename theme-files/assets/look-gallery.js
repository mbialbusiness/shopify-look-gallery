/**
 * Look Gallery (Mbial, MIT)
 * assets/look-gallery.js
 * Stages 2-4: Strip + depth effect, GSAP Flip focus view, and multi-variant Add to Bag.
 */
(function () {
  'use strict';

  // Every section on the page includes this file; only the first copy may run.
  if (window.__mbialLookGalleryLoaded) return;
  window.__mbialLookGalleryLoaded = true;

  const instances = new WeakMap();

  class LookGallery {
    constructor(root) {
      this.root = root;
      this.sectionId = root.dataset.sectionId || '';
      this.data = this.parseData();
      this.activeIndex = 0;
      this.isFocused = false;
      this.selectedVariants = new Map();
      this.lastFocusedTrigger = null;

      // Strip physics state
      this.currentX = 0;
      this.targetX = 0;
      this.isDragging = false;
      this.dragStartX = 0;
      this.dragStartTranslate = 0;
      this.dragMoved = 0;
      this.velocityX = 0;
      this.lastPointerX = 0;
      this.lastPointerTime = 0;
      this.rafId = null;
      this.animTween = null;

      this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.boundHandlers = [];

      this.init();
    }

    get prefersReducedMotion() {
      return this.reducedMotionQuery.matches;
    }

    parseData() {
      const script = this.root.querySelector('[data-look-gallery-data]');
      if (!script) return { looks: [], currency: 'USD', moneyFormat: '${{amount}}', labels: {} };
      try {
        return JSON.parse(script.textContent);
      } catch (err) {
        console.warn('[LookGallery] Failed to parse JSON data:', err);
        return { looks: [], currency: 'USD', moneyFormat: '${{amount}}', labels: {} };
      }
    }

    init() {
      this.root.classList.remove('look-gallery--no-js');

      this.stage = this.root.querySelector('[data-look-gallery-stage]');
      this.viewport = this.root.querySelector('[data-look-gallery-viewport]');
      this.track = this.root.querySelector('[data-look-gallery-track]');
      this.prevBtn = this.root.querySelector('[data-look-prev]');
      this.nextBtn = this.root.querySelector('[data-look-next]');
      this.progressBar = this.root.querySelector('[data-look-progress]');

      this.focusModal = this.root.querySelector('[data-look-focus]');
      this.focusImg = this.root.querySelector('[data-look-focus-img]');
      this.focusTitle = this.root.querySelector('[data-look-focus-title]');
      this.focusPanel = this.root.querySelector('[data-look-focus-panel]');
      this.panelList = this.root.querySelector('[data-look-panel-list]');
      this.totalPriceEl = this.root.querySelector('[data-look-total-price]');
      this.atcBtn = this.root.querySelector('[data-look-atc]');
      this.statusEl = this.root.querySelector('[data-look-status]');

      if (!this.stage || !this.track || !Array.isArray(this.data.looks) || this.data.looks.length === 0) {
        return;
      }

      if (window.gsap && window.Flip) {
        window.gsap.registerPlugin(window.Flip);
      }

      this.renderStrip();
      this.bindEvents();

      // Initial layout after paint so measurements are accurate
      requestAnimationFrame(() => {
        this.goToIndex(0, true);
      });
    }

    on(el, event, handler, options) {
      if (!el) return;
      el.addEventListener(event, handler, options);
      this.boundHandlers.push({ el, event, handler, options });
    }

    renderStrip() {
      // Always build from the JSON data: it is the one place that knows about
      // every source of looks (setting, blocks, metaobjects, placeholders).
      const looks = this.data.looks;
      this.track.innerHTML = '';
      this.items = [];

      looks.forEach((look, idx) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'look-gallery__item';
        item.dataset.lookIndex = String(idx);
        item.setAttribute('aria-label', look.title || `Look ${idx + 1}`);

        const img = document.createElement('img');
        img.src = look.modelImage.src;
        if (look.modelImage.srcset) img.srcset = look.modelImage.srcset;
        if (look.modelImage.sizes) img.sizes = look.modelImage.sizes;
        img.alt = '';
        img.loading = idx === 0 ? 'eager' : 'lazy';
        img.decoding = 'async';
        img.dataset.flipId = `look-model-${this.sectionId}-${idx}`;
        if (look.modelImage.width) img.width = look.modelImage.width;
        if (look.modelImage.height) img.height = look.modelImage.height;

        const caption = document.createElement('span');
        caption.className = 'look-gallery__item-label';
        caption.setAttribute('aria-hidden', 'true');
        caption.textContent = look.title || '';

        item.appendChild(img);
        item.appendChild(caption);
        this.track.appendChild(item);
        this.items.push(item);

        this.on(item, 'click', () => {
          if (this.dragMoved > 8) return;
          this.openFocus(idx, item);
        });
      });
    }

    bindEvents() {
      // Arrow buttons
      this.on(this.prevBtn, 'click', () => this.goToIndex(this.activeIndex - 1));
      this.on(this.nextBtn, 'click', () => this.goToIndex(this.activeIndex + 1));

      // Keyboard navigation on strip (Left/Right arrows, Enter/Space on viewport)
      this.on(this.stage, 'keydown', (e) => {
        if (this.isFocused) return;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.goToIndex(this.activeIndex - 1);
          if (this.items[this.activeIndex] && this.stage.contains(document.activeElement)) {
            this.items[this.activeIndex].focus();
          }
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.goToIndex(this.activeIndex + 1);
          if (this.items[this.activeIndex] && this.stage.contains(document.activeElement)) {
            this.items[this.activeIndex].focus();
          }
        }
      });

      // Pointer drag / swipe on viewport
      this.on(this.viewport, 'pointerdown', (e) => this.handlePointerDown(e));
      this.on(window, 'pointermove', (e) => this.handlePointerMove(e));
      this.on(window, 'pointerup', (e) => this.handlePointerUp(e));
      this.on(window, 'pointercancel', (e) => this.handlePointerUp(e));

      // Resize recalculation
      this.on(window, 'resize', () => {
        if (!this.isFocused) {
          this.goToIndex(this.activeIndex, true);
        }
      });

      // Focus view close triggers
      this.root.querySelectorAll('[data-look-focus-close]').forEach((btn) => {
        this.on(btn, 'click', () => this.closeFocus());
      });

      // Esc key + Tab focus trap inside focus dialog
      this.on(document, 'keydown', (e) => {
        if (!this.isFocused) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          this.closeFocus();
          return;
        }
        if (e.key === 'Tab' && this.focusModal) {
          const focusables = Array.from(
            this.focusModal.querySelectorAll(
              'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          ).filter((el) => el.offsetParent !== null);
          if (focusables.length === 0) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      });

      // Add to bag
      this.on(this.atcBtn, 'click', () => this.handleAddToBag());
    }

    getTrackMetrics() {
      if (!this.items.length || !this.viewport) {
        return { viewportWidth: 0, itemWidth: 0, gap: 32, step: 32 };
      }
      const viewportWidth = this.viewport.clientWidth;
      const itemWidth = this.items[0].offsetWidth || 280;
      const trackStyle = window.getComputedStyle(this.track);
      const gap = parseFloat(trackStyle.columnGap || trackStyle.gap || '32') || 32;
      return { viewportWidth, itemWidth, gap, step: itemWidth + gap };
    }

    getTranslateForIndex(index) {
      const { viewportWidth, itemWidth, step } = this.getTrackMetrics();
      const itemCenter = index * step + itemWidth / 2;
      return viewportWidth / 2 - itemCenter;
    }

    goToIndex(index, immediate = false) {
      const maxIndex = Math.max(0, this.data.looks.length - 1);
      const clamped = Math.max(0, Math.min(maxIndex, index));
      this.activeIndex = clamped;
      this.targetX = this.getTranslateForIndex(clamped);

      if (this.animTween) {
        this.animTween.kill();
        this.animTween = null;
      }

      if (immediate || this.prefersReducedMotion) {
        this.currentX = this.targetX;
        this.applyTrackTransform();
        this.updateDepthEffect();
      } else if (window.gsap) {
        const proxy = { x: this.currentX };
        this.animTween = window.gsap.to(proxy, {
          x: this.targetX,
          duration: 0.5,
          ease: 'power3.out',
          onUpdate: () => {
            this.currentX = proxy.x;
            this.applyTrackTransform();
            this.updateDepthEffect();
          }
        });
      } else {
        this.currentX = this.targetX;
        this.applyTrackTransform();
        this.updateDepthEffect();
      }

      this.updateControls();
    }

    applyTrackTransform() {
      if (!this.track) return;
      this.track.style.transform = `translate3d(${this.currentX.toFixed(2)}px, 0, 0)`;
    }

    updateDepthEffect() {
      if (!this.items.length) return;
      const { viewportWidth, itemWidth, step } = this.getTrackMetrics();
      if (!step) return;
      const viewportCenter = viewportWidth / 2;
      const noMotion = this.prefersReducedMotion;

      this.items.forEach((item, idx) => {
        const itemCenterInTrack = idx * step + itemWidth / 2;
        const itemCenterInViewport = itemCenterInTrack + this.currentX;
        const dist = (itemCenterInViewport - viewportCenter) / step;
        const absD = Math.abs(dist);

        const scale = noMotion ? (idx === this.activeIndex ? 1 : 0.9) : Math.max(0.76, 1 - absD * 0.12);
        const opacity = Math.max(0.32, 1 - absD * 0.34);
        const blur = noMotion ? 0 : Math.min(8, absD * 3.2);
        const zIndex = Math.round(100 - absD * 10);

        item.style.transform = `scale(${scale.toFixed(4)})`;
        item.style.opacity = opacity.toFixed(3);
        item.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none';
        item.style.zIndex = String(zIndex);
        item.classList.toggle('is-active', idx === this.activeIndex);
      });
    }

    updateControls() {
      const total = this.data.looks.length;
      if (this.prevBtn) this.prevBtn.disabled = this.activeIndex <= 0;
      if (this.nextBtn) this.nextBtn.disabled = this.activeIndex >= total - 1;
      if (this.progressBar) {
        const ratio = total > 1 ? (this.activeIndex + 1) / total : 1;
        this.progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
    }

    handlePointerDown(e) {
      if (this.isFocused || e.button > 0) return;
      if (this.animTween) {
        this.animTween.kill();
        this.animTween = null;
      }
      this.isDragging = true;
      this.dragStartX = e.clientX;
      this.dragStartTranslate = this.currentX;
      this.dragMoved = 0;
      this.velocityX = 0;
      this.lastPointerX = e.clientX;
      this.lastPointerTime = performance.now();
      this.viewport.classList.add('is-dragging');
    }

    handlePointerMove(e) {
      if (!this.isDragging) return;
      const dx = e.clientX - this.dragStartX;
      this.dragMoved = Math.abs(dx);
      this.currentX = this.dragStartTranslate + dx;

      const now = performance.now();
      const dt = Math.max(1, now - this.lastPointerTime);
      this.velocityX = (e.clientX - this.lastPointerX) / dt;
      this.lastPointerX = e.clientX;
      this.lastPointerTime = now;

      if (!this.rafId) {
        this.rafId = requestAnimationFrame(() => {
          this.rafId = null;
          this.applyTrackTransform();
          this.updateDepthEffect();
        });
      }
    }

    handlePointerUp() {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.viewport.classList.remove('is-dragging');

      const { viewportWidth, itemWidth, step } = this.getTrackMetrics();
      if (!step) return;

      // Project slight momentum for natural swipe feel (disabled under reduced-motion)
      const projectedX = this.prefersReducedMotion ? this.currentX : (this.currentX + this.velocityX * 120);
      const rawIndex = (viewportWidth / 2 - projectedX - itemWidth / 2) / step;
      const nearest = Math.round(rawIndex);
      this.goToIndex(nearest);

      // Reset dragMoved on next tick so click handler can inspect it
      setTimeout(() => {
        this.dragMoved = 0;
      }, 0);
    }

    /* ========================================================================
       View 2: Focus View ("Gallery Opening")
       ======================================================================== */

    openFocus(index, triggerEl) {
      const look = this.data.looks[index];
      if (!look || !this.focusModal) return;

      this.activeIndex = index;
      this.goToIndex(index, true);
      this.isFocused = true;
      this.lastFocusedTrigger = triggerEl || this.items[index];

      const sourceItem = this.items[index];
      const sourceImg = sourceItem ? sourceItem.querySelector('img') : null;
      const otherItems = this.items.filter((_, i) => i !== index);

      // Populate focus modal
      this.focusImg.dataset.flipId = `look-model-${this.sectionId}-${index}`;
      this.focusImg.src = (sourceImg && (sourceImg.currentSrc || sourceImg.src)) || look.modelImage.src;
      this.focusImg.alt = look.modelImage.alt || look.title || '';
      if (this.focusTitle) this.focusTitle.textContent = look.title || '';
      if (this.statusEl) this.statusEl.textContent = '';

      this.renderLookProducts(look);
      this.updateTotalAndButton(look);

      const useFlip = Boolean(window.gsap && window.Flip && sourceImg && !this.prefersReducedMotion);
      let flipState = null;
      if (useFlip) {
        flipState = window.Flip.getState(sourceImg);
      }

      this.focusModal.hidden = false;
      document.body.classList.add('overflow-hidden');
      document.documentElement.style.overflow = 'hidden';
      if (sourceItem) sourceItem.style.visibility = 'hidden';

      if (useFlip && flipState) {
        window.gsap.to(otherItems, {
          opacity: 0,
          filter: 'blur(14px)',
          duration: 0.4,
          ease: 'power2.out'
        });

        window.Flip.from(flipState, {
          targets: this.focusImg,
          duration: 0.6,
          ease: 'power3.inOut',
          absolute: true,
          scale: true
        });

        if (this.focusPanel) {
          window.gsap.fromTo(
            this.focusPanel,
            { opacity: 0, x: 24 },
            { opacity: 1, x: 0, duration: 0.45, delay: 0.15, ease: 'power2.out' }
          );
        }
      }

      // Focus close button for keyboard accessibility
      const closeBtn = this.focusModal.querySelector('.look-gallery__focus-close');
      if (closeBtn) closeBtn.focus();
    }

    closeFocus() {
      if (!this.isFocused || !this.focusModal) return;
      this.isFocused = false;

      const sourceItem = this.items[this.activeIndex];
      const sourceImg = sourceItem ? sourceItem.querySelector('img') : null;
      const useFlip = Boolean(window.gsap && window.Flip && sourceImg && !this.prefersReducedMotion);
      const closeState = useFlip ? window.Flip.getState(this.focusImg) : null;

      this.focusModal.hidden = true;
      document.body.classList.remove('overflow-hidden');
      document.documentElement.style.overflow = '';
      if (sourceItem) sourceItem.style.visibility = '';

      if (window.gsap && !this.prefersReducedMotion) {
        window.gsap.killTweensOf(this.items);
      }

      this.updateDepthEffect();

      if (useFlip && closeState && sourceImg) {
        window.Flip.from(closeState, {
          targets: sourceImg,
          duration: 0.45,
          ease: 'power2.out',
          absolute: true,
          scale: true,
          onComplete: () => this.updateDepthEffect()
        });
      }

      if (this.lastFocusedTrigger && typeof this.lastFocusedTrigger.focus === 'function') {
        this.lastFocusedTrigger.focus();
      } else if (sourceImg && sourceImg.parentElement) {
        sourceImg.parentElement.focus();
      }
    }

    renderLookProducts(look) {
      if (!this.panelList) return;
      this.panelList.innerHTML = '';
      this.selectedVariants.clear();

      const products = Array.isArray(look.products) ? look.products : [];
      if (products.length === 0) {
        const empty = document.createElement('li');
        empty.className = 'look-gallery__panel-item';
        empty.textContent = 'No products linked to this look yet.';
        this.panelList.appendChild(empty);
        return;
      }

      products.forEach((product, pIdx) => {
        const variants = Array.isArray(product.variants) ? product.variants : [];
        const availableVariants = variants.filter((v) => v.available);
        const hasMultipleChoices = variants.length > 1 && availableVariants.length > 1;
        const autoSelected = !hasMultipleChoices ? (availableVariants[0] || null) : null;
        if (autoSelected) {
          this.selectedVariants.set(String(product.id || pIdx), autoSelected);
        }

        const li = document.createElement('li');
        li.className = 'look-gallery__panel-item';

        const thumb = document.createElement('div');
        thumb.className = 'look-gallery__panel-thumb';
        if (product.image && product.image.src) {
          const img = document.createElement('img');
          img.src = product.image.src;
          img.alt = product.image.alt || product.title || '';
          img.loading = 'lazy';
          thumb.appendChild(img);
        }

        const info = document.createElement('div');
        info.className = 'look-gallery__panel-info';

        const row = document.createElement('div');
        row.className = 'look-gallery__panel-row';

        const nameLink = document.createElement('a');
        nameLink.className = 'look-gallery__panel-name';
        nameLink.href = product.url || '#';
        nameLink.textContent = product.title || '';

        const priceEl = document.createElement('span');
        priceEl.className = 'look-gallery__panel-price';
        priceEl.textContent = (autoSelected && autoSelected.formattedPrice) || product.formattedPrice || '';

        row.appendChild(nameLink);
        row.appendChild(priceEl);
        info.appendChild(row);

        if (variants.length > 0 && !(variants.length === 1 && variants[0].title === 'Default Title')) {
          const hintEl = document.createElement('p');
          hintEl.className = 'look-gallery__size-hint';
          hintEl.setAttribute('aria-live', 'polite');
          hintEl.textContent = autoSelected
            ? `Size: ${autoSelected.title}`
            : (this.data.labels?.selectSize || 'Select a size');

          const sizesWrap = document.createElement('div');
          sizesWrap.className = 'look-gallery__sizes';
          sizesWrap.setAttribute('role', 'radiogroup');
          sizesWrap.setAttribute('aria-label', `Select size for ${product.title}`);

          variants.forEach((variant) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'look-gallery__size-btn';
            btn.textContent = variant.title;
            btn.disabled = !variant.available;
            const isSelected = Boolean(autoSelected && variant.id === autoSelected.id);
            btn.classList.toggle('is-selected', isSelected);
            btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');
            btn.setAttribute('role', 'radio');

            this.on(btn, 'click', () => {
              if (!variant.available) return;
              this.selectedVariants.set(String(product.id || pIdx), variant);
              priceEl.textContent = variant.formattedPrice || product.formattedPrice || '';
              hintEl.textContent = `Size: ${variant.title}`;
              hintEl.classList.add('is-chosen');
              sizesWrap.querySelectorAll('.look-gallery__size-btn').forEach((b) => {
                const active = b === btn;
                b.classList.toggle('is-selected', active);
                b.setAttribute('aria-checked', active ? 'true' : 'false');
              });
              this.updateTotalAndButton(look);
            });

            sizesWrap.appendChild(btn);
          });

          info.appendChild(hintEl);
          info.appendChild(sizesWrap);
        }

        li.appendChild(thumb);
        li.appendChild(info);
        this.panelList.appendChild(li);
      });
    }

    formatMoney(cents) {
      // [decimals, thousands separator, decimal separator], per Shopify's money format tokens
      const styles = {
        amount: [2, ',', '.'],
        amount_no_decimals: [0, ',', '.'],
        amount_with_comma_separator: [2, '.', ','],
        amount_no_decimals_with_comma_separator: [0, '.', ','],
        amount_with_apostrophe_separator: [2, "'", '.'],
        amount_no_decimals_with_apostrophe_separator: [0, "'", '.'],
        amount_with_space_separator: [2, ' ', ','],
        amount_no_decimals_with_space_separator: [0, ' ', ','],
        amount_with_period_and_space_separator: [2, ' ', '.'],
        amount_no_decimals_with_period_and_space_separator: [0, ' ', '.']
      };
      const value = Number(cents || 0) / 100;
      const format = this.data.moneyFormat || '${{amount}}';
      return format.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, token) => {
        const [decimals, thousands, point] = styles[token] || styles.amount;
        const [whole, fraction] = value.toFixed(decimals).split('.');
        const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
        return fraction ? grouped + point + fraction : grouped;
      });
    }

    updateTotalAndButton(look) {
      const products = Array.isArray(look.products) ? look.products : [];
      let totalCents = 0;
      let selectableCount = 0;
      let selectedCount = 0;

      products.forEach((product, pIdx) => {
        const variants = Array.isArray(product.variants) ? product.variants : [];
        const hasAvailable = variants.some((v) => v.available);
        if (hasAvailable) selectableCount += 1;

        const chosen = this.selectedVariants.get(String(product.id || pIdx));
        if (chosen && chosen.available) {
          totalCents += Number(chosen.price || 0);
          selectedCount += 1;
        } else if (hasAvailable) {
          // Include base product price in estimated total only if needed, or sum selected
        }
      });

      if (this.totalPriceEl) {
        this.totalPriceEl.textContent = this.formatMoney(totalCents);
      }

      if (this.atcBtn) {
        const labels = this.data.labels || {};
        const needsSizes = selectedCount < selectableCount;
        this.atcBtn.disabled = !look.isPlaceholder && (selectableCount === 0 || needsSizes);
        this.atcBtn.textContent = needsSizes
          ? (labels.selectSize || 'Select a size')
          : (labels.addToBag || 'Add to bag');
      }
    }

    async handleAddToBag() {
      const look = this.data.looks[this.activeIndex];
      if (!look) return;

      const labels = this.data.labels || {};
      if (look.isPlaceholder) {
        if (this.statusEl) {
          this.statusEl.textContent = 'Demo preview: assign real products in the Theme Editor to add items to your bag.';
        }
        return;
      }

      const itemsToAdd = [];
      this.selectedVariants.forEach((variant) => {
        if (variant && variant.available && variant.id) {
          itemsToAdd.push({ id: Number(variant.id), quantity: 1 });
        }
      });

      if (itemsToAdd.length === 0) {
        if (this.statusEl) this.statusEl.textContent = labels.soldOut || 'Selected items are unavailable.';
        return;
      }

      if (this.atcBtn) {
        this.atcBtn.disabled = true;
        this.atcBtn.textContent = labels.adding || 'Adding...';
      }
      if (this.statusEl) this.statusEl.textContent = '';

      try {
        const cartDrawer = document.querySelector('cart-drawer');
        const cartNotification = document.querySelector('cart-notification');
        const cartTarget = cartDrawer || cartNotification;

        const payload = { items: itemsToAdd };
        if (cartTarget && typeof cartTarget.getSectionsToRender === 'function') {
          payload.sections = cartTarget.getSectionsToRender().map((s) => s.id);
          payload.sections_url = window.location.pathname;
        }

        const res = await fetch('/cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.description || data.message || 'Could not add look to bag.');
        }

        if (this.atcBtn) this.atcBtn.textContent = labels.added || 'Added to bag';
        if (this.statusEl) this.statusEl.textContent = labels.added || 'Added to bag';

        // Horizon and other themes on Shopify's standard events update their
        // cart icon and drawer from this event.
        const cartEvent = new Event('shopify:cart:lines-update', { bubbles: true });
        cartEvent.action = 'add';
        cartEvent.context = 'product';
        cartEvent.promise = fetch('/cart.js', { headers: { Accept: 'application/json' } })
          .then((r) => r.json())
          .then((cart) => ({
            cart: { ...cart, totalQuantity: cart.item_count },
            detail: { itemCount: cart.item_count }
          }));
        cartEvent.promise.catch(() => {});
        document.dispatchEvent(cartEvent);

        if (cartTarget && typeof cartTarget.renderContents === 'function' && data.sections) {
          this.closeFocus();
          cartTarget.classList.remove('is-empty');
          cartTarget.renderContents(data);
        } else {
          // Fallback: fetch fresh sections and open drawer or update count
          const secRes = await fetch('/?sections=cart-drawer,cart-icon-bubble');
          const secData = await secRes.json();
          if (cartDrawer && secData['cart-drawer']) {
            const doc = new DOMParser().parseFromString(secData['cart-drawer'], 'text/html');
            const freshInner = doc.querySelector('#CartDrawer');
            const targetInner = document.querySelector('#CartDrawer');
            if (freshInner && targetInner) targetInner.innerHTML = freshInner.innerHTML;
            cartDrawer.classList.remove('is-empty');
            if (typeof cartDrawer.open === 'function') cartDrawer.open();
          }
          if (secData['cart-icon-bubble']) {
            const doc = new DOMParser().parseFromString(secData['cart-icon-bubble'], 'text/html');
            const freshBubble = doc.querySelector('.shopify-section');
            const targetBubble = document.querySelector('#cart-icon-bubble');
            if (freshBubble && targetBubble) targetBubble.innerHTML = freshBubble.innerHTML;
          }
        }
      } catch (err) {
        console.error('[LookGallery] Add to bag error:', err);
        if (this.statusEl) this.statusEl.textContent = err.message || 'Unable to add items to bag.';
      } finally {
        if (this.atcBtn) {
          this.atcBtn.disabled = false;
          setTimeout(() => {
            if (this.atcBtn) this.atcBtn.textContent = labels.addToBag || 'Add to bag';
          }, 1500);
        }
      }
    }

    destroy() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      if (this.animTween) this.animTween.kill();
      this.boundHandlers.forEach(({ el, event, handler, options }) => {
        el.removeEventListener(event, handler, options);
      });
      this.boundHandlers = [];
      if (this.isFocused) {
        document.body.classList.remove('overflow-hidden');
        document.documentElement.style.overflow = '';
      }
    }
  }

  function initSection(container) {
    const root = container.matches && container.matches('[data-look-gallery]')
      ? container
      : container.querySelector('[data-look-gallery]');
    if (!root) return;

    const existing = instances.get(root);
    if (existing) existing.destroy();

    instances.set(root, new LookGallery(root));
  }

  function initAll() {
    document.querySelectorAll('[data-look-gallery]').forEach((el) => initSection(el));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }

  document.addEventListener('shopify:section:load', (event) => {
    initSection(event.target);
  });

  document.addEventListener('shopify:section:unload', (event) => {
    const root = event.target.querySelector && event.target.querySelector('[data-look-gallery]');
    if (root && instances.has(root)) {
      instances.get(root).destroy();
      instances.delete(root);
    }
  });
})();
