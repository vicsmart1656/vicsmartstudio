-- AlterTable
ALTER TABLE "service_media" ADD COLUMN     "posterUrl" TEXT;

-- Keep existing content before dropping columns:
-- the summary becomes the start of the description,
UPDATE "services"
SET "description" = CASE
  WHEN btrim("description") = '' THEN "summary"
  ELSE "summary" || E'\n\n' || "description"
END
WHERE btrim("summary") <> '';

-- and a cover image becomes the first gallery item.
UPDATE "service_media" SET "sortOrder" = "sortOrder" + 1
WHERE "serviceId" IN (SELECT "id" FROM "services" WHERE "coverImageUrl" IS NOT NULL);
INSERT INTO "service_media" ("id", "serviceId", "kind", "url", "alt", "sortOrder")
SELECT 'cover_' || "id", "id", 'IMAGE', "coverImageUrl", COALESCE("coverImageAlt", ''), 0
FROM "services" WHERE "coverImageUrl" IS NOT NULL;

-- AlterTable
ALTER TABLE "services" DROP COLUMN "coverImageAlt",
DROP COLUMN "coverImageUrl",
DROP COLUMN "seoDescription",
DROP COLUMN "seoTitle",
DROP COLUMN "summary",
DROP COLUMN "tagline";

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "country" TEXT;
