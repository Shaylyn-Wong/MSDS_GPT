-- CreateTable
CREATE TABLE "chemical_cache" (
    "id" TEXT NOT NULL,
    "lookup_key" TEXT NOT NULL,
    "lookup_type" TEXT NOT NULL,
    "cid" INTEGER,
    "response_json" JSONB NOT NULL,
    "fetched_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "chemical_cache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "chemical_cache_lookup_key_key" ON "chemical_cache"("lookup_key");

-- CreateIndex
CREATE INDEX "chemical_cache_lookup_key_idx" ON "chemical_cache"("lookup_key");

-- CreateIndex
CREATE INDEX "chemical_cache_expires_at_idx" ON "chemical_cache"("expires_at");
