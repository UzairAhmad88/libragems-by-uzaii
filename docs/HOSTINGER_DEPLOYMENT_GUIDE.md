# Hostinger Node.js Web App Deployment Manual
**Target Platform:** Hostinger Cloud / VPS Node.js Web App  
**Domain:** `https://libragems1.com/`  
**Node.js Runtime:** 20.x or 22.x LTS  
**Application Entrypoint:** `server.js`  

---

## 1. Prerequisites & Hostinger HPanel Configuration

### 1.1 Node.js Application Setup
1. Log in to **Hostinger HPanel** (`https://hpanel.hostinger.com/`).
2. Navigate to **Websites** -> Select `libragems1.com` -> **Node.js**.
3. Configure the Node.js environment:
   - **Node.js Version:** `20.x` or `22.x`
   - **Application Root:** `/` (or root where repository is cloned)
   - **Application Startup File:** `server.js`
   - **Application Mode:** `production`

---

## 2. Environment Variables Checklist (Build-Time vs. Runtime)

Add these key-value pairs in Hostinger HPanel **Environment Variables** before running a production build.

> [!IMPORTANT]
> **Build-Time vs. Runtime Rule:**
> - Variables prefixed with **`NEXT_PUBLIC_`** (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) are inlined into static HTML and browser JavaScript bundles **at build time (`npm run build`)**. Whenever you add or change any `NEXT_PUBLIC_*` variable, you **must re-run `npm run build` and restart Node.js** for changes to take effect.
> - **Server-only** variables (`SUPABASE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SMTP_PASSWORD`, `CRON_SECRET`, `RESEND_API_KEY`) are read **only on the server at runtime** and are never exposed to browser bundles. Restarting Node.js picks up runtime-only changes.

### 2.1 Public Build-Time Variables (`NEXT_PUBLIC_*`)

| Variable Name | Purpose | Example |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Live canonical website origin (used for canonicals, OG URLs, sitemaps, `robots.txt`) | `https://libragems1.com` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL | `https://kwlfjclyqpefmaqlsonu.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase public publishable key (`sb_publishable_...`) | `sb_publishable_...` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional legacy Supabase anon key fallback (if `PUBLISHABLE_KEY` is omitted) | `eyJhbGciOi...` |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Google Analytics 4 Measurement ID (`G-...`). Leave blank to disable analytics. | `G-XXXXXXXXXX` |
| `NEXT_PUBLIC_GA_ID` | Optional legacy GA4 variable fallback (used only if `NEXT_PUBLIC_GA_MEASUREMENT_ID` is unset) | `G-XXXXXXXXXX` |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Optional Google Search Console HTML meta verification token (complements the static HTML verification file) | `[verification-token]` |

### 2.2 Server-Only Runtime Variables (Strictly Secret)

| Variable Name | Purpose | Example |
|---|---|---|
| `NODE_ENV` | Next.js production mode | `production` |
| `PORT` | Internal listening port assigned by Hostinger | `3000` |
| `EMAIL_PROVIDER` | Outbound mail transport (`smtp`) | `smtp` |
| `SMTP_HOST` | Hostinger SMTP host | `smtp.hostinger.com` |
| `SMTP_PORT` | Hostinger SSL SMTP port | `465` |
| `SMTP_SECURE` | Enable TLS/SSL on port 465 | `true` |
| `SMTP_USER` | Corporate mailbox username | `info@libragems1.com` |
| `SMTP_PASSWORD` | Hostinger mailbox password | `[Your_Hostinger_Mailbox_Password]` |
| `SMTP_FROM_NAME` | Outbound email sender name | `Libra Gems & Trading Co.` |
| `SMTP_FROM_EMAIL` | Outbound email sender address | `info@libragems1.com` |
| `SUPABASE_SECRET_KEY` | **Server-only** Supabase secret key (`sb_secret_...`) for admin CRUD, media uploads & outbox | `sb_secret_...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional legacy **server-only** service role key fallback | `eyJhbGciOi...` |
| `CRON_SECRET` | Bearer secret authorizing `/api/cron/process-outbox` | `[random-32-char-secret]` |

> [!CAUTION]
> Never commit `SMTP_PASSWORD`, `SUPABASE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, or `CRON_SECRET` to git, and never prefix them with `NEXT_PUBLIC_`.

---

## 3. Git Deployment & Build Workflow

1. Pull approved `main` commit cleanly:
   ```bash
   git fetch origin main
   git checkout main
   git pull origin main
   ```
2. Install dependencies cleanly:
   ```bash
   npm ci
   ```
3. Ensure all `NEXT_PUBLIC_*` variables are exported / configured, then build standalone distribution:
   ```bash
   npm run build
   ```
   *(Compiles Next.js standalone mode and packages runtime dependencies into `.next/standalone/node_modules/`.)*
4. Restart the Node.js application from **Hostinger HPanel -> Node.js -> Restart**.

---

## 4. Google Analytics 4 Setup & Event Verification

### 4.1 Enabling GA4 Safely
1. Create or open a **GA4 Web Data Stream** for `https://libragems1.com` in Google Analytics.
2. Copy the Measurement ID (format `G-XXXXXXXXXX`) into `NEXT_PUBLIC_GA_MEASUREMENT_ID` in Hostinger HPanel.
3. Re-run `npm run build` and restart Node.js so Next.js injects the measurement ID cleanly.
4. Keep `NEXT_PUBLIC_GA_MEASUREMENT_ID` empty if you want analytics disabled (no external scripts are loaded when empty or invalid).

