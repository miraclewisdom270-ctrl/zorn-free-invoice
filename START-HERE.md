# Zorn Free Invoice — Start Here

**Saved state:** branch `main`, folder `C:\Users\NEW USER\Downloads\make-money`

> You have a complete, working website. It is **not live yet**. Part 1 puts it online. Part 2 gets visitors. Part 3 makes money.

---

## 0) What you already have

- Free invoice generator: live totals, save/load, autosave draft, PDF via print, PWA (installable).
- Pages: Home, About, Contact, Blog + 3 articles, Terms, Privacy, Cookies, Disclaimer, Refund.
- Secure owner dashboard at `/admin`: login, contact messages, page views, PDF downloads, invoices saved, private notes, CSV export.
- Backend: Netlify Functions + Netlify Blobs (real server-side storage).
- SEO files: `sitemap.xml`, `robots.txt`, meta tags.
- **Not done yet:** GitHub push, Netlify deploy, environment variables, custom domain, AdSense.

**Security:** your password is never in the code. Only a scrypt hash is stored, in Netlify's environment variables. Never share the password or commit a `.env` file.

---

# Part 1 — Put it online (about 30–45 minutes)

## 1.1 Create accounts (free)

- GitHub: https://github.com/signup
- Netlify: https://app.netlify.com — choose **Sign up with GitHub** (easiest).

## 1.2 Push your code to GitHub

Open PowerShell in the project folder:

```powershell
cd "C:\Users\NEW USER\Downloads\make-money"
git status
```

Create an **empty** repository at https://github.com/new:

- Name: `zorn-free-invoice`
- Public or Private (either works)
- **Do NOT** add a README, .gitignore, or license (keep it empty).

Then run (replace `YOUR-USERNAME`):

```powershell
git remote add origin https://github.com/YOUR-USERNAME/zorn-free-invoice.git
git push -u origin main
```

- A browser window opens to sign in. If it asks for a password, use a **Personal Access Token**:
  GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token → tick `repo` → copy it.
- If you see `remote origin already exists`:
  `git remote set-url origin https://github.com/YOUR-USERNAME/zorn-free-invoice.git`
- If push is rejected because the repo already has a README: create a new **empty** repo and redo.

## 1.3 Import into Netlify

1. app.netlify.com → **Add new site** → **Import an existing project**.
2. **GitHub** → authorize → choose `zorn-free-invoice`.
3. Build settings (Netlify reads `netlify.toml`):
   - **Build command:** leave empty (delete anything auto-filled).
   - **Publish directory:** `public`
   - Functions directory: `netlify/functions`
4. Click **Deploy site**.

You get a URL like `https://random-name-123.netlify.app`.

Change it to something clean: **Site configuration → Site details → Change site name** (e.g. `zorn-free-invoice`).

## 1.4 Create your password + set environment variables

In PowerShell:

```powershell
npm run secrets "YourStrongPasswordHere"
```

If your password contains `$`, use single quotes: `npm run secrets 'pa$$word'`.

It prints three lines. In Netlify: **Site configuration → Environment variables → Add a variable** (scope: **Functions**):

| Key | Value |
|---|---|
| `ADMIN_EMAIL` | `enukasolomon@gmail.com` |
| `ADMIN_PASSWORD_HASH` | the `scrypt$...` line |
| `SESSION_SECRET` | the long hex line |

Then: **Deploys → Trigger deploy → Clear cache and deploy site**.

> Keep the password somewhere safe. I never see it and it is not stored anywhere in the project.

## 1.5 Test everything

1. Open `https://YOUR-SITE.netlify.app` — use the generator, click **Download PDF**.
2. Open the Contact page and send a test message.
3. Open `https://YOUR-SITE.netlify.app/admin` — log in with your email + password.
4. You should see 1 unread message and stats above zero. Mark it read, then delete it.
5. Log out and log back in.

## 1.6 Fix the domain in the SEO files

Replace `https://your-site.netlify.app` with your real URL in:

- `public/sitemap.xml`
- `public/robots.txt`

Then:

```powershell
git add public/sitemap.xml public/robots.txt
git commit -m "Set live domain"
git push
```

