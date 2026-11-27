# Master Tables

Controlled reference data used by staffing requests.

Keep frequently reused business classifications here rather than duplicating text values on every transaction.

`EstablishmentNumber` identifies a single post and owns its required `JobTitle` value.
The establishment number is unique; title text may be shared by different posts
(for example, multiple establishment numbers can have the title `Lecturer - Maths`).
Blank source titles use `NA`.

The establishment seed updates existing posts without replacing their IDs and imports
posts even when their department/cost-centre/location mapping cannot be resolved.
An unresolved mapping stays null; an existing mapping is preserved during an update.
The lookup API displays `NA` for an unresolved department.

`JobTitleId` and the shared `JobTitle` table are retained for compatibility with existing
deployments. The seed backfills the direct title from that reference when upgrading;
new establishment rows use their own `JobTitle` value.
