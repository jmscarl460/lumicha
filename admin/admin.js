/* Lumicha Cafe - Standalone Admin JS (API Sync + Local Fallback, IE 5.0-11 Compatible) */

var ADMIN_PIN_FALLBACK = "lumicha2026";
var STORE_CACHE_KEY = "lumicha_store_data";
var SESSION_KEY = "lumicha_admin_logged_in";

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
  dateOverrides: [],
  menu: []
};

var storeData = DEFAULT_STORE;

function safeParseJSON(str) {
  if (!str) return null;
  if (window.JSON && window.JSON.parse) { try { return window.JSON.parse(str); } catch (e) { return null; } }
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
    for (k in obj) { if (obj.hasOwnProperty(k)) out.push('"' + k + '":' + safeStringifyJSON(obj[k])); }
    return "{" + out.join(",") + "}";
  }
  if (typeof obj === "string") return '"' + obj.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
  return String(obj);
}

function storageSet(k, v) {
  try { if (window.localStorage) { window.localStorage.setItem(k, v); return; } } catch (e) {}
  var d = new Date(); d.setTime(d.getTime() + 365 * 24 * 60 * 60 * 1000);
  document.cookie = k + "=" + encodeURIComponent(v) + "; expires=" + d.toUTCString() + "; path=/";
}
function storageGet(k) {
  try { if (window.localStorage) { var v = window.localStorage.getItem(k); if (v !== null) return v; } } catch (e) {}
  var nameEQ = k + "=", ca = document.cookie.split(";"), i, c;
  for (i = 0; i < ca.length; i++) {
    c = ca[i]; while (c.charAt(0) === " ") c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) return decodeURIComponent(c.substring(nameEQ.length, c.length));
  }
  return null;
}
function storageRemove(k) {
  try { if (window.localStorage) window.localStorage.removeItem(k); } catch (e) {}
  document.cookie = k + "=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/";
}

function createXHR() {
  if (window.XMLHttpRequest) return new XMLHttpRequest();
  if (window.ActiveXObject) {
    try { return new ActiveXObject("Msxml2.XMLHTTP"); } catch (e) {}
    try { return new ActiveXObject("Microsoft.XMLHTTP"); } catch (e2) {}
  }
  return null;
}
function apiCall(method, url, payload, cb) {
  var xhr = createXHR();
  if (!xhr) { cb(null, 0); return; }
  xhr.onreadystatechange = function () {
    if (xhr.readyState === 4) {
      var data = (xhr.status >= 200 && xhr.status < 300) ? safeParseJSON(xhr.responseText) : safeParseJSON(xhr.responseText);
      cb(data, xhr.status);
    }
  };
  try {
    xhr.open(method, url, true);
    if (method === "POST") xhr.setRequestHeader("Content-Type", "application/json");
    xhr.send(payload ? safeStringifyJSON(payload) : null);
  } catch (e) { cb(null, 0); }
}

function showMsg(id, text, isErr) {
  var el = document.getElementById(id);
  if (!el) return;
  el.innerHTML = text;
  el.className = "status-msg" + (isErr ? " status-err" : "");
  el.style.display = "block";
  if (!isErr) window.setTimeout(function () { el.style.display = "none"; }, 3500);
}

/* Auth */
function adminLogin(e) {
  if (e && e.preventDefault) e.preventDefault();
  else if (window.event) window.event.returnValue = false;
  var pin = document.getElementById("adminPin").value;

  apiCall("POST", "../api/data.php?action=login", { pin: pin }, function (res, code) {
    if (code === 200 && res && res.ok) {
      storageSet(SESSION_KEY, "1");
      window.location.href = "dashboard.html";
    } else if (code === 0 || code === 404 || code === 405) {
      if (pin === ADMIN_PIN_FALLBACK) {
        storageSet(SESSION_KEY, "1");
        window.location.href = "dashboard.html";
      } else {
        showMsg("loginError", "Incorrect PIN.", true);
      }
    } else {
      showMsg("loginError", (res && res.error) ? res.error : "Incorrect PIN.", true);
    }
  });
  return false;
}

function adminLogout() {
  apiCall("POST", "../api/data.php?action=logout", {}, function () {
    storageRemove(SESSION_KEY);
    window.location.href = "index.html";
  });
}

