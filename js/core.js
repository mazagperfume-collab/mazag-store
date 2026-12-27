/* مزاج — النواة: التخزين، الحسابات، المساعدات، الراوتر */
(function () {
  'use strict';

  var LS = {
    get: function (k, d) {
      try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }
      catch (e) { return d; }
    },
    set: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); return true; }
      catch (e) { toast('مساحة التخزين على الجهاز امتلت. امسح صور قديمة أو اعمل نسخة احتياطية.'); return false; }
    }
  };

  var LOCAL = LS.get('mz_local', null) || { pin: SEED.settings.pin, ghToken: '' };
  var DIRTY = !!LS.get('mz_dirty', false);

  var S = {
    products: LS.get('mz_products', null) || JSON.parse(JSON.stringify(SEED.products)),
    categories: LS.get('mz_categories', null) || JSON.parse(JSON.stringify(SEED.categories)),
    settings: Object.assign({}, SEED.settings, LS.get('mz_settings', {})),
    cart: LS.get('mz_cart', []),
    orders: LS.get('mz_orders', []),
    admin: false,
    local: LOCAL,
    dirty: DIRTY
  };
  S.settings.pin = LOCAL.pin || S.settings.pin;

  function setDirty(v) { DIRTY = !!v; S.dirty = DIRTY; LS.set('mz_dirty', DIRTY); }
  function saveProducts() { LS.set('mz_products', S.products); setDirty(true); }
  function saveCats() { LS.set('mz_categories', S.categories); setDirty(true); }
  function saveSettings() { LS.set('mz_settings', S.settings); setDirty(true); }
  function saveLocal() { LOCAL.pin = S.settings.pin || LOCAL.pin; LS.set('mz_local', LOCAL); S.local = LOCAL; }

  /* ---------- الكتالوج المنشور ---------- */
  function publicSettings() {
    var s = S.settings;
    return { storeName: s.storeName, tagline: s.tagline, phone: s.phone, shipping: s.shipping, freeShip: s.freeShip, announce: s.announce, sizes: s.sizes };
  }
  function catalogPayload() {
    return { v: 1, updatedAt: new Date().toISOString(), products: S.products, categories: S.categories, settings: publicSettings() };
  }
  function applyCatalog(c) {
    if (!c || !c.products || !c.products.length) return false;
    S.products = c.products;
    if (c.categories && c.categories.length) S.categories = c.categories;
    if (c.settings) S.settings = Object.assign({}, S.settings, c.settings);
    S.settings.pin = LOCAL.pin || S.settings.pin;
    LS.set('mz_products', S.products);
    LS.set('mz_categories', S.categories);
    LS.set('mz_settings', S.settings);
    return true;
  }
  function loadCatalog() {
    if (DIRTY) return Promise.resolve(false);
    var cache = LS.get('mz_catalog', null);
    if (cache) applyCatalog(cache);
    return fetch('./data/catalog.json?ts=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (j && j.products && j.products.length) {
          var changed = JSON.stringify(j.products) !== JSON.stringify(S.products);
          applyCatalog(j);
          LS.set('mz_catalog', j);
          return changed;
        }
        return false;
      })
      .catch(function () { return false; });
  }
  function b64utf8(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function publish() {
    var tok = (LOCAL.ghToken || '').trim();
    if (!tok) return Promise.reject(new Error('محتاج توكن GitHub الأول — حطه في الإعدادات'));
    var api = 'https://api.github.com/repos/mazagperfume-collab/mazag-store/contents/data/catalog.json';
    var h = { 'Authorization': 'Bearer ' + tok, 'Accept': 'application/vnd.github+json' };
    return fetch(api, { headers: h })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (meta) {
        var body = { message: 'تحديث كتالوج المتجر', content: b64utf8(JSON.stringify(catalogPayload(), null, 2)), branch: 'main' };
        if (meta && meta.sha) body.sha = meta.sha;
        return fetch(api, { method: 'PUT', headers: Object.assign({ 'Content-Type': 'application/json' }, h), body: JSON.stringify(body) });
      })
      .then(function (r) {
        if (!r.ok) {
          return r.json().catch(function () { return {}; }).then(function (e) {
            throw new Error(e.message || ('فشل النشر (' + r.status + ')'));
          });
        }
        setDirty(false);
        LS.set('mz_catalog', catalogPayload());
        return true;
      });
  }
  function saveCart() { LS.set('mz_cart', S.cart); }
  function saveOrders() { LS.set('mz_orders', S.orders); }

  /* ---------- أدوات عامة ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) {
    n = Number(n) || 0;
    var parts = n.toFixed(n % 1 === 0 ? 0 : 2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }
  function uid(prefix) { return (prefix || 'id') + Math.random().toString(36).slice(2, 8); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function dt(ts) {
    var d = new Date(ts);
    return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function dtTime(ts) {
    var d = new Date(ts);
    return dt(ts) + ' - ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function catName(id) {
    var c = S.categories.filter(function (x) { return x.id === id; })[0];
    return c ? c.name : '';
  }
  function catColor(id) {
    var c = S.categories.filter(function (x) { return x.id === id; })[0];
    return (c && c.art) || '#6b3f51';
  }
  function activeProducts() {
    return S.products.filter(function (p) { return p.active !== false; });
  }
  function sizes() { return (S.settings.sizes && S.settings.sizes.length ? S.settings.sizes : [10, 30, 50, 100]); }
  function priceOf(p, size) {
    if (!p.prices) return 0;
    return Number(p.prices[size] || p.prices[String(size)] || 0);
  }
  function minPrice(p) {
    var vals = sizes().map(function (s) { return priceOf(p, s); }).filter(function (v) { return v > 0; });
    return vals.length ? Math.min.apply(null, vals) : 0;
  }

  function toast(msg, ms) {
    var box = document.getElementById('toasts');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, ms || 2200);
    setTimeout(function () { el.remove(); }, (ms || 2200) + 400);
  }

  /* ---------- صورة المنتج ---------- */
  function artSVG(p) {
    var shape = (p.art && p.art.shape) || 1;
    var color = (p.art && p.art.color) || catColor(p.cat);
    var body, neck, cap, labelY;
    if (shape === 2) {
      body = '<rect x="140" y="120" width="120" height="232" rx="14"/>';
      neck = '<rect x="188" y="88" width="24" height="34"/>';
      cap = '<rect x="178" y="54" width="44" height="36" rx="5"/>';
      labelY = 200;
    } else if (shape === 3) {
      body = '<rect x="110" y="168" width="180" height="184" rx="88"/>';
      neck = '<rect x="188" y="138" width="24" height="34"/>';
      cap = '<rect x="176" y="104" width="48" height="36" rx="6"/>';
      labelY = 235;
    } else {
      body = '<rect x="115" y="148" width="170" height="204" rx="24"/>';
      neck = '<rect x="185" y="114" width="30" height="36"/>';
      cap = '<rect x="174" y="80" width="52" height="36" rx="6"/>';
      labelY = 215;
    }
    return '<svg class="art" viewBox="0 0 400 400" role="img" aria-label="' + esc(p.name) + '">' +
      '<defs>' +
      '<linearGradient id="bg' + p.id + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#fffdf9"/><stop offset="1" stop-color="#f1e7d8"/></linearGradient>' +
      '<linearGradient id="gl' + p.id + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="' + color + '" stop-opacity="0.95"/>' +
      '<stop offset="0.55" stop-color="' + color + '"/>' +
      '<stop offset="1" stop-color="#000" stop-opacity="0.25"/></linearGradient>' +
      '<linearGradient id="gd' + p.id + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#e8cf95"/><stop offset="0.5" stop-color="#c8a86b"/><stop offset="1" stop-color="#a3854c"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<rect width="400" height="400" fill="url(#bg' + p.id + ')"/>' +
      '<circle cx="200" cy="250" r="150" fill="#c8a86b" opacity="0.07"/>' +
      '<ellipse cx="200" cy="352" rx="104" ry="16" fill="#3b2020" opacity="0.14"/>' +
      '<g fill="url(#gl' + p.id + ')">' + body + '</g>' +
      '<g fill="url(#gl' + p.id + ')">' + neck + '</g>' +
      '<g fill="url(#gd' + p.id + ')">' + cap + '</g>' +
      '<rect x="150" y="' + labelY + '" width="100" height="56" rx="6" fill="#fdfaf4" opacity="0.94"/>' +
      '<rect x="164" y="' + (labelY + 14) + '" width="72" height="5" rx="2.5" fill="#2a1418" opacity="0.72"/>' +
      '<rect x="176" y="' + (labelY + 26) + '" width="48" height="4" rx="2" fill="#c8a86b"/>' +
      '<rect x="164" y="' + (labelY + 38) + '" width="58" height="3" rx="1.5" fill="#2a1418" opacity="0.28"/>' +
      '<path d="M' + (shape === 2 ? 152 : 130) + ' ' + (shape === 3 ? 230 : 200) + ' q6 60 0 110" stroke="#fff" stroke-opacity="0.28" stroke-width="10" fill="none" stroke-linecap="round"/>' +
      '</svg>';
  }
  function imgTag(p, cls) {
    if (p.img) return '<img class="' + (cls || 'art') + '" src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy">';
    return artSVG(p);
  }

  /* ---------- السلة ---------- */
  function cartKey(pid, size) { return pid + '|' + size; }
  function cartAdd(pid, size, qty) {
    var p = S.products.filter(function (x) { return x.id === pid; })[0];
    if (!p) return;
    size = Number(size); qty = Math.max(1, Number(qty) || 1);
    var line = S.cart.filter(function (l) { return cartKey(l.pid, l.size) === cartKey(pid, size); })[0];
    if (line) line.qty += qty; else S.cart.push({ pid: pid, size: size, qty: qty });
    saveCart();
  }
  function cartSetQty(pid, size, qty) {
    qty = Number(qty) || 0;
    S.cart = S.cart.filter(function (l) {
      if (cartKey(l.pid, l.size) !== cartKey(pid, size)) return true;
      l.qty = qty; return qty > 0;
    });
    saveCart();
  }
  function cartRemove(pid, size) {
    S.cart = S.cart.filter(function (l) { return cartKey(l.pid, l.size) !== cartKey(pid, size); });
    saveCart();
  }
  function cartCount() {
    return S.cart.reduce(function (n, l) { return n + (Number(l.qty) || 0); }, 0);
  }
  function cartLines() {
    var out = [];
    S.cart.forEach(function (l) {
      var p = S.products.filter(function (x) { return x.id === l.pid; })[0];
      if (!p || p.active === false) return;
      var price = priceOf(p, l.size);
      if (!price) return;
      out.push({ pid: p.id, name: p.name, size: Number(l.size), qty: Number(l.qty), price: price, line: price * Number(l.qty) });
    });
    return out;
  }
  function cartSubtotal() {
    return cartLines().reduce(function (n, l) { return n + l.line; }, 0);
  }
  function shippingFor(subtotal) {
    var sh = Number(S.settings.shipping) || 0;
    var free = Number(S.settings.freeShip) || 0;
    if (!sh) return 0;
    if (free && subtotal >= free) return 0;
    return sh;
  }

  /* ---------- الطلبات ---------- */
  function newCode() {
    var d = new Date();
    var p = function (n) { return String(n).padStart(2, '0'); };
    return 'MZ-' + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + '-' + String(Math.floor(Math.random() * 9000) + 1000);
  }
  function orderMessage(o) {
    var L = [];
    L.push('طلب جديد من متجر ' + S.settings.storeName);
    L.push('رقم الطلب: ' + o.code);
    L.push('------------------------');
    L.push('الاسم: ' + o.customer.name);
    L.push('الموبايل: ' + o.customer.phone);
    L.push('العنوان: ' + o.customer.address);
    if (o.customer.notes) L.push('ملاحظات: ' + o.customer.notes);
    L.push('------------------------');
    o.items.forEach(function (it, i) {
      L.push((i + 1) + ') ' + it.name + ' - ' + it.size + ' مل × ' + it.qty + ' = ' + fmt(it.line) + ' ج.م');
    });
    L.push('------------------------');
    L.push('الإجمالي: ' + fmt(o.subtotal) + ' ج.م');
    L.push(o.shipping > 0 ? 'الشحن: ' + fmt(o.shipping) + ' ج.م' : 'الشحن: يُحدَّد حسب المنطقة');
    L.push(o.shipping > 0 ? 'المطلوب: ' + fmt(o.total) + ' ج.م' : 'المطلوب: ' + fmt(o.subtotal) + ' ج.م + الشحن');
    L.push('الدفع: كاش عند الاستلام');
    return L.join('\n');
  }
  function waLink(text) {
    var phone = String(S.settings.phone || '').replace(/\D/g, '');
    return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text);
  }
  function normPhone(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (d.indexOf('0020') === 0) d = d.slice(4);
    else if (d.indexOf('20') === 0 && d.length > 11) d = d.slice(2);
    if (d.charAt(0) === '0') d = d.slice(1);
    return d;
  }
  function validPhone(v) {
    var d = normPhone(v);
    return /^1[0125]\d{8}$/.test(d);
  }

  /* استيراد طلبات من نص واتساب */
  function parseOrders(text) {
    var blocks = String(text || '').split(/طلب جديد من متجر/).slice(1);
    var out = [];
    blocks.forEach(function (b) {
      var get = function (re) { var m = b.match(re); return m ? m[1].trim() : ''; };
      var code = get(/رقم الطلب:\s*([A-Za-z0-9\-]+)/);
      var name = get(/الاسم:\s*(.+)/);
      var phone = get(/الموبايل:\s*([\d\+\s]+)/);
      var address = get(/العنوان:\s*(.+)/);
      var notes = get(/ملاحظات:\s*(.+)/);
      var items = [];
      b.split('\n').forEach(function (ln) {
        var m = ln.match(/^\s*\d+\)\s*(.+?)\s*-\s*(\d+)\s*مل\s*×\s*(\d+)\s*=\s*([\d,\.]+)/);
        if (m) {
          items.push({ name: m[1].trim(), size: Number(m[2]), qty: Number(m[3]), price: Number(m[4].replace(/,/g, '')) / Number(m[3]) || 0, line: Number(m[4].replace(/,/g, '')) });
        }
      });
      var total = Number((get(/المطلوب:\s*([\d,\.]+)/) || '0').replace(/,/g, '')) || 0;
      var ship = Number((get(/الشحن:\s*([\d,\.]+)/) || '0').replace(/,/g, '')) || 0;
      var sub = Number((get(/الإجمالي:\s*([\d,\.]+)/) || '0').replace(/,/g, '')) || items.reduce(function (n, i) { return n + i.line; }, 0);
      if (!name && !items.length) return;
      out.push({
        id: uid('o'), code: code || newCode(), ts: Date.now(),
        customer: { name: name, phone: phone, address: address, notes: notes },
        items: items, subtotal: sub, shipping: ship, total: total || sub + ship,
        status: 'new', src: 'import'
      });
    });
    return out;
  }

  /* ---------- ملفات ---------- */
  function download(filename, text, mime) {
    var blob = new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function toCSV(rows) {
    return '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
  }
  function parseCSV(text) {
    text = String(text || '').replace(/^\ufeff/, '');
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
        else if (c === '"') q = false;
        else cur += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else if (c === '\r') { }
      else cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  }

  /* ---------- الراوتر ---------- */
  var routes = [];
  function route(re, fn) { routes.push({ re: re, fn: fn }); }
  function go(hash) { location.hash = hash; }
  function render() {
    var raw = (location.hash || '#/').slice(1);
    var path = raw.split('?')[0].split('#')[0] || '/';
    var view = null, params = null;
    for (var i = 0; i < routes.length; i++) {
      var m = path.match(routes[i].re);
      if (m) { view = routes[i].fn; params = m.slice(1); break; }
    }
    if (!view) { view = window.vNotFound; params = []; }
    var html = view.apply(null, params) || '';
    var app = document.getElementById('app');
    app.innerHTML = html;
    var y = window.__keepScroll;
    window.scrollTo(0, y || 0);
    window.__keepScroll = 0;
    var badge = document.querySelector('[data-cart-badge]');
    if (badge) {
      var n = cartCount();
      badge.textContent = n ? n : '';
      badge.classList.toggle('hide', !n);
    }
    document.body.classList.toggle('is-admin', S.admin);
  }

  window.MZ = {
    S: S, LS: LS, esc: esc, fmt: fmt, uid: uid, dt: dt, dtTime: dtTime, catName: catName, catColor: catColor,
    activeProducts: activeProducts, sizes: sizes, priceOf: priceOf, minPrice: minPrice,
    toast: toast, imgTag: imgTag, artSVG: artSVG,
    cartAdd: cartAdd, cartSetQty: cartSetQty, cartRemove: cartRemove, cartCount: cartCount,
    cartLines: cartLines, cartSubtotal: cartSubtotal, shippingFor: shippingFor, saveCart: saveCart,
    newCode: newCode, orderMessage: orderMessage, waLink: waLink, validPhone: validPhone, normPhone: normPhone,
    parseOrders: parseOrders, saveOrders: saveOrders,
    saveProducts: saveProducts, saveCats: saveCats, saveSettings: saveSettings, saveLocal: saveLocal,
    loadCatalog: loadCatalog, publish: publish, setDirty: setDirty, isDirty: function () { return DIRTY; },
    download: download, toCSV: toCSV, parseCSV: parseCSV,
    route: route, go: go, render: render
  };
})();
