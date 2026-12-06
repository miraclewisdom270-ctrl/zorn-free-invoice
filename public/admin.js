(function () {
  "use strict";

  var $ = function (id) {
    return document.getElementById(id);
  };
  var state = {
    email: "",
    messages: [],
    stats: { totals: {}, daily: {}, paths: {} }
  };

  function api(path, options) {
    options = options || {};
    options.headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    options.credentials = "same-origin";
    return fetch(path, options).then(async function (res) {
      var data = null;
      try {
        data = await res.json();
      } catch (e) {
        data = null;
      }
      if (!res.ok) {
        var msg = (data && data.error) || "Request failed (" + res.status + ")";
        throw new Error(msg);
      }
      return data;
    });
  }

  function show(id) {
    ["loadingView", "loginView", "dashView"].forEach(function (v) {
      $(v).hidden = v !== id;
    });
  }

  function fmt(n) {
    if (n == null) return "0";
    return new Intl.NumberFormat().format(n);
  }

  function lastNDays(stats, event, days) {
    var total = 0;
    var now = Date.now();
    for (var i = 0; i < days; i++) {
      var d = new Date(now - i * 86400000).toISOString().slice(0, 10);
      if (stats.daily && stats.daily[d] && stats.daily[d][event]) {
        total += stats.daily[d][event];
      }
    }
    return total;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function renderStats() {
    var s = state.stats || { totals: {}, daily: {}, paths: {} };
    var t = s.totals || {};
    $("statViews").textContent = fmt(t.pageview);
    $("statDownloads").textContent = fmt(t.download);
    $("statSaves").textContent = fmt(t.save);
    $("statViews7").textContent = fmt(lastNDays(s, "pageview", 7)) + " in last 7 days";
    $("statDownloads7").textContent = fmt(lastNDays(s, "download", 7)) + " in last 7 days";
    $("statSaves7").textContent = fmt(lastNDays(s, "save", 7)) + " in last 7 days";

    var paths = s.paths || {};
    var rows = Object.keys(paths)
      .map(function (k) {
        return { path: k, count: paths[k] };
      })
      .sort(function (a, b) {
        return b.count - a.count;
      })
      .slice(0, 8);

    var el = $("pathsList");
    if (!rows.length) {
      el.innerHTML = '<p class="muted small">No traffic data yet.</p>';
      return;
    }
    el.innerHTML = rows
      .map(function (r) {
        return (
          '<div class="path-row"><span>' +
          esc(r.path) +
          "</span><span>" +
          fmt(r.count) +
          "</span></div>"
        );
      })
      .join("");
  }

  function renderMessages() {
    var list = state.messages || [];
    var unread = list.filter(function (m) {
      return !m.read;
    }).length;
    $("statUnread").textContent = fmt(unread);

    var el = $("messagesList");
    if (!list.length) {
      el.innerHTML =
        '<p class="muted small">No messages yet. They appear here when someone uses the contact form.</p>';
      return;
    }
    el.innerHTML = "";
    list.forEach(function (m) {
      var div = document.createElement("div");
      div.className = "msg" + (m.read ? "" : " unread");
      div.innerHTML =
        '<div class="msg-top">' +
        '<span class="msg-name">' +
        esc(m.name) +
        "</span>" +
        '<span class="msg-date">' +
        esc(new Date(m.createdAt).toLocaleString()) +
        "</span>" +
        "</div>" +
        '<a class="msg-email" href="mailto:' +
        esc(m.email) +
        '">' +
        esc(m.email) +
        "</a>" +
        '<div class="msg-body">' +
        esc(m.message) +
        "</div>" +
        '<div class="msg-actions">' +
        '<button type="button" data-act="' +
        (m.read ? "unread" : "read") +
        '" data-id="' +
        esc(m.id) +
        '">' +
        (m.read ? "Mark unread" : "Mark read") +
        "</button>" +
        '<button type="button" class="del" data-act="delete" data-id="' +
        esc(m.id) +
        '">Delete</button>' +
        "</div>";
      el.appendChild(div);
    });
  }

  function loadStats() {
    return api("/api/stats")
      .then(function (data) {
        state.stats = data || { totals: {}, daily: {}, paths: {} };
        renderStats();
      })
      .catch(function () {});
  }

  function loadMessages() {
    return api("/api/messages")
      .then(function (data) {
        state.messages = (data && data.messages) || [];
        renderMessages();
      })
      .catch(function (err) {
        $("messagesList").innerHTML =
          '<p class="admin-alert">Could not load messages: ' + esc(err.message) + "</p>";
      });
  }

  function loadNotes() {
    return api("/api/notes")
      .then(function (data) {
        if (data && data.notes) $("notesText").value = data.notes.text || "";
      })
      .catch(function () {});
  }

  function openDashboard(email) {
    state.email = email || "";
    $("welcome").textContent = "Signed in as " + (email || "owner") + ".";
    $("logoutBtn").hidden = false;
    show("dashView");
    loadStats();
    loadMessages();
    loadNotes();
  }

  function showLogin() {
    $("logoutBtn").hidden = true;
    show("loginView");
  }

  function handleLogin(e) {
    e.preventDefault();
    var btn = $("loginBtn");
    var err = $("loginError");
    err.hidden = true;
    var email = $("loginEmail").value.trim();
    var password = $("loginPassword").value;
    if (!email || !password) return;

    btn.disabled = true;
    btn.textContent = "Signing in…";
    api("/api/login", {
      method: "POST",
      body: JSON.stringify({ email: email, password: password })
    })
      .then(function (data) {
        $("loginPassword").value = "";
        openDashboard((data && data.email) || email);
      })
      .catch(function (e2) {
        err.textContent = e2.message || "Login failed.";
        err.hidden = false;
      })
      .finally(function () {
        btn.disabled = false;
        btn.textContent = "Sign in";
      });
  }

  function handleLogout() {
    api("/api/logout", { method: "POST" })
      .catch(function () {})
      .finally(function () {
        state = { email: "", messages: [], stats: { totals: {}, daily: {}, paths: {} } };
        showLogin();
      });
  }

  function saveNotes() {
    var status = $("notesStatus");
    var btn = $("saveNotesBtn");
    btn.disabled = true;
    status.textContent = "Saving…";
    api("/api/notes", {
      method: "PUT",
      body: JSON.stringify({ text: $("notesText").value })
    })
      .then(function (data) {
        var when =
          data && data.notes && data.notes.updatedAt
            ? new Date(data.notes.updatedAt).toLocaleString()
            : "just now";
        status.textContent = "Saved " + when;
      })
      .catch(function (e) {
        status.textContent = "Could not save: " + e.message;
      })
      .finally(function () {
        btn.disabled = false;
      });
  }

  function onMessageClick(e) {
    var btn = e.target.closest("button[data-act]");
    if (!btn) return;
    var id = btn.getAttribute("data-id");
    var action = btn.getAttribute("data-act");
    if (action === "delete" && !confirm("Delete this message permanently?")) return;
    api("/api/messages", {
      method: "POST",
      body: JSON.stringify({ id: id, action: action })
    })
      .then(loadMessages)
      .catch(function (err) {
        alert(err.message);
      });
  }

  function exportCsv() {
    var list = state.messages || [];
    if (!list.length) {
      alert("No messages to export.");
      return;
    }
    var head = ["Date", "Name", "Email", "Message", "Read"];
    var rows = list.map(function (m) {
      return [m.createdAt, m.name, m.email, m.message, m.read ? "yes" : "no"]
        .map(function (v) {
          return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
        })
        .join(",");
    });
    var csv = [head.join(",")].concat(rows).join("\r\n");
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "zorn-free-invoice-messages-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1000);
  }

  function init() {
    $("loginForm").addEventListener("submit", handleLogin);
    $("logoutBtn").addEventListener("click", handleLogout);
    $("refreshBtn").addEventListener("click", function () {
      loadMessages();
      loadStats();
    });
    $("exportBtn").addEventListener("click", exportCsv);
    $("saveNotesBtn").addEventListener("click", saveNotes);
    $("messagesList").addEventListener("click", onMessageClick);

    api("/api/session")
      .then(function (data) {
        if (data && data.authenticated) openDashboard(data.email);
        else showLogin();
      })
      .catch(function () {
        showLogin();
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
