# PRD: MSD_GPT - Multi-Regulation SDS/MSDS Generator

## Introduction

MSD_GPT is a web-based platform that enables enterprises and professionals to generate Safety Data Sheets (SDS/MSDS) compliant with multiple international regulations. The platform combines intelligent data extraction, chemical database integration, and AI-assisted hazard classification to streamline the creation, management, and storage of safety documentation for chemicals, packaging materials, cosmetics, and other industrial products.

## Goals

- Enable users to generate SDS/MSDS documents compliant with GHS, OSHA, EU CLP, and China GB regulations
- Support multiple data input methods: manual entry, document upload with AI extraction, and chemical database integration
- Provide enterprise-grade data storage with organization-level access controls
- Reduce SDS generation time from hours to minutes through automation
- Ensure regulatory accuracy with built-in validation and template management
- Support both individual professionals and enterprise teams with appropriate pricing tiers

## User Stories

### US-001: Project Setup and Database Schema
**Description:** As a developer, I need to establish the foundational database schema to store chemical products, SDS documents, and enterprise data.

**Acceptance Criteria:**
- [ ] Create `products` table with fields: id, name, cas_number, molecular_formula, synonyms, created_at, updated_at, organization_id
- [ ] Create `sds_documents` table with fields: id, product_id, version, regulation_type, status, content_json, generated_pdf_url, created_by, created_at
- [ ] Create `organizations` table with fields: id, name, tier (individual/team/enterprise), settings, created_at
- [ ] Create `users` table with fields: id, email, organization_id, role (admin/member), created_at
- [ ] Create `hazard_classifications` table with fields: id, product_id, regulation, hazard_class, hazard_statement, precautionary_statement
- [ ] Create `chemical_properties` table for physical/chemical data storage
- [ ] Run migrations successfully
- [ ] Typecheck passes

### US-002: User Authentication and Organization Management
**Description:** As a user, I want to sign up and manage my organization so that my team can collaborate on SDS documents.

**Acceptance Criteria:**
- [ ] Email/password and OAuth (Google) sign-up/sign-in
- [ ] Organization creation during onboarding
- [ ] Invite team members via email
- [ ] Role-based access control (Admin can manage everything, Member can create/edit)
- [ ] Organization settings page (name, logo, default regulations)
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-003: Manual Product Data Entry Form
**Description:** As a chemist, I want to manually enter chemical product information so I can generate an SDS from scratch.

**Acceptance Criteria:**
- [ ] Multi-step form: Product Identity → Hazard Identification → Composition → Physical Properties → Handling/Storage
- [ ] Real-time validation for required fields
- [ ] CAS number format validation
- [ ] Auto-save draft every 30 seconds
- [ ] Support for mixtures (multiple components with percentages)
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-004: Chemical Database Integration (PubChem/ChemSpider)
**Description:** As a user, I want to auto-populate product data by entering a CAS number or chemical name so I don't have to type everything manually.

**Acceptance Criteria:**
- [ ] Search API integration with PubChem PUG REST
- [ ] Auto-fill: product name, molecular formula, molecular weight, physical properties
- [ ] Fallback to manual entry if chemical not found
- [ ] Cache external API results to reduce calls
- [ ] Display data source attribution
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-005: Document Upload with AI Extraction
**Description:** As a user, I want to upload existing documents (PDFs, Word, Excel) so the system can extract chemical data using AI.

**Acceptance Criteria:**
- [ ] Support PDF, DOCX, XLSX file uploads (max 10MB)
- [ ] Extract text using OCR if needed
- [ ] AI extraction of: product name, CAS numbers, composition, hazard classifications
- [ ] Review/edit extracted data before saving
- [ ] Show confidence scores for extracted fields
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-006: GHS Hazard Classification Engine
**Description:** As a user, I want the system to automatically suggest GHS hazard classifications based on chemical data so I ensure compliance.

