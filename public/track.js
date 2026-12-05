(function () {
  try {
    if (location.protocol !== "http:" && location.protocol !== "https:") return;
    var payload = JSON.stringify({ event: "pageview", path: location.pathname });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([payload], { type: "application/json" }));
    } else {
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true
      }).catch(function () {});
    }
  } catch (e) {}
})();
