-- CreateEnum
CREATE TYPE "LinkSource" AS ENUM ('INSTAGRAM_POST', 'INSTAGRAM_DM', 'INSTAGRAM_STORY', 'INSTAGRAM_BIO', 'WHATSAPP_DM', 'WHATSAPP_BROADCAST', 'PINTEREST', 'YOUTUBE', 'FACEBOOK', 'TWITTER', 'SMS', 'EMAIL', 'QR_CODE', 'OTHER');

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "linkId" TEXT,
ADD COLUMN     "linkRef" TEXT,
ADD COLUMN     "linkSource" "LinkSource";

-- CreateTable
CREATE TABLE "BuyLink" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "shortCode" TEXT NOT NULL,
    "source" "LinkSource" NOT NULL DEFAULT 'OTHER',
    "campaign" TEXT,
    "ref" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BuyLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LinkClick" (
    "id" TEXT NOT NULL,
    "linkId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "source" "LinkSource" NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "converted" BOOLEAN NOT NULL DEFAULT false,
    "orderId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LinkClick_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BuyLink_shortCode_key" ON "BuyLink"("shortCode");

-- AddForeignKey
ALTER TABLE "BuyLink" ADD CONSTRAINT "BuyLink_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuyLink" ADD CONSTRAINT "BuyLink_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LinkClick" ADD CONSTRAINT "LinkClick_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "BuyLink"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
