/* Lumicha Cafe - Legacy Cross-Browser JS (IE 5.0-11, Old Safari, Modern) */

var STORAGE_KEY = "lumicha_hours_overrides";
var STORE_CACHE_KEY = "lumicha_store_data";
var HOLIDAY_CACHE_PREFIX = "lumicha_hol_cache_";
var CACHE_TTL_MS = 24 * 60 * 60 * 1000;
var PHONE_NUMBER = "09282793633";

var DEFAULT_STORE = {
  hours: [
    { day: 1, name: "Monday",    open: "12:30 PM", close: "8:30 PM", closed: false, note: "" },
    { day: 2, name: "Tuesday",   open: "12:30 PM", close: "8:30 PM", closed: false, note: "" },
    { day: 3, name: "Wednesday", open: "12:30 PM", close: "8:30 PM", closed: false, note: "" },
    { day: 4, name: "Thursday",  open: "12:30 PM", close: "8:30 PM", closed: false, note: "" },
    { day: 5, name: "Friday",    open: "2:00 PM",  close: "8:30 PM", closed: false, note: "" },
    { day: 6, name: "Saturday",  open: "12:30 PM", close: "8:30 PM", closed: false, note: "" },
    { day: 0, name: "Sunday",    open: "12:30 PM", close: "8:30 PM", closed: false, note: "" }
  ],
  dateOverrides: [
    { date: "2026-12-30", open: "12:30 PM", close: "8:30 PM", closed: false, note: "Rizal Day - Hours might differ" },
    { date: "2026-12-31", open: "12:30 PM", close: "8:30 PM", closed: false, note: "New Year's Eve - Hours might differ" },
    { date: "2027-01-01", open: "2:00 PM",  close: "8:30 PM", closed: false, note: "New Year's Day - Hours might differ" }
  ],
  menu: [
    { id: "m1", cat: "matcha",  name: "Signature Matcha Latte", desc: "Hand-whisked ceremonial matcha poured over chilled creamy milk.", price: 140, sizes: "12oz / 16oz (+P25)", addons: "Oat milk +P30, Extra shot +P40", soldOut: false },
    { id: "m2", cat: "matcha",  name: "Iced Usucha",            desc: "Clean, bright, and refreshing pure whisked matcha over ice.",    price: 120, sizes: "12oz / 16oz (+P20)", addons: "Sweetener free, Extra shot +P40", soldOut: false },
    { id: "m3", cat: "matcha",  name: "Matcha Cream Cloud",     desc: "Silky sweet cream crown floating on rich green tea.",            price: 155, sizes: "12oz / 16oz (+P25)", addons: "Oat milk +P30, Sea salt cream +P25", soldOut: false },
    { id: "h1", cat: "hojicha", name: "Roasted Hojicha Latte",  desc: "Toasty, nutty Japanese roasted green tea with velvety milk.",    price: 140, sizes: "12oz / 16oz (+P25)", addons: "Oat milk +P30, Brown sugar +P15", soldOut: false },
    { id: "h2", cat: "hojicha", name: "Iced Hojicha",           desc: "Low-caffeine, smooth roasted aroma served crisp over ice.",      price: 115, sizes: "12oz / 16oz (+P20)", addons: "Honey +P15", soldOut: false },
    { id: "h3", cat: "hojicha", name: "Hojicha Sea Salt Cream", "desc": "Caramel-like roasted tea topped with light savory cream.",       price: 155, sizes: "12oz / 16oz (+P25)", addons: "Oat milk +P30, Extra cream +P25", soldOut: false }
  ]
};

var currentStore = DEFAULT_STORE;
var currentMenuCat = "all";
var weekHolidayMap = {};
var weekHijriMap = {};

function hasClass(el, cls) {
  if (!el || !el.className) return false;
  return (" " + el.className + " ").indexOf(" " + cls + " ") > -1;
}
function addClass(el, cls) {
  if (!el || hasClass(el, cls)) return;
  el.className = (el.className ? el.className + " " : "") + cls;
}
function removeClass(el, cls) {
  if (!el || !el.className) return;
  el.className = (" " + el.className + " ").replace(" " + cls + " ", " ").replace(/^\s+|\s+$/g, "");
}

