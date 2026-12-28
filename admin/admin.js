/* Lumicha Cafe - Standalone Admin JS (IE 5.0-11, Old Safari Compatible) */

var ADMIN_PIN = "lumicha2026";
var STORAGE_KEY = "lumicha_hours_overrides";
var SESSION_KEY = "lumicha_admin_logged_in";

var DEFAULT_SCHEDULE = [
  { day: 1, name: "Monday",    open: "12:30 PM", close: "8:30 PM", closed: false, note: "" },
  { day: 2, name: "Tuesday",   open: "12:30 PM", close: "8:30 PM", closed: false, note: "" },
  { day: 3, name: "Wednesday", open: "12:30 PM", close: "8:30 PM", closed: false, note: "" },
  { day: 4, name: "Thursday",  open: "12:30 PM", close: "8:30 PM", closed: false, note: "" },
  { day: 5, name: "Friday",    open: "2:00 PM",  close: "8:30 PM", closed: false, note: "" },
  { day: 6, name: "Saturday",  open: "12:30 PM", close: "8:30 PM", closed: false, note: "" },
  { day: 0, name: "Sunday",    open: "12:30 PM", close: "8:30 PM", closed: false, note: "" }
];

function safeParseJSON(str) {
  if (!str) return null;
  if (window.JSON && window.JSON.parse) {
    try { return window.JSON.parse(str); } catch (e) { return null; }
  }
  try { return eval("(" + str + ")"); } catch (e2) { return null; }
}

function safeStringifyJSON(obj) {
  if (window.JSON && window.JSON.stringify) {
    return window.JSON.stringify(obj);
  }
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
  if (typeof obj === "string") {
    return '"' + obj.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
  }
  return String(obj);
}

function storageSet(key, val) {
  try {
    if (window.localStorage) {
      window.localStorage.setItem(key, val);
      return;
    }
  } catch (e) {}
  var d = new Date();
  d.setTime(d.getTime() + (365 * 24 * 60 * 60 * 1000));
  document.cookie = key + "=" + encodeURIComponent(val) + "; expires=" + d.toUTCString() + "; path=/";
}

function storageGet(key) {
  try {
    if (window.localStorage) {
      var v = window.localStorage.getItem(key);
      if (v !== null) return v;
    }
  } catch (e) {}
  var nameEQ = key + "=";
  var ca = document.cookie.split(";");
  var i, c;
  for (i = 0; i < ca.length; i++) {
    c = ca[i];
    while (c.charAt(0) === " ") c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) return decodeURIComponent(c.substring(nameEQ.length, c.length));
  }
  return null;
}

function storageRemove(key) {
  try { if (window.localStorage) window.localStorage.removeItem(key); } catch (e) {}
  document.cookie = key + "=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/";
}

function loadSavedSchedule() {
  var parsed = safeParseJSON(storageGet(STORAGE_KEY));
  if (parsed && parsed.length === 7) return parsed;
  return DEFAULT_SCHEDULE;
}

function adminLogin(e) {
  if (e && e.preventDefault) e.preventDefault();
  else if (window.event) window.event.returnValue = false;

  var pinInput = document.getElementById("adminPin");
  var errBox = document.getElementById("loginError");
  var entered = pinInput ? pinInput.value : "";

  if (entered === ADMIN_PIN) {
    storageSet(SESSION_KEY, "1");
    if (errBox) errBox.style.display = "none";
    window.location.href = "dashboard.html";
  } else {
    if (errBox) {
      errBox.innerHTML = "Incorrect PIN. Try again.";
      errBox.style.display = "block";
    }
  }
  return false;
}

function adminLogout() {
  storageRemove(SESSION_KEY);
  window.location.href = "index.html";
}

function renderAdminForm() {
  var container = document.getElementById("adminDaysContainer");
  if (!container) return;

  var schedule = loadSavedSchedule();
  var html = "";
  var i, item, rowCls, checked;

  for (i = 0; i < schedule.length; i++) {
    item = schedule[i];
    rowCls = "admin-row clearfix" + (i === schedule.length - 1 ? " admin-row-last" : "");
    checked = item.closed ? ' checked="checked"' : "";

    html += '<div class="' + rowCls + '">';
    html += '<span class="admin-label">' + item.name + ' <label style="font-weight:normal;color:#666B60;margin-left:10px;"><input type="checkbox" id="closed_' + i + '"' + checked + ' /> Closed</label></span>';
    html += '<div class="admin-grid-cell"><input type="text" class="form-input" id="open_' + i + '" value="' + item.open + '" placeholder="Open (e.g. 12:30 PM)" /></div>';
    html += '<div class="admin-grid-cell"><input type="text" class="form-input" id="close_' + i + '" value="' + item.close + '" placeholder="Close (e.g. 8:30 PM)" /></div>';
    html += '<div class="admin-grid-cell-wide"><input type="text" class="form-input" id="note_' + i + '" value="' + (item.note || "") + '" placeholder="Custom note (e.g. Holiday hours)" /></div>';
    html += "</div>";
  }
  container.innerHTML = html;
}

function saveAdminHours(e) {
  if (e && e.preventDefault) e.preventDefault();
  else if (window.event) window.event.returnValue = false;

  var schedule = loadSavedSchedule();
  var updated = [];
  var i, openEl, closeEl, noteEl, closedEl;

  for (i = 0; i < schedule.length; i++) {
    openEl = document.getElementById("open_" + i);
    closeEl = document.getElementById("close_" + i);
    noteEl = document.getElementById("note_" + i);
    closedEl = document.getElementById("closed_" + i);

    updated.push({
      day: schedule[i].day,
      name: schedule[i].name,
      open: openEl ? openEl.value : schedule[i].open,
      close: closeEl ? closeEl.value : schedule[i].close,
      closed: closedEl ? !!closedEl.checked : false,
      note: noteEl ? noteEl.value : ""
    });
  }

  storageSet(STORAGE_KEY, safeStringifyJSON(updated));

  var msg = document.getElementById("adminStatus");
  if (msg) {
    msg.innerHTML = "Hours saved! Visit the public Store Hours page to preview.";
    msg.style.display = "block";
    window.setTimeout(function () { msg.style.display = "none"; }, 3500);
  }
  return false;
}

function resetAdminHours() {
  storageRemove(STORAGE_KEY);
  renderAdminForm();
  var msg = document.getElementById("adminStatus");
  if (msg) {
    msg.innerHTML = "Reset to default Lumicha Cafe hours.";
    msg.style.display = "block";
    window.setTimeout(function () { msg.style.display = "none"; }, 3000);
  }
}

function checkAdminAuth() {
  var path = window.location.pathname || "";
  var isDashboard = path.indexOf("dashboard.html") > -1;
  var loggedIn = (storageGet(SESSION_KEY) === "1");

  if (isDashboard) {
    if (!loggedIn) {
      window.location.href = "index.html";
      return;
    }
    renderAdminForm();
  } else if (loggedIn) {
    window.location.href = "dashboard.html";
  }
}

if (window.addEventListener) {
  window.addEventListener("load", checkAdminAuth, false);
} else if (window.attachEvent) {
  window.attachEvent("onload", checkAdminAuth);
} else {
  window.onload = checkAdminAuth;
}