/* Renderers */
function renderAdminHours() {
  var c = document.getElementById("adminDaysContainer");
  if (!c) return;
  var html = "", i, it, chk;
  for (i = 0; i < storeData.hours.length; i++) {
    it = storeData.hours[i];
    chk = it.closed ? ' checked="checked"' : "";
    html += '<div class="admin-row clearfix' + (i === storeData.hours.length - 1 ? " admin-row-last" : "") + '">';
    html += '<span class="admin-label">' + it.name + ' <label style="font-weight:normal;color:#666B60;margin-left:10px;"><input type="checkbox" id="closed_' + i + '"' + chk + ' /> Closed</label></span>';
    html += '<div class="admin-grid-cell"><input type="text" class="form-input" id="open_' + i + '" value="' + it.open + '" placeholder="Open" /></div>';
    html += '<div class="admin-grid-cell"><input type="text" class="form-input" id="close_' + i + '" value="' + it.close + '" placeholder="Close" /></div>';
    html += '<div class="admin-grid-cell-wide"><input type="text" class="form-input" id="note_' + i + '" value="' + (it.note || "") + '" placeholder="Note" /></div>';
    html += "</div>";
  }
  c.innerHTML = html;
}

function renderDateOverrides() {
  var c = document.getElementById("dateOverridesList");
  if (!c) return;
  var list = storeData.dateOverrides || [];
  if (!list.length) { c.innerHTML = '<p class="admin-note">No date-specific overrides set.</p>'; return; }
  var html = "", i, o;
  for (i = 0; i < list.length; i++) {
    o = list[i];
    html += '<div class="admin-row clearfix"><strong>' + o.date + "</strong> &mdash; ";
    html += (o.closed ? "Closed" : (o.open + " - " + o.close));
    if (o.note) html += " (" + o.note + ")";
    html += ' <button type="button" class="btn btn-outline" style="padding:3px 10px;font-size:11px;float:right;" onclick="removeDateOverride(' + i + ');">Remove</button></div>';
  }
  c.innerHTML = html;
}

function addDateOverride(e) {
  if (e && e.preventDefault) e.preventDefault();
  else if (window.event) window.event.returnValue = false;
  var d = document.getElementById("ovDate").value;
  if (!d) return false;
  storeData.dateOverrides.push({
    date: d,
    open: document.getElementById("ovOpen").value || "12:30 PM",
    close: document.getElementById("ovClose").value || "8:30 PM",
    closed: !!document.getElementById("ovClosed").checked,
    note: document.getElementById("ovNote").value || ""
  });
  renderDateOverrides();
  document.getElementById("ovForm").reset();
  persistStoreData("Date override added & saved.");
  return false;
}

function removeDateOverride(idx) {
  storeData.dateOverrides.splice(idx, 1);
  renderDateOverrides();
  persistStoreData("Override removed & saved.");
}

function renderAdminMenu() {
  var c = document.getElementById("adminMenuList");
  if (!c) return;
  var list = storeData.menu || [];
  var html = "", i, m, chk;
  for (i = 0; i < list.length; i++) {
    m = list[i];
    chk = m.soldOut ? ' checked="checked"' : "";
    html += '<div class="admin-row clearfix">';
    html += '<span class="admin-label">' + m.name + " (P" + m.price + ", " + m.cat + ') ';
    html += '<label style="font-weight:normal;color:#8A1F1F;margin-left:10px;"><input type="checkbox" onchange="toggleSoldOut(' + i + ', this.checked);"' + chk + ' /> Sold Out</label>';
    html += '<button type="button" class="btn btn-outline" style="padding:3px 10px;font-size:11px;float:right;" onclick="removeMenuItem(' + i + ');">Delete</button></span>';
    html += '<span class="admin-note">' + m.desc + "</span></div>";
  }
  c.innerHTML = html || '<p class="admin-note">No menu items yet.</p>';
}

function toggleSoldOut(idx, val) {
  storeData.menu[idx].soldOut = !!val;
  persistStoreData("Sold out status updated.");
}

function removeMenuItem(idx) {
  storeData.menu.splice(idx, 1);
  renderAdminMenu();
  persistStoreData("Menu item deleted.");
}

function addMenuItem(e) {
  if (e && e.preventDefault) e.preventDefault();
  else if (window.event) window.event.returnValue = false;
  var name = document.getElementById("mName").value;
  var price = parseFloat(document.getElementById("mPrice").value);
  if (!name || isNaN(price)) return false;
  storeData.menu.push({
    id: "item_" + new Date().getTime(),
    cat: document.getElementById("mCat").value,
    name: name,
    price: price,
    sizes: document.getElementById("mSizes").value,
    addons: document.getElementById("mAddons").value,
    desc: document.getElementById("mDesc").value,
    soldOut: false
  });
  renderAdminMenu();
  document.getElementById("menuForm").reset();
  persistStoreData("Menu item added & saved.");
  return false;
}