**Acceptance Criteria:**
- [ ] Map chemical properties to GHS hazard classes
- [ ] Suggest hazard statements (H-phrases) and precautionary statements (P-phrases)
- [ ] Visual preview of GHS pictograms
- [ ] Allow manual override of auto-classifications
- [ ] Store classification rationale
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-007: Multi-Regulation SDS Template System
**Description:** As a user, I want to generate SDS documents compliant with different regulations (OSHA, EU CLP, China GB) so I can sell in multiple markets.

**Acceptance Criteria:**
- [ ] Template for OSHA HazCom 2012 (US)
- [ ] Template for EU CLP Regulation (EC) No 1272/2008
- [ ] Template for China GB/T 16483-2008
- [ ] Template for GHS Purple Book (global)
- [ ] Section ordering and content adapted per regulation
- [ ] Language selection (English, Chinese, etc.)
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-008: SDS Document Generation and PDF Export
**Description:** As a user, I want to generate a professionally formatted PDF SDS document so I can share it with customers.

**Acceptance Criteria:**
- [ ] Generate PDF with proper formatting and styling
- [ ] Include all 16 SDS sections per regulation
- [ ] Embed GHS pictograms as images
- [ ] Table of contents with clickable links
- [ ] Company logo and contact information in header
- [ ] Version tracking and revision history
- [ ] Typecheck passes
- [ ] Verify PDF output quality

### US-009: Product Library and Search
**Description:** As an enterprise user, I want to browse and search all my organization's products so I can find and update existing SDS documents.

**Acceptance Criteria:**
- [ ] Product list view with search by name/CAS
- [ ] Filter by regulation type, hazard class, last updated
- [ ] Sort by name, date, hazard level
- [ ] Pagination (25/50/100 per page)
- [ ] Quick actions: Edit, Duplicate, Generate SDS
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-010: SDS Version Management and Audit Trail
**Description:** As a compliance officer, I want to track all versions of an SDS and see who made changes so I can maintain audit trails.

**Acceptance Criteria:**
- [ ] Version history for each SDS document
- [ ] Diff view showing changes between versions
- [ ] Audit log: who, what, when for all changes
- [ ] Ability to restore previous version
- [ ] Export audit log as CSV
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-011: Dashboard and Analytics
**Description:** As an admin, I want to see analytics about my organization's SDS activity so I can track compliance status.

**Acceptance Criteria:**
- [ ] Dashboard with stats: total products, SDS generated this month, expiring soon
- [ ] Chart: SDS generation over time
- [ ] Chart: Products by hazard classification
- [ ] List: Recent activity (last 10 actions)
- [ ] Filter by date range
- [ ] Typecheck passes
- [ ] Verify changes work in browser

## Non-Goals

- No regulatory approval or certification services (users responsible for final compliance)
- No physical testing of chemicals (data entry only)
- No supply chain or inventory management features
- No customer portal for end-users to view SDS (focus on generator, not distribution)
- No mobile app in MVP (web-responsive only for phase 1)
- No real-time collaboration/ simultaneous editing
- No integration with ERP systems in MVP

## Technical Considerations

- **Database:** PostgreSQL for relational data, with JSONB for flexible SDS content storage
- **PDF Generation:** Puppeteer or react-pdf for server-side PDF rendering
- **AI/ML:** OpenAI GPT-4 for document extraction, with fallback rules-based extraction
- **External APIs:** PubChem PUG REST, ChemSpider (rate limiting and caching required)
- **File Storage:** S3-compatible storage for uploaded documents and generated PDFs
- **Authentication:** Auth.js (NextAuth) with email and OAuth providers
- **Frontend:** Next.js with shadcn/ui components
- **Background Jobs:** Queue system for AI extraction tasks (BullMQ or similar)

## Success Metrics

- User can generate a compliant SDS in under 10 minutes
- 95%+ accuracy on chemical database lookups
- Support for 4 major regulations at launch
- Handle 1000+ products per organization
