# Easy Path Travel
Static, search-friendly site that sends travelers to independent travel advisors.

## Deploy
1. vercel.com → Add New → Project → import this repo → Deploy.
2. Settings → Environment Variables: `RESEND_API_KEY`, `LEAD_TO_EMAIL`, `LEAD_FROM_EMAIL`
   (the sender must be on a domain verified in Resend). Redeploy.
3. Send a test request from /find-an-advisor. Until step 2 is done the form shows an error.
4. With a custom domain, set `SITE_URL=https://yourdomain.com` and redeploy.
5. Enable Web Analytics, then submit /sitemap.xml in Google Search Console.

## Edit
- `site.config.mjs`: name, contact email, registration numbers, advisors
- `src/content.mjs`: trip pages, guides, FAQ

Build locally: `node build.mjs`

## Before taking real leads
Confirm seller-of-travel rules (including CA, FL, HI, WA) and have the privacy page reviewed.
