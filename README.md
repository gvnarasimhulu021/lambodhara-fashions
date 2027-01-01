# Lambodhara Fashions

Mobile-first React + Vite catalogue and admin dashboard for **Lambodhara Fashions, Vempalli**.
Runs entirely on static hosting (e.g. **Cloudflare Pages**) and talks directly from the browser to:

- **Supabase** — products, contact settings, visit counts, and admin authentication (`supabase.auth`)
- **Cloudinary** — unsigned image uploads (`upload_preset`), returning `secure_url` strings saved into Supabase `products.images`

No backend server, service_role key, or secret key is required. Only public publishable/anon credentials are used.

## Run locally

Requirements: Node.js 20 or newer and npm.

1. Install dependencies:

   ```powershell
   npm install
   ```

2. Copy `.env.example` to `.env` (`.env` is gitignored) and fill in your public frontend values:

   ```env
   VITE_SUPABASE_URL=https://cjlkeaoylgzaytrwxkar.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-publishable-or-anon-key
   VITE_CLOUDINARY_CLOUD_NAME=qyim19mi
   VITE_CLOUDINARY_UPLOAD_PRESET=lambodhara_unsigned
   ```

3. Set up Supabase tables and permissions:

   - Open **Supabase Dashboard → SQL Editor** and run `supabase-setup.sql`.
   - This grants privileges to `anon` / `authenticated`, adds RLS policies (public read of products/settings and visit inserts; authenticated admin writes), seeds `settings` row `id = 1`, and inserts starter products if `products` is empty.
   - **Already ran `supabase-setup.sql` earlier?** Run `supabase-settings-upgrade.sql` once instead — it adds the new dynamic website settings columns (`shop_name`, `hero_title`, etc.) to your existing `settings` row without touching your current numbers or products.

4. Create an admin login:

   - Open **Supabase Dashboard → Authentication → Users → Add user → Create new user**.
   - Enter an email and password (12+ characters) and enable **Auto Confirm User** (or confirm via email).
   - Sign in on the site via the **Admin login** button (`/admin`) using that email and password.

5. Cloudinary unsigned uploads:

   - In **Cloudinary Dashboard → Settings → Upload → Upload presets**, confirm the unsigned preset `lambodhara_unsigned` exists and allows image uploads.

6. Start the dev server:

   ```powershell
   npm run dev
   ```

   Open `http://localhost:5173`. Use **Admin login** in the header or footer to open `/admin`.

## Demo stock (21 items per category)

To test the storefront sections and the Admin category + stock filters with plenty of items:

1. Open **Supabase Dashboard → SQL Editor** and run `supabase-seed-stock.sql`.
2. It adds **21 Mens, 21 Womens and 21 Jewellery** items (63 total), with **17 in stock and 4 out of stock** in each category so every filter combination has results.
3. It is idempotent (checks `name` + `category` before inserting), so re-running it will never duplicate items, and it leaves your existing products and settings untouched. Images are hosted on Unsplash, so no Cloudinary uploads are needed for the demo data.

## Supabase tables

- `products`: `id`, `name`, `category` (`'Mens' | 'Womens' | 'Jewellery'`), `price`, `description`, `images` (`text[]` array of Cloudinary `secure_url` strings), `in_stock` (boolean), `created_at`
- `settings` (row `id = 1`, editable entirely from `/admin` → **Settings**):
  - Contact & WhatsApp: `whatsapp_number`, `contact_number`, `whatsapp_message_template` (`{product_name}`, `{price}`, `{url}` placeholders)
  - Shop Details: `shop_name`, `tagline`, `location`, `address`, `business_hours`, `instagram_url`
  - Storefront Content: `announcement_text` (empty hides the top bar), `hero_title`, `hero_subtitle`
  - Fetched once at startup by `SettingsProvider` (`src/settingsContext.jsx`); every field falls back to a sensible default when empty or loading. Saving runs `.upsert({ id: 1, ...fields })` and shows a green **"Saved successfully!"** banner.
- `visits`: `id`, `visited_at` (`timestamptz`)

Product URLs use the product `id` (`/item/:id`). Storefront category URLs (`/category/men`, `/category/women`, `/category/jewellery`) map to `Mens`, `Womens`, and `Jewellery` rows.

## Deploy on Cloudflare Pages

1. Push this project to GitHub (`.env` is gitignored and will **not** be pushed).
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, select your repository.
3. Configure the build:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Root directory:** set to `LambodharaFastions` if the project lives in a subfolder of your repo.
4. Under **Settings → Environment variables** (Production and Preview), add the four `VITE_*` variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`) with the same values as `.env`.
5. Redeploy after adding environment variables so Vite embeds them in the build.

`public/_redirects` (`/* /index.html 200`) is included so client-side routes such as `/admin` and `/item/123` work on Cloudflare Pages.

## Checks

```powershell
npm run build
```
