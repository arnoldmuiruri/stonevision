# Architecture

## Stack Choices

### Next.js 14 (App Router)
Single deployment unit for frontend and backend. Route Handlers replace a separate API server. Vercel deployment is zero-config.

### Client-Side Rendering for Visualization
Material preview runs entirely in the browser via Canvas API. No round-trips per material switch means sub-second updates and zero compute cost per preview. The tradeoff is a larger JS bundle and no server-side render for the canvas state — acceptable for an interactive tool.

### SAM 2 via Replicate
Meta's Segment Anything Model 2 produces pixel-accurate masks with no training data. Replicate handles GPU infra. Wrapped behind `SegmentationProvider` interface so the model version or host can be swapped without touching the API route.

### Cloudflare R2
S3-compatible, no egress fees. Images are uploaded server-side (presigned URL flow) to avoid exposing credentials to the browser.

### Neon PostgreSQL + Prisma
Serverless-compatible Postgres. Prisma handles migrations and type-safe queries. Schema includes `tenantId` on all major entities for future multi-tenancy.

### NextAuth v5 (beta)
Handles admin session auth. Supports OAuth and magic-link email. Admin routes protected at middleware level.

## Scaling Considerations

- Image processing (sharp) runs in the Next.js serverless function. For high volume, move to a dedicated worker (e.g. Cloudflare Worker with WASM sharp).
- Replicate calls are async — for better UX under load, add a job queue (BullMQ or Inngest) with a webhook callback.
- R2 bucket can be CDN-fronted with Cloudflare for global low-latency image delivery.
- Multi-tenant expansion requires adding tenant resolution middleware (subdomain or JWT claim) and scoping all DB queries.
