# Decision Log

## Canvas API over server-side compositing
**Decision:** Render material textures client-side with Canvas 2D.
**Alternatives considered:** Server-side with sharp/Pillow; WebGL for advanced lighting.
**Reason:** Canvas 2D is sufficient for texture overlay + basic lighting blend. No per-render cloud cost. WebGL would improve realism but adds significant complexity for V1.

## Provider interface for segmentation
**Decision:** Wrap Replicate behind `SegmentationProvider` interface.
**Reason:** Replicate model versions and pricing change. Interface allows drop-in swap to Hugging Face Inference API, Modal, or self-hosted without touching the API route.

## SAM 2 over classic CV (OpenCV contour detection)
**Decision:** Use SAM 2 for mask generation.
**Reason:** Kitchen countertops vary enormously in shape, material, and lighting. SAM 2 generalizes across all cases. OpenCV approaches require manual threshold tuning per image.

## Soft delete for materials
**Decision:** `status: INACTIVE` rather than hard delete.
**Reason:** Leads reference materials. Hard delete would orphan lead records or require cascades. Inactive materials remain visible in historical lead data.

## Single tenant for V1 with tenantId scaffolded
**Decision:** All entities carry `tenantId` but V1 hardcodes `DEFAULT_TENANT_ID`.
**Reason:** Adding multi-tenancy after the fact requires a schema migration and extensive query audits. Scaffolding now costs one FK per table but avoids a major refactor later.
