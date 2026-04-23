-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "unaccent";

-- =====================
-- USERS
-- =====================
CREATE TABLE public.users (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'staff')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admins can read all users" ON public.users
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can update users" ON public.users
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );

-- Auto-insert user on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =====================
-- TAGS
-- =====================
CREATE TABLE public.tags (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read tags" ON public.tags
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage tags" ON public.tags
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );

-- =====================
-- PRODUCTS
-- =====================
CREATE TABLE public.products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  sku TEXT,
  category TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read products" ON public.products
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can manage products" ON public.products
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );

-- =====================
-- ASSETS
-- =====================
CREATE TABLE public.assets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  filename TEXT NOT NULL,
  storage_key TEXT NOT NULL UNIQUE,
  file_type TEXT NOT NULL,
  mime_type TEXT,
  file_size BIGINT NOT NULL,
  width INTEGER,
  height INTEGER,
  orientation TEXT CHECK (orientation IN ('landscape', 'portrait', 'square')),
  sha256 TEXT NOT NULL,
  description TEXT,
  capture_date DATE,
  license_type TEXT,
  license_expiry DATE,
  licensed_for_use BOOLEAN DEFAULT false,
  region TEXT,
  content_type TEXT,
  archived BOOLEAN DEFAULT false,
  uploaded_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  search_vector TSVECTOR
);

ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read assets" ON public.assets
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Staff and admins can insert assets" ON public.assets
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Staff and admins can update assets" ON public.assets
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can delete assets" ON public.assets
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin')
  );

-- Full-text search vector update function
CREATE OR REPLACE FUNCTION public.assets_search_vector_update()
RETURNS TRIGGER AS $$
DECLARE
  tag_names TEXT;
  product_names TEXT;
BEGIN
  SELECT STRING_AGG(t.name, ' ') INTO tag_names
  FROM public.asset_tags at2
  JOIN public.tags t ON t.id = at2.tag_id
  WHERE at2.asset_id = NEW.id;

  SELECT STRING_AGG(p.name, ' ') INTO product_names
  FROM public.asset_products ap
  JOIN public.products p ON p.id = ap.product_id
  WHERE ap.asset_id = NEW.id;

  NEW.search_vector :=
    SETWEIGHT(TO_TSVECTOR('english', COALESCE(NEW.filename, '')), 'A') ||
    SETWEIGHT(TO_TSVECTOR('english', COALESCE(NEW.description, '')), 'B') ||
    SETWEIGHT(TO_TSVECTOR('english', COALESCE(tag_names, '')), 'C') ||
    SETWEIGHT(TO_TSVECTOR('english', COALESCE(product_names, '')), 'D');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER assets_search_vector_trigger
  BEFORE INSERT OR UPDATE ON public.assets
  FOR EACH ROW EXECUTE FUNCTION public.assets_search_vector_update();

-- Indexes
CREATE INDEX assets_search_vector_idx ON public.assets USING GIN(search_vector);
CREATE INDEX assets_filename_trgm_idx ON public.assets USING GIN(filename gin_trgm_ops);
CREATE INDEX assets_description_trgm_idx ON public.assets USING GIN(description gin_trgm_ops);
CREATE INDEX assets_file_type_idx ON public.assets(file_type);
CREATE INDEX assets_orientation_idx ON public.assets(orientation);
CREATE INDEX assets_archived_idx ON public.assets(archived);
CREATE INDEX assets_created_at_idx ON public.assets(created_at DESC);

-- =====================
-- ASSET TAGS
-- =====================
CREATE TABLE public.asset_tags (
  asset_id UUID REFERENCES public.assets(id) ON DELETE CASCADE,
  tag_id UUID REFERENCES public.tags(id) ON DELETE CASCADE,
  PRIMARY KEY (asset_id, tag_id)
);

ALTER TABLE public.asset_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read asset_tags" ON public.asset_tags
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can manage asset_tags" ON public.asset_tags
  FOR ALL USING (auth.uid() IS NOT NULL);