Netlify redeploys automatically. (Or send me the URL and I'll do it.)

## 1.7 Optional but recommended: custom domain

- Buy a `.com` (about $10/year) at Namecheap, Porkbun, or Cloudflare.
- Netlify → **Domain management → Add a domain** → follow the DNS steps → HTTPS is automatic.
- Update `sitemap.xml` and `robots.txt` again with the domain.

A custom domain looks more trustworthy and helps with AdSense approval.

## 1.8 Troubleshooting

| Problem | Fix |
|---|---|
| Admin says "Server not configured" | Env vars missing or wrong scope. Add them, then **Clear cache and deploy**. |
| Login says invalid email/password | Email must be `enukasolomon@gmail.com`. Regenerate the hash if unsure. |
| Contact form opens your email app | Functions aren't deployed or `/api/contact` errored. Check the deploy log / Functions logs. |
| `/admin` shows 404 | Try `/admin.html`; confirm `public/admin.html` exists in the repo. |
| Old version keeps showing | Hard refresh (Ctrl+F5). The service worker updates itself. |
| Deploy fails | Send me the deploy log. |

---

# Part 2 — How people find it (it is a website, not an app)

## 2.1 "Why isn't it on Play Store?"

Play Store is a store for **Android apps**. Your product is a **website** — people open it with a link, exactly like Google or Amazon. You do **not** need Play Store to earn money.

It is also a **PWA** (installable web app):

- Android Chrome: menu → **Add to Home screen**
- iPhone Safari: Share → **Add to Home Screen**

It then gets an icon and opens full-screen like an app.

If you *later* want it on Play Store, wrap the site as a Trusted Web Activity using https://www.pwabuilder.com or Bubblewrap. That needs a one-time **$25** Google Play developer account and a review. Do this only after the site has traffic.

## 2.2 Get indexed by Google (Week 1)

1. https://search.google.com/search-console → Add property → **URL prefix** → paste your Netlify URL → verify.
2. **Sitemaps** → submit `sitemap.xml`.
3. **URL Inspection** → paste your homepage → **Request indexing**.
4. Do the same at https://www.bing.com/webmasters.
5. Optional: add Google Analytics 4 later. The dashboard already shows basic stats.

Indexing can take days to weeks. Keep adding original content.

## 2.3 Content that ranks (Weeks 2–8)

Target Nigeria-specific, low-competition searches:

- free invoice generator Nigeria
- invoice template Nigeria
- how to write an invoice in Nigeria
- VAT invoice Nigeria
- invoice vs receipt vs quotation
- invoice for freelancers Nigeria
- receipt template Nigeria

Publish 1–2 original articles per week. Each article should:

- answer one question fully
- link to the generator and 1–2 other articles
- have a clear title and meta description
- be added to `sitemap.xml`

## 2.4 Social + communities (start Day 1)

- **TikTok / YouTube Shorts / Instagram Reels:** 20–40 second tips ("How to invoice a client in 60 seconds", "3 invoice mistakes Nigerian freelancers make"). Link in bio.
- **Pinterest:** pin invoice template images. Very strong for templates.
- **WhatsApp:** status + relevant groups (freelancers, SMEs, students). Be genuinely helpful, don't spam.
- **Facebook groups:** Nigerian entrepreneurs, freelancers, small business owners.
- **LinkedIn:** tips for freelancers and agencies.
- **Nairaland:** business/finance sections — answer questions, link when useful.
- **Reddit:** r/Nigeria, r/smallbusiness, r/freelance — follow each community's rules.
- **Quora:** answer "how do I create an invoice" questions.

## 2.5 Directories & backlinks

- Product Hunt launch (free)
- AlternativeTo.net listing
- Toolify / startup directories
- Guest posts on small-business blogs
- Local business associations and co-working spaces

## 2.6 Offline

- QR code on business cards/flyers pointing to your site
- Tell market associations, church/community business groups, co-working spaces

## 2.7 Paid ads (only later)

Do not buy Google/Meta ads until the site converts and you know your numbers. Ad revenue per visitor is small, so paid traffic can lose money.

---

# Part 3 — How you make money

## 3.1 Google AdSense (main, slow)

1. The site must be **live**, with original content, navigation, About, Contact, and a **privacy policy** (you have these).
2. Apply at https://adsense.google.com with your Netlify URL and **Nigeria** as the payment country.
3. Add the AdSense script to your pages' `<head>`, verify ownership, create ad units, and paste the slot IDs.
4. Update `public/ads.txt` with the line AdSense gives you, for example:
   `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`
5. Add an AdSense/cookies section to Privacy + Cookies (ask me and I'll do it).
6. Approval can take days to weeks. Rejection is common for new or thin sites — add more original articles and reapply.

**Reality:** Nigerian traffic RPM is often low (roughly $0.5–$3 per 1,000 pageviews). AdSense pays out at **$100**.

| Visitors/day | Monthly pageviews | At $1 RPM | At $3 RPM |
|---|---|---|---|
| 100 | ~3,000 | ~$3 | ~$9 |
| 500 | ~15,000 | ~$15 | ~$45 |
| 1,000 | ~30,000 | ~$30 | ~$90 |
| 3,000 | ~90,000 | ~$90 | ~$270 |

Never click your own ads or buy traffic — it is a permanent ban.

## 3.2 Affiliate marketing (faster)

Recommend tools you genuinely use, and disclose the affiliate link:

- Invoicing/accounting: FreshBooks, Zoho Invoice, QuickBooks, Wave
- Payments: Paystack, Flutterwave, Stripe
- Freelance marketplaces: Fiverr, Upwork

Write comparison articles ("Best invoicing apps for Nigerian freelancers") and link out.

## 3.3 Sell templates / digital products

- Invoice packs (Word, Excel, Google Docs/Sheets) for Nigerian freelancers.
- Sell on **Selar** (Nigeria) or **Gumroad**.
- Price about ₦2,000–₦10,000 per pack; bundle into a "Freelancer Finance Kit".
- Add a "Get the premium templates" button on the site.

## 3.4 Sell a service

- "I'll design your branded invoice template" — Fiverr, Upwork, or WhatsApp.
- Set up invoicing for small businesses.
- Bookkeeping referrals (commission).

## 3.5 Sponsored posts

Local fintech/accounting tools may pay for a review or placement once you have traffic.

## 3.6 Email list (later)

Offer a free template in exchange for an email (e.g. MailerLite). Sell templates/services to the list.

## 3.7 YouTube/TikTok

Monetize the videos too, and use them to drive traffic to the site.

## 3.8 What NOT to do

- No fake or paid traffic for AdSense.
- No clicking your own ads.
- No misleading claims or copied content.
- Don't put ads over the generator buttons (bad UX and policy risk).

## 3.9 Tax & records (Nigeria)

Keep records of AdSense, affiliate, and template income. Register with FIRS as required. Talk to an accountant when income grows.

---

# Part 4 — 30-day launch checklist

**Week 1**

- [ ] Push to GitHub
- [ ] Deploy on Netlify
- [ ] Set env vars + redeploy
- [ ] Test site, contact form, admin
- [ ] Fix sitemap/robots with the real URL
- [ ] Google Search Console + Bing → submit sitemap
- [ ] Create TikTok / Instagram / LinkedIn / Pinterest accounts

**Week 2**

- [ ] Publish 2 articles
- [ ] Post 5 short videos
- [ ] Share in 5 relevant groups (no spam)
- [ ] Apply for AdSense (or wait until 8–10 articles)
- [ ] Add Google Analytics (optional)

**Week 3**

- [ ] Publish 2 more articles
- [ ] Product Hunt / AlternativeTo listing
- [ ] 3 Quora/Reddit/Nairaland answers
- [ ] Build a premium template pack

**Week 4**

- [ ] Review dashboard stats: which pages get views?
- [ ] Double down on the best content
- [ ] List templates on Selar/Gumroad
- [ ] Reapply to AdSense if rejected
- [ ] Plan next month's content

---

# Part 5 — Daily 15-minute routine

- Check the dashboard (messages, views)
- Post one tip/short video
- Answer one question in a community
- Write 100 words toward the next article
- Reply to messages within 24 hours

---

# Part 6 — Security & maintenance

- Never share your admin password; it lives only in Netlify env vars.
- Never commit `.env`.
- Update npm dependencies occasionally.
- Watch Netlify usage (the free tier is plenty at first).
- Back up: the GitHub repo is your backup.
- Update Privacy/Cookies when you add AdSense/Analytics (NDPR/GDPR).
- To change your password: regenerate the hash, update `ADMIN_PASSWORD_HASH`, then redeploy.

---

# Part 7 — Quick reference

- Local folder: `C:\Users\NEW USER\Downloads\make-money`
- Site files: `public/`
- Backend: `netlify/functions/`
- Auth: `netlify/lib/auth.mjs`
- Admin: `https://YOUR-SITE.netlify.app/admin`
- Generate secrets: `npm run secrets "password"`
- Deploy: push to GitHub → Netlify auto-deploys
- Env vars: `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`

---

# Part 8 — When you're stuck

Tell me **"continue invoice site deploy"** and paste the exact error or a screenshot. I'll fix it.