function saveAdminHours(e) {
  if (e && e.preventDefault) e.preventDefault();
  else if (window.event) window.event.returnValue = false;
  var i;
  for (i = 0; i < storeData.hours.length; i++) {
    storeData.hours[i].open = document.getElementById("open_" + i).value;
    storeData.hours[i].close = document.getElementById("close_" + i).value;
    storeData.hours[i].note = document.getElementById("note_" + i).value;
    storeData.hours[i].closed = !!document.getElementById("closed_" + i).checked;
  }
  persistStoreData("Weekly hours saved!");
  return false;
}

function persistStoreData(okMsg) {
  storageSet(STORE_CACHE_KEY, safeStringifyJSON(storeData));
  apiCall("POST", "../api/data.php", storeData, function (res, code) {
    if (code === 200 && res && res.ok) {
      showMsg("adminStatus", okMsg + " (Synced live to server.)", false);
    } else if (code === 0 || code === 404 || code === 405) {
      showMsg("adminStatus", okMsg + " (Saved locally—upload to PHP host for live sync.)", false);
    } else {
      showMsg("adminStatus", (res && res.error) ? res.error : "Server save failed.", true);
    }
  });
}

function loadDashboardData() {
  var cached = safeParseJSON(storageGet(STORE_CACHE_KEY));
  if (cached && cached.hours) storeData = cached;
  renderAdminHours();
  renderDateOverrides();
  renderAdminMenu();

  apiCall("GET", "../api/data.php", null, function (data) {
    if (data && data.hours) {
      storeData = data;
      storageSet(STORE_CACHE_KEY, safeStringifyJSON(data));
      renderAdminHours();
      renderDateOverrides();
      renderAdminMenu();
    }
  });
}

function checkAdminAuth() {
  var path = window.location.pathname || "";
  var isDashboard = path.indexOf("dashboard.html") > -1;
  var localLoggedIn = (storageGet(SESSION_KEY) === "1");

  apiCall("GET", "../api/data.php?action=session", null, function (res, code) {
    var authed = (code === 200 && res) ? !!res.authenticated : localLoggedIn;
    if (isDashboard) {
      if (!authed) { window.location.href = "index.html"; return; }
      loadDashboardData();
    } else if (authed) {
      window.location.href = "dashboard.html";
    }
  });
}

if (window.addEventListener) window.addEventListener("load", checkAdminAuth, false);
else if (window.attachEvent) window.attachEvent("onload", checkAdminAuth);
else window.onload = checkAdminAuth;

/* ---------- Inline Menu Editing, Payments & Orders Manager ---------- */
function renderAdminMenu() {
  var c = document.getElementById("adminMenuList");
  if (!c) return;
  var list = storeData.menu || [];
  var html = "", i, m, chk;
  for (i = 0; i < list.length; i++) {
    m = list[i];
    chk = m.soldOut ? ' checked="checked"' : "";
    html += '<div class="admin-row clearfix">';
    html += '<div class="clearfix">';
    html += '<div class="admin-grid-cell-wide"><input type="text" class="form-input" id="em_name_' + i + '" value="' + m.name + '" /></div>';
    html += '<div class="admin-grid-cell"><input type="number" class="form-input" id="em_price_' + i + '" value="' + m.price + '" /></div>';
    html += '<div class="admin-grid-cell"><select class="form-input" id="em_cat_' + i + '"><option value="matcha"' + (m.cat === "matcha" ? " selected" : "") + '>Matcha</option><option value="hojicha"' + (m.cat === "hojicha" ? " selected" : "") + '>Hojicha</option></select></div>';
    html += '</div>';
    html += '<div class="clearfix" style="margin-top:6px;">';
    html += '<div class="admin-grid-cell-wide"><input type="text" class="form-input" id="em_sizes_' + i + '" value="' + (m.sizes || "") + '" placeholder="Sizes" /></div>';
    html += '<div class="admin-grid-cell-wide"><input type="text" class="form-input" id="em_addons_' + i + '" value="' + (m.addons || "") + '" placeholder="Add-ons" /></div>';
    html += '</div>';
    html += '<div class="form-group" style="margin-top:6px;"><input type="text" class="form-input" id="em_desc_' + i + '" value="' + (m.desc || "") + '" placeholder="Description" /></div>';
    html += '<label style="font-size:13px;color:#8A1F1F;margin-right:12px;"><input type="checkbox" id="em_sold_' + i + '"' + chk + ' /> Sold Out</label>';
    html += '<button type="button" class="btn btn-primary" style="padding:4px 12px;font-size:12px;" onclick="saveMenuItem(' + i + ');">Save Item</button>';
    html += '<button type="button" class="btn btn-outline" style="padding:4px 12px;font-size:12px;float:right;" onclick="removeMenuItem(' + i + ');">Delete</button>';
    html += "</div>";
  }
  c.innerHTML = html || '<p class="admin-note">No menu items yet.</p>';
}

