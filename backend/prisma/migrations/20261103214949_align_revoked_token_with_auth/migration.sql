/*
  Warnings:

  - The primary key for the `RevokedToken` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `userId` on the `RevokedToken` table. All the data in the column will be lost.
  - Changed the type of `jti` on the `RevokedToken` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- DropForeignKey

-- Remove the old relationship between
-- RevokedToken and User.
ALTER TABLE "RevokedToken"
DROP CONSTRAINT "RevokedToken_userId_fkey";

-- Remove the index on userId.
DROP INDEX "RevokedToken_userId_idx";

-- Remove userId because Kobi's logout service
-- identifies tokens using only jti and exp.
ALTER TABLE "RevokedToken"
DROP COLUMN "userId";

-- Convert jti from TEXT to UUID.
-- Preserve existing UUID-formatted identifiers.
ALTER TABLE "RevokedToken"
ALTER COLUMN "jti" TYPE UUID
USING "jti"::uuid;