function safeParseJSON(str) {
  if (!str) return null;
  if (window.JSON && window.JSON.parse) {
    try { return window.JSON.parse(str); } catch (e) { return null; }
  }
  try { return eval("(" + str + ")"); } catch (e2) { return null; }
}
function safeStringifyJSON(obj) {
  if (window.JSON && window.JSON.stringify) return window.JSON.stringify(obj);
  var out = [], k;
  if (obj instanceof Array) {
    for (k = 0; k < obj.length; k++) out.push(safeStringifyJSON(obj[k]));
    return "[" + out.join(",") + "]";
  }
  if (typeof obj === "object" && obj !== null) {
    for (k in obj) {
      if (obj.hasOwnProperty(k)) out.push('"' + k + '":' + safeStringifyJSON(obj[k]));
    }
    return "{" + out.join(",") + "}";
  }
  if (typeof obj === "string") return '"' + obj.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
  return String(obj);
}

function storageSet(key, val) {
  try { if (window.localStorage) { window.localStorage.setItem(key, val); return; } } catch (e) {}
  var d = new Date();
  d.setTime(d.getTime() + (365 * 24 * 60 * 60 * 1000));
  document.cookie = key + "=" + encodeURIComponent(val) + "; expires=" + d.toUTCString() + "; path=/";
}
function storageGet(key) {
  try { if (window.localStorage) { var v = window.localStorage.getItem(key); if (v !== null) return v; } } catch (e) {}
  var nameEQ = key + "=", ca = document.cookie.split(";"), i, c;
  for (i = 0; i < ca.length; i++) {
    c = ca[i];
    while (c.charAt(0) === " ") c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) return decodeURIComponent(c.substring(nameEQ.length, c.length));
  }
  return null;
}

function createXHR() {
  if (window.XMLHttpRequest) return new XMLHttpRequest();
  if (window.ActiveXObject) {
    try { return new ActiveXObject("Msxml2.XMLHTTP"); } catch (e) {}
    try { return new ActiveXObject("Microsoft.XMLHTTP"); } catch (e2) {}
  }
  return null;
}
function httpRequest(method, url, payload, callback) {
  var xhr = createXHR();
  if (!xhr) { callback(null, 0); return; }
  xhr.onreadystatechange = function () {
    if (xhr.readyState === 4) {
      var data = (xhr.status >= 200 && xhr.status < 300) ? safeParseJSON(xhr.responseText) : null;
      callback(data, xhr.status);
    }
  };
  try {
    xhr.open(method, url, true);
    if (method === "POST") xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(payload ? safeStringifyJSON(payload) : null);
  } catch (e) { callback(null, 0); }
}

function pad2(n) { return n < 10 ? "0" + n : String(n); }
function formatYMD(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
function formatDMY(d) { return pad2(d.getDate()) + "-" + pad2(d.getMonth() + 1) + "-" + d.getFullYear(); }
function formatShortDate(d) {
  var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return months[d.getMonth()] + " " + d.getDate();
}
function getCurrentWeekDates() {
  var now = new Date();
  var day = now.getDay();
  var diff = (day === 0 ? -6 : 1 - day);
  var mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
  var arr = [], i;
  for (i = 0; i < 7; i++) arr.push(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i));
  return arr;
}

function parseMinutes(str) {
  if (!str) return -1;
  var m = str.replace(/^\s+|\s+$/g, "").match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (!m) return -1;
  var hr = parseInt(m[1], 10);
  var min = m[2] ? parseInt(m[2], 10) : 0;
  var ampm = m[3].toUpperCase();
  if (ampm === "PM" && hr < 12) hr += 12;
  if (ampm === "AM" && hr === 12) hr = 0;
  return hr * 60 + min;
}

function getEffectiveHoursForDate(dObj) {
  var ymd = formatYMD(dObj);
  var overrides = currentStore.dateOverrides || [];
  var i;
  for (i = 0; i < overrides.length; i++) {
    if (overrides[i].date === ymd) {
      return {
        open: overrides[i].open,
        close: overrides[i].close,
        closed: !!overrides[i].closed,
        note: overrides[i].note || "",
        isOverride: true
      };
    }
  }
  var dayNum = dObj.getDay();
  var hours = currentStore.hours || DEFAULT_STORE.hours;
  for (i = 0; i < hours.length; i++) {
    if (hours[i].day === dayNum) {
      return {
        open: hours[i].open,
        close: hours[i].close,
        closed: !!hours[i].closed,
        note: hours[i].note || "",
        isOverride: false
      };
    }
  }
  return { open: "12:30 PM", close: "8:30 PM", closed: false, note: "", isOverride: false };
}

