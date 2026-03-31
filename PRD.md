# PRD: MSD_GPT - AI-Powered Safety Data Sheet Generator

## Introduction

MSD_GPT is a web-based platform that generates Safety Data Sheets (SDS/MSDS) compliant with international regulations across multiple industries. The platform combines chemical database integration, AI-assisted data extraction, and hazard classification to automate safety documentation for chemicals, textile dyes, food additives, cosmetics, packaging materials, and other industrial products.

This PRD defines the MVP (Phase 1), with a modular architecture designed to scale into enterprise-grade capabilities in Phase 2.

## Supported Industries

The data model and UI adapt per industry, exposing only the fields and regulatory requirements relevant to each sector:

- **Chemical Manufacturing**: Raw chemicals, reagents, intermediates
- **Textile & Dye**: Fabric dyes, chemical auxiliaries, finishing agents
- **Food & Beverage**: Food additives, flavorings, processing agents
- **Packaging Materials**: Inks, coatings, adhesives, plastic additives
- **Cosmetics & Personal Care**: Cosmetic ingredients, fragrances, preservatives
- **Cleaning & Detergents**: Industrial cleaners, sanitizers, laundry chemicals
- **Paints & Coatings**: Pigments, solvents, coating additives
- **Pharmaceutical**: Active ingredients, excipients, cleaning agents

> MVP launches with full support for **Chemical Manufacturing**, **Textile & Dye**, and **Food & Beverage**. Remaining industries are enabled progressively via industry-specific schema extensions — no architectural changes required.

## Goals

- Automate SDS generation from hours to under 10 minutes per document
- Ensure compliance with GHS, OSHA HazCom 2012, EU CLP (EC) No 1272/2008, and China GB/T 16483-2008
- Support industry-specific data schemas with a shared core structure
- Provide multiple data input methods: manual entry, chemical database lookup, and AI-assisted document extraction
- Generate professionally formatted PDF output
- Architect for multi-language, batch processing, and multi-tenancy from day one — deliver in phases

## Non-Goals (MVP)

- No regulatory approval or certification services — users are responsible for final compliance
- No physical testing of chemicals — data entry and generation only
- No supply chain or inventory management
- No customer-facing portal for SDS distribution
- No mobile app — web-responsive only
- No real-time collaborative editing
- No ERP integration (SAP, Oracle, etc.)
- No batch processing of bulk catalogs (Phase 2)
- No multi-tenant SaaS with isolated org data (Phase 2)

---

## User Stories — Phase 1 (MVP)

### US-001: Database Schema and Project Foundation

**Description:** As a developer, I need to establish a database schema that supports multi-industry products, multi-regulation SDS documents, and future organization-level tenancy.

**Acceptance Criteria:**
- [ ] Create `users` table: id, email, password_hash, organization_id (nullable for MVP), role, created_at
- [ ] Create `organizations` table: id, name, logo_url, default_regulation, tier (individual/team), settings_json, created_at
- [ ] Create `products` table: id, name, cas_number, molecular_formula, synonyms, industry_type (enum), composition_json, organization_id, created_by, created_at, updated_at
- [ ] Create `hazard_classifications` table: id, product_id, regulation, hazard_class, hazard_category, hazard_statement, precautionary_statement, pictogram_codes, signal_word
- [ ] Create `chemical_properties` table: id, product_id, property_name, value, unit, source
- [ ] Create `sds_documents` table: id, product_id, version, regulation_type, language, status (draft/published), content_json, generated_pdf_url, created_by, created_at
- [ ] Create `industry_schemas` table: id, industry_type, required_fields_json, optional_fields_json, validation_rules_json
- [ ] Seed industry schema data for Chemical Manufacturing, Textile & Dye, and Food & Beverage
- [ ] Add indexes on cas_number, industry_type, organization_id
- [ ] Run migrations successfully
- [ ] Typecheck passes

### US-002: User Authentication

**Description:** As a user, I want to sign up and log in so I can securely create and manage my SDS documents.

**Acceptance Criteria:**
- [ ] Email/password registration and login
- [ ] OAuth sign-in (Google)
- [ ] Organization creation during onboarding (name, logo, default regulation)
- [ ] Basic role support: admin, member
- [ ] Protected routes — unauthenticated users redirected to login
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-003: Industry-Aware Product Entry Form

**Description:** As a user, I want to input product information through a form that adapts to my industry, so I only see relevant fields.

