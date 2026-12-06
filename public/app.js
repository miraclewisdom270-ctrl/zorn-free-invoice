(function () {
  "use strict";

  const STORE_KEY = "zorn-free-invoice.saved.v1";
  const DRAFT_KEY = "zorn-free-invoice.draft.v1";

  const $ = (id) => document.getElementById(id);
  const fieldIds = [
    "bizName", "bizEmail", "bizPhone", "bizAddress",
    "clientName", "clientEmail", "clientAddress",
    "invNumber", "currency", "invDate", "dueDate",
    "taxRate", "discountRate", "notes", "payment"
  ];

  let items = [];

  /* ---------- helpers ---------- */
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeNum(v) {
    const n = parseFloat(v);
    return isFinite(n) ? n : 0;
  }

  function todayISO() {
    const d = new Date();
    const tz = d.getTimezoneOffset() * 60000;
    return new Date(d - tz).toISOString().slice(0, 10);
  }

  function addDaysISO(iso, days) {
    const d = iso ? new Date(iso) : new Date();
    d.setDate(d.getDate() + days);
    const tz = d.getTimezoneOffset() * 60000;
    return new Date(d - tz).toISOString().slice(0, 10);
  }

  function formatDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return iso;
    return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  }

  function money(value, currency) {
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: currency || "USD",
        maximumFractionDigits: 2
      }).format(value);
    } catch (e) {
      return value.toFixed(2);
    }
  }

  function nextInvoiceNumber() {
    const d = new Date();
    const stamp =
      d.getFullYear().toString() +
      String(d.getMonth() + 1).padStart(2, "0") +
      String(d.getDate()).padStart(2, "0");
    return "INV-" + stamp + "-" + String(Math.floor(Math.random() * 900) + 100);
  }

  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function track(event) {
    try {
      if (!/^https?:$/.test(location.protocol)) return;
      const payload = JSON.stringify({ event: event, path: location.pathname });
      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/track", new Blob([payload], { type: "application/json" }));
      } else {
        fetch("/api/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true
        }).catch(() => {});
      }
    } catch (e) {}
  }

  /* ---------- collect ---------- */
  function collect() {
    const data = {};
    fieldIds.forEach((id) => {
      const el = $(id);
      data[id] = el ? el.value : "";
    });
    data.items = items.map((it) => ({
      desc: it.desc,
      qty: safeNum(it.qty),
      rate: safeNum(it.rate)
    }));
    return data;
  }

  function apply(data) {
    if (!data) return;
    fieldIds.forEach((id) => {
      if (data[id] != null && $(id)) $(id).value = data[id];
    });
    items = Array.isArray(data.items) && data.items.length
      ? data.items.map((it) => ({ desc: it.desc || "", qty: it.qty || 0, rate: it.rate || 0 }))
      : [{ desc: "", qty: 1, rate: 0 }];
    renderItems();
    renderInvoice();
    saveDraft();
  }

  /* ---------- items UI ---------- */
  function renderItems() {
    const wrap = $("items");
    wrap.innerHTML = "";
    items.forEach((it, idx) => {
      const row = document.createElement("div");
      row.className = "item-row";
      row.innerHTML =
        '<input class="desc" type="text" placeholder="Description" />' +
        '<input class="qty" type="number" min="0" step="1" placeholder="Qty" />' +
        '<input class="rate" type="number" min="0" step="0.01" placeholder="Rate" />' +
        '<button type="button" class="item-remove" title="Remove item" aria-label="Remove item">&times;</button>';
      const desc = row.querySelector(".desc");
      const qty = row.querySelector(".qty");
      const rate = row.querySelector(".rate");
      desc.value = it.desc;
      qty.value = it.qty;
      rate.value = it.rate;

      desc.addEventListener("input", () => { items[idx].desc = desc.value; renderInvoice(); saveDraft(); });
      qty.addEventListener("input", () => { items[idx].qty = safeNum(qty.value); renderInvoice(); saveDraft(); });
      rate.addEventListener("input", () => { items[idx].rate = safeNum(rate.value); renderInvoice(); saveDraft(); });
      row.querySelector(".item-remove").addEventListener("click", () => {
        items.splice(idx, 1);
        if (!items.length) items.push({ desc: "", qty: 1, rate: 0 });
        renderItems();
        renderInvoice();
        saveDraft();
      });
      wrap.appendChild(row);
    });
  }

  /* ---------- totals ---------- */
  function computeTotals(data) {
    const subtotal = data.items.reduce((s, it) => s + safeNum(it.qty) * safeNum(it.rate), 0);
    const discount = subtotal * (safeNum(data.discountRate) / 100);
    const taxable = Math.max(0, subtotal - discount);
    const tax = taxable * (safeNum(data.taxRate) / 100);
    const total = taxable + tax;
    return { subtotal, discount, tax, total };
  }

  /* ---------- invoice render ---------- */
  function renderInvoice() {
    const data = collect();
    const cur = data.currency || "USD";
    const t = computeTotals(data);

    const fromLines = [data.bizEmail, data.bizPhone, data.bizAddress].filter(Boolean).join("\n");
    const clientLines = [data.clientEmail, data.clientAddress].filter(Boolean).join("\n");

    let rows = "";
    data.items.forEach((it) => {
      if (!it.desc && !it.rate && !it.qty) return;
      const amount = safeNum(it.qty) * safeNum(it.rate);
      rows +=
        "<tr>" +
        '<td class="desc">' + (esc(it.desc) || "&mdash;") + "</td>" +
        '<td class="num">' + esc(it.qty) + "</td>" +
        '<td class="num">' + money(safeNum(it.rate), cur) + "</td>" +
        '<td class="num">' + money(amount, cur) + "</td>" +
        "</tr>";
    });
    if (!rows) {
      rows = '<tr><td class="desc" style="color:#94a3b8;">Add line items on the left</td>' +
        '<td class="num">—</td><td class="num">—</td><td class="num">—</td></tr>';
    }

    const totalsHtml =
      '<div class="inv-totals">' +
      '<div class="row"><span>Subtotal</span><span>' + money(t.subtotal, cur) + "</span></div>" +
      (safeNum(data.discountRate) > 0
        ? '<div class="row"><span>Discount (' + esc(data.discountRate) + '%)</span><span>-' + money(t.discount, cur) + "</span></div>"
        : "") +
      (safeNum(data.taxRate) > 0
        ? '<div class="row"><span>Tax (' + esc(data.taxRate) + '%)</span><span>' + money(t.tax, cur) + "</span></div>"
        : "") +
      '<div class="row grand"><span>Total</span><span>' + money(t.total, cur) + "</span></div>" +
      "</div>";

    const notesHtml =
      (data.notes || data.payment)
        ? '<div class="inv-notes">' +
          (data.notes
            ? '<div><div class="kicker">Notes</div><div class="body">' + esc(data.notes) + "</div></div>"
            : "<div></div>") +
          (data.payment
            ? '<div><div class="kicker">Payment instructions</div><div class="body">' + esc(data.payment) + "</div></div>"
            : "<div></div>") +
          "</div>"
        : "";

    $("invoice").innerHTML =
      '<div class="inv-head">' +
        '<div class="inv-from">' +
          '<div class="name">' + (esc(data.bizName) || "Your Business") + "</div>" +
          '<div class="meta">' + esc(fromLines) + "</div>" +
        "</div>" +
        '<div class="inv-title">' +
          '<div class="label">INVOICE</div>' +
          '<div class="meta">#' + (esc(data.invNumber) || "—") + "</div>" +
        "</div>" +
      "</div>" +
      '<div class="inv-meta">' +
        "<div><strong>Issue date</strong>" + formatDate(data.invDate) + "</div>" +
        "<div><strong>Due date</strong>" + formatDate(data.dueDate) + "</div>" +
        "<div><strong>Currency</strong>" + esc(cur) + "</div>" +
      "</div>" +
      '<div class="inv-billto">' +
        '<div class="kicker">Bill to</div>' +
        '<div class="who">' + (esc(data.clientName) || "Client name") + "</div>" +
        '<div class="det">' + esc(clientLines) + "</div>" +
      "</div>" +
      '<table class="inv-table">' +
        "<thead><tr>" +
          "<th>Description</th>" +
          '<th class="num">Qty</th>' +
          '<th class="num">Rate</th>' +
          '<th class="num">Amount</th>' +
        "</tr></thead>" +
        "<tbody>" + rows + "</tbody>" +
      "</table>" +
      totalsHtml +
      notesHtml;
  }

  /* ---------- draft autosave ---------- */
  let draftTimer = null;
  function saveDraft() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(collect())); } catch (e) {}
    }, 300);
  }

  /* ---------- saved invoices ---------- */
  function getSaved() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }
  function setSaved(list) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function saveInvoice() {
    const data = collect();
    if (!data.invNumber) data.invNumber = nextInvoiceNumber();
    $("invNumber").value = data.invNumber;
    const list = getSaved();
    const existing = list.findIndex((x) => x.data.invNumber === data.invNumber);
    const entry = { savedAt: Date.now(), data };
    if (existing >= 0) list[existing] = entry;
    else list.unshift(entry);
    setSaved(list.slice(0, 60));
    renderInvoice();
    toast("Invoice saved on this device");
    track("save");
  }

  /* ---------- load menu ---------- */
  let loadMenu = null;
  function closeLoadMenu() {
    if (loadMenu) {
      loadMenu.remove();
      loadMenu = null;
      document.removeEventListener("click", onDocClick, true);
    }
  }
  function onDocClick(e) {
    if (loadMenu && !loadMenu.contains(e.target)) closeLoadMenu();
  }
  function openLoadMenu() {
    closeLoadMenu();
    const list = getSaved();
    const menu = document.createElement("div");
    menu.style.cssText =
      "position:absolute;z-index:40;background:#fff;border:1px solid #e2e8f0;border-radius:12px;" +
      "box-shadow:0 16px 40px rgba(15,23,42,.15);padding:8px;min-width:260px;max-width:320px;";

    if (!list.length) {
      menu.innerHTML = '<div style="padding:10px;font-size:13px;color:#64748b;">No saved invoices yet. Click Save first.</div>';
    } else {
      list.forEach((entry) => {
        const d = entry.data;
        const row = document.createElement("button");
        row.type = "button";
        row.style.cssText =
          "display:flex;justify-content:space-between;gap:10px;width:100%;text-align:left;" +
          "background:none;border:none;padding:9px 10px;border-radius:8px;cursor:pointer;font-family:inherit;";
        const title = (d.clientName || "Untitled client") + " · " + (d.invNumber || "");
        const when = new Date(entry.savedAt).toLocaleDateString();
        row.innerHTML =
          '<span style="font-size:13px;font-weight:600;color:#0f172a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' +
          esc(title) + "</span>" +
          '<span style="font-size:11px;color:#94a3b8;white-space:nowrap;">' + esc(when) + "</span>";
        row.addEventListener("mouseenter", () => (row.style.background = "#f1f5f9"));
        row.addEventListener("mouseleave", () => (row.style.background = "none"));
        row.addEventListener("click", () => {
          apply(d);
          closeLoadMenu();
          toast("Loaded " + (d.invNumber || "invoice"));
        });
        menu.appendChild(row);
      });
    }

    document.body.appendChild(menu);
    const rect = $("btnLoad").getBoundingClientRect();
    menu.style.top = rect.bottom + window.scrollY + 6 + "px";
    menu.style.left = Math.max(10, rect.right - menu.offsetWidth) + window.scrollX + "px";
    loadMenu = menu;
    setTimeout(() => document.addEventListener("click", onDocClick, true), 0);
  }

  /* ---------- new / reset ---------- */
  function newInvoice() {
    items = [{ desc: "", qty: 1, rate: 0 }];
    fieldIds.forEach((id) => { if ($(id)) $(id).value = ""; });
    $("bizName").value = "Your Business";
    $("currency").value = "NGN";
    $("taxRate").value = "0";
    $("discountRate").value = "0";
    $("invDate").value = todayISO();
    $("dueDate").value = addDaysISO(todayISO(), 14);
    $("invNumber").value = nextInvoiceNumber();
    renderItems();
    renderInvoice();
    saveDraft();
    toast("New invoice started");
  }

  /* ---------- init ---------- */
  function init() {
    // defaults
    $("invDate").value = todayISO();
    $("dueDate").value = addDaysISO(todayISO(), 14);
    $("invNumber").value = nextInvoiceNumber();
    items = [{ desc: "", qty: 1, rate: 0 }];

    // restore draft if present
    let draft = null;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      draft = raw ? JSON.parse(raw) : null;
    } catch (e) { draft = null; }

    if (draft && Array.isArray(draft.items)) {
      apply(draft);
    } else {
      renderItems();
      renderInvoice();
    }

    // live updates for all fields
    fieldIds.forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("input", () => { renderInvoice(); saveDraft(); });
      el.addEventListener("change", () => { renderInvoice(); saveDraft(); });
    });

    // buttons
    $("btnAddItem").addEventListener("click", () => {
      items.push({ desc: "", qty: 1, rate: 0 });
      renderItems();
      renderInvoice();
      saveDraft();
      const last = $("items").querySelector(".item-row:last-child .desc");
      if (last) last.focus();
    });
    $("btnSave").addEventListener("click", saveInvoice);
    $("btnLoad").addEventListener("click", openLoadMenu);
    $("btnNew").addEventListener("click", newInvoice);
    $("btnPrint").addEventListener("click", () => { track("download"); window.print(); });
    $("btnClearAll").addEventListener("click", (e) => {
      e.preventDefault();
      if (!confirm("Delete all saved invoices and the current draft? This cannot be undone.")) return;
      try {
        localStorage.removeItem(STORE_KEY);
        localStorage.removeItem(DRAFT_KEY);
      } catch (err) {}
      newInvoice();
      toast("All saved data cleared");
    });

    // keyboard shortcut: Ctrl/Cmd+S saves
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveInvoice();
      }
    });

    // PWA
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
