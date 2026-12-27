/* مزاج — التشغيل والأحداث */
(function () {
  'use strict';
  var M = window.MZ, S = M.S;
  var esc = M.esc, fmt = M.fmt;

  function updateBadges() {
    var n = M.cartCount();
    document.querySelectorAll('[data-cart-badge]').forEach(function (el) {
      el.textContent = n ? n : '';
      el.classList.toggle('hide', !n);
    });
  }
  function currentPath() { return (location.hash || '#/').slice(1).split('#')[0] || '/'; }
  function isCartPage() { return currentPath() === '/cart'; }

  function product(id) { return S.products.filter(function (p) { return p.id === id; })[0]; }

  function addFromPage(pid) {
    var p = product(pid); if (!p) return;
    var sel = document.querySelector('#sizeSel .size.on');
    var size = sel ? Number(sel.dataset.size) : M.sizes()[0];
    var qty = Number((document.getElementById('qty') || {}).value || 1);
    M.cartAdd(pid, size, qty);
    updateBadges();
    M.toast('اتضاف للسلة ✓');
  }

  /* ---------- الضغط ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-size]');
    if (el && el.parentNode && el.parentNode.id === 'sizeSel') {
      e.preventDefault();
      el.parentNode.querySelectorAll('.size').forEach(function (b) { b.classList.remove('on'); });
      el.classList.add('on');
      var pv = document.querySelector('[data-price]');
      if (pv) pv.textContent = fmt(Number(el.dataset.price));
      return;
    }
    var btn = e.target.closest('[data-act]');
    if (!btn) return;
    var act = btn.dataset.act;

    if (btn.hasAttribute('data-confirm')) {
      if (btn.dataset.armed !== '1') {
        e.preventDefault();
        btn.dataset.armed = '1';
        btn.dataset.label = btn.textContent;
        btn.textContent = 'متأكد؟ اضغط تاني';
        setTimeout(function () { if (btn.dataset.armed === '1') { btn.dataset.armed = '0'; btn.textContent = btn.dataset.label; } }, 3500);
        return;
      }
    }

    switch (act) {
      case 'add': addFromPage(btn.dataset.pid); break;
      case 'order-now':
        addFromPage(btn.dataset.pid);
        M.go('#/checkout');
        break;
      case 'qty-inc': case 'qty-dec': {
        var q = document.getElementById('qty'); if (!q) break;
        q.value = Math.max(1, (Number(q.value) || 1) + (act === 'qty-inc' ? 1 : -1));
        break;
      }
      case 'cart-qty': {
        var line = S.cart.filter(function (l) { return l.pid === btn.dataset.pid && String(l.size) === btn.dataset.size; })[0];
        if (!line) break;
        M.cartSetQty(btn.dataset.pid, Number(btn.dataset.size), line.qty + Number(btn.dataset.d));
        M.render();
        break;
      }
      case 'cart-remove':
        M.cartRemove(btn.dataset.pid, Number(btn.dataset.size));
        M.toast('اتشال من السلة');
        M.render();
        break;
      case 'toggle-prod': {
        var p = product(btn.dataset.id);
        if (p) { p.active = p.active === false; M.saveProducts(); M.render(); }
        break;
      }
      case 'del-prod': {
        S.products = S.products.filter(function (p) { return p.id !== btn.dataset.id; });
        M.saveProducts(); M.toast('المنتج اتحذف'); M.render();
        break;
      }
      case 'del-cat': {
        var id = btn.dataset.id;
        if (S.products.some(function (p) { return p.cat === id; })) { M.toast('القسم فيه منتجات — انقلها الأول'); break; }
        S.categories = S.categories.filter(function (c) { return c.id !== id; });
        M.saveCats(); M.render();
        break;
      }
      case 'clear-img': {
        var hid = document.getElementById('imgData'); if (hid) hid.value = '';
        var urlIn = document.querySelector('[name="imgurl"]'); if (urlIn) urlIn.value = '';
        refreshPreview();
        break;
      }
      case 'toggle-paste': {
        var pb = document.getElementById('pastebox');
        if (pb) pb.classList.toggle('hide');
        break;
      }
      case 'paste-import': {
        var ta = document.getElementById('pasteArea');
        var parsed = M.parseOrders(ta ? ta.value : '');
        if (!parsed.length) { M.toast('ملقتش طلب في النص ده'); break; }
        parsed.forEach(function (o) { S.orders.push(o); });
        M.saveOrders();
        M.toast('اتسجل ' + parsed.length + ' طلب');
        M.go('#/admin/orders');
        break;
      }
      case 'del-order': {
        S.orders = S.orders.filter(function (o) { return o.id !== btn.dataset.id; });
        M.saveOrders(); M.toast('الطلب اتحذف'); M.go('#/admin/orders');
        break;
      }
      case 'logout':
        e.preventDefault(); S.admin = false;
        try { sessionStorage.removeItem('mz_admin'); } catch (x) {}
        M.go('#/'); M.render();
        break;
      case 'bulk-price': {
        var cat = btn.dataset.cat;
        var set = cat === 'blends' ? { 10: 80, 30: 250, 50: 350, 100: 450 } : { 10: 100, 30: 350, 50: 450, 100: 550 };
        S.products.forEach(function (p) { if (p.cat === cat) p.prices = Object.assign({}, set); });
        M.saveProducts(); M.toast('الأسعار اتظبطت لقسم ' + M.catName(cat));
        break;
      }
      case 'publish': {
        var pb2 = btn;
        if (pb2.disabled) break;
        pb2.disabled = true;
        var label = pb2.textContent;
        pb2.textContent = 'بيتنشر…';
        M.publish().then(function () {
          M.toast('اتنشر ✓ العملاء هيشوفوا التحديث خلال دقيقة');
          M.render();
        }).catch(function (err) {
          pb2.disabled = false;
          pb2.textContent = label;
          M.toast(err && err.message ? err.message : 'النشر فشل');
        });
        break;
      }
      case 'exp-json': {
        M.download('mazag-backup-' + new Date().toISOString().slice(0, 10) + '.json',
          JSON.stringify({ app: 'mazag-store', v: 1, exportedAt: new Date().toISOString(), products: S.products, categories: S.categories, settings: S.settings, orders: S.orders }, null, 2),
          'application/json');
        break;
      }
      case 'exp-prod': {
        var rows = [['الاسم', 'القسم', 'الوصف', 'النوتات', 'سعر 10', 'سعر 30', 'سعر 50', 'سعر 100', 'ظاهر', 'مميز']];
        S.products.forEach(function (p) {
          rows.push([p.name, M.catName(p.cat), p.desc || '', p.notes || '', M.priceOf(p, 10), M.priceOf(p, 30), M.priceOf(p, 50), M.priceOf(p, 100), p.active === false ? 'لا' : 'نعم', p.featured ? 'نعم' : 'لا']);
        });
        M.download('mazag-products.csv', M.toCSV(rows), 'text/csv');
        break;
      }
      case 'exp-tpl': {
        var t = [['الاسم', 'القسم', 'الوصف', 'النوتات', 'سعر 10', 'سعر 30', 'سعر 50', 'سعر 100', 'ظاهر', 'مميز'],
          ['مثال: عود كمبودي', 'عود', 'وصف قصير', 'مقدمة: عود • قلب: صندل', 100, 350, 450, 550, 'نعم', 'لا']];
        M.download('mazag-products-template.csv', M.toCSV(t), 'text/csv');
        break;
      }
      case 'exp-orders': {
        var or = [['كود الطلب', 'التاريخ', 'الاسم', 'الموبايل', 'العنوان', 'ملاحظات', 'الأصناف', 'الإجمالي', 'الشحن', 'المطلوب', 'الحالة']];
        S.orders.slice().sort(function (a, b) { return a.ts - b.ts; }).forEach(function (o) {
          var items = o.items.map(function (it) { return it.name + ' ' + it.size + 'مل ×' + it.qty; }).join(' | ');
          or.push([o.code, M.dtTime(o.ts), o.customer.name, o.customer.phone, o.customer.address, o.customer.notes || '', items, o.subtotal, o.shipping, o.total, (window.MZ_SHOP.ST[o.status] || o.status)]);
        });
        M.download('mazag-orders.csv', M.toCSV(or), 'text/csv');
        break;
      }
      case 'reset-seed': {
        S.products = JSON.parse(JSON.stringify(SEED.products));
        S.categories = JSON.parse(JSON.stringify(SEED.categories));
        M.saveProducts(); M.saveCats(); M.toast('رجعت البيانات المبدئية'); M.render();
        break;
      }
      case 'search-form': break;
      default: break;
    }
  });

  /* ---------- التغيير ---------- */
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset && t.dataset.act === 'order-status') {
      var o = S.orders.filter(function (x) { return x.id === t.dataset.id; })[0];
      if (o) { o.status = t.value; M.saveOrders(); M.toast('اتحدثت الحالة'); }
      return;
    }
    if (t.dataset && t.dataset.act === 'cat-name') {
      var c = S.categories.filter(function (x) { return x.id === t.dataset.id; })[0];
      if (c) { c.name = t.value.trim() || c.name; M.saveCats(); M.toast('اتحفظ اسم القسم'); }
      return;
    }
    if (t.dataset && t.dataset.act === 'cart-set') {
      M.cartSetQty(t.dataset.pid, Number(t.dataset.size), Number(t.value));
      M.render();
      return;
    }
    if (t.dataset && t.dataset.act === 'pick-img') {
      var f = t.files && t.files[0]; if (!f) return;
      shrinkImage(f, 900, 0.82, function (data) {
        var hid = document.getElementById('imgData');
        if (hid) hid.value = data;
        refreshPreview();
        M.toast('الصورة اتحملت');
      });
      return;
    }
    if (t.dataset && t.dataset.act === 'imp-json') {
      var jf = t.files && t.files[0]; if (!jf) return;
      readText(jf, function (txt) {
        try {
          var d = JSON.parse(txt);
          if (d.products) { S.products = d.products; M.saveProducts(); }
          if (d.categories) { S.categories = d.categories; M.saveCats(); }
          if (d.settings) { S.settings = Object.assign(S.settings, d.settings); M.saveSettings(); }
          if (d.orders) { S.orders = d.orders; M.saveOrders(); }
          M.toast('النسخة رجعت ✓'); M.render();
        } catch (err) { M.toast('الملف مش سليم'); }
      });
      return;
    }
    if (t.dataset && t.dataset.act === 'imp-prod') {
      var cf = t.files && t.files[0]; if (!cf) return;
      readText(cf, function (txt) {
        var rows = M.parseCSV(txt);
        if (rows.length < 2) { M.toast('الملف فاضي'); return; }
        var head = rows[0].map(function (h) { return String(h).trim(); });
        var col = function (name, alt) {
          var i = head.indexOf(name); if (i < 0 && alt) i = head.indexOf(alt); return i;
        };
        var iName = col('الاسم', 'name'), iCat = col('القسم', 'category'), iDesc = col('الوصف', 'description'),
          iNotes = col('النوتات', 'notes'), iAct = col('ظاهر', 'active'), iFeat = col('مميز', 'featured');
        var added = 0, updated = 0;
        rows.slice(1).forEach(function (r) {
          var name = (r[iName] || '').trim(); if (!name) return;
          var catName = (r[iCat] || '').trim();
          var cat = S.categories.filter(function (c) { return c.name === catName; })[0];
          if (!cat && catName) { cat = { id: M.uid('c'), name: catName, art: '#6b3f51' }; S.categories.push(cat); M.saveCats(); }
          var prices = {};
          M.sizes().forEach(function (s, idx) {
            var v = Number(String(r[4 + idx] || '').replace(/[^\d\.]/g, ''));
            if (v) prices[s] = v;
          });
          var ex = S.products.filter(function (p) { return p.name === name; })[0];
          if (ex) {
            ex.cat = cat ? cat.id : ex.cat; ex.desc = r[iDesc] || ex.desc; ex.notes = r[iNotes] || ex.notes;
            ex.prices = Object.assign(ex.prices, prices);
            if (iAct >= 0) ex.active = String(r[iAct]).trim() !== 'لا';
            if (iFeat >= 0) ex.featured = String(r[iFeat]).trim() === 'نعم';
            updated++;
          } else {
            S.products.push({
              id: M.uid('p'), name: name, cat: cat ? cat.id : (S.categories[0] || {}).id,
              desc: r[iDesc] || '', notes: r[iNotes] || '', prices: prices,
              active: iAct < 0 ? true : String(r[iAct]).trim() !== 'لا',
              featured: iFeat >= 0 && String(r[iFeat]).trim() === 'نعم',
              art: { shape: 1, color: '#8a5a2b' }
            });
            added++;
          }
        });
        M.saveProducts();
        M.toast('اتضاف ' + added + ' واتعدل ' + updated);
        M.render();
      });
      return;
    }
  });

  /* ---------- النماذج ---------- */
  document.addEventListener('submit', function (e) {
    var form = e.target;
    var act = form.dataset && form.dataset.act;
    if (!act) return;
    e.preventDefault();
    var fd = new FormData(form);

    if (act === 'search-form') {
      var q = (form.querySelector('#q') || {}).value || '';
      M.go('#/search?q=' + encodeURIComponent(q.trim()));
      return;
    }

    if (act === 'pin-form') {
      var pin = (form.querySelector('#pin') || {}).value || '';
      if (pin.trim() === String(S.settings.pin)) {
        S.admin = true;
        try { sessionStorage.setItem('mz_admin', '1'); } catch (x) {}
        M.render();
      } else M.toast('الرقم السري غلط');
      return;
    }

    if (act === 'orderForm') {
      var name = String(fd.get('name') || '').trim();
      var phone = String(fd.get('phone') || '').trim();
      var address = String(fd.get('address') || '').trim();
      var notes = String(fd.get('notes') || '').trim();
      if (name.length < 2) { M.toast('اكتب اسمك'); return; }
      if (!M.validPhone(phone)) { M.toast('رقم الموبايل مش صحيح'); return; }
      if (address.length < 8) { M.toast('اكتب العنوان بالتفصيل'); return; }
      var lines = M.cartLines();
      if (!lines.length) { M.toast('السلة فاضية'); return; }
      var sub = M.cartSubtotal();
      var ship = M.shippingFor(sub);
      var order = {
        id: M.uid('o'), code: M.newCode(), ts: Date.now(),
        customer: { name: name, phone: phone, address: address, notes: notes },
        items: lines.map(function (l) { return { pid: l.pid, name: l.name, size: l.size, qty: l.qty, price: l.price, line: l.line }; }),
        subtotal: sub, shipping: ship, total: sub + ship, status: 'new', src: 'web'
      };
      S.orders.push(order);
      M.saveOrders();
      var msg = M.orderMessage(order);
      S.cart = []; M.saveCart();
      var url = M.waLink(msg);
      try { window.open(url, '_blank'); } catch (err) {}
      M.go('#/done/' + order.code);
      return;
    }

    if (act === 'prod-form') {
      var id = form.dataset.id;
      var isNew = id === 'new';
      var pid = isNew ? M.uid('p') : id;
      var p = isNew ? { id: pid } : product(pid);
      if (!p) return;
      p.name = String(fd.get('name') || '').trim() || 'منتج';
      p.cat = fd.get('cat');
      p.desc = String(fd.get('desc') || '').trim();
      p.notes = String(fd.get('notes') || '').trim();
      p.prices = {};
      M.sizes().forEach(function (s) {
        var v = Number(String(fd.get('price_' + s) || '').replace(/[^\d\.]/g, ''));
        if (v) p.prices[s] = v;
      });
      p.active = !!fd.get('active');
      p.featured = !!fd.get('featured');
      p.art = { shape: Number(fd.get('shape')) || 1, color: fd.get('color') || '#8a5a2b' };
      var imgData = String(fd.get('img') || '');
      var imgUrl = String(fd.get('imgurl') || '').trim();
      p.img = imgUrl || imgData || '';
      if (isNew) S.products.push(p);
      M.saveProducts();
      M.toast('المنتج اتحفظ ✓');
      M.go('#/admin/products');
      return;
    }

    if (act === 'manual-order') {
      var mp = product(fd.get('pid'));
      if (!mp) { M.toast('اختار منتج'); return; }
      var size = Number(fd.get('size'));
      var qty = Math.max(1, Number(fd.get('qty')) || 1);
      var price = M.priceOf(mp, size);
      var totalIn = Number(String(fd.get('total') || '').replace(/[^\d\.]/g, ''));
      var lineTotal = totalIn || price * qty;
      var mo = {
        id: M.uid('o'), code: M.newCode(), ts: Date.now(),
        customer: { name: String(fd.get('name') || '').trim(), phone: String(fd.get('phone') || '').trim(), address: String(fd.get('address') || '').trim(), notes: '' },
        items: [{ pid: mp.id, name: mp.name, size: size, qty: qty, price: price, line: lineTotal }],
        subtotal: lineTotal, shipping: 0, total: lineTotal, status: 'confirmed', src: 'manual'
      };
      S.orders.push(mo); M.saveOrders();
      M.toast('الطلب اتسجل ✓');
      M.go('#/admin/orders');
      return;
    }

    if (act === 'settings-form') {
      S.settings.storeName = String(fd.get('storeName') || 'مزاج').trim();
      S.settings.tagline = String(fd.get('tagline') || '').trim();
      S.settings.phone = String(fd.get('phone') || '').replace(/\D/g, '');
      S.settings.shipping = Number(fd.get('shipping')) || 0;
      S.settings.freeShip = Number(fd.get('freeShip')) || 0;
      S.settings.announce = String(fd.get('announce') || '').trim();
      S.settings.pin = String(fd.get('pin') || S.settings.pin).trim();
      S.local.ghToken = String(fd.get('ghToken') || '').trim();
      M.saveSettings();
      M.saveLocal();
      M.toast('الإعدادات اتحفظت ✓ — اضغط نشر عشان العملاء يشوفوها');
      M.render();
      return;
    }

    if (act === 'cat-add') {
      var nm = String(fd.get('name') || '').trim();
      if (!nm) { M.toast('اكتب اسم القسم'); return; }
      S.categories.push({ id: M.uid('c'), name: nm, art: '#6b3f51' });
      M.saveCats(); M.render();
      return;
    }
  });

  /* ---------- أدوات الملفات ---------- */
  function readText(file, cb) {
    var r = new FileReader();
    r.onload = function () { cb(String(r.result || '')); };
    r.readAsText(file, 'utf-8');
  }
  function shrinkImage(file, max, q, cb) {
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var w = img.width, h = img.height;
        var scale = Math.min(1, max / Math.max(w, h));
        var cv = document.createElement('canvas');
        cv.width = Math.round(w * scale); cv.height = Math.round(h * scale);
        var ctx = cv.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        cb(cv.toDataURL('image/jpeg', q));
      };
      img.src = String(r.result);
    };
    r.readAsDataURL(file);
  }
  function refreshPreview() {
    var box = document.getElementById('artPrev');
    if (!box) return;
    var hid = document.getElementById('imgData');
    var urlIn = document.querySelector('[name="imgurl"]');
    var img = (urlIn && urlIn.value.trim()) || (hid ? hid.value : '');
    var shape = Number((document.querySelector('[name="shape"]') || {}).value || 1);
    var color = (document.querySelector('[name="color"]') || {}).value || '#8a5a2b';
    var fake = { id: 'prev', name: 'معاينة', img: img, art: { shape: shape, color: color } };
    box.innerHTML = M.imgTag(fake);
  }
  document.addEventListener('input', function (e) {
    if (e.target.name === 'color' || e.target.name === 'shape' || e.target.name === 'imgurl') refreshPreview();
  });

  /* ---------- التشغيل ---------- */
  window.addEventListener('hashchange', function () { window.__keepScroll = 0; M.render(); });
  document.addEventListener('DOMContentLoaded', function () {
    try { S.admin = sessionStorage.getItem('mz_admin') === '1'; } catch (x) {}
    M.render();
    M.loadCatalog().then(function (changed) { if (changed) M.render(); });
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
  });
  if (document.readyState !== 'loading') {
    try { S.admin = sessionStorage.getItem('mz_admin') === '1'; } catch (x) {}
    M.render();
    M.loadCatalog().then(function (changed) { if (changed) M.render(); });
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(function () {});
  }
})();