function renderOpenStatusBadge() {
  var el = document.getElementById("liveOpenStatus");
  if (!el) return;
  var now = new Date();
  var eff = getEffectiveHoursForDate(now);
  if (eff.closed) {
    el.className = "status-pill status-closed-now";
    el.innerHTML = "Closed Today" + (eff.note ? " &bull; " + eff.note : "");
    return;
  }
  var nowMin = now.getHours() * 60 + now.getMinutes();
  var openMin = parseMinutes(eff.open);
  var closeMin = parseMinutes(eff.close);
  if (openMin > -1 && closeMin > -1 && nowMin >= openMin && nowMin < closeMin) {
    el.className = "status-pill status-open";
    el.innerHTML = "Open Now &bull; Until " + eff.close;
  } else {
    el.className = "status-pill status-closed-now";
    el.innerHTML = "Closed Now &bull; Opens " + eff.open;
  }
}

function renderHoursTable() {
  var table = document.getElementById("hoursTable");
  if (!table) return;
  var weekDates = getCurrentWeekDates();
  var todayYMD = formatYMD(new Date());
  var dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var html = "", i, dObj, ymd, eff, isToday, rowClass, pubHol, hijri, badges, timeCell;

  for (i = 0; i < weekDates.length; i++) {
    dObj = weekDates[i];
    ymd = formatYMD(dObj);
    eff = getEffectiveHoursForDate(dObj);
    isToday = (ymd === todayYMD);

    rowClass = "";
    if (isToday) rowClass += "today";
    if (i === weekDates.length - 1) rowClass += (rowClass ? " " : "") + "last";

    pubHol = weekHolidayMap[ymd] || "";
    hijri = weekHijriMap[ymd] || null;

    badges = "";
    if (isToday) badges += '<span class="badge badge-today">Today</span>';
    if (pubHol) badges += '<span class="badge">' + pubHol + "</span>";
    if (hijri && hijri.holidays && hijri.holidays.length > 0) {
      badges += '<span class="badge badge-islamic">' + hijri.holidays.join(", ") + "</span>";
    }
    if (eff.isOverride) badges += '<span class="badge">Special Hours</span>';
    if (eff.closed) badges += '<span class="badge badge-closed">Closed</span>';

    timeCell = eff.closed ? "Closed" : (eff.open + " - " + eff.close);
    if (eff.note) timeCell += '<span class="note-small">' + eff.note + "</span>";
    else if (pubHol || (hijri && hijri.holidays && hijri.holidays.length > 0)) {
      timeCell += '<span class="note-small">Holiday - hours might differ</span>';
    }

    html += "<tr" + (rowClass ? ' class="' + rowClass + '"' : "") + ">";
    html += "<td><strong>" + dayNames[dObj.getDay()] + '</strong> <span style="color:#666B60;font-size:12px;">(' + formatShortDate(dObj) + ")</span>" + badges;
    if (hijri && hijri.label) html += '<span class="hijri-line">Islamic: ' + hijri.label + "</span>";
    html += '</td><td class="hours-time">' + timeCell + "</td></tr>";
  }
  table.innerHTML = html;
}

function renderMenuGrid() {
  var grid = document.getElementById("menuGrid");
  if (!grid) return;
  var items = currentStore.menu || DEFAULT_STORE.menu;
  var html = "", i, it, smsBody;
  for (i = 0; i < items.length; i++) {
    it = items[i];
    if (currentMenuCat !== "all" && it.cat !== currentMenuCat) continue;
    smsBody = encodeURIComponent("Hi Lumicha! I'd like to order: " + it.name);
    html += '<div class="grid-col-3 menu-col" data-cat="' + it.cat + '">';
    html += '<div class="card menu-item' + (it.soldOut ? " menu-soldout" : "") + '">';
    html += '<div class="clearfix"><span class="menu-price">P' + it.price + "</span>";
    html += "<h3>" + it.name + (it.soldOut ? '<span class="soldout-tag">Sold Out</span>' : "") + "</h3></div>";
    html += "<p>" + it.desc + "</p>";
    if (it.sizes) html += '<span class="menu-meta"><strong>Sizes:</strong> ' + it.sizes + "</span>";
    if (it.addons) html += '<span class="menu-meta"><strong>Add-ons:</strong> ' + it.addons + "</span>";
    if (!it.soldOut) {
      html += '<a class="quick-order-btn" href="sms:' + PHONE_NUMBER + '?body=' + smsBody + '">Order via SMS</a>';
    }
    html += "</div></div>";
  }
  grid.innerHTML = html || '<p style="text-align:center;color:#666B60;">No drinks available in this category.</p>';
}

