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
