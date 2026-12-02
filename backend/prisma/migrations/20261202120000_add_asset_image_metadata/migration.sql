-- Optional local asset image metadata. Image binary files live in ignored backend/uploads/asset-images.
-- Additive migration; existing assets remain valid and retain their fallback artwork.
ALTER TABLE "Asset"
    ADD COLUMN "imageFileName" TEXT,
    ADD COLUMN "imageMimeType" TEXT,
    ADD COLUMN "imageUpdatedAt" TIMESTAMP(3);