### 4.2 Privacy & Consent Notice
- GA4 loads with `anonymize_ip: true` and **never loads or fires events on `/admin/*` pages**.
- Client tracking helpers (`apps/web/src/lib/analytics/ga4.ts`) scrub potential PII (email addresses, telephone numbers) and never collect customer names, business emails, phone numbers, company names, or enquiry message text.
- **Consent Compliance Review Required:** Regulatory requirements for cookies and analytics consent (such as Thailand PDPA, EU GDPR, or UK ePrivacy rules) depend on your visitor regions and legal posture. Consult qualified legal counsel before enabling analytics for all regions, and add a consent banner if required by your target jurisdictions.

### 4.3 Live Verification via GA4 DebugView
1. Install the **Google Analytics Debugger** browser extension or open `https://libragems1.com` in an incognito browser with DevTools Network tab open (filtering for `google-analytics.com/g/collect`).
2. Open **Admin -> DebugView** inside Google Analytics 4.
3. Verify each event fires **once per action** with clean non-PII parameters:
   - `view_item_list`: Visit `/gemstones`, `/gemstones/rough`, or `/gemstones/cut`.
   - `view_item`: Visit a product page (e.g., `/gemstones/afghanistan-rubellite`) — should pass `item_id` (SKU), `item_name`, `item_category`, `item_variant`.
   - `contact_click`: Click `info@libragems1.com` in the footer or `/contact`.
   - `whatsapp_click`: Click the floating WhatsApp contact button on a public page.
   - `generate_lead`: Submit a test enquiry successfully on `/contact` — verify it fires **only** after a `200 OK` server response, never on validation failure or server error.
4. Visit `https://libragems1.com/admin/login` and verify zero `googletagmanager.com` / `google-analytics.com` requests occur.

---

## 5. Google Search Console Setup & Monitoring

The repository includes the Google verification HTML file at `apps/web/public/googleefa14636a4ebf6b2.html` (served at `https://libragems1.com/googleefa14636a4ebf6b2.html`). **Keep this file intact.**

### 5.1 Property Verification
1. Open [Google Search Console](https://search.google.com/search-console).
2. Prefer **Domain property** (`libragems1.com`) verified via **DNS TXT record** in your DNS manager so all subdomains/protocols (`www` 301 -> apex HTTPS) are monitored together.
3. For a URL-prefix property (`https://libragems1.com`), either verify using the existing HTML file (`googleefa14636a4ebf6b2.html`) or set `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` before building so the `<meta name="google-site-verification">` tag is emitted in `<head>`.

### 5.2 Sitemap Submission & Indexing Checks
1. In Google Search Console -> **Sitemaps**, submit:
   `https://libragems1.com/sitemap.xml`
2. Confirm status reads **Success** and discovered URLs cover public pages, category hubs (`/gemstones/rough`, `/cut`, `/mineral`, `/beads`), published gemstones, and insights — while zero `/admin` URLs appear.
3. Use **URL Inspection** to check indexing & canonical recognition for:
   - `https://libragems1.com`
   - `https://libragems1.com/gemstones`
   - `https://libragems1.com/gemstones/rough` and `/gemstones/cut`
   - Representative published product URLs and P1 `/insights/*` guides
4. Review **Performance -> Search Results** regularly to track organic queries, impressions, CTR, and landing pages. *Note: New Search Console properties and newly indexed pages typically require several days to a few weeks before click and impression metrics populate.*

---

## 6. Cron Job Configuration (Email Outbox Queue Worker)
To retry transient SMTP failures reliably, schedule a cron job in HPanel (**Advanced -> Cron Jobs**, schedule `*/5 * * * *`):
```bash
curl -X GET -H "Authorization: Bearer YOUR_CRON_SECRET" https://libragems1.com/api/cron/process-outbox
```

---

## 7. Post-Deployment Smoke Tests

Run these checks immediately after each release:

```bash
# 1. Apex HTTPS + Security Headers
curl -I https://libragems1.com/

# 2. Canonical www -> apex 301 redirect (no internal :3000 port leak)
curl -I https://www.libragems1.com/

# 3. Admin non-indexation header & robots meta check
curl -I https://libragems1.com/admin/login

# 4. Sitemap & Robots check
curl -s https://libragems1.com/robots.txt
curl -s https://libragems1.com/sitemap.xml | head -n 40
```

Confirm visually in Chrome/Edge:
- Homepage loads hero image crisp (`200`), golden diamond favicon displays cleanly, and clicking `Explore Gemstones` / category hubs works across mobile & desktop.
- Submitting `/contact` enquiry creates a DB record and delivers notification email to `info@libragems1.com` plus customer confirmation.
- Visiting `/admin/login` shows `<meta name="robots" content="noindex, nofollow, nocache">`, `X-Robots-Tag: noindex, nofollow, noarchive`, and zero GA4 tracking scripts.

---

## 8. Rollback Procedures

If an unexpected regression occurs after deployment:
1. Identify the last known-good commit SHA:
   ```bash
   git log -n 5 --oneline
   ```
2. Roll back to that commit cleanly:
   ```bash
   git checkout <previous-commit-sha>
   npm ci
   npm run build
   ```
3. Click **Restart** in Hostinger HPanel -> **Node.js**.
4. Note: Purely additive SQL migrations (`20261205000001_product_seo_fields.sql`) should **not** be dropped on rollback unless instructed; application queries remain backward-compatible across schema states.
