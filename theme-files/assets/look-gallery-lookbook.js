/** Look Gallery, "Lookbook" style (Mbial, MIT). Reads the same data as the carousel. */
(function () {
  'use strict';
  if (window.__mbialLookbookLoaded) return;
  window.__mbialLookbookLoaded = true;

  const css = `
.lgb{max-width:1200px;margin:auto;padding:40px 16px;color:var(--lg-text,inherit)}
.lgb__head{text-align:center;margin-bottom:20px}.lgb__head h2{margin:0 0 6px}.lgb__head p{margin:0;opacity:.65}
.lgb__grid{display:grid;grid-template-columns:1.15fr 1fr;gap:28px;align-items:center}
.lgb__stage{position:relative;height:min(70vh,620px);overflow:hidden}
.lgb__m{position:absolute;bottom:0;left:50%;height:100%;width:auto;max-width:none;padding:0;border:0;background:none;cursor:pointer;transform-origin:50% 100%;transition:transform .7s cubic-bezier(.3,.8,.2,1),opacity .4s}
.lgb__m img{height:100%;width:auto;max-width:none;display:block;mix-blend-mode:multiply}
.lgb__bar{display:flex;align-items:center;gap:8px;border-bottom:1px solid #0001;margin-bottom:14px;padding-bottom:8px}
.lgb__bar h3{margin:0;flex:1;font-size:1.25em}
.lgb__bar button{width:38px;height:38px;border:1px solid #0002;border-radius:99px;background:none;cursor:pointer;color:inherit}
.lgb__pieces{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}
.lgb__pc img{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:6px;display:block;transform-origin:50% 0;animation:lgb-sway .9s ease-out}
.lgb__pc a{display:block;margin-top:8px;font-size:13px;font-weight:600;color:inherit;text-decoration:none}
.lgb__pc small{opacity:.65}
.lgb__pc select{width:100%;margin:8px 0 6px;padding:8px;border:1px solid #0002;border-radius:0;background:#fff;color:#111;font-size:13px}
.lgb__btn{width:100%;background:var(--lg-button,#111);color:var(--lg-button-text,#fff);border:0;padding:11px 6px;cursor:pointer;font-size:13px;transition:background .2s}
.lgb__btn:disabled{opacity:.35;cursor:default}.lgb__btn.is-ok{background:#1d6b3a}
.lgb__all{margin-top:14px}
.lgb__status{min-height:1.4em;font-size:12px;text-align:center;margin:8px 0 0}
@keyframes lgb-sway{0%{transform:rotate(7deg);opacity:0}40%{transform:rotate(-4deg);opacity:1}70%{transform:rotate(2deg)}}
@media(max-width:749px){.lgb__grid{grid-template-columns:1fr;gap:12px}.lgb__stage{height:52vh}.lgb__pieces{grid-template-columns:repeat(2,1fr)}}
@media(prefers-reduced-motion:reduce){.lgb *{animation:none!important;transition:none!important}}`;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));

  function money(cents, format) {
    const styles = {
      amount: [2, ',', '.'], amount_no_decimals: [0, ',', '.'],
      amount_with_comma_separator: [2, '.', ','], amount_no_decimals_with_comma_separator: [0, '.', ','],
      amount_with_apostrophe_separator: [2, "'", '.'], amount_no_decimals_with_apostrophe_separator: [0, "'", '.'],
      amount_with_space_separator: [2, ' ', ','], amount_no_decimals_with_space_separator: [0, ' ', ','],
      amount_with_period_and_space_separator: [2, ' ', '.'], amount_no_decimals_with_period_and_space_separator: [0, ' ', '.']
    };
    return (format || '{{amount}}').replace(/\{\{\s*(\w+)\s*\}\}/g, (m, t) => {
      const [d, th, pt] = styles[t] || styles.amount;
      const [w, f] = (cents / 100).toFixed(d).split('.');
      return w.replace(/\B(?=(\d{3})+(?!\d))/g, th) + (f ? pt + f : '');
    });
  }

  async function addToCart(items) {
    const drawer = document.querySelector('cart-drawer') || document.querySelector('cart-notification');
    const payload = { items };
    if (drawer && drawer.getSectionsToRender) {
      payload.sections = drawer.getSectionsToRender().map((s) => s.id);
      payload.sections_url = location.pathname;
    }
    const res = await fetch('/cart/add.js', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.description || data.message || 'Could not add to bag.');
    const ev = new Event('shopify:cart:lines-update', { bubbles: true });
    ev.action = 'add';
    ev.context = 'product';
    ev.promise = fetch('/cart.js').then((r) => r.json())
      .then((c) => ({ cart: { ...c, totalQuantity: c.item_count }, detail: { itemCount: c.item_count } }));
    ev.promise.catch(() => {});
    document.dispatchEvent(ev);
    if (drawer && drawer.renderContents && data.sections) {
      drawer.classList.remove('is-empty');
      drawer.renderContents(data);
    }
  }

  function fly(img) {
    if (!img || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const target = document.querySelector('cart-icon, #cart-icon-bubble, a[href$="/cart"]');
    const r = img.getBoundingClientRect();
    const t = target ? target.getBoundingClientRect() : { left: innerWidth - 40, top: 10 };
    const g = img.cloneNode();
    Object.assign(g.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', objectFit: 'cover', zIndex: 9999, pointerEvents: 'none', animation: 'none' });
    document.body.appendChild(g);
    g.animate([{}, { transform: `translate(${t.left - r.left - r.width * 0.45}px,${t.top - r.top - r.height * 0.45}px) scale(.08)`, opacity: 0.3 }],
      { duration: 750, easing: 'cubic-bezier(.5,-.2,.3,1)' }).onfinish = () => g.remove();
  }

  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || '', textContent: text || '' });

  function init(root) {
    if (root.__lgb) return;
    root.__lgb = true;
    let data;
    try { data = JSON.parse(root.querySelector('[data-look-gallery-data]').textContent); } catch (e) { return; }
    const looks = data.looks || [];
    if (!looks.length) return;
    const L = data.labels || {};
    let cur = 0, busy = false;

    const grid = el('div', 'lgb__grid'), stage = el('div', 'lgb__stage'), side = el('div');
    const bar = el('div', 'lgb__bar'), title = el('h3'), prev = el('button', '', '←'), next = el('button', '', '→');
    prev.type = next.type = 'button';
    prev.setAttribute('aria-label', L.previous || 'Previous look');
    next.setAttribute('aria-label', L.next || 'Next look');
    bar.append(title, prev, next);
    const pieces = el('div', 'lgb__pieces'), all = el('button', 'lgb__btn lgb__all'), status = el('p', 'lgb__status');
    all.type = 'button';
    status.setAttribute('aria-live', 'polite');
    side.append(bar, pieces, all, status);
    grid.append(stage, side);
    root.appendChild(grid);

    const models = looks.map((look, i) => {
      const b = el('button', 'lgb__m');
      b.type = 'button';
      b.setAttribute('aria-label', look.title);
      const img = el('img');
      img.src = look.modelImage.src;
      img.alt = '';
      img.addEventListener('load', place);
      b.appendChild(img);
      b.onclick = () => show(i);
      stage.appendChild(b);
      return b;
    });

    function place() {
      const n = looks.length, w = stage.clientWidth;
      models.forEach((m, i) => {
        let d = (i - cur + n) % n;
        if (d > n / 2) d -= n;
        const far = Math.abs(d) > 1;
        m.style.transform = `translateX(calc(-50% + ${d * w * 0.33}px)) scale(${d ? 0.62 : 1})`;
        m.style.zIndex = d ? 1 : 2;
        m.style.opacity = far ? 0 : 1;
        m.style.pointerEvents = far ? 'none' : '';
      });
    }

    async function add(rows, btn) {
      if (busy) return;
      status.textContent = '';
      if (looks[cur].isPlaceholder) { status.textContent = 'Demo preview: add your own looks to sell from here.'; return; }
      const missing = rows.find((r) => !r.select.value);
      if (missing) { status.textContent = L.selectSize || 'Select a size'; missing.select.focus(); return; }
      busy = true;
      try {
        await addToCart(rows.map((r) => ({ id: Number(r.select.value), quantity: 1 })));
        rows.forEach((r, j) => setTimeout(() => fly(r.img), j * 220));
        btn.classList.add('is-ok');
        const old = btn.textContent;
        btn.textContent = '✓ ' + (L.added || 'Added to bag');
        setTimeout(() => { btn.classList.remove('is-ok'); btn.textContent = old; }, 1800);
      } catch (e) {
        status.textContent = e.message;
      }
      busy = false;
    }

    function show(i) {
      cur = (i + looks.length) % looks.length;
      place();
      const look = looks[cur];
      title.textContent = look.title;
      status.textContent = '';
      pieces.replaceChildren();
      const rows = [];
      let total = () => {};
      (look.products || []).forEach((p) => {
        const card = el('div', 'lgb__pc'), img = el('img'), link = el('a', '', p.title), price = el('small', '', p.formattedPrice);
        img.src = p.image.src || look.modelImage.src;
        img.alt = p.image.alt || p.title;
        link.href = p.url;
        const select = el('select'), btn = el('button', 'lgb__btn', L.addToBag || 'Add to bag');
        btn.type = 'button';
        select.setAttribute('aria-label', p.title);
        const open = p.variants.filter((v) => v.available);
        if (open.length > 1) select.add(new Option(L.selectSize || 'Select a size', ''));
        open.forEach((v) => select.add(new Option(v.title === 'Default Title' ? p.title : v.title, v.id)));
        select.hidden = p.variants.length === 1;
        select.onchange = () => {
          const v = open.find((x) => String(x.id) === select.value);
          price.textContent = v ? v.formattedPrice : p.formattedPrice;
          status.textContent = '';
          total();
        };
        card.append(img, link, price, select, btn);
        if (!open.length) { btn.disabled = true; btn.textContent = L.soldOut || 'Sold out'; select.hidden = true; }
        else {
          const row = { select, img, p, open };
          rows.push(row);
          btn.onclick = () => add([row], btn);
        }
        pieces.appendChild(card);
      });
      total = () => {
        const sum = rows.reduce((s, r) => {
          const v = r.open.find((x) => String(x.id) === r.select.value);
          return s + (v ? v.price : r.p.price);
        }, 0);
        all.textContent = (L.completeTheLook || 'Complete the look') + ' · ' + money(sum, data.moneyFormat);
      };
      total();
      all.disabled = !rows.length;
      all.onclick = () => add(rows, all);
    }

    prev.onclick = () => show(cur - 1);
    next.onclick = () => show(cur + 1);
    new ResizeObserver(place).observe(stage);
    show(0);
  }

  const boot = (scope) => scope.querySelectorAll('[data-look-lookbook]').forEach(init);
  boot(document);
  document.addEventListener('shopify:section:load', (e) => boot(e.target));
})();
