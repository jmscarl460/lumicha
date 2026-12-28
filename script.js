/* Lumicha Cafe - ES3/ES5 Legacy Compatible JS (IE 5.0-11, Old Safari, etc.) */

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

/* Store Hours Renderer */
function renderHours() {
  var table = document.getElementById("hoursTable");
  if (!table) return;

  var schedule = [
    { day: 1, name: "Monday", time: "12:30 PM - 8:30 PM", note: "", differ: false },
    { day: 2, name: "Tuesday", time: "12:30 PM - 8:30 PM", note: "", differ: false },
    { day: 3, name: "Wednesday", time: "12:30 PM - 8:30 PM", note: "Rizal Day", differ: true },
    { day: 4, name: "Thursday", time: "12:30 PM - 8:30 PM", note: "New Year's Eve", differ: true },
    { day: 5, name: "Friday", time: "2:00 PM - 8:30 PM", note: "New Year's Day", differ: true },
    { day: 6, name: "Saturday", time: "12:30 PM - 8:30 PM", note: "", differ: false },
    { day: 0, name: "Sunday", time: "12:30 PM - 8:30 PM", note: "", differ: false }
  ];

  var today = new Date().getDay();
  var html = "";
  var i, item, rowClass;

  for (i = 0; i < schedule.length; i++) {
    item = schedule[i];
    rowClass = "";
    if (item.day === today) rowClass += "today";
    if (i === schedule.length - 1) rowClass += (rowClass ? " " : "") + "last";

    html += "<tr" + (rowClass ? ' class="' + rowClass + '"' : "") + ">";
    html += "<td><strong>" + item.name + "</strong>";
    if (item.day === today) {
      html += '<span class="badge badge-today">Today</span>';
    }
    if (item.note) {
      html += '<span class="badge">' + item.note + "</span>";
    }
    html += "</td>";
    html += '<td class="hours-time">' + item.time;
    if (item.differ) {
      html += '<span class="note-small">Hours might differ</span>';
    }
    html += "</td></tr>";
  }

  table.innerHTML = html;
}

/* Menu Filter (Matcha / Hojicha / All) */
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
      if (cat === "all" || itemCat === cat) {
        el.style.display = "block";
      } else {
        el.style.display = "none";
      }
    }
  }
}

/* Cross-Browser Copy Phone Number (IE 5-11 + Old Safari + Modern) */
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
      if (temp.setSelectionRange) {
        temp.setSelectionRange(0, 9999);
      }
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
    window.setTimeout(function () {
      btn.innerHTML = oldText;
    }, 1800);
  }
}

/* Collab Form Handler */
function submitCollab(e) {
  if (e && e.preventDefault) {
    e.preventDefault();
  } else if (window.event) {
    window.event.returnValue = false;
  }

  var status = document.getElementById("collabStatus");
  if (status) {
    status.style.display = "block";
  }

  var form = document.getElementById("collabForm");
  if (form && form.reset) {
    form.reset();
  }
  return false;
}

/* Safe Onload Binding */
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

addLoadEvent(renderHours);
