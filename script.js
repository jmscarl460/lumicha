/* Lumicha Cafe - ES3/ES5 Legacy Compatible JS (IE 5.0-11, Old Safari, etc.)
 * Includes:
 * - Weekly Public Holidays API (Nager.Date - PH)
 * - Islamic (Hijri) Calendar & Holidays API (Aladhan)
 * - Admin Portal Overrides (localStorage + cookie fallback)
 */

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

var DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/* ---------- Class Helpers ---------- */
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
  var parts = (" " + el.className + " ").replace(" " + cls + " ", " ");
  el.className = parts.replace(/^\s+|\s+$/g, "");
}

/* ---------- Safe JSON Parse (IE 5-7 fallback) ---------- */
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
  var out = [];
  var k, v;
  if (obj instanceof Array) {
    for (k = 0; k < obj.length; k++) {
      out.push(safeStringifyJSON(obj[k]));
    }
    return "[" + out.join(",") + "]";
  }
  if (typeof obj === "object" && obj !== null) {
    for (k in obj) {
      if (obj.hasOwnProperty(k)) {
        out.push('"' + k + '":' + safeStringifyJSON(obj[k]));
      }
    }
    return "{" + out.join(",") + "}";
  }
  if (typeof obj === "string") {
    return '"' + obj.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
  }
  return String(obj);
}