function filterMenu(cat, btn) {
  currentMenuCat = cat;
  var tabsWrap = document.getElementById("menuTabs");
  if (tabsWrap) {
    var tabs = tabsWrap.getElementsByTagName("button"), t;
    for (t = 0; t < tabs.length; t++) removeClass(tabs[t], "active");
  }
  if (btn) addClass(btn, "active");
  renderMenuGrid();
}

function cachedGetJSON(cacheKey, url, callback) {
  var raw = storageGet(HOLIDAY_CACHE_PREFIX + cacheKey);
  var cached = safeParseJSON(raw);
  var now = new Date().getTime();
  if (cached && cached.ts && (now - cached.ts) < CACHE_TTL_MS && cached.data) {
    callback(cached.data);
    return;
  }
  httpRequest("GET", url, null, function (data) {
    if (data) {
      storageSet(HOLIDAY_CACHE_PREFIX + cacheKey, safeStringifyJSON({ ts: now, data: data }));
      callback(data);
    } else if (cached && cached.data) {
      callback(cached.data);
    } else {
      callback(null);
    }
  });
}

function fetchWeeklyHolidays() {
  if (!document.getElementById("hoursTable")) return;
  var statusEl = document.getElementById("apiStatus");
  var weekDates = getCurrentWeekDates(), yearsChecked = {}, i, yr;
  if (statusEl) statusEl.innerHTML = "Loading public &amp; Islamic holidays (cached 24h)...";

  for (i = 0; i < weekDates.length; i++) {
    yr = weekDates[i].getFullYear();
    if (!yearsChecked[yr]) {
      yearsChecked[yr] = true;
      cachedGetJSON("ph_" + yr, "https://date.nager.at/api/v3/PublicHolidays/" + yr + "/PH", function (data) {
        if (data && data.length) {
          var j;
          for (j = 0; j < data.length; j++) {
            if (data[j].date) weekHolidayMap[data[j].date] = data[j].localName || data[j].name || "Holiday";
          }
          renderHoursTable();
        }
      });
    }
  }

  var done = 0;
  for (i = 0; i < weekDates.length; i++) {
    (function (dObj) {
      var ymd = formatYMD(dObj), dmy = formatDMY(dObj);
      cachedGetJSON("hijri_" + ymd, "https://api.aladhan.com/v1/gToH/" + dmy, function (res) {
        done++;
        if (res && res.data && res.data.hijri) {
          var h = res.data.hijri;
          weekHijriMap[ymd] = { label: h.day + " " + ((h.month && h.month.en) || "") + " " + h.year + " AH", holidays: h.holidays || [] };
          renderHoursTable();
        }
        if (done >= 7 && statusEl) statusEl.innerHTML = "Showing PH public holidays &amp; Islamic (Hijri) calendar (24h cached).";
      });
    })(weekDates[i]);
  }
}

function loadStoreData() {
  var cached = safeParseJSON(storageGet(STORE_CACHE_KEY));
  if (cached && cached.hours && cached.menu) {
    currentStore = cached;
  } else {
    var legacyHours = safeParseJSON(storageGet(STORAGE_KEY));
    if (legacyHours && legacyHours.length === 7) currentStore.hours = legacyHours;
  }
  renderOpenStatusBadge();
  renderHoursTable();
  renderMenuGrid();

  httpRequest("GET", "api/data.php", null, function (data) {
    if (data && data.hours && data.menu) {
      currentStore = data;
      storageSet(STORE_CACHE_KEY, safeStringifyJSON(data));
      renderOpenStatusBadge();
      renderHoursTable();
      renderMenuGrid();
    }
  });
}

