-- CreateEnum
CREATE TYPE "industry_type" AS ENUM ('CHEMICAL_MANUFACTURING', 'TEXTILE_DYE', 'FOOD_BEVERAGE', 'PACKAGING', 'COSMETICS', 'CLEANING', 'PAINTS_COATINGS', 'PHARMACEUTICAL');

-- CreateEnum
CREATE TYPE "regulation_type" AS ENUM ('OSHA_HAZCOM_2012', 'EU_CLP', 'CHINA_GB', 'GHS_REV10');

-- CreateEnum
CREATE TYPE "sds_status" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('ADMIN', 'MEMBER');

-- CreateEnum
CREATE TYPE "org_tier" AS ENUM ('INDIVIDUAL', 'TEAM');

-- CreateEnum
CREATE TYPE "signal_word" AS ENUM ('DANGER', 'WARNING', 'NONE');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "email_verified" TIMESTAMP(3),
    "image" TEXT,
    "password_hash" TEXT,
    "role" "user_role" NOT NULL DEFAULT 'MEMBER',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "organization_id" TEXT,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "provider_account_id" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "session_token" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_tokens" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "verification_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "authenticators" (
    "credential_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "provider_account_id" TEXT NOT NULL,
    "credential_public_key" TEXT NOT NULL,
    "counter" INTEGER NOT NULL,
    "credential_device_type" TEXT NOT NULL,
    "credential_backed_up" BOOLEAN NOT NULL,
    "transports" TEXT,

    CONSTRAINT "authenticators_pkey" PRIMARY KEY ("credential_id")
);

-- CreateTable
CREATE TABLE "organizations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logo_url" TEXT,
    "default_regulation" "regulation_type" NOT NULL DEFAULT 'GHS_REV10',
    "tier" "org_tier" NOT NULL DEFAULT 'INDIVIDUAL',
    "settings_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "cas_number" TEXT,
    "molecular_formula" TEXT,
    "synonyms" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "industry_type" "industry_type" NOT NULL,
    "composition_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "organization_id" TEXT NOT NULL,
    "created_by" TEXT NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hazard_classifications" (
    "id" TEXT NOT NULL,
    "regulation" "regulation_type" NOT NULL,
    "hazard_class" TEXT NOT NULL,
    "hazard_category" TEXT NOT NULL,
    "hazard_statement" TEXT NOT NULL,
    "precautionary_statement" TEXT NOT NULL,
    "pictogram_codes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "signal_word" "signal_word" NOT NULL,
    "product_id" TEXT NOT NULL,

    CONSTRAINT "hazard_classifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chemical_properties" (
    "id" TEXT NOT NULL,
    "property_name" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "unit" TEXT,
    "source" TEXT,
    "product_id" TEXT NOT NULL,

    CONSTRAINT "chemical_properties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sds_documents" (
    "id" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "regulation_type" "regulation_type" NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "status" "sds_status" NOT NULL DEFAULT 'DRAFT',
    "content_json" JSONB,
    "generated_pdf_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "product_id" TEXT NOT NULL,
    "created_by" TEXT NOT NULL,

    CONSTRAINT "sds_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "industry_schemas" (
    "id" TEXT NOT NULL,
    "industry_type" "industry_type" NOT NULL,
    "required_fields_json" JSONB NOT NULL,
    "optional_fields_json" JSONB NOT NULL,
    "validation_rules_json" JSONB NOT NULL,

    CONSTRAINT "industry_schemas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_organization_id_idx" ON "users"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_provider_provider_account_id_key" ON "accounts"("provider", "provider_account_id");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_session_token_key" ON "sessions"("session_token");

-- CreateIndex
CREATE UNIQUE INDEX "verification_tokens_identifier_token_key" ON "verification_tokens"("identifier", "token");

-- CreateIndex
CREATE UNIQUE INDEX "authenticators_user_id_credential_id_key" ON "authenticators"("user_id", "credential_id");

-- CreateIndex
CREATE INDEX "products_cas_number_idx" ON "products"("cas_number");

-- CreateIndex
CREATE INDEX "products_industry_type_idx" ON "products"("industry_type");

-- CreateIndex
CREATE INDEX "products_organization_id_idx" ON "products"("organization_id");

-- CreateIndex
CREATE INDEX "hazard_classifications_product_id_idx" ON "hazard_classifications"("product_id");

-- CreateIndex
CREATE INDEX "chemical_properties_product_id_idx" ON "chemical_properties"("product_id");

-- CreateIndex
CREATE INDEX "sds_documents_product_id_idx" ON "sds_documents"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "sds_documents_product_id_regulation_type_version_key" ON "sds_documents"("product_id", "regulation_type", "version");

-- CreateIndex
CREATE UNIQUE INDEX "industry_schemas_industry_type_key" ON "industry_schemas"("industry_type");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "authenticators" ADD CONSTRAINT "authenticators_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hazard_classifications" ADD CONSTRAINT "hazard_classifications_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chemical_properties" ADD CONSTRAINT "chemical_properties_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sds_documents" ADD CONSTRAINT "sds_documents_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sds_documents" ADD CONSTRAINT "sds_documents_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
