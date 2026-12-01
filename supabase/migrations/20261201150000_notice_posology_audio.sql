-- Structured posology ("Votre journée") and audio notice, per language.
-- All new columns are optional: a notice without them keeps showing its
-- free-text posology exactly as before.

ALTER TABLE public.notices
  ADD COLUMN IF NOT EXISTS dose_morning smallint,
  ADD COLUMN IF NOT EXISTS dose_noon smallint,
  ADD COLUMN IF NOT EXISTS dose_evening smallint,
  ADD COLUMN IF NOT EXISTS dose_unit text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS min_interval_hours smallint,
  ADD COLUMN IF NOT EXISTS max_per_day smallint,
  ADD COLUMN IF NOT EXISTS intake_note text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS audio_url text;

ALTER TABLE public.notices DROP CONSTRAINT IF EXISTS notices_posology_ranges;
ALTER TABLE public.notices ADD CONSTRAINT notices_posology_ranges CHECK (
  (dose_morning IS NULL OR dose_morning BETWEEN 0 AND 6)
  AND (dose_noon IS NULL OR dose_noon BETWEEN 0 AND 6)
  AND (dose_evening IS NULL OR dose_evening BETWEEN 0 AND 6)
  AND (min_interval_hours IS NULL OR min_interval_hours BETWEEN 1 AND 48)
  AND (max_per_day IS NULL OR max_per_day BETWEEN 1 AND 24)
  AND char_length(dose_unit) <= 60
  AND char_length(intake_note) <= 300
);

-- Media links must be https (no javascript:, data: or plain http).
ALTER TABLE public.notices DROP CONSTRAINT IF EXISTS notices_media_https;
ALTER TABLE public.notices ADD CONSTRAINT notices_media_https CHECK (
  (audio_url IS NULL OR (audio_url ~ '^https://' AND char_length(audio_url) <= 600))
  AND (video_url IS NULL OR video_url = '' OR (video_url ~ '^https://' AND char_length(video_url) <= 600))
) NOT VALID;
