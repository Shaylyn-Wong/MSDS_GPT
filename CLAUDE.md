# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MSD_GPT is a web-based platform that generates Safety Data Sheets (SDS/MSDS) compliant with international regulations. It combines chemical database integration (PubChem), AI-assisted document extraction, and GHS hazard classification to automate safety documentation.

**MVP scope:** 3 industries (Chemical Manufacturing, Textile & Dye, Food & Beverage) and 4 regulations (OSHA HazCom 2012, EU CLP, China GB/T 16483-2008, GHS Rev.10).

## Commands

```bash
npm run dev          # Start dev server (http://localhost:3000)
npm run build        # Production build
npm run lint         # Run ESLint
npx tsc --noEmit     # Type check without emitting
npx prisma migrate dev   # Run database migrations
npx prisma db seed       # Seed database
npx prisma studio        # Open Prisma Studio GUI
```

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js (App Router) + shadcn/ui + Tailwind CSS |
| Backend | Next.js API routes |
| Database | PostgreSQL + Prisma ORM (JSONB for flexible fields) |
| Auth | Auth.js (NextAuth v5) — email + Google OAuth |
| Validation | Zod (shared client/server schemas) |
| Forms | react-hook-form + @hookform/resolvers |
| PDF Generation | Puppeteer (server-side HTML/CSS rendering) |
| AI Extraction | LLM behind abstraction layer |
| Chemical APIs | PubChem PUG REST (rate limit: max 5 req/sec) |
| File Storage | S3-compatible (AWS S3 / MinIO) |
| Background Jobs | BullMQ + Redis |
| Caching | Redis (chemical data cache with 30-day TTL) |
| SDS Templates | Handlebars (.hbs files) |

## Architecture Principles

- **Industry schemas live in the database, not code.** Adding an industry = data migration, not code deployment. The `industry_schemas` table defines required/optional fields and validation rules per industry.
- **SDS content stored as JSONB** in `sds_documents.content_json`. Decouples document structure from template rendering.
- **Organization-scoped queries everywhere.** All product/SDS queries filter by `organization_id` even in MVP.
- **LLM provider abstraction.** AI extraction is behind an interface so providers are swappable without code changes.
- **Background jobs from day one.** AI extraction runs async via BullMQ.

## Project Structure

```
src/
├── app/
│   ├── (auth)/           # Login, register, onboarding pages
│   ├── (dashboard)/      # Protected app pages (products, SDS)
│   └── api/              # API routes (products, chemicals, sds, etc.)
├── components/
│   ├── ui/               # shadcn/ui components
│   ├── products/         # Product form, table, filters
│   ├── ghs/              # GHS classification UI
│   ├── sds/              # SDS preview, version history
│   └── extraction/       # AI extraction upload/review
├── lib/
│   ├── pubchem/          # PubChem API client, cache, mapper
│   ├── ghs/              # Classification engine, rules, phrases
│   ├── sds/              # Templates, builder, renderer
│   ├── extraction/       # LLM providers, document parser
│   ├── pdf/              # Puppeteer PDF generator
│   ├── storage/          # S3 helpers
│   ├── jobs/             # BullMQ queue and workers
│   └── validations/      # Shared Zod schemas
├── hooks/                # Custom React hooks
└── types/                # Shared TypeScript types
prisma/
├── schema.prisma         # Database schema
└── seed.ts               # Seed data (industry schemas)
public/
└── ghs/                  # GHS pictogram SVGs
```

## Key Conventions

- Path alias: `@/*` maps to `./src/*`
- API error shape: `{ error: string, details?: any }`
- All API inputs validated with Zod `.safeParse()`, return 400 on failure
- All DB queries scoped by user's `organizationId`
- Prisma client singleton at `src/lib/db.ts`
- Auth session accessed via `auth()` server-side, `useSession()` client-side