/* ---------- Storage Helpers (localStorage + Cookie Fallback) ---------- */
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
  try {
    if (window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch (e) {}
  document.cookie = key + "=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/";
}

function loadSavedSchedule() {
  var raw = storageGet(STORAGE_KEY);
  var parsed = safeParseJSON(raw);
  if (parsed && parsed.length === 7) return parsed;
  return DEFAULT_SCHEDULE;
}

/* ---------- Legacy XHR Helper (IE 5.0-11 + Old Safari + Modern) ---------- */
function createXHR() {
  if (window.XMLHttpRequest) {
    return new XMLHttpRequest();
  }
  if (window.ActiveXObject) {
    try { return new ActiveXObject("Msxml2.XMLHTTP"); } catch (e) {}
    try { return new ActiveXObject("Microsoft.XMLHTTP"); } catch (e2) {}
  }
  return null;
}

function httpGetJSON(url, callback) {
  var xhr = createXHR();
  if (!xhr) {
    callback(null);
    return;
  }
  xhr.onreadystatechange = function () {
    if (xhr.readyState === 4) {
      if (xhr.status >= 200 && xhr.status < 300) {
        callback(safeParseJSON(xhr.responseText));
      } else {
        callback(null);
      }
    }
  };
  try {
    xhr.open("GET", url, true);
    xhr.send(null);
  } catch (e) {
    callback(null);
  }
}

/* ---------- Date Helpers ---------- */
function pad2(n) {
  return n < 10 ? "0" + n : String(n);
}

function getCurrentWeekDates() {
  var now = new Date();
  var day = now.getDay();
  var diffToMonday = (day === 0 ? -6 : 1 - day);
  var monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
  var dates = [];
  var i;
  for (i = 0; i < 7; i++) {
    dates.push(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
  }
  return dates;
}

function formatYMD(d) {
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}

function formatDMY(d) {
  return pad2(d.getDate()) + "-" + pad2(d.getMonth() + 1) + "-" + d.getFullYear();
}

function formatShortDate(d) {
  var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return months[d.getMonth()] + " " + d.getDate();
}

/* ---------- Weekly Store Hours + Public & Islamic Holidays ---------- */
var weekHolidayMap = {};
var weekHijriMap = {};

function renderHoursTable() {
  var table = document.getElementById("hoursTable");
  if (!table) return;

  var schedule = loadSavedSchedule();
  var weekDates = getCurrentWeekDates();
  var todayYMD = formatYMD(new Date());
  var html = "";
  var i, item, dObj, ymd, isToday, rowClass, pubHoliday, hijriInfo, badges, timeCell;

  for (i = 0; i < schedule.length; i++) {
    item = schedule[i];
    dObj = weekDates[i];
    ymd = formatYMD(dObj);
    isToday = (ymd === todayYMD);

    rowClass = "";
    if (isToday) rowClass += "today";
    if (i === schedule.length - 1) rowClass += (rowClass ? " " : "") + "last";

    pubHoliday = weekHolidayMap[ymd] || "";
    hijriInfo = weekHijriMap[ymd] || null;

    badges = "";
    if (isToday) {
      badges += '<span class="badge badge-today">Today</span>';
    }
    if (pubHoliday) {
      badges += '<span class="badge">' + pubHoliday + "</span>";
    }
    if (hijriInfo && hijriInfo.holidays && hijriInfo.holidays.length > 0) {
      badges += '<span class="badge badge-islamic">' + hijriInfo.holidays.join(", ") + "</span>";
    }
    if (item.closed) {
      badges += '<span class="badge badge-closed">Closed</span>';
    }

    timeCell = item.closed ? "Closed" : (item.open + " - " + item.close);
    if (item.note) {
      timeCell += '<span class="note-small">' + item.note + "</span>";
    } else if (pubHoliday || (hijriInfo && hijriInfo.holidays && hijriInfo.holidays.length > 0)) {
      timeCell += '<span class="note-small">Holiday - hours might differ</span>';
    }

    html += "<tr" + (rowClass ? ' class="' + rowClass + '"' : "") + ">";
    html += "<td><strong>" + item.name + "</strong> <span style=\"color:#666B60;font-size:12px;\">(" + formatShortDate(dObj) + ")</span>" + badges;
    if (hijriInfo && hijriInfo.label) {
      html += '<span class="hijri-line">Islamic: ' + hijriInfo.label + "</span>";
    }
    html += "</td>";
    html += '<td class="hours-time">' + timeCell + "</td></tr>";
  }

  table.innerHTML = html;
}

function fetchWeeklyHolidays() {
  var table = document.getElementById("hoursTable");
  if (!table) return;

  var statusEl = document.getElementById("apiStatus");
  var weekDates = getCurrentWeekDates();
  var yearsChecked = {};
  var i, yr;

  if (statusEl) statusEl.innerHTML = "Loading public &amp; Islamic holidays for this week...";

  /* 1. Fetch Philippines Public Holidays from Nager.Date */
  for (i = 0; i < weekDates.length; i++) {
    yr = weekDates[i].getFullYear();
    if (!yearsChecked[yr]) {
      yearsChecked[yr] = true;
      (function (year) {
        httpGetJSON("https://date.nager.at/api/v3/PublicHolidays/" + year + "/PH", function (data) {
          if (data && data.length) {
            var j, entry;
            for (j = 0; j < data.length; j++) {
              entry = data[j];
              if (entry.date) {
                weekHolidayMap[entry.date] = entry.localName || entry.name || "Holiday";
              }
            }
            renderHoursTable();
          }
        });
      })(yr);
    }
  }

  /* 2. Fetch Islamic (Hijri) Dates & Holidays from Aladhan API for each day of the week */
  var completed = 0;
  for (i = 0; i < weekDates.length; i++) {
    (function (dObj) {
      var ymd = formatYMD(dObj);
      var dmy = formatDMY(dObj);
      httpGetJSON("https://api.aladhan.com/v1/gToH/" + dmy, function (res) {
        completed++;
        if (res && res.data && res.data.hijri) {
          var h = res.data.hijri;
          var monthName = (h.month && h.month.en) ? h.month.en : "";
          weekHijriMap[ymd] = {
            label: h.day + " " + monthName + " " + h.year + " AH",
            holidays: h.holidays || []
          };
          renderHoursTable();
        }
        if (completed >= 7 && statusEl) {
          statusEl.innerHTML = "Showing this week's PH public holidays &amp; Islamic (Hijri) calendar.";
        }
      });
    })(weekDates[i]);
  }
}

/* ---------- Menu Filter ---------- */
function filterMenu(cat, btn) {
  var grid = document.getElementById("menuGrid");
  if (!grid) return;

  var tabsWrap = document.getElementById("menuTabs");
  if (tabsWrap) {
    var tabs = tabsWrap.getElementsByTagName("button");
    var t;
    for (t = 0; t < tabs.length; t++) {
      removeClass(tabs[t], "active");
    }
  }
  if (btn) addClass(btn, "active");

  var cols = grid.getElementsByTagName("div");
  var i, el, itemCat;
  for (i = 0; i < cols.length; i++) {
    el = cols[i];
    if (hasClass(el, "menu-col")) {
      itemCat = el.getAttribute("data-cat");
      el.style.display = (cat === "all" || itemCat === cat) ? "block" : "none";
    }
  }
}

/* ---------- Copy Phone Number ---------- */
function copyNumber() {
  var phone = "09282793633";
  var btn = document.getElementById("copyBtn");
  var copied = false;

  if (window.clipboardData && window.clipboardData.setData) {
    try {
      window.clipboardData.setData("Text", phone);
      copied = true;
    } catch (e) {}
  }

  if (!copied && document.execCommand) {
    try {
      var temp = document.createElement("textarea");
      temp.value = phone;
      temp.style.position = "fixed";
      temp.style.left = "-9999px";
      document.body.appendChild(temp);
      temp.select();
      if (temp.setSelectionRange) temp.setSelectionRange(0, 9999);
      copied = document.execCommand("copy");
      document.body.removeChild(temp);
    } catch (e2) {}
  }

  if (!copied) {
    window.prompt("Copy phone number:", phone);
    return;
  }

  if (btn) {
    var oldText = btn.innerHTML;
    btn.innerHTML = "Copied!";
    window.setTimeout(function () { btn.innerHTML = oldText; }, 1800);
  }
}

/* ---------- Collab Form ---------- */
function submitCollab(e) {
  if (e && e.preventDefault) e.preventDefault();
  else if (window.event) window.event.returnValue = false;

  var status = document.getElementById("collabStatus");
  if (status) status.style.display = "block";
  var form = document.getElementById("collabForm");
  if (form && form.reset) form.reset();
  return false;
}

/* ---------- Admin Portal Logic ---------- */
function initAdminPortal() {
  var loginBox = document.getElementById("adminLoginBox");
  var panelBox = document.getElementById("adminPanelBox");
  if (!loginBox || !panelBox) return;

  if (storageGet(SESSION_KEY) === "1") {
    loginBox.style.display = "none";
    panelBox.style.display = "block";
    renderAdminForm();
  } else {
    loginBox.style.display = "block";
    panelBox.style.display = "none";
  }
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
    initAdminPortal();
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
  initAdminPortal();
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
    msg.innerHTML = "Hours saved! Open Store Hours to see the updated schedule.";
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

/* ---------- Safe Onload ---------- */
function addLoadEvent(fn) {
  if (window.addEventListener) {
    window.addEventListener("load", fn, false);
  } else if (window.attachEvent) {
    window.attachEvent("onload", fn);
  } else {
    var prev = window.onload;
    window.onload = function () {
      if (typeof prev === "function") prev();
      fn();
    };
  }
}

addLoadEvent(function () {
  renderHoursTable();
  fetchWeeklyHolidays();
  initAdminPortal();
});

/* ---------- Multi-Page Admin Portal Support ---------- */
function checkAdminAuth() {
  var path = window.location.pathname || "";
  var isDashboard = path.indexOf("dashboard.html") > -1;
  var isLogin = path.indexOf("admin/index.html") > -1 || (path.indexOf("/admin/") > -1 && !isDashboard);
  var loggedIn = (storageGet(SESSION_KEY) === "1");

  if (isDashboard) {
    if (!loggedIn) {
      window.location.href = "index.html";
      return;
    }
    renderAdminForm();
  } else if (isLogin && loggedIn) {
    window.location.href = "dashboard.html";
  }
}

function adminLoginRedirect(e) {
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

function adminLogoutRedirect() {
  storageRemove(SESSION_KEY);
  window.location.href = "index.html";
}

addLoadEvent(checkAdminAuth);
