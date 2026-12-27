/* مزاج — واجهة العميل */
(function () {
  'use strict';
  var M = window.MZ;
  var esc = M.esc, fmt = M.fmt, S = M.S;

  var ICON = {
    home: '<svg viewBox="0 0 24 24"><path d="M4 11.2 12 4l8 7.2V20a1 1 0 0 1-1 1h-4.6v-6h-4.8v6H5a1 1 0 0 1-1-1z"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg>',
    cart: '<svg viewBox="0 0 24 24"><path d="M6.2 6h12.4l-1.2 9.2a2 2 0 0 1-2 1.8H9.4a2 2 0 0 1-2-1.8L6.2 6zM9 6V5a3 3 0 0 1 6 0v1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    user: '<svg viewBox="0 0 24 24"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M16 16l4 4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  function topbar(opts) {
    opts = opts || {};
    var back = opts.back ? '<a class="ibtn" href="' + opts.back + '" aria-label="رجوع">' + ICON.back + '</a>' : '<a class="ibtn" href="#/search" aria-label="بحث">' + ICON.search + '</a>';
    return '' +
      '<header class="topbar">' +
        '<div class="tb-row">' +
          (opts.title ? back : '<a class="brand" href="#/">' +
            '<span class="brand-mark">' + M.artSVG({ id: 'brand', name: 'مزاج', art: { shape: 2, color: '#c8a86b' } }) + '</span>' +
            '<span class="brand-name">' + esc(S.settings.storeName) + '</span></a>') +
          (opts.title ? '<h1 class="tb-title">' + esc(opts.title) + '</h1>' : '<div class="tb-space"></div>') +
          '<a class="ibtn cart-btn" href="#/cart" aria-label="السلة">' + ICON.cart +
            '<span class="badge" data-cart-badge></span></a>' +
        '</div>' +
        (opts.title ? '' : '<div class="tb-sub"><span class="tagline">' + esc(S.settings.tagline) + '</span>' +
          '<a class="tb-search" href="#/search">' + ICON.search + '<span>دوّر على عطر…</span></a></div>') +
      '</header>' +
      (S.settings.announce ? '<div class="announce">' + esc(S.settings.announce) + '</div>' : '');
  }

  function bottomNav(active) {
    var tabs = [
      { k: 'home', h: '#/', t: 'الرئيسية', i: ICON.home },
      { k: 'cats', h: '#/c/all', t: 'الأقسام', i: ICON.grid },
      { k: 'cart', h: '#/cart', t: 'السلة', i: ICON.cart },
      { k: 'me', h: '#/myorders', t: 'طلباتي', i: ICON.user }
    ];
    return '<nav class="tabbar">' + tabs.map(function (t) {
      return '<a class="tab' + (active === t.k ? ' on' : '') + '" href="' + t.h + '">' + t.i + '<span>' + t.t + '</span>' +
        (t.k === 'cart' ? '<i class="dot" data-cart-badge></i>' : '') + '</a>';
    }).join('') + '</nav>';
  }

  function catChips(activeId, withAll) {
    var html = withAll ? '<a class="chip' + (!activeId || activeId === 'all' ? ' on' : '') + '" href="#/c/all">الكل</a>' : '';
    html += S.categories.map(function (c) {
      return '<a class="chip' + (activeId === c.id ? ' on' : '') + '" href="#/c/' + c.id + '">' + esc(c.name) + '</a>';
    }).join('');
    return '<div class="chips">' + html + '</div>';
  }

  function card(p) {
    var price = M.minPrice(p);
    return '' +
      '<a class="pcard" href="#/p/' + p.id + '">' +
        '<div class="pcard-img">' + M.imgTag(p) +
          (p.featured ? '<span class="flag">مميز</span>' : '') +
        '</div>' +
        '<div class="pcard-body">' +
          '<h3>' + esc(p.name) + '</h3>' +
          '<p class="muted">' + esc(M.catName(p.cat)) + '</p>' +
          '<div class="pcard-price"><span>يبدأ من</span> <b>' + fmt(price) + '</b> ج.م</div>' +
        '</div>' +
      '</a>';
  }

  function grid(list) {
    if (!list.length) return '<div class="empty"><p>مفيش منتجات هنا لسه.</p></div>';
    return '<div class="pgrid">' + list.map(card).join('') + '</div>';
  }

  /* ---------- الصفحة الرئيسية ---------- */
  M.route(/^\/$/, function () {
    var all = M.activeProducts();
    var featured = all.filter(function (p) { return p.featured; });
    var show = featured.length ? featured : all.slice(0, 6);
    return topbar() +
      '<main class="wrap">' +
        '<section class="hero">' +
          '<div class="hero-txt">' +
            '<h2>عطور ' + esc(S.settings.storeName) + '</h2>' +
            '<p>' + esc(S.settings.tagline) + ' — عود ومسك وورد وتركيبات على أصولها.</p>' +
            '<a class="btn gold" href="#/c/all">اتفرج على العطور</a>' +
          '</div>' +
          '<div class="hero-art">' + M.artSVG({ id: 'hero', name: 'مزاج', art: { shape: 3, color: '#6b3f51' } }) + '</div>' +
        '</section>' +
        catChips('all', true) +
        '<section class="sec">' +
          '<div class="sec-head"><h2>الأكثر طلبًا</h2><a class="more" href="#/c/all">الكل</a></div>' +
          grid(show) +
        '</section>' +
        '<section class="sec">' +
          '<div class="sec-head"><h2>كل العطور</h2></div>' +
          grid(all) +
        '</section>' +
        '<div class="codnote">💵 الدفع كاش عند الاستلام — بتستلم وتدفع.</div>' +
      '</main>' + bottomNav('home');
  });

  /* ---------- قسم ---------- */
  M.route(/^\/c\/([\w-]+)$/, function (id) {
    var list = M.activeProducts();
    var title = 'كل العطور';
    if (id !== 'all') {
      list = list.filter(function (p) { return p.cat === id; });
      title = M.catName(id) || 'قسم';
    }
    return topbar({ title: title }) +
      '<main class="wrap">' + catChips(id, true) + grid(list) + '</main>' + bottomNav('cats');
  });

  /* ---------- منتج ---------- */
  M.route(/^\/p\/([\w-]+)$/, function (id) {
    var p = S.products.filter(function (x) { return x.id === id; })[0];
    if (!p) return topbar({ title: 'منتج' }) + '<main class="wrap"><div class="empty"><p>المنتج مش موجود.</p><a class="btn" href="#/c/all">رجوع للعطور</a></div></main>' + bottomNav('home');
    var sz = M.sizes().filter(function (s) { return M.priceOf(p, s) > 0; });
    var first = sz[0] || 10;
    var price = M.priceOf(p, first);
    return topbar({ title: p.name, back: '#/c/' + p.cat }) +
      '<main class="wrap pdp">' +
        '<div class="pdp-img">' + M.imgTag(p) + '</div>' +
        '<div class="pdp-info">' +
          '<span class="crumb">' + esc(M.catName(p.cat)) + '</span>' +
          '<h1>' + esc(p.name) + '</h1>' +
          (p.notes ? '<p class="notes">' + esc(p.notes) + '</p>' : '') +
          '<div class="pdp-price"><b data-price>' + fmt(price) + '</b> <span>ج.م</span></div>' +
          '<div class="field"><label>الحجم</label><div class="sizes" id="sizeSel">' +
            sz.map(function (s, i) {
              return '<button type="button" class="size' + (i === 0 ? ' on' : '') + '" data-size="' + s + '" data-price="' + M.priceOf(p, s) + '">' +
                '<b>' + s + ' مل</b><span>' + fmt(M.priceOf(p, s)) + ' ج.م</span></button>';
            }).join('') + '</div></div>' +
          '<div class="field row"><label>الكمية</label>' +
            '<div class="stepper"><button type="button" data-act="qty-inc">+</button>' +
            '<input id="qty" type="number" value="1" min="1" inputmode="numeric"><button type="button" data-act="qty-dec">−</button></div>' +
          '</div>' +
          (p.desc ? '<div class="desc"><h3>الوصف</h3><p>' + esc(p.desc) + '</p></div>' : '') +
          '<div class="pdp-actions">' +
            '<button class="btn gold big" data-act="add" data-pid="' + p.id + '">أضف للسلة</button>' +
            '<button class="btn ghost big" data-act="order-now" data-pid="' + p.id + '">اطلب على واتساب</button>' +
          '</div>' +
          '<ul class="perks"><li>💵 كاش عند الاستلام</li><li>🚚 توصيل لكل المحافظات</li><li>🧴 تركيب أصلي وثبات مضمون</li></ul>' +
        '</div>' +
      '</main>' + bottomNav('home');
  });

  /* ---------- بحث ---------- */
  M.route(/^\/search$/, function () {
    var q = (new URLSearchParams(location.hash.split('?')[1] || '')).get('q') || '';
    var list = M.activeProducts();
    if (q) {
      var t = q.trim().toLowerCase();
      list = list.filter(function (p) {
        return (p.name + ' ' + (p.desc || '') + ' ' + (p.notes || '') + ' ' + M.catName(p.cat)).toLowerCase().indexOf(t) >= 0;
      });
    }
    return topbar({ title: 'بحث', back: '#/' }) +
      '<main class="wrap">' +
        '<form class="searchbar" data-act="search-form">' +
          '<input id="q" type="search" placeholder="اسم العطر أو القسم…" value="' + esc(q) + '" autocomplete="off">' +
          '<button class="btn gold" type="submit">بحث</button>' +
        '</form>' +
        (q ? '<p class="muted small">' + list.length + ' نتيجة عن «' + esc(q) + '»</p>' : '') +
        grid(list) +
      '</main>' + bottomNav('home');
  });

  /* ---------- السلة ---------- */
  M.route(/^\/cart$/, function () {
    var lines = M.cartLines();
    if (!lines.length) {
      return topbar({ title: 'السلة', back: '#/' }) +
        '<main class="wrap"><div class="empty"><div class="empty-ico">🛒</div><p>السلة فاضية.</p>' +
        '<a class="btn gold" href="#/c/all">اختار عطر</a></div></main>' + bottomNav('cart');
    }
    var sub = M.cartSubtotal();
    var ship = M.shippingFor(sub);
    var total = sub + ship;
    return topbar({ title: 'السلة', back: '#/' }) +
      '<main class="wrap">' +
        '<div class="cart-list">' + lines.map(function (l) {
          var p = S.products.filter(function (x) { return x.id === l.pid; })[0];
          return '<div class="cline">' +
            '<a class="cline-img" href="#/p/' + l.pid + '">' + M.imgTag(p) + '</a>' +
            '<div class="cline-main">' +
              '<a class="cline-name" href="#/p/' + l.pid + '">' + esc(l.name) + '</a>' +
              '<span class="muted small">' + l.size + ' مل</span>' +
              '<div class="cline-foot">' +
                '<b class="cline-price">' + fmt(l.line) + ' ج.م</b>' +
                '<div class="stepper sm"><button data-act="cart-qty" data-pid="' + l.pid + '" data-size="' + l.size + '" data-d="1">+</button>' +
                '<input type="number" value="' + l.qty + '" min="1" data-act="cart-set" data-pid="' + l.pid + '" data-size="' + l.size + '">' +
                '<button data-act="cart-qty" data-pid="' + l.pid + '" data-size="' + l.size + '" data-d="-1">−</button></div>' +
              '</div>' +
            '</div>' +
            '<button class="x" data-act="cart-remove" data-pid="' + l.pid + '" data-size="' + l.size + '" aria-label="حذف">×</button>' +
          '</div>';
        }).join('') + '</div>' +
        '<div class="totals">' +
          '<div class="trow"><span>الإجمالي</span><b>' + fmt(sub) + ' ج.م</b></div>' +
          '<div class="trow"><span>الشحن</span><b>' + (ship ? fmt(ship) + ' ج.م' : (Number(S.settings.shipping) ? 'مجاني' : 'يُحدَّد حسب المنطقة')) + '</b></div>' +
          '<div class="trow grand"><span>المطلوب</span><b>' + fmt(total) + ' ج.م</b></div>' +
        '</div>' +
        '<a class="btn gold big block" href="#/checkout">إتمام الطلب</a>' +
        '<a class="btn ghost block" href="#/c/all">كمّل تسوق</a>' +
      '</main>' + bottomNav('cart');
  });

  /* ---------- إتمام الطلب ---------- */
  M.route(/^\/checkout$/, function () {
    var lines = M.cartLines();
    if (!lines.length) { M.go('#/cart'); return ''; }
    var sub = M.cartSubtotal();
    var ship = M.shippingFor(sub);
    return topbar({ title: 'إتمام الطلب', back: '#/cart' }) +
      '<main class="wrap">' +
        '<form id="orderForm" class="form" data-act="orderForm">' +
          '<div class="field"><label for="cname">الاسم <i>*</i></label><input id="cname" name="name" required placeholder="اسمك بالكامل" autocomplete="name"></div>' +
          '<div class="field"><label for="cphone">رقم الموبايل <i>*</i></label><input id="cphone" name="phone" required inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel"></div>' +
          '<div class="field"><label for="caddr">العنوان <i>*</i></label><textarea id="caddr" name="address" required rows="2" placeholder="المحافظة، المدينة، الشارع، رقم العمارة/الدور"></textarea></div>' +
          '<div class="field"><label for="cnotes">ملاحظات (اختياري)</label><textarea id="cnotes" name="notes" rows="2" placeholder="وقت مناسب للتوصيل، علامة مميزة…"></textarea></div>' +
          '<div class="paybox"><b>الدفع: كاش عند الاستلام</b><span>هتدفع للمندوب لما الطلب يوصلك.</span></div>' +
          '<div class="totals">' +
            '<div class="trow"><span>الإجمالي</span><b>' + fmt(sub) + ' ج.م</b></div>' +
            '<div class="trow"><span>الشحن</span><b>' + (ship ? fmt(ship) + ' ج.م' : (Number(S.settings.shipping) ? 'مجاني' : 'يُحدَّد حسب المنطقة')) + '</b></div>' +
            '<div class="trow grand"><span>المطلوب</span><b>' + fmt(sub + ship) + ' ج.م</b></div>' +
          '</div>' +
          '<button class="btn gold big block" type="submit">أكّد الطلب وابعته على واتساب</button>' +
          '<p class="muted small center">الطلب بيوصلنا على واتساب على طول، وبنتواصل معاك لتأكيد العنوان.</p>' +
        '</form>' +
      '</main>' + bottomNav('cart');
  });

  /* ---------- تم ---------- */
  M.route(/^\/done\/([\w-]+)$/, function (code) {
    var o = S.orders.filter(function (x) { return x.code === code; })[0];
    return topbar({ title: 'تم الطلب', back: '#/' }) +
      '<main class="wrap">' +
        '<div class="done">' +
          '<div class="done-ico">✓</div>' +
          '<h2>تم استلام طلبك</h2>' +
          '<p class="muted">رقم الطلب <b>' + esc(code) + '</b></p>' +
          (o ? '<p>الإجمالي: <b>' + fmt(o.total) + ' ج.م</b> — كاش عند الاستلام</p>' : '') +
          '<p class="muted small">لو واتساب مفتحش، اضغط الزرار تحت عشان تبعت الطلب.</p>' +
          (o ? '<a class="btn gold big block" target="_blank" rel="noopener" href="' + M.waLink(M.orderMessage(o)) + '">ابعت الطلب على واتساب</a>' : '') +
          '<a class="btn ghost block" href="#/myorders">طلباتي</a>' +
          '<a class="btn ghost block" href="#/c/all">كمّل تسوق</a>' +
        '</div>' +
      '</main>' + bottomNav('me');
  });

  /* ---------- طلباتي (على الجهاز) ---------- */
  var ST = { new: 'جديد', confirmed: 'تم التأكيد', shipped: 'تم الشحن', done: 'تم التسليم', canceled: 'ملغي' };
  M.route(/^\/myorders$/, function () {
    var list = S.orders.slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, 20);
    return topbar({ title: 'طلباتي', back: '#/' }) +
      '<main class="wrap">' +
        (list.length ? list.map(function (o) {
          return '<div class="ocard">' +
            '<div class="orow"><b>' + esc(o.code) + '</b><span class="pill ' + o.status + '">' + (ST[o.status] || o.status) + '</span></div>' +
            '<p class="muted small">' + M.dt(o.ts) + ' • ' + o.items.length + ' صنف • ' + fmt(o.total) + ' ج.م</p>' +
            '<a class="link" target="_blank" rel="noopener" href="' + M.waLink(M.orderMessage(o)) + '">إعادة إرسال على واتساب</a>' +
          '</div>';
        }).join('') : '<div class="empty"><div class="empty-ico">🧾</div><p>مفيش طلبات على الجهاز ده.</p><a class="btn gold" href="#/c/all">اختار عطر</a></div>') +
        '<div class="admin-link"><a href="#/admin">لوحة تحكم المتجر</a></div>' +
      '</main>' + bottomNav('me');
  });

  window.vNotFound = function () {
    return topbar({ title: 'مش موجود' }) + '<main class="wrap"><div class="empty"><p>الصفحة مش موجودة.</p><a class="btn" href="#/">الرئيسية</a></div></main>' + bottomNav('home');
  };

  window.MZ_SHOP = { topbar: topbar, bottomNav: bottomNav, catChips: catChips, card: card, grid: grid, ST: ST };
})();