function saveMenuItem(idx) {
  var m = storeData.menu[idx];
  if (!m) return;
  m.name = document.getElementById("em_name_" + idx).value;
  m.price = parseFloat(document.getElementById("em_price_" + idx).value) || 0;
  m.cat = document.getElementById("em_cat_" + idx).value;
  m.sizes = document.getElementById("em_sizes_" + idx).value;
  m.addons = document.getElementById("em_addons_" + idx).value;
  m.desc = document.getElementById("em_desc_" + idx).value;
  m.soldOut = !!document.getElementById("em_sold_" + idx).checked;
  persistStoreData("Menu item updated!");
}

function renderPaymentsForm() {
  var p = storeData.payments || {};
  if (document.getElementById("pGcashName")) document.getElementById("pGcashName").value = p.gcashName || "";
  if (document.getElementById("pGcashNum")) document.getElementById("pGcashNum").value = p.gcashNumber || "";
  if (document.getElementById("pMayaName")) document.getElementById("pMayaName").value = p.mayaName || "";
  if (document.getElementById("pMayaNum")) document.getElementById("pMayaNum").value = p.mayaNumber || "";
  if (document.getElementById("pCardNote")) document.getElementById("pCardNote").value = p.cardNote || "";
  if (document.getElementById("pCodNote")) document.getElementById("pCodNote").value = p.codNote || "";
}

function savePayments(e) {
  if (e && e.preventDefault) e.preventDefault();
  else if (window.event) window.event.returnValue = false;
  storeData.payments = {
    gcashName: document.getElementById("pGcashName").value,
    gcashNumber: document.getElementById("pGcashNum").value,
    mayaName: document.getElementById("pMayaName").value,
    mayaNumber: document.getElementById("pMayaNum").value,
    cardNote: document.getElementById("pCardNote").value,
    codNote: document.getElementById("pCodNote").value
  };
  persistStoreData("Payment settings saved!");
  return false;
}

function renderAdminOrders(orders) {
  var box = document.getElementById("adminOrdersList");
  if (!box) return;
  if (!orders || !orders.length) { box.innerHTML = '<p class="admin-note">No orders yet.</p>'; return; }
  var html = "", i, o, j, itemsTxt, statuses = ["Pending", "Preparing", "Ready", "Completed", "Cancelled"], opts;
  for (i = 0; i < orders.length; i++) {
    o = orders[i];
    itemsTxt = [];
    for (j = 0; j < (o.items || []).length; j++) itemsTxt.push(o.items[j].qty + "x " + o.items[j].name);
    opts = "";
    for (j = 0; j < statuses.length; j++) {
      opts += '<option value="' + statuses[j] + '"' + (o.status === statuses[j] ? " selected" : "") + ">" + statuses[j] + "</option>";
    }
    html += '<div class="admin-row clearfix">';
    html += '<div style="float:right;"><select class="form-input" style="width:auto;padding:4px 8px;font-size:12px;" onchange="updateOrderStatus(\'' + o.id + '\', this.value);">' + opts + "</select></div>";
    html += "<strong>" + o.id + "</strong> &bull; P" + o.total + " &bull; <strong>" + o.paymentMethod + "</strong>" + (o.paymentRef ? " (Ref: " + o.paymentRef + ")" : "");
    html += '<div class="admin-note" style="margin-top:4px;">' + o.customerName + " (" + o.phone + ") &bull; " + o.fulfillment + (o.address ? " - " + o.address : "") + "<br />" + itemsTxt.join(", ") + "</div></div>";
  }
  box.innerHTML = html;
}

function loadAdminOrders() {
  apiCall("GET", "../api/orders.php", null, function (res, code) {
    if (code === 200 && res) {
      renderAdminOrders(res);
    } else {
      var local = safeParseJSON(storageGet("lumicha_local_orders")) || [];
      renderAdminOrders(local);
    }
  });
}

function updateOrderStatus(id, status) {
  apiCall("POST", "../api/orders.php?action=status", { id: id, status: status }, function (res, code) {
    if (code === 200 && res && res.ok) showMsg("adminStatus", "Order " + id + " marked " + status + ".", false);
  });
}

var _origLoadDashboard = loadDashboardData;
loadDashboardData = function () {
  _origLoadDashboard();
  renderPaymentsForm();
  loadAdminOrders();
  window.setTimeout(renderPaymentsForm, 600);
};

