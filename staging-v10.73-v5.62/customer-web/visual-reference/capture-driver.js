/* Reference capture driver — loaded into the approved design page, drives it through
   every screen/state and keeps a static clone of each one so the whole set can be
   captured in a few images. Not part of the handoff package. */
(function () {
  const doc = document;
  const btns = (r) => Array.prototype.slice.call((r || doc).querySelectorAll('button'));
  const scr = (n) => doc.querySelector('[data-screen-label="' + n + '"]');
  const root = () => doc.querySelector('div[dir="rtl"]');
  const miss = (window.__miss = []);
  const shots = (window.__shots = []);

  function click(text, r) {
    const b = btns(r).find((x) => (x.textContent || '').indexOf(text) > -1);
    if (b) { b.click(); return true; }
    miss.push('click:' + text);
    return false;
  }
  function type(el, v) {
    if (!el) { miss.push('type:no-el'); return; }
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const CC = (window.CC = {
    W: 390, H: 844,
    setup(w, h) {
      CC.W = w; CC.H = h;
      const r = root();
      r.style.boxSizing = 'border-box';
      r.style.width = w + 'px';
      r.style.maxWidth = w + 'px';
      doc.body.style.margin = '0';
      doc.body.style.background = '#f3f2f2';
      let bin = doc.getElementById('__shots');
      if (!bin) {
        bin = doc.createElement('div');
        bin.id = '__shots';
        bin.style.cssText = 'position:absolute;top:0;left:-99999px;display:flex;flex-direction:column;align-items:flex-start;gap:0;background:#f3f2f2';
        doc.body.appendChild(bin);
      }
    },
    nav(i) {                                   // 0 menu · 1 cart · 2 orders · 3 account
      const bar = root() && root().lastElementChild;
      const row = bar && bar.lastElementChild;
      const b = row && btns(row)[i];
      if (b) b.click(); else miss.push('nav:' + i);
    },
    back(screen) {
      const s = scr(screen);
      if (!s) { miss.push('back:' + screen); return; }
      const b = s.querySelector('button');
      if (b) b.click();
    },
    click,
    search(v) { type(scr('Menu') && scr('Menu').querySelector('input'), v); },
    areaSearch(v) { type(scr('Area') && scr('Area').querySelector('input'), v); },
    promo(v) { type(scr('Cart') && scr('Cart').querySelector('input'), v); },
    notes(v) { type(scr('Item') && scr('Item').querySelector('textarea'), v); },
    phone(v) { type(scr('Sign in') && scr('Sign in').querySelector('input'), v); },
    rows() {                                   // menu item rows
      return btns(scr('Menu')).filter((b) => b.offsetHeight > 80);
    },
    openRow(i) {
      const r = CC.rows()[i || 0];
      if (r) r.click(); else miss.push('openRow');
    },
    pickOption(i) {                            // radio / "without" rows inside a group
      const it = scr('Item');
      if (!it) { miss.push('pickOption'); return; }
      const rows = btns(it).filter((b) => b.offsetWidth > 200 && getComputedStyle(b).paddingTop === '13px');
      if (rows[i || 0]) rows[i || 0].click(); else miss.push('pickOption:' + i);
    },
    screen() {
      const s = doc.querySelector('[data-screen-label]');
      return s ? s.getAttribute('data-screen-label') : null;
    },
    plus(i, times) {                           // option steppers (last plus is the qty stepper)
      const it = scr('Item');
      if (!it) { miss.push('plus'); return; }
      const all = btns(it).filter((b) => b.querySelector('svg path[d="M5 12h14M12 5v14"]'));
      const opts = all.slice(0, Math.max(0, all.length - 1));
      const b = opts[i];
      if (!b) { miss.push('plus:' + i); return; }
      for (let n = 0; n < (times || 1); n++) b.click();
    },
    last(screen) {                             // primary action = last button on the screen
      const s = scr(screen);
      if (!s) { miss.push('last:' + screen); return; }
      const list = btns(s);
      const b = list[list.length - 1];
      if (b) b.click();
    },
    keypad(digits) {
      const s = scr('OTP');
      if (!s) { miss.push('keypad'); return; }
      String(digits).split('').forEach((d) => {
        const b = btns(s).find((x) => (x.textContent || '').trim() === d);
        if (b) b.click();
      });
    },
    grab(name) {
      const r = root();
      if (!r) { miss.push('grab:' + name); return; }
      r.querySelectorAll('input').forEach((i) => i.setAttribute('value', i.value));
      r.querySelectorAll('textarea').forEach((t) => { t.textContent = t.value; });
      const c = r.cloneNode(true);
      c.style.width = CC.W + 'px';
      c.style.maxWidth = CC.W + 'px';
      c.style.minHeight = CC.H + 'px';
      c.style.boxSizing = 'border-box';
      c.querySelectorAll('[style*="sticky"]').forEach((el) => { el.style.position = 'static'; });
      // <image-slot> is a live custom element; a clone renders nothing. Draw the design's
      // own empty-slot hatch + placeholder text instead, which is the state of the slot.
      c.querySelectorAll('image-slot').forEach((sl) => {
        const ph = doc.createElement('div');
        ph.style.cssText = 'position:absolute;inset:0;display:flex;align-items:flex-end;padding:10px;background:repeating-linear-gradient(135deg,#dedbdb 0 7px,#eae9e9 7px 14px)';
        const t = doc.createElement('span');
        t.style.cssText = 'font:400 9.5px ui-monospace,monospace;color:var(--color-neutral-700);background:var(--color-bg);padding:3px 6px';
        t.textContent = sl.getAttribute('placeholder') || '';
        ph.appendChild(t);
        sl.replaceWith(ph);
      });
      const wrap = doc.createElement('div');
      wrap.setAttribute('data-shot', name);
      wrap.style.cssText = 'flex:none;width:' + CC.W + 'px';
      wrap.appendChild(c);
      doc.getElementById('__shots').appendChild(wrap);
      shots.push(name);
    },
    geometry() {
      return Array.prototype.map.call(doc.querySelectorAll('#__shots > [data-shot]'), (el) => ({
        name: el.getAttribute('data-shot'),
        x: el.offsetLeft, y: el.offsetTop,
        w: el.offsetWidth, h: el.offsetHeight,
      }));
    },
    /* Split the collected shots into capture groups of `n`, each its own element. */
    groupUp(n) {
      const bin = doc.getElementById('__shots');
      const kids = Array.prototype.slice.call(bin.querySelectorAll(':scope > [data-shot]'));
      bin.innerHTML = '';
      bin.style.flexDirection = 'row';
      let g = null;
      kids.forEach((k, i) => {
        if (i % n === 0) {
          g = doc.createElement('div');
          g.id = 'grp' + Math.floor(i / n);
          g.style.cssText = 'display:flex;flex-direction:column;align-items:flex-start;background:#f3f2f2';
          bin.appendChild(g);
        }
        g.appendChild(k);
      });
      return Array.prototype.map.call(bin.children, (g) => ({
        id: g.id,
        shots: Array.prototype.map.call(g.children, (el) => ({
          name: el.getAttribute('data-shot'),
          x: el.offsetLeft - g.offsetLeft, y: el.offsetTop - g.offsetTop,
          w: el.offsetWidth, h: el.offsetHeight,
        })),
      }));
    },
  });
  window.__ccReady = true;
})();