function copyNumber() {
  var btn = document.getElementById("copyBtn"), copied = false;
  if (window.clipboardData && window.clipboardData.setData) {
    try { window.clipboardData.setData("Text", PHONE_NUMBER); copied = true; } catch (e) {}
  }
  if (!copied && document.execCommand) {
    try {
      var temp = document.createElement("textarea");
      temp.value = PHONE_NUMBER; temp.style.position = "fixed"; temp.style.left = "-9999px";
      document.body.appendChild(temp); temp.select();
      if (temp.setSelectionRange) temp.setSelectionRange(0, 9999);
      copied = document.execCommand("copy");
      document.body.removeChild(temp);
    } catch (e2) {}
  }
  if (!copied) { window.prompt("Copy phone number:", PHONE_NUMBER); return; }
  if (btn) {
    var oldText = btn.innerHTML; btn.innerHTML = "Copied!";
    window.setTimeout(function () { btn.innerHTML = oldText; }, 1800);
  }
}

function submitCollab(e) {
  if (e && e.preventDefault) e.preventDefault();
  else if (window.event) window.event.returnValue = false;

  var form = document.getElementById("collabForm");
  var status = document.getElementById("collabStatus");
  if (!form) return false;

  var payload = {
    name: form.name.value,
    contact: form.contact.value,
    message: form.message.value
  };

  if (status) { status.style.display = "block"; status.innerHTML = "Sending inquiry..."; }

  httpRequest("POST", "api/collab.php", payload, function (res, code) {
    if (res && res.ok) {
      if (status) status.innerHTML = "Inquiry sent! We'll reach out soon.";
      form.reset();
    } else if (code === 0 || code === 404 || code === 405) {
      var sms = "sms:" + PHONE_NUMBER + "?body=" + encodeURIComponent("Collab from " + payload.name + " (" + payload.contact + "): " + payload.message);
      if (status) status.innerHTML = 'No mail server detected. <a href="' + sms + '">Tap here to send via SMS</a> or call ' + PHONE_NUMBER + ".";
    } else {
      if (status) status.innerHTML = (res && res.error) ? res.error : "Could not send inquiry. Please call " + PHONE_NUMBER + ".";
    }
  });
  return false;
}

function addLoadEvent(fn) {
  if (window.addEventListener) window.addEventListener("load", fn, false);
  else if (window.attachEvent) window.attachEvent("onload", fn);
  else {
    var prev = window.onload;
    window.onload = function () { if (typeof prev === "function") prev(); fn(); };
  }
}

addLoadEvent(function () {
  loadStoreData();
  fetchWeeklyHolidays();
});

/* ---------- Cart & Ordering System ---------- */
var CART_KEY = "lumicha_cart";
var ORDERS_LOCAL_KEY = "lumicha_local_orders";

function getCart() {
  var parsed = safeParseJSON(storageGet(CART_KEY));
  return (parsed && parsed.length) ? parsed : [];
}

function saveCart(cart) {
  storageSet(CART_KEY, safeStringifyJSON(cart));
  updateCartBadge();
}

function updateCartBadge() {
  var cart = getCart();
  var count = 0, i;
  for (i = 0; i < cart.length; i++) count += (cart[i].qty || 1);
  var badges = document.getElementsByTagName("span"), b;
  for (i = 0; i < badges.length; i++) {
    b = badges[i];
    if (hasClass(b, "cart-badge")) b.innerHTML = String(count);
  }
}

function addToCart(itemId) {
  var items = (currentStore && currentStore.menu) ? currentStore.menu : DEFAULT_STORE.menu;
  var found = null, i;
  for (i = 0; i < items.length; i++) {
    if (items[i].id === itemId) { found = items[i]; break; }
  }
  if (!found || found.soldOut) return;

  var cart = getCart(), exists = false;
  for (i = 0; i < cart.length; i++) {
    if (cart[i].id === found.id) { cart[i].qty += 1; exists = true; break; }
  }
  if (!exists) {
    cart.push({ id: found.id, name: found.name, price: parseFloat(found.price), qty: 1 });
  }
  saveCart(cart);

  var btn = document.getElementById("addBtn_" + itemId);
  if (btn) {
    btn.innerHTML = "Added!";
    window.setTimeout(function () { btn.innerHTML = "Add to Cart"; }, 900);
  }
}

function changeCartQty(idx, delta) {
  var cart = getCart();
  if (!cart[idx]) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  saveCart(cart);
  renderCartPage();
}

function clearCart() {
  saveCart([]);
  renderCartPage();
}

