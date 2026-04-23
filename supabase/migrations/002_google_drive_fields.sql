-- Migration: add Google Drive backup fields to assets
-- Run this in the Supabase SQL editor (Dashboard → SQL Editor → New query)

ALTER TABLE public.assets
  ADD COLUMN IF NOT EXISTS google_drive_file_id       TEXT,
  ADD COLUMN IF NOT EXISTS google_drive_folder_id     TEXT,
  ADD COLUMN IF NOT EXISTS google_drive_backup_status TEXT
    NOT NULL DEFAULT 'pending'
    CHECK (google_drive_backup_status IN ('pending', 'uploading', 'done', 'failed', 'skipped')),
  ADD COLUMN IF NOT EXISTS google_drive_web_view_link TEXT;

-- Index for querying assets by backup status (e.g. to find all failed backups)
CREATE INDEX IF NOT EXISTS assets_drive_backup_status_idx
  ON public.assets (google_drive_backup_status);

-- NOTE: The assets_with_relations view uses SELECT a.* so it picks up these
-- columns automatically. No view recreation required.
--
-- NOTE: search_assets() explicitly lists return columns so the new columns
-- are intentionally excluded from search results — they are only relevant
-- on the asset detail page.
