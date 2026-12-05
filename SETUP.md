# Clinora — how to put it live

About 20 minutes, once. Everything is on free plans you already use.

You'll do three things: turn on the website, create the backend, then add yourself as a test spa.

---

## Step 1 — Website (GitHub Pages)

1. On github.com/orisbuilds/clinora open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, branch **main**, folder **/ (root)** → **Save**.
3. In **Custom domain** type `clinora.trychairside.com` → **Save**. (The `CNAME` file is already in the repo.)

## Step 2 — Point the subdomain (Cloudflare DNS)

In Cloudflare → **trychairside.com → DNS → Records → Add record**:

| Type | Name | Target | Proxy |
| --- | --- | --- | --- |
| CNAME | `clinora` | `orisbuilds.github.io` | **DNS only** (grey cloud), same as Chairside |

After a few minutes, go back to GitHub **Settings → Pages** and tick **Enforce HTTPS** once it lets you.

## Step 3 — Backend (Cloudflare Worker + database)

Open Terminal and run these one at a time:

```
cd ~/Desktop
git clone https://github.com/orisbuilds/clinora.git
cd clinora/api
npm install
npx wrangler login
npx wrangler d1 create clinora
```

The last command prints a `database_id`. Open `clinora/api/wrangler.toml` and paste it in place of
`PASTE_THE_ID_FROM_wrangler_d1_create_HERE`. Then:

```
npx wrangler d1 execute clinora --remote --file=./schema.sql
npx wrangler deploy
npx wrangler secret put ADMIN_TOKEN
npx wrangler secret put RESEND_API_KEY
```

- **ADMIN_TOKEN**: make up a NEW long code for Clinora (not your Chairside one). This is what you type on the admin page. Save it in your password manager.
- **RESEND_API_KEY**: the same Resend key Chairside uses.

Then in the Cloudflare dashboard → **Workers & Pages → clinora-api → Settings → Variables and Secrets**, add two plain-text variables:

| Name | Value |
| --- | --- |
| `FROM_EMAIL` | `Clinora <alerts@trychairside.com>` |
| `SITE_URL` | `https://clinora.trychairside.com` |

Check it's alive: https://clinora-api.orisbuilds.workers.dev/api/health should show `{"ok":true,"service":"clinora"}`.

## Step 4 — Test with yourself

1. Open `https://clinora.trychairside.com/admin.html`, enter your admin code.
2. **+ Add client** → spa name "Clinora Test", your own email, any Google review link → **Create account**.
3. Check your inbox for the welcome email (password + QR).
4. Log in at `/dashboard.html`, scan the QR with your phone, tap 😕 and send a note. You should get a "New private feedback" email, and the note appears on the dashboard.
5. Try **Pause** on the admin page: the scan link and login should stop working. **Resume** turns them back on.
6. When done, **Remove…** the test spa.

If login ever shows a Cloudflare error (CPU limit), tell Claude: the password-strength setting can be lowered.

---

## Day to day

- **New spa:** admin page → **+ Add client**. The welcome email goes out automatically; copy the password shown into your tracker.
- **Pilot ending:** the **Pilot ends** column turns yellow ("bill now") after 30 days. Send the PayPal link.
- **Not paying:** **Pause** (nothing is deleted). **Remove…** only if they're gone for good.
- **Lost password:** **Reset password** emails them a new one.

## Deploying code changes later

```
cd ~/Desktop/clinora && git pull
cd api && npx wrangler deploy
```

Website changes go live by themselves when they're pushed to GitHub.