function renderMenuGrid() {
  var grid = document.getElementById("menuGrid");
  if (!grid) return;
  var items = currentStore.menu || DEFAULT_STORE.menu;
  var html = "", i, it;
  for (i = 0; i < items.length; i++) {
    it = items[i];
    if (currentMenuCat !== "all" && it.cat !== currentMenuCat) continue;
    html += '<div class="grid-col-3 menu-col" data-cat="' + it.cat + '">';
    html += '<div class="card menu-item' + (it.soldOut ? " menu-soldout" : "") + '">';
    html += '<div class="clearfix"><span class="menu-price">P' + it.price + "</span>";
    html += "<h3>" + it.name + (it.soldOut ? '<span class="soldout-tag">Sold Out</span>' : "") + "</h3></div>";
    html += "<p>" + it.desc + "</p>";
    if (it.sizes) html += '<span class="menu-meta"><strong>Sizes:</strong> ' + it.sizes + "</span>";
    if (it.addons) html += '<span class="menu-meta"><strong>Add-ons:</strong> ' + it.addons + "</span>";
    if (!it.soldOut) {
      html += '<button type="button" class="quick-order-btn" style="border:0;cursor:pointer;" id="addBtn_' + it.id + '" onclick="addToCart(\'' + it.id + '\');">Add to Cart</button>';
      html += ' <a class="btn btn-outline" style="padding:5px 12px;font-size:12px;margin-top:10px;" href="order.html">View Cart</a>';
    }
    html += "</div></div>";
  }
  grid.innerHTML = html || '<p style="text-align:center;color:#666B60;">No drinks available in this category.</p>';
}

function renderCartPage() {
  var box = document.getElementById("cartContainer");
  if (!box) return;
  var cart = getCart();
  if (!cart.length) {
    box.innerHTML = '<p style="color:#666B60;">Your cart is empty. <a href="menu.html" style="color:#124E2A;font-weight:700;">Browse the menu</a> to add drinks.</p>';
    var totalEl = document.getElementById("cartTotal");
    if (totalEl) totalEl.innerHTML = "Total: P0";
    return;
  }
  var html = '<table class="cart-table" cellspacing="0" cellpadding="0"><tr><th>Drink</th><th>Qty</th><th style="text-align:right;">Subtotal</th></tr>';
  var i, c, sub, total = 0;
  for (i = 0; i < cart.length; i++) {
    c = cart[i];
    sub = c.price * c.qty;
    total += sub;
    html += "<tr><td><strong>" + c.name + "</strong><br /><span style=\"font-size:12px;color:#666B60;\">P" + c.price + " each</span></td>";
    html += '<td><button type="button" class="qty-btn" onclick="changeCartQty(' + i + ', -1);">-</button>';
    html += '<span class="qty-val">' + c.qty + "</span>";
    html += '<button type="button" class="qty-btn" onclick="changeCartQty(' + i + ', 1);">+</button></td>';
    html += '<td style="text-align:right;"><strong>P' + sub + "</strong></td></tr>";
  }
  html += "</table>";
  box.innerHTML = html;
  var tEl = document.getElementById("cartTotal");
  if (tEl) tEl.innerHTML = "Total: P" + total;
}

function updatePaymentInfo() {
  var box = document.getElementById("paymentInfoBox");
  var refGroup = document.getElementById("paymentRefGroup");
  var cardGroup = document.getElementById("cardNoteGroup");
  if (!box) return;

  var radios = document.getElementsByName("paymentMethod");
  var chosen = "COD", i, lbl;
  for (i = 0; i < radios.length; i++) {
    lbl = radios[i].parentNode;
    if (radios[i].checked) {
      chosen = radios[i].value;
      addClass(lbl, "pay-option-active");
    } else {
      removeClass(lbl, "pay-option-active");
    }
  }

  var p = (currentStore && currentStore.payments) ? currentStore.payments : {
    gcashName: "Lumicha Cafe", gcashNumber: "0928 279 3633",
    mayaName: "Lumicha Cafe", mayaNumber: "0928 279 3633",
    cardNote: "Card payments are processed upon confirmation via PayMongo/POS terminal link.",
    codNote: "Please prepare exact cash upon pickup or delivery."
  };

  if (chosen === "GCash") {
    box.innerHTML = "<strong>GCash Details:</strong> " + p.gcashName + " &bull; <strong>" + p.gcashNumber + "</strong><br />Send total amount, then enter your GCash reference number below.";
    if (refGroup) refGroup.style.display = "block";
    if (cardGroup) cardGroup.style.display = "none";
  } else if (chosen === "Maya") {
    box.innerHTML = "<strong>Maya Details:</strong> " + p.mayaName + " &bull; <strong>" + p.mayaNumber + "</strong><br />Send total amount, then enter your Maya reference number below.";
    if (refGroup) refGroup.style.display = "block";
    if (cardGroup) cardGroup.style.display = "none";
  } else if (chosen === "Card") {
    box.innerHTML = "<strong>Card Payment:</strong> " + p.cardNote;
    if (refGroup) refGroup.style.display = "none";
    if (cardGroup) cardGroup.style.display = "block";
  } else {
    box.innerHTML = "<strong>Cash on Delivery / Pickup (COD):</strong> " + p.codNote;
    if (refGroup) refGroup.style.display = "none";
    if (cardGroup) cardGroup.style.display = "none";
  }
}

