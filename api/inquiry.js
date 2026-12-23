// Emails each form submission through Resend. Set RESEND_API_KEY,
// LEAD_TO_EMAIL and LEAD_FROM_EMAIL in Vercel, then redeploy.
const FIELDS = ["kind", "name", "email", "trip", "destination", "when", "travelers", "budget", "notes", "source"];

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!String(req.headers["content-type"] || "").includes("application/json"))
    return res.status(415).json({ error: "Please enable JavaScript and submit the form again." });
  const b = req.body && typeof req.body === "object" ? req.body : {};
  if (b.company) return res.status(200).json({ ok: true }); // bot trap
  const email = String(b.email || "").trim();
  if (!String(b.name || "").trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || b.consent !== "yes")
    return res.status(400).json({ error: "Name, email and consent are required." });

  const { RESEND_API_KEY, LEAD_TO_EMAIL, LEAD_FROM_EMAIL } = process.env;
  if (!RESEND_API_KEY || !LEAD_TO_EMAIL || !LEAD_FROM_EMAIL) {
    console.error("Lead form is not configured");
    return res.status(503).json({ error: "Form not configured" });
  }
  const text = FIELDS.map(k => `${k}: ${String(b[k] ?? "").slice(0, 2000)}`).join("\n");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: LEAD_FROM_EMAIL, to: [LEAD_TO_EMAIL], reply_to: email,
      subject: b.kind === "advisor" ? "New advisor application" : "New trip request", text }),
  });
  if (!r.ok) { console.error("Resend failed", r.status); return res.status(502).json({ error: "Send failed" }); }
  return res.status(200).json({ ok: true });
}