**Acceptance Criteria:**
- [ ] Industry selector (dropdown) that dynamically shows/hides fields based on `industry_schemas`
- [ ] Multi-step form: Product Identity → Composition → Physical Properties → Handling & Storage
- [ ] Support mixture input: multiple components with CAS numbers and percentages
- [ ] CAS number format validation (regex + checksum)
- [ ] Real-time validation of required fields per industry
- [ ] Auto-save draft every 30 seconds
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-004: Chemical Database Integration

**Description:** As a user, I want to look up a CAS number or chemical name and auto-populate product data so I avoid manual data entry errors.

**Acceptance Criteria:**
- [ ] Integrate with PubChem PUG REST API
- [ ] Auto-fill: product name, molecular formula, molecular weight, physical properties, GHS classification
- [ ] Search-as-you-type for chemical name lookup
- [ ] Cache API results in database with 30-day TTL to reduce external calls
- [ ] Rate limiting on outbound API requests (max 5/second per PubChem policy)
- [ ] Graceful fallback to manual entry when chemical not found
- [ ] Display data source attribution
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-005: AI-Assisted Document Extraction

**Description:** As a user, I want to upload an existing SDS or product spec document so the system can extract chemical data using AI, saving me from re-typing.

**Acceptance Criteria:**
- [ ] Accept PDF, DOCX, XLSX uploads (max 10 MB)
- [ ] Extract text via parsing; fall back to OCR for scanned documents
- [ ] Use LLM to extract: product name, CAS numbers, composition, hazard classifications, physical properties
- [ ] Present extracted data in an editable review form before saving
- [ ] Show confidence scores per extracted field (high/medium/low)
- [ ] LLM provider abstracted behind an interface — swappable without code changes
- [ ] Background job queue for extraction tasks
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-006: GHS Hazard Classification Engine

**Description:** As a user, I want the system to suggest GHS hazard classifications based on chemical properties so I can ensure compliance without memorizing classification rules.

**Acceptance Criteria:**
- [ ] Map chemical properties to GHS hazard classes using rules-based logic
- [ ] Suggest H-phrases (hazard statements) and P-phrases (precautionary statements)
- [ ] Display matching GHS pictograms visually
- [ ] Determine signal word (Danger/Warning) from classification
- [ ] Allow manual override of any auto-classification
- [ ] Store classification rationale for audit purposes
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-007: Multi-Regulation SDS Template System

**Description:** As a user, I want to generate SDS documents that comply with different regulations so I can distribute products in multiple markets.

**Acceptance Criteria:**
- [ ] Template: OSHA HazCom 2012 (US) — 16 sections
- [ ] Template: EU CLP Regulation (EC) No 1272/2008 — Annex II format
- [ ] Template: China GB/T 16483-2008 — Chinese national standard format
- [ ] Template: GHS Rev.10 (international baseline)
- [ ] All templates enforce the standard 16-section SDS structure with regulation-specific content and ordering
- [ ] China GB template supports simplified Chinese field labels and section headers
- [ ] Company branding: logo and contact info rendered from organization settings
- [ ] Templates stored as structured files (Handlebars/EJS) for maintainability
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-008: PDF Generation and Export

**Description:** As a user, I want to generate a professionally formatted PDF so I can share it with customers and regulators.

**Acceptance Criteria:**
- [ ] Render PDF server-side using the selected regulation template
- [ ] Include all 16 SDS sections with proper formatting
- [ ] Embed GHS pictograms as images
- [ ] Company logo and contact info in header/footer
- [ ] Revision date and version number on every page
- [ ] Store generated PDF in cloud storage (S3-compatible)
- [ ] Unique document identifier per generated SDS
- [ ] Typecheck passes
- [ ] Verify PDF output quality

### US-009: Product Library and Search

**Description:** As a user, I want to browse, search, and manage all my products so I can find and regenerate SDS documents quickly.

**Acceptance Criteria:**
- [ ] Product list view with search by name, CAS number, or industry
- [ ] Filter by: industry type, regulation, hazard class, date range
- [ ] Sort by: name, date created, date updated
- [ ] Pagination (25/50/100 per page)
- [ ] Quick actions: View, Edit, Duplicate, Generate SDS, Delete
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-010: Basic SDS Version History

**Description:** As a user, I want to see the version history of an SDS document so I can track changes over time.

