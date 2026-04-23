# DAM — Digital Asset Manager

A full-stack MVP built with Next.js 14, Supabase, Cloudflare R2, and Tailwind + shadcn/ui.

## Features

- Magic link auth (admin / staff roles)
- Drag-and-drop multi-file upload with SHA256 deduplication
- Image metadata extraction (dimensions, orientation) via Sharp
- Full-text + fuzzy search (tsvector + pg_trgm)
- Sidebar filters: file type, orientation, region, content type, tags, products, license, archived
- Asset detail page with inline editing
- Collections with add/remove assets
- Share links (view-only or downloadable, expiry, optional password)
- Public share page with individual + bulk ZIP download
- Admin: manage users, tags, products (with CSV import)

---

## Local Setup

### 1. Clone & install

```bash
git clone <repo>
cd good-dam
npm install
```

### 2. Configure environment

```bash
cp .env.local.example .env.local
```

Edit `.env.local` with your credentials:

| Variable | Where to get it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase project → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase project → Settings → API |
| `R2_ACCOUNT_ID` | Cloudflare dashboard → R2 |
| `R2_ACCESS_KEY_ID` | Cloudflare R2 → Manage API Tokens |
| `R2_SECRET_ACCESS_KEY` | Cloudflare R2 → Manage API Tokens |
| `R2_BUCKET_NAME` | Your R2 bucket name |
| `R2_PUBLIC_HOSTNAME` | R2 bucket → Public access URL (e.g. `pub-xxx.r2.dev`) |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` for local |

### 3. Set up Supabase database

In your Supabase project, go to **SQL Editor** and run the full contents of [`supabase/schema.sql`](./supabase/schema.sql).

This creates all tables, RLS policies, indexes, the full-text search trigger, and the `search_assets` function.

### 4. Configure Cloudflare R2

1. Create a bucket in Cloudflare R2
2. Enable **Public Access** on the bucket (or use a custom domain)
3. Create an API token with **Object Read & Write** permissions
4. Copy the public URL to `R2_PUBLIC_HOSTNAME` (without `https://`)

### 5. Configure Supabase Auth

In Supabase → Authentication → URL Configuration:
- **Site URL**: `http://localhost:3000`
- **Redirect URLs**: add `http://localhost:3000/auth/callback`

In Supabase → Authentication → Email templates, the magic link should redirect to your callback URL.

### 6. Seed first admin user

After signing in for the first time via magic link, promote yourself to admin in Supabase SQL Editor:

```sql
UPDATE public.users SET role = 'admin' WHERE email = 'your@email.com';
```

### 7. Run the dev server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

---

## Project Structure

```
app/
  (auth)/login/          Magic link login page
  (dashboard)/           Protected layout with nav
    page.tsx             Asset grid + search + upload
    assets/[id]/         Asset detail + edit
    collections/         Collections list
    collections/[id]/    Collection detail + share
    admin/users/         User management
    admin/tags/          Tag management
    admin/products/      Product management (+ CSV import)
  share/[token]/         Public share page (no auth)
  api/
    upload/              File upload + metadata extraction
    assets/[id]/         Asset CRUD
    collections/         Collection CRUD
    share/               Generate share links
    share/[token]/download/  ZIP download
    admin/               Admin API endpoints

components/
  ui/                    shadcn/ui components
  nav.tsx                Top navigation
  asset-grid.tsx         Responsive asset grid
  asset-card.tsx         Individual asset card
  upload-zone.tsx        Drag-and-drop uploader
  search-bar.tsx         Debounced search with URL state
  sidebar-filters.tsx    Filter sidebar (URL-driven)
  asset-detail-form.tsx  Asset metadata editor
  share-link-dialog.tsx  Share link generator
  new-collection-dialog.tsx  Create collection
  add-assets-to-collection.tsx  Add assets picker
  admin-*.tsx            Admin management components

lib/
  supabase/              Browser + server clients
  r2.ts                  Cloudflare R2 (S3-compatible) client
  types.ts               TypeScript types
  utils.ts               Helpers (sha256, formatBytes, etc.)

supabase/
  schema.sql             Full database schema + RLS + functions
```

---

## CSV Product Import Format

```csv
name,sku,category
"Widget Pro","WP-001","Electronics"
"Blue Shirt","BS-42","Apparel"
```

The `name` column is required. `sku` and `category` are optional.

---

## Share Links

Share links work without authentication. Supported options:
- **View-only**: visitors can browse assets but not download
- **Downloadable**: individual file downloads + "Download All as ZIP"
- **Expiry date**: link becomes invalid after the date
- **Password**: visitors must enter a password to access the collection