/* ---------- Multi-Page Admin Guard & Orders Pagination ---------- */
var allAdminOrders = [];
var ordersCurrentPage = 1;
var ordersPerPage = 10;

function checkAdminAuth() {
  var path = window.location.pathname || "";
  var isLoginPage = (
    path.indexOf("dashboard.html") === -1 &&
    path.indexOf("orders.html") === -1 &&
    path.indexOf("menu.html") === -1 &&
    path.indexOf("hours.html") === -1 &&
    path.indexOf("payments.html") === -1
  );
  var localLoggedIn = (storageGet(SESSION_KEY) === "1");

  apiCall("GET", "../api/data.php?action=session", null, function (res, code) {
    var authed = (code === 200 && res) ? !!res.authenticated : localLoggedIn;
    if (!isLoginPage) {
      if (!authed) { window.location.href = "index.html"; return; }
      loadDashboardData();
    } else if (authed) {
      window.location.href = "dashboard.html";
    }
  });
}

function changeOrdersPerPage(val) {
  ordersPerPage = parseInt(val, 10) || 10;
  ordersCurrentPage = 1;
  renderAdminOrdersPage();
}

function goToOrdersPage(pageNum) {
  var totalPages = Math.ceil(allAdminOrders.length / ordersPerPage);
  if (pageNum < 1) pageNum = 1;
  if (pageNum > totalPages) pageNum = totalPages;
  ordersCurrentPage = pageNum;
  renderAdminOrdersPage();
}

function renderAdminOrders(orders) {
  allAdminOrders = orders || [];
  ordersCurrentPage = 1;
  renderAdminOrdersPage();
}

function renderAdminOrdersPage() {
  var box = document.getElementById("adminOrdersList");
  var pagBox = document.getElementById("ordersPagination");
  if (!box) return;

  var total = allAdminOrders.length;
  if (!total) {
    box.innerHTML = '<p class="admin-note">No orders yet.</p>';
    if (pagBox) pagBox.innerHTML = "";
    return;
  }

  var totalPages = Math.ceil(total / ordersPerPage);
  if (ordersCurrentPage > totalPages) ordersCurrentPage = totalPages;
  var start = (ordersCurrentPage - 1) * ordersPerPage;
  var end = start + ordersPerPage;
  if (end > total) end = total;

  var html = "", i, o, j, itemsTxt, opts;
  var statuses = ["Pending", "Preparing", "Ready", "Completed", "Cancelled"];

  for (i = start; i < end; i++) {
    o = allAdminOrders[i];
    itemsTxt = [];
    for (j = 0; j < (o.items || []).length; j++) {
      itemsTxt.push(o.items[j].qty + "x " + o.items[j].name);
    }
    opts = "";
    for (j = 0; j < statuses.length; j++) {
      opts += '<option value="' + statuses[j] + '"' + (o.status === statuses[j] ? " selected" : "") + ">" + statuses[j] + "</option>";
    }
    html += '<div class="admin-row clearfix">';
    html += '<div style="float:right;"><select class="form-input" style="width:auto;padding:4px 8px;font-size:12px;" onchange="updateOrderStatus(\'' + o.id + '\', this.value);">' + opts + "</select></div>";
    html += "<strong>" + o.id + "</strong> &bull; P" + o.total + " &bull; <strong>" + o.paymentMethod + "</strong>" + (o.paymentRef ? " (Ref: " + o.paymentRef + ")" : "");
    html += '<div class="admin-note" style="margin-top:4px;">' + o.customerName + " (" + o.phone + ") &bull; " + o.fulfillment + (o.address ? " - " + o.address : "") + "<br />" + itemsTxt.join(", ") + "</div></div>";
  }
  box.innerHTML = html;

  if (!pagBox) return;
  var pHtml = '<div class="pagination-info">Showing ' + (start + 1) + "&ndash;" + end + " of " + total + " orders</div>";
  pHtml += '<button type="button" class="page-btn"' + (ordersCurrentPage <= 1 ? ' disabled="disabled"' : ' onclick="goToOrdersPage(' + (ordersCurrentPage - 1) + ');"') + ">Prev</button>";
  for (i = 1; i <= totalPages; i++) {
    pHtml += '<button type="button" class="page-btn' + (i === ordersCurrentPage ? " active" : "") + '" onclick="goToOrdersPage(' + i + ');">' + i + "</button>";
  }
  pHtml += '<button type="button" class="page-btn"' + (ordersCurrentPage >= totalPages ? ' disabled="disabled"' : ' onclick="goToOrdersPage(' + (ordersCurrentPage + 1) + ');"') + ">Next</button>";
  pagBox.innerHTML = pHtml;
}
