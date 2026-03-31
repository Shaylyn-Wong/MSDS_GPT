# PRD: MSDGPT - Universal MSD Generation System

## Introduction

MSDGPT is an AI-powered system that generates Material Safety Data sheets for multiple industries. The system automates the creation of safety documentation across various sectors including textile dyes & chemicals, food industry, packaging materials, cosmetics, and more. It processes industry-specific data and generates properly formatted MSD sheets according to global regulatory standards.

## Supported Industries

- **Textile & Dye Industry**: Fabric dyes, chemical auxiliaries, finishing agents
- **Food & Beverage**: Food additives, flavorings, processing agents
- **Packaging Materials**: Inks, coatings, adhesives, plastic additives
- **Cosmetics & Personal Care**: Cosmetic ingredients, fragrances, preservatives
- **Cleaning & Detergents**: Industrial cleaners, sanitizers, laundry chemicals
- **Paints & Coatings**: Pigments, solvents, coating additives
- **Pharmaceutical**: Active ingredients, excipients, cleaning agents
- **Automotive**: Lubricants, coolants, brake fluids, battery chemicals

## Goals

- Automate MSD sheet generation across multiple industries
- Ensure global regulatory compliance (OSHA, GHS, REACH)
- Support industry-specific data schemas and templates
- Provide batch processing for enterprise-level catalogs
- Generate output in multiple formats (PDF, HTML, digital)
- Include multi-language support for international markets
- Enable template customization for different industries

## User Stories

### US-001: Implement modular industry-specific data schemas
**Description:** As a developer, I need to create flexible data schemas that support different industry requirements while maintaining a common core structure.

**Acceptance Criteria:**
- [ ] Define base MSD schema with common fields (chemical name, CAS, hazards)
- [ ] Create industry-specific extensions (textile fields, food-grade indicators, etc.)
- [ ] Implement validation rules for each industry type
- [ ] Support multi-ingredient composition for all industries
- [ ] Add translation key structure for multi-language support
- [ ] Typecheck passes

### US-002: Create chemical hazard database integration
**Description:** As a developer, I want to integrate with global chemical databases to automatically populate hazard information for any industry.

**Acceptance Criteria:**
- [ ] Connect to PubChem, ECHA, and NITE (Japan) APIs
- [ ] Auto-populate GHS classification data from CAS numbers
- [ ] Cache hazard data locally with cache invalidation
- [ ] Handle API failures with fallback mechanisms
- [ ] Support multilingual hazard statements
- [ ] Typecheck passes

### US-003: Build industry-aware product input interface
**Description:** As a user, I want to input product information through a dynamic form that adapts to my specific industry requirements.

**Acceptance Criteria:**
- [ ] Create form with industry selector (drop-down with 8 industries)
- [ ] Dynamically show/hide fields based on selected industry
- [ ] Auto-complete based on chemical database integration
- [ ] Support mixture/composition input for complex products
- [ ] Validate required fields per industry standards
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-004: Implement batch processing for enterprise catalogs
**Description:** As a user, I want to upload thousands of products from different industries and generate MSD sheets efficiently.

**Acceptance Criteria:**
- [ ] Accept Excel/CSV files with industry column
- [ ] Validate data and identify missing required fields
- [ ] Process up to 1000 products simultaneously
- [ ] Show real-time progress with completion estimates
- [ ] Generate separate PDF for each product with proper naming
- [ ] Create detailed error log with row numbers for corrections
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-005: Add multi-language support with regional variants
**Description:** As a user, I want to generate MSD sheets in multiple languages with region-specific formatting for global distribution.

**Acceptance Criteria:**
- [ ] Support English, Spanish, German, French, Japanese, Chinese
- [ ] Auto-translate standard phrases and GHS statements
- [ ] Allow manual translation override for technical terms
- [ ] Generate region-specific layouts (US 16-section, EU Annex format)
- [ ] Store translations in structured JSON format
- [ ] Support right-to-left languages for future expansion
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-006: Create industry template management system
**Description:** As a user, I want to customize MSD sheet templates for different industries while maintaining compliance with global standards.

**Acceptance Criteria:**
- [ ] Create base template with common sections
- [ ] Build industry-specific template variants
- [ ] Allow logo and branding customization per template
- [ ] Support custom sections for proprietary information
- [ ] Validate template compliance before saving
- [ ] Version control for template updates
- [ ] Typecheck passes
- [ ] Verify changes work in browser

### US-007: Generate PDF with dynamic template selection
**Description:** As a user, I want to generate PDF documents that automatically use the correct template based on product industry and target region.

**Acceptance Criteria:**
- [ ] Render PDF using appropriate industry template
- [ ] Include GHS pictograms and hazard statements
- [ ] Add company branding from template settings
- [ ] Support both US and EU formatting standards
- [ ] Generate QR code with unique document identifier
- [ ] Add revision tracking metadata
- [ ] Typecheck passes
- [ ] Verify changes work in browser

## Non-Goals (Enterprise Features - Phase 2)

### US-008: Document revision tracking system
**Description:** Track and manage document versions when product information changes

### US-009: Advanced compliance checking
**Description:** Automated verification against region-specific regulations

### US-010: Integration with ERP systems
**Description:** Connect with SAP, Oracle, and other enterprise systems

### US-011: Audit trail and electronic signatures
**Description:** Full documentation tracking with approval workflows

### US-012: Multi-tenant SaaS platform
**Description:** Support multiple organizations with isolated data

## Technical Considerations

- Use queue system (Bull/BullMQ) for handling batch processing jobs
- Implement rate limiting for external API calls to chemical databases
- Store templates as Handlebars or EJS files for dynamic rendering
- Use PDFKit or Puppeteer for high-quality PDF generation
- Implement Redis caching for chemical data with TTL
- Support horizontal scaling for enterprise workloads
- Database sharding by industry for performance optimization
- Store generated files in cloud storage (S3, Azure Blob)
- Implement WebSocket connections for real-time batch processing updates
- Add API endpoints for third-party integrations

## Future Enhancements

- Mobile app for field technicians
- OCR integration for digitizing existing paper MSD sheets
- AI-powered hazard classification suggestions
- Integration with inventory management systems
- Blockchain for document verification
- Voice input for hands-free data entry