**Acceptance Criteria:**
- [ ] Auto-increment version number on each regeneration
- [ ] List all versions with date, regulation, and created_by
- [ ] View or download any previous version's PDF
- [ ] Display current vs. previous version side-by-side (content diff)
- [ ] Typecheck passes
- [ ] Verify changes work in browser

---

## User Stories — Phase 2 (Scale-Up)

These stories are out of scope for MVP but the Phase 1 architecture is designed to support them without structural rewrites.

### US-011: Batch Processing for Enterprise Catalogs
Upload CSV/Excel files with hundreds of products; validate, process, and generate SDS documents in bulk via background job queue with real-time progress tracking.

### US-012: Full Multi-Language Support
Generate SDS in English, Spanish, German, French, Japanese, and Chinese. Auto-translate standard GHS phrases; manual override for technical terms. Region-specific date/number formatting. RTL language support.

### US-013: Additional Regulation Support
Add templates for Japan JIS Z 7253, REACH (EU), and WHMIS 2015 (Canada).

### US-014: Enterprise Multi-Tenancy
Organization-level data isolation, team member invitation workflows, admin dashboards, and tiered pricing (individual/team/enterprise).

### US-015: Dashboard and Compliance Analytics
Organization-wide stats: total products, SDS generated per period, documents expiring soon, products by hazard class. Exportable reports.

### US-016: Audit Trail and Electronic Signatures
Full change logging (who, what, when), approval workflows, electronic signature support, and audit log export for regulatory inspections.

### US-017: ERP and Third-Party Integration
REST API for third-party systems; pre-built connectors for SAP, Oracle, and inventory management platforms.

### US-018: Additional Industry Enablement
Activate remaining industries (Automotive, Pharmaceutical, Cleaning & Detergents, Paints & Coatings) by adding industry schema definitions and validation rules — no core changes needed.

---

## Technical Architecture

| Layer | Technology | Rationale |
|---|---|---|
| Frontend | Next.js + shadcn/ui | Server-side rendering, component library for rapid UI development |
| Backend | Next.js API routes (or separate Node.js service) | Unified stack; can extract to microservices in Phase 2 |
| Database | PostgreSQL + JSONB | Relational integrity for core data; JSONB for flexible industry-specific fields and SDS content |
| Authentication | Auth.js (NextAuth) | Email + OAuth out of the box; extensible to SSO in Phase 2 |
| PDF Generation | Puppeteer (server-side) | High-fidelity rendering from HTML/CSS templates |
| AI Extraction | LLM behind abstraction layer | Swap providers (OpenAI, Anthropic, local models) without code changes |
| Chemical APIs | PubChem PUG REST | Free, comprehensive, well-documented |
| File Storage | S3-compatible (AWS S3 / MinIO) | Uploaded documents and generated PDFs |
| Background Jobs | BullMQ + Redis | AI extraction tasks; scales to batch processing in Phase 2 |
| Caching | Redis | Chemical data cache with TTL; session data |
| Templates | Handlebars (.hbs files) | Logic-less templates; safe against injection; easy to maintain |

### Architecture Decisions for Scale

- **Industry schemas stored in DB, not code** — adding an industry requires a data migration, not a code deployment
- **SDS content stored as JSONB** — decouples document structure from generation, enabling template changes without data migration
- **LLM abstraction interface** — `extractFromDocument(file): ExtractionResult` — no vendor lock-in
- **Background job queue from day one** — AI extraction runs async; same queue handles batch processing in Phase 2
- **Organization-scoped queries** — all product/SDS queries filter by org_id even in MVP, so multi-tenancy is a policy change, not a rewrite

---

## Success Metrics

| Metric | Target |
|---|---|
| Time to generate an SDS from scratch | < 10 minutes |
| Time to generate an SDS from uploaded document | < 5 minutes |
| Chemical database lookup accuracy | > 95% |
| GHS auto-classification accuracy | > 90% (validated against manual classification) |
| Regulations supported at launch | 4 (OSHA, EU CLP, China GB, GHS) |
| Industries supported at launch | 3 (Chemical, Textile, Food) |
| PDF generation reliability | > 99% success rate |

---

## Future Enhancements (Beyond Phase 2)

- Mobile app for field technicians
- OCR pipeline for digitizing legacy paper SDS archives at scale
- AI-powered hazard classification improvements via fine-tuned models
- Blockchain-based document verification and tamper detection
- Voice input for hands-free data entry in lab environments
- Customer-facing SDS distribution portal with access controls