function toggleAddressField() {
  var sel = document.getElementById("fulfillment");
  var grp = document.getElementById("addressGroup");
  if (!sel || !grp) return;
  grp.style.display = (sel.value === "Delivery") ? "block" : "none";
}

function submitOrder(e) {
  if (e && e.preventDefault) e.preventDefault();
  else if (window.event) window.event.returnValue = false;

  var cart = getCart();
  var status = document.getElementById("orderStatus");
  if (!cart.length) {
    if (status) { status.className = "status-msg status-err"; status.style.display = "block"; status.innerHTML = "Your cart is empty. Add a drink first."; }
    return false;
  }

  var radios = document.getElementsByName("paymentMethod"), method = "COD", i;
  for (i = 0; i < radios.length; i++) if (radios[i].checked) method = radios[i].value;

  var refVal = document.getElementById("paymentRef") ? document.getElementById("paymentRef").value : "";
  if ((method === "GCash" || method === "Maya") && !refVal.replace(/\s+/g, "")) {
    if (status) { status.className = "status-msg status-err"; status.style.display = "block"; status.innerHTML = "Please enter your " + method + " reference number."; }
    return false;
  }

  var payload = {
    customerName: document.getElementById("custName").value,
    phone: document.getElementById("custPhone").value,
    fulfillment: document.getElementById("fulfillment").value,
    address: document.getElementById("custAddress").value,
    notes: document.getElementById("orderNotes").value,
    paymentMethod: method,
    paymentRef: refVal,
    items: cart
  };

  if (status) { status.className = "status-msg"; status.style.display = "block"; status.innerHTML = "Placing your order..."; }

  httpRequest("POST", "api/orders.php", payload, function (res, code) {
    if (code === 200 && res && res.ok) {
      var o = res.order;
      saveCart([]);
      renderCartPage();
      document.getElementById("checkoutForm").reset();
      updatePaymentInfo();
      status.innerHTML = "Order confirmed! Ref: <strong>" + o.id + "</strong> &bull; Total: <strong>P" + o.total + "</strong> (" + o.paymentMethod + ").";
    } else if (code === 0 || code === 404 || code === 405) {
      var total = 0, lines = [];
      for (i = 0; i < cart.length; i++) {
        total += cart[i].price * cart[i].qty;
        lines.push(cart[i].qty + "x " + cart[i].name);
      }
      var smsText = "Lumicha Order (" + method + (refVal ? " Ref:" + refVal : "") + "): " + lines.join(", ") + " | Total P" + total + " | " + payload.fulfillment + " | " + payload.customerName + " " + payload.phone;
      var localOrders = safeParseJSON(storageGet(ORDERS_LOCAL_KEY)) || [];
      localOrders.unshift({ id: "LOCAL-" + new Date().getTime(), createdAt: "Just now", customerName: payload.customerName, phone: payload.phone, fulfillment: payload.fulfillment, address: payload.address, paymentMethod: method, paymentRef: refVal, items: cart, total: total, status: "Pending" });
      storageSet(ORDERS_LOCAL_KEY, safeStringifyJSON(localOrders));
      saveCart([]);
      renderCartPage();
      status.innerHTML = 'Order saved! <a href="sms:' + PHONE_NUMBER + '?body=' + encodeURIComponent(smsText) + '">Tap here to send via SMS to ' + PHONE_NUMBER + "</a>.";
    } else {
      status.className = "status-msg status-err";
      status.innerHTML = (res && res.error) ? res.error : "Could not place order.";
    }
  });
  return false;
}

addLoadEvent(function () {
  updateCartBadge();
  renderCartPage();
  updatePaymentInfo();
});
