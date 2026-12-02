-- Ảnh đại diện người dùng: ảnh đã thu nhỏ 256×256 (JPEG/PNG/WebP) dạng data URL, tối đa ~200 KB.
-- Cột mới, nullable: không ảnh hưởng dữ liệu hiện có.
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS anh_dai_dien TEXT;
ALTER TABLE public.users DROP CONSTRAINT IF EXISTS users_anh_dai_dien_ck;
ALTER TABLE public.users ADD CONSTRAINT users_anh_dai_dien_ck CHECK (
  anh_dai_dien IS NULL OR (length(anh_dai_dien) <= 200000 AND anh_dai_dien ~ '^data:image/(jpeg|png|webp);base64,'));
