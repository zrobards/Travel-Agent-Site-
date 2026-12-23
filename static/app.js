(() => {
  const q = new URLSearchParams(location.search);
  const tags = ["utm_source", "utm_medium", "utm_campaign"].filter(k => q.get(k)).map(k => `${k}=${q.get(k)}`).join("&");
  try { if (tags) sessionStorage.setItem("src", tags); } catch {}
  const trip = document.querySelector("select[name=trip]");
  if (trip && q.get("trip") && [...trip.options].some(o => o.value === q.get("trip"))) trip.value = q.get("trip");

  document.querySelectorAll("form[data-lead]").forEach(form => form.addEventListener("submit", async e => {
    e.preventDefault();
    const status = form.querySelector(".status"), button = form.querySelector("button");
    const data = Object.fromEntries(new FormData(form));
    data.kind = form.dataset.lead;
    try { data.source = sessionStorage.getItem("src") || tags; } catch { data.source = tags; }
    button.disabled = true; status.textContent = "Sending…";
    try {
      const r = await fetch("/api/inquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!r.ok) throw new Error();
      form.reset(); status.textContent = "Got it. We'll be in touch by email.";
    } catch {
      status.textContent = "Sorry, that did not send. Please try again later.";
    }
    button.disabled = false;
  }));
})();
