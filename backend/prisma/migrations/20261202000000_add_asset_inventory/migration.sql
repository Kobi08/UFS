-- Additive asset persistence for UniCore. Existing User/Organization/token data is untouched.
CREATE TYPE "AssetOperationalStatus" AS ENUM ('OPERATIONAL', 'UNAVAILABLE', 'UNDER_MAINTENANCE', 'RETIRED');

CREATE TABLE "AssetCategory" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AssetCategory_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Location" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Location_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Asset" (
  "id" UUID NOT NULL,
  "organizationId" UUID NOT NULL,
  "assetCode" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "categoryId" UUID NOT NULL,
  "locationId" UUID NOT NULL,
  "operationalStatus" "AssetOperationalStatus" NOT NULL DEFAULT 'OPERATIONAL',
  "manufacturer" TEXT,
  "model" TEXT,
  "serialNumber" TEXT,
  "qrToken" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Asset_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AssetCategory_organizationId_name_key" ON "AssetCategory"("organizationId", "name");
CREATE UNIQUE INDEX "AssetCategory_id_organizationId_key" ON "AssetCategory"("id", "organizationId");
CREATE INDEX "AssetCategory_organizationId_idx" ON "AssetCategory"("organizationId");
CREATE UNIQUE INDEX "Location_organizationId_name_key" ON "Location"("organizationId", "name");
CREATE UNIQUE INDEX "Location_id_organizationId_key" ON "Location"("id", "organizationId");
CREATE INDEX "Location_organizationId_idx" ON "Location"("organizationId");
CREATE UNIQUE INDEX "Asset_organizationId_assetCode_key" ON "Asset"("organizationId", "assetCode");
CREATE UNIQUE INDEX "Asset_qrToken_key" ON "Asset"("qrToken");
CREATE INDEX "Asset_organizationId_operationalStatus_idx" ON "Asset"("organizationId", "operationalStatus");
CREATE INDEX "Asset_organizationId_categoryId_idx" ON "Asset"("organizationId", "categoryId");
CREATE INDEX "Asset_organizationId_locationId_idx" ON "Asset"("organizationId", "locationId");

ALTER TABLE "AssetCategory" ADD CONSTRAINT "AssetCategory_organizationId_fkey"
 FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Location" ADD CONSTRAINT "Location_organizationId_fkey"
 FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_organizationId_fkey"
 FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_categoryId_organizationId_fkey"
 FOREIGN KEY ("categoryId","organizationId") REFERENCES "AssetCategory"("id","organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_locationId_organizationId_fkey"
 FOREIGN KEY ("locationId","organizationId") REFERENCES "Location"("id","organizationId") ON DELETE RESTRICT ON UPDATE CASCADE;
