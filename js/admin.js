/* مزاج — لوحة تحكم المالك */
(function () {
  'use strict';
  var M = window.MZ, SH = window.MZ_SHOP;
  var esc = M.esc, fmt = M.fmt, S = M.S;

  function head(title, back) {
    return '<header class="topbar adm">' +
      '<div class="tb-row">' +
        '<a class="ibtn" href="' + (back || '#/admin') + '" aria-label="رجوع"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg></a>' +
        '<h1 class="tb-title">' + esc(title) + '</h1>' +
        '<a class="ibtn" href="#/" aria-label="المتجر"><svg viewBox="0 0 24 24"><path d="M4 11.2 12 4l8 7.2V20a1 1 0 0 1-1 1h-4.6v-6h-4.8v6H5a1 1 0 0 1-1-1z"/></svg></a>' +
      '</div>' +
    '</header>';
  }
  function subnav(active) {
    var items = [
      ['#/admin', 'dash', 'الرئيسية'],
      ['#/admin/products', 'prod', 'المنتجات'],
      ['#/admin/cats', 'cats', 'الأقسام'],
      ['#/admin/orders', 'orders', 'الطلبات'],
      ['#/admin/settings', 'set', 'الإعدادات'],
      ['#/admin/backup', 'backup', 'النسخ']
    ];
    return '<div class="subnav">' + items.map(function (i) {
      return '<a class="' + (active === i[1] ? 'on' : '') + '" href="' + i[0] + '">' + i[2] + '</a>';
    }).join('') + '</div>';
  }
  function gate(title) {
    return head(title) + '<main class="wrap"><div class="gate">' +
      '<div class="gate-ico">🔒</div>' +
      '<h2>لوحة التحكم</h2>' +
      '<p class="muted small">ادخل الرقم السري. (الافتراضي 1234 وتقدر تغيّره من الإعدادات)</p>' +
      '<form data-act="pin-form" class="form">' +
        '<input id="pin" type="password" inputmode="numeric" placeholder="الرقم السري" autocomplete="off">' +
        '<button class="btn gold big block" type="submit">دخول</button>' +
      '</form></div></main>';
  }

  /* ---------- الرئيسية ---------- */
  M.route(/^\/admin$/, function () {
    if (!S.admin) return gate('لوحة التحكم');
    var orders = S.orders;
    var newCount = orders.filter(function (o) { return o.status === 'new'; }).length;
    var revenue = orders.filter(function (o) { return o.status === 'done'; }).reduce(function (n, o) { return n + o.total; }, 0);
    var pending = orders.filter(function (o) { return o.status !== 'done' && o.status !== 'canceled'; }).reduce(function (n, o) { return n + o.total; }, 0);
    var dirty = M.isDirty();
    return head('لوحة التحكم', '#/') + subnav('dash') +
      '<main class="wrap">' +
        '<div class="pubcard' + (dirty ? ' dirty' : '') + '">' +
          '<div class="pubtxt"><b>' + (dirty ? 'فيه تعديلات مش منشورة' : 'المتجر محدّث للعملاء ✓') + '</b>' +
          '<span>' + (dirty ? 'التعديلات دي على جهازك بس. اضغط نشر عشان العملاء يشوفوها.' : 'أي تعديل تعمله هنا لازم تنشره.') + '</span></div>' +
          '<button class="btn gold sm" data-act="publish">نشر</button>' +
        '</div>' +
        '<div class="stats">' +
          '<div class="stat"><span>طلبات جديدة</span><b>' + newCount + '</b></div>' +
          '<div class="stat"><span>كل الطلبات</span><b>' + orders.length + '</b></div>' +
          '<div class="stat"><span>منتجات ظاهرة</span><b>' + M.activeProducts().length + '</b></div>' +
          '<div class="stat"><span>مبيعات مكتملة</span><b>' + fmt(revenue) + '</b></div>' +
        '</div>' +
        '<div class="quick">' +
          '<a class="qa" href="#/admin/product/new"><b>+ منتج جديد</b><span>ضيف عطر بأسعاره وصورته</span></a>' +
          '<a class="qa" href="#/admin/orders"><b>الطلبات</b><span>راجع وحدّث حالة الطلبات</span></a>' +
          '<a class="qa" href="#/admin/orders"><b>لصق طلب من واتساب</b><span>سجّل طلب جالك على واتساب</span></a>' +
          '<a class="qa" href="#/admin/settings"><b>الإعدادات</b><span>رقم الواتساب والشحن</span></a>' +
          '<a class="qa" href="#/admin/backup"><b>نسخة احتياطية</b><span>JSON و Excel</span></a>' +
        '</div>' +
        '<div class="muted small note">الطلبات اللي بتتعمل من المتجر بتتسجل على الجهاز ده، وبتوصلك على واتساب. أي طلب جالك على واتساب من جهاز تاني تقدر تلصقه هنا في «الطلبات» ويتسجل.' +
        ' <a href="#" data-act="logout">خروج</a></div>' +
      '</main>';
  });

  /* ---------- المنتجات ---------- */
  M.route(/^\/admin\/products$/, function () {
    if (!S.admin) return gate('المنتجات');
    var q = '';
    return head('المنتجات') + subnav('prod') +
      '<main class="wrap">' +
        '<div class="rowline"><a class="btn gold" href="#/admin/product/new">+ منتج جديد</a>' +
        '<span class="muted small">' + S.products.length + ' منتج</span></div>' +
        '<div class="alist">' + S.products.map(function (p) {
          return '<div class="arow">' +
            '<a class="athumb" href="#/admin/product/' + p.id + '">' + M.imgTag(p) + '</a>' +
            '<div class="amain">' +
              '<b>' + esc(p.name) + '</b>' +
              '<span class="muted small">' + esc(M.catName(p.cat)) + ' • ' + fmt(M.priceOf(p, 10)) + ' / ' + fmt(M.priceOf(p, 30)) + ' / ' + fmt(M.priceOf(p, 50)) + ' / ' + fmt(M.priceOf(p, 100)) + '</span>' +
            '</div>' +
            '<div class="aacts">' +
              '<button class="sw' + (p.active !== false ? ' on' : '') + '" data-act="toggle-prod" data-id="' + p.id + '" title="ظاهر/مخفي"></button>' +
              '<a class="mini" href="#/admin/product/' + p.id + '">تعديل</a>' +
              '<button class="mini danger" data-act="del-prod" data-id="' + p.id + '" data-confirm="حذف ' + esc(p.name) + '؟">حذف</button>' +
            '</div>' +
          '</div>';
        }).join('') + '</div>' +
      '</main>';
  });

  /* ---------- تعديل / إضافة منتج ---------- */
  M.route(/^\/admin\/product\/(new|[\w-]+)$/, function (id) {
    if (!S.admin) return gate('منتج');
    var isNew = id === 'new';
    var p = isNew ? { id: M.uid('p'), name: '', cat: (S.categories[0] || {}).id, desc: '', notes: '', prices: {}, art: { shape: 1, color: '#8a5a2b' }, active: true } :
      S.products.filter(function (x) { return x.id === id; })[0];
    if (!p) { M.go('#/admin/products'); return ''; }
    var sz = M.sizes();
    return head(isNew ? 'منتج جديد' : 'تعديل منتج', '#/admin/products') +
      '<main class="wrap">' +
        '<form class="form" data-act="prod-form" data-id="' + (isNew ? 'new' : p.id) + '">' +
          '<div class="field"><label>اسم العطر *</label><input name="name" required value="' + esc(p.name) + '" placeholder="مثال: عود كمبودي ملكي"></div>' +
          '<div class="field"><label>القسم</label><select name="cat">' + S.categories.map(function (c) {
            return '<option value="' + c.id + '"' + (p.cat === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
          }).join('') + '</select></div>' +
          '<div class="field"><label>الوصف</label><textarea name="desc" rows="3" placeholder="وصف قصير للعطر">' + esc(p.desc) + '</textarea></div>' +
          '<div class="field"><label>النوتات (اختياري)</label><input name="notes" value="' + esc(p.notes) + '" placeholder="مقدمة: … • قلب: … • قاعدة: …"></div>' +
          '<div class="field"><label>الأسعار (ج.م) لكل حجم</label><div class="prices">' + sz.map(function (s) {
            return '<label class="pcell"><span>' + s + ' مل</span><input type="number" name="price_' + s + '" inputmode="decimal" value="' + (M.priceOf(p, s) || '') + '"></label>';
          }).join('') + '</div></div>' +
          '<div class="field"><label>الصورة</label>' +
            '<div class="imgpick">' +
              '<div class="imgpick-prev" id="artPrev">' + M.imgTag(p) + '</div>' +
              '<div class="imgpick-ctl">' +
                '<label class="btn ghost sm">ارفع صورة من الموبايل<input type="file" accept="image/*" data-act="pick-img" hidden></label>' +
                '<input name="imgurl" placeholder="أو الصق لينك صورة" value="' + esc(p.img && p.img.indexOf('data:') !== 0 ? p.img : '') + '">' +
                '<div class="artctl">' +
                  '<span class="muted small">أو صورة مرسومة:</span>' +
                  '<select name="shape">' + [1, 2, 3].map(function (n) {
                    return '<option value="' + n + '"' + ((p.art && p.art.shape) === n ? ' selected' : '') + '>شكل ' + n + '</option>';
                  }).join('') + '</select>' +
                  '<input type="color" name="color" value="' + ((p.art && p.art.color) || '#8a5a2b') + '">' +
                '</div>' +
                '<button type="button" class="mini" data-act="clear-img">امسح الصورة</button>' +
              '</div>' +
            '</div>' +
            '<input type="hidden" name="img" id="imgData" value="' + esc(p.img || '') + '">' +
          '</div>' +
          '<div class="field row"><label>ظاهر في المتجر</label><input type="checkbox" name="active" ' + (p.active !== false ? 'checked' : '') + '></div>' +
          '<div class="field row"><label>منتج مميز (يظهر فوق)</label><input type="checkbox" name="featured" ' + (p.featured ? 'checked' : '') + '></div>' +
          '<button class="btn gold big block" type="submit">حفظ المنتج</button>' +
          '<a class="btn ghost block" href="#/admin/products">إلغاء</a>' +
        '</form>' +
      '</main>';
  });

  /* ---------- الأقسام ---------- */
  M.route(/^\/admin\/cats$/, function () {
    if (!S.admin) return gate('الأقسام');
    return head('الأقسام') + subnav('cats') +
      '<main class="wrap">' +
        '<div class="alist">' + S.categories.map(function (c) {
          var n = S.products.filter(function (p) { return p.cat === c.id; }).length;
          return '<div class="arow">' +
            '<div class="amain">' +
              '<input class="inline-in" value="' + esc(c.name) + '" data-act="cat-name" data-id="' + c.id + '">' +
              '<span class="muted small">' + n + ' منتج</span>' +
            '</div>' +
            '<div class="aacts">' +
              '<button class="mini danger" data-act="del-cat" data-id="' + c.id + '" data-confirm="حذف القسم؟">حذف</button>' +
            '</div>' +
          '</div>';
        }).join('') + '</div>' +
        '<form class="form addcat" data-act="cat-add">' +
          '<div class="field"><label>قسم جديد</label><input name="name" placeholder="اسم القسم"></div>' +
          '<button class="btn gold" type="submit">إضافة قسم</button>' +
        '</form>' +
      '</main>';
  });

  /* ---------- الطلبات ---------- */
  M.route(/^\/admin\/orders$/, function () {
    if (!S.admin) return gate('الطلبات');
    var f = (new URLSearchParams(location.hash.split('?')[1] || '')).get('f') || 'all';
    var list = S.orders.slice().sort(function (a, b) { return b.ts - a.ts; });
    if (f !== 'all') list = list.filter(function (o) { return o.status === f; });
    var filters = [['all', 'الكل'], ['new', 'جديد'], ['confirmed', 'تم التأكيد'], ['shipped', 'تم الشحن'], ['done', 'تم التسليم'], ['canceled', 'ملغي']];
    return head('الطلبات') + subnav('orders') +
      '<main class="wrap">' +
        '<div class="chips small">' + filters.map(function (x) {
          return '<a class="chip' + (f === x[0] ? ' on' : '') + '" href="#/admin/orders?f=' + x[0] + '">' + x[1] + '</a>';
        }).join('') + '</div>' +
        '<div class="rowline">' +
          '<a class="btn gold" href="#/admin/order/new">+ طلب يدوي</a>' +
          '<button class="btn ghost" data-act="toggle-paste">لصق طلب من واتساب</button>' +
        '</div>' +
        '<div class="pastebox hide" id="pastebox">' +
          '<p class="muted small">افتح واتساب، اعمل نسخ لرسالة الطلب، والصقها هنا. تقدر تلصق أكتر من طلب مرة واحدة.</p>' +
          '<textarea id="pasteArea" rows="6" placeholder="الصق رسالة الطلب هنا…"></textarea>' +
          '<button class="btn gold block" data-act="paste-import">استورد الطلبات</button>' +
        '</div>' +
        (list.length ? list.map(function (o) {
          return '<a class="ocard" href="#/admin/order/' + o.id + '">' +
            '<div class="orow"><b>' + esc(o.code) + '</b><span class="pill ' + o.status + '">' + (SH.ST[o.status] || o.status) + '</span></div>' +
            '<p class="small"><b>' + esc(o.customer.name) + '</b> • ' + esc(o.customer.phone) + '</p>' +
            '<p class="muted small">' + M.dt(o.ts) + ' • ' + o.items.length + ' صنف • ' + fmt(o.total) + ' ج.م</p>' +
          '</a>';
        }).join('') : '<div class="empty"><p>مفيش طلبات في الفلتر ده.</p></div>') +
      '</main>';
  });

  /* ---------- طلب واحد / طلب يدوي ---------- */
  M.route(/^\/admin\/order\/(new|[\w-]+)$/, function (id) {
    if (!S.admin) return gate('طلب');
    var isNew = id === 'new';
    var o = isNew ? null : S.orders.filter(function (x) { return x.id === id; })[0];
    if (!isNew && !o) { M.go('#/admin/orders'); return ''; }
    if (isNew) {
      var opts = M.activeProducts().map(function (p) {
        return '<option value="' + p.id + '">' + esc(p.name) + '</option>';
      }).join('');
      return head('طلب يدوي', '#/admin/orders') +
        '<main class="wrap"><form class="form" data-act="manual-order">' +
          '<div class="field"><label>الاسم *</label><input name="name" required></div>' +
          '<div class="field"><label>الموبايل *</label><input name="phone" required inputmode="tel" placeholder="01xxxxxxxxx"></div>' +
          '<div class="field"><label>العنوان</label><textarea name="address" rows="2"></textarea></div>' +
          '<div class="field"><label>المنتج</label><select name="pid">' + opts + '</select></div>' +
          '<div class="field"><label>الحجم</label><select name="size">' + M.sizes().map(function (s) { return '<option value="' + s + '">' + s + ' مل</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label>الكمية</label><input name="qty" type="number" value="1" min="1"></div>' +
          '<div class="field"><label>الإجمالي المتفق عليه (اختياري)</label><input name="total" type="number" inputmode="decimal" placeholder="لو مختلف عن السعر"></div>' +
          '<button class="btn gold big block" type="submit">حفظ الطلب</button>' +
        '</form></main>';
    }
    return head('طلب ' + o.code, '#/admin/orders') +
      '<main class="wrap">' +
        '<div class="ocard open">' +
          '<div class="orow"><b>' + esc(o.code) + '</b><span class="pill ' + o.status + '">' + (SH.ST[o.status] || o.status) + '</span></div>' +
          '<p class="small">' + M.dtTime(o.ts) + '</p>' +
          '<hr>' +
          '<p><b>' + esc(o.customer.name) + '</b></p>' +
          '<p><a class="link" href="tel:' + esc(o.customer.phone) + '">' + esc(o.customer.phone) + '</a></p>' +
          '<p class="muted">' + esc(o.customer.address) + '</p>' +
          (o.customer.notes ? '<p class="muted small">ملاحظات: ' + esc(o.customer.notes) + '</p>' : '') +
          '<hr>' +
          o.items.map(function (it) {
            return '<div class="trow"><span>' + esc(it.name) + ' — ' + it.size + ' مل × ' + it.qty + '</span><b>' + fmt(it.line) + '</b></div>';
          }).join('') +
          '<div class="trow"><span>الشحن</span><b>' + (o.shipping ? fmt(o.shipping) : '—') + '</b></div>' +
          '<div class="trow grand"><span>الإجمالي</span><b>' + fmt(o.total) + ' ج.م</b></div>' +
        '</div>' +
        '<div class="field"><label>حالة الطلب</label><select data-act="order-status" data-id="' + o.id + '">' +
          Object.keys(SH.ST).map(function (k) { return '<option value="' + k + '"' + (o.status === k ? ' selected' : '') + '>' + SH.ST[k] + '</option>'; }).join('') +
        '</select></div>' +
        '<a class="btn gold block" target="_blank" rel="noopener" href="' + M.waLink(M.orderMessage(o)) + '">ابعته/كلّمه على واتساب</a>' +
        '<button class="btn ghost block danger" data-act="del-order" data-id="' + o.id + '" data-confirm="حذف الطلب؟">حذف الطلب</button>' +
      '</main>';
  });

  /* ---------- الإعدادات ---------- */
  M.route(/^\/admin\/settings$/, function () {
    if (!S.admin) return gate('الإعدادات');
    var st = S.settings;
    return head('الإعدادات') + subnav('set') +
      '<main class="wrap"><form class="form" data-act="settings-form">' +
        '<div class="field"><label>اسم المتجر</label><input name="storeName" value="' + esc(st.storeName) + '"></div>' +
        '<div class="field"><label>الجملة تحت الاسم</label><input name="tagline" value="' + esc(st.tagline) + '"></div>' +
        '<div class="field"><label>رقم واتساب الطلبات</label><input name="phone" inputmode="tel" value="' + esc(st.phone) + '" placeholder="201xxxxxxxxx"><span class="hint">بصيغة دولية بدون + أو أصفار: 20 ثم الرقم</span></div>' +
        '<div class="field"><label>سعر الشحن (ج.م) — 0 يعني يُحدَّد حسب المنطقة</label><input name="shipping" type="number" inputmode="decimal" value="' + (Number(st.shipping) || 0) + '"></div>' +
        '<div class="field"><label>شحن مجاني فوق (ج.م) — 0 لتعطيله</label><input name="freeShip" type="number" inputmode="decimal" value="' + (Number(st.freeShip) || 0) + '"></div>' +
        '<div class="field"><label>الشريط العلوي</label><input name="announce" value="' + esc(st.announce) + '"></div>' +
        '<div class="field"><label>الرقم السري للوحة التحكم</label><input name="pin" value="' + esc(st.pin) + '" inputmode="numeric"></div>' +
        '<div class="field"><label>توكن GitHub للنشر</label><input name="ghToken" value="' + esc(S.local.ghToken || '') + '" placeholder="ghp_..." autocomplete="off">' +
          '<span class="hint">بيتحفظ على الجهاز ده بس ومش بيتنشر. محتاجه مرة واحدة عشان تقدر تنشر تعديلات المنتجات للعملاء.</span></div>' +
        '<div class="field"><label>تسعير سريع لكل قسم</label>' +
          '<div class="bulk">' + S.categories.map(function (c) {
            return '<div class="bulkrow"><span>' + esc(c.name) + '</span>' +
              '<button type="button" class="mini" data-act="bulk-price" data-cat="' + c.id + '">طبّق أسعار ' + (c.id === 'blends' ? 'الغربي' : 'العود/المسك') + '</button></div>';
          }).join('') + '</div>' +
          '<span class="hint">الغربي: 80 / 250 / 350 / 450 — العود والمسك والورد: 100 / 350 / 450 / 550</span>' +
        '</div>' +
        '<button class="btn gold big block" type="submit">حفظ الإعدادات</button>' +
      '</form>' +
      '<div class="pubcard' + (M.isDirty() ? ' dirty' : '') + '"><div class="pubtxt"><b>' + (M.isDirty() ? 'فيه تعديلات مش منشورة' : 'المتجر محدّث للعملاء ✓') + '</b>' +
        '<span>بعد الحفظ اضغط نشر عشان التعديلات توصل للعملاء.</span></div>' +
        '<button class="btn gold sm" data-act="publish">نشر</button></div>' +
      '</main>';
  });

  /* ---------- النسخ الاحتياطي ---------- */
  M.route(/^\/admin\/backup$/, function () {
    if (!S.admin) return gate('النسخ الاحتياطي');
    return head('نسخة احتياطية') + subnav('backup') +
      '<main class="wrap">' +
        '<div class="cards2">' +
          '<div class="bcard"><h3>نسخة كاملة (JSON)</h3><p class="muted small">كل حاجة: المنتجات، الأقسام، الإعدادات، الطلبات.</p>' +
            '<button class="btn gold block" data-act="exp-json">تصدير نسخة</button>' +
            '<label class="btn ghost block">استرجاع نسخة<input type="file" accept=".json,application/json" data-act="imp-json" hidden></label></div>' +
          '<div class="bcard"><h3>المنتجات (Excel)</h3><p class="muted small">ملف CSV بيفتح في Excel — تصدير، تعديل، واستيراد.</p>' +
            '<button class="btn gold block" data-act="exp-prod">تصدير المنتجات</button>' +
            '<button class="btn ghost block" data-act="exp-tpl">تنزيل قالب فاضي</button>' +
            '<label class="btn ghost block">استيراد منتجات<input type="file" accept=".csv,text/csv" data-act="imp-prod" hidden></label></div>' +
          '<div class="bcard"><h3>الطلبات (Excel)</h3><p class="muted small">كل الطلبات في ملف واحد.</p>' +
            '<button class="btn gold block" data-act="exp-orders">تصدير الطلبات</button></div>' +
          '<div class="bcard"><h3>إعادة ضبط</h3><p class="muted small">يرجّع المنتجات والأسعار المبدئية. الطلبات مش بتتمسح.</p>' +
            '<button class="btn ghost block danger" data-act="reset-seed" data-confirm="إرجاع المنتجات المبدئية؟">إرجاع البيانات المبدئية</button></div>' +
        '</div>' +
        '<div class="pubcard' + (M.isDirty() ? ' dirty' : '') + '"><div class="pubtxt"><b>' + (M.isDirty() ? 'فيه تعديلات مش منشورة' : 'المتجر محدّث للعملاء ✓') + '</b>' +
          '<span>النشر بيحدّث المنتجات والأسعار وبيانات المتجر اللي العملاء بيشوفوها.</span></div>' +
          '<button class="btn gold sm" data-act="publish">نشر</button></div>' +
        '<p class="muted small center">البيانات محفوظة على الجهاز ده. اعمل نسخة احتياطية بعد أي تعديل مهم.</p>' +
      '</main>';
  });
})();
