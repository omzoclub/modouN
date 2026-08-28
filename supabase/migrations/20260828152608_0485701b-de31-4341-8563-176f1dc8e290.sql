ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'editeur';
ALTER TABLE public.medicines ADD COLUMN IF NOT EXISTS image_url text;