-- =====================
-- ASSET PRODUCTS
-- =====================
CREATE TABLE public.asset_products (
  asset_id UUID REFERENCES public.assets(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  PRIMARY KEY (asset_id, product_id)
);

ALTER TABLE public.asset_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read asset_products" ON public.asset_products
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can manage asset_products" ON public.asset_products
  FOR ALL USING (auth.uid() IS NOT NULL);

-- =====================
-- COLLECTIONS
-- =====================
CREATE TABLE public.collections (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read collections" ON public.collections
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can manage collections" ON public.collections
  FOR ALL USING (auth.uid() IS NOT NULL);

-- =====================
-- COLLECTION ASSETS
-- =====================
CREATE TABLE public.collection_assets (
  collection_id UUID REFERENCES public.collections(id) ON DELETE CASCADE,
  asset_id UUID REFERENCES public.assets(id) ON DELETE CASCADE,
  added_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (collection_id, asset_id)
);

ALTER TABLE public.collection_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read collection_assets" ON public.collection_assets
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can manage collection_assets" ON public.collection_assets
  FOR ALL USING (auth.uid() IS NOT NULL);

-- =====================
-- SHARE LINKS
-- =====================
CREATE TABLE public.share_links (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  token TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
  collection_id UUID REFERENCES public.collections(id) ON DELETE CASCADE,
  access_type TEXT NOT NULL DEFAULT 'view' CHECK (access_type IN ('view', 'download')),
  expires_at TIMESTAMPTZ,
  password_hash TEXT,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.share_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can manage share_links" ON public.share_links
  FOR ALL USING (auth.uid() IS NOT NULL);

-- Allow public to read share links by token (for share pages)
CREATE POLICY "Public can read share links by token" ON public.share_links
  FOR SELECT USING (true);

-- =====================
-- HELPER VIEWS
-- =====================
CREATE OR REPLACE VIEW public.assets_with_relations AS
SELECT
  a.*,
  COALESCE(
    JSON_AGG(DISTINCT JSONB_BUILD_OBJECT('id', t.id, 'name', t.name))
    FILTER (WHERE t.id IS NOT NULL), '[]'
  ) AS tags,
  COALESCE(
    JSON_AGG(DISTINCT JSONB_BUILD_OBJECT('id', p.id, 'name', p.name, 'sku', p.sku))
    FILTER (WHERE p.id IS NOT NULL), '[]'
  ) AS products
FROM public.assets a
LEFT JOIN public.asset_tags at2 ON at2.asset_id = a.id
LEFT JOIN public.tags t ON t.id = at2.tag_id
LEFT JOIN public.asset_products ap ON ap.asset_id = a.id
LEFT JOIN public.products p ON p.id = ap.product_id
GROUP BY a.id;

-- =====================
-- FUNCTIONS
-- =====================

-- Full-text + trigram search
CREATE OR REPLACE FUNCTION public.search_assets(
  search_query TEXT DEFAULT NULL,
  p_file_type TEXT DEFAULT NULL,
  p_orientation TEXT DEFAULT NULL,
  p_region TEXT DEFAULT NULL,
  p_content_type TEXT DEFAULT NULL,
  p_licensed BOOLEAN DEFAULT NULL,
  p_archived BOOLEAN DEFAULT false,
  p_tag_ids UUID[] DEFAULT NULL,
  p_product_ids UUID[] DEFAULT NULL,
  p_capture_date_from DATE DEFAULT NULL,
  p_capture_date_to DATE DEFAULT NULL,
  p_limit INT DEFAULT 50,
  p_offset INT DEFAULT 0
)
RETURNS TABLE (
  id UUID, filename TEXT, storage_key TEXT, file_type TEXT, mime_type TEXT,
  file_size BIGINT, width INT, height INT, orientation TEXT, sha256 TEXT,
  description TEXT, capture_date DATE, license_type TEXT, license_expiry DATE,
  licensed_for_use BOOLEAN, region TEXT, content_type TEXT, archived BOOLEAN,
  uploaded_by UUID, created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ,
  tags JSON, products JSON, rank FLOAT4
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    a.id, a.filename, a.storage_key, a.file_type, a.mime_type,
    a.file_size, a.width, a.height, a.orientation, a.sha256,
    a.description, a.capture_date, a.license_type, a.license_expiry,
    a.licensed_for_use, a.region, a.content_type, a.archived,
    a.uploaded_by, a.created_at, a.updated_at,
    COALESCE(
      JSON_AGG(DISTINCT JSONB_BUILD_OBJECT('id', t.id, 'name', t.name))
      FILTER (WHERE t.id IS NOT NULL), '[]'::json
    ) AS tags,
    COALESCE(
      JSON_AGG(DISTINCT JSONB_BUILD_OBJECT('id', p.id, 'name', p.name, 'sku', p.sku))
      FILTER (WHERE p.id IS NOT NULL), '[]'::json
    ) AS products,
    CASE
      WHEN search_query IS NOT NULL THEN
        TS_RANK(a.search_vector, WEBSEARCH_TO_TSQUERY('english', search_query)) +
        GREATEST(
          SIMILARITY(a.filename, search_query),
          SIMILARITY(COALESCE(a.description, ''), search_query)
        ) * 0.5
      ELSE 0.0
    END AS rank
  FROM public.assets a
  LEFT JOIN public.asset_tags at2 ON at2.asset_id = a.id
  LEFT JOIN public.tags t ON t.id = at2.tag_id
  LEFT JOIN public.asset_products ap ON ap.asset_id = a.id
  LEFT JOIN public.products p ON p.id = ap.product_id
  WHERE
    (p_archived IS NULL OR a.archived = p_archived) AND
    (p_file_type IS NULL OR a.file_type = p_file_type) AND
    (p_orientation IS NULL OR a.orientation = p_orientation) AND
    (p_region IS NULL OR a.region = p_region) AND
    (p_content_type IS NULL OR a.content_type = p_content_type) AND
    (p_licensed IS NULL OR a.licensed_for_use = p_licensed) AND
    (p_capture_date_from IS NULL OR a.capture_date >= p_capture_date_from) AND
    (p_capture_date_to IS NULL OR a.capture_date <= p_capture_date_to) AND
    (
      p_tag_ids IS NULL OR
      EXISTS (SELECT 1 FROM public.asset_tags WHERE asset_id = a.id AND tag_id = ANY(p_tag_ids))
    ) AND
    (
      p_product_ids IS NULL OR
      EXISTS (SELECT 1 FROM public.asset_products WHERE asset_id = a.id AND product_id = ANY(p_product_ids))
    ) AND
    (
      search_query IS NULL OR
      a.search_vector @@ WEBSEARCH_TO_TSQUERY('english', search_query) OR
      a.filename ILIKE '%' || search_query || '%' OR
      a.description ILIKE '%' || search_query || '%'
    )
  GROUP BY a.id
  ORDER BY
    CASE WHEN search_query IS NOT NULL THEN rank END DESC NULLS LAST,
    a.created_at DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
