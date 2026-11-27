# HRUC Agentic AI Platform — Implementation Repository

This repository is a starter structure for a **single reusable user experience hosting multiple business use cases**, while keeping **each use case's backend, workflow, agents, prompts and domain logic isolated**.

It is aligned to the supplied HLD:
- Common React/TypeScript portal and reusable experience layer
- Deterministic workflow remains authoritative
- Agentic AI is advisory and human-in-the-loop
- Microsoft Foundry / Azure AI runtime separated from official workflow state
- MCP/tool layer for governed access to enterprise capabilities
- Shared platform services for notification, audit, reporting, validation and integration
- Data, configuration, security, observability and IaC separated from application code

## Design rule

**One UI shell; many use-case feature modules; separate backend bounded contexts.**

A new business capability should normally create:
1. `apps/portal-ui/src/use-cases/<use-case>/` — UI feature module only.
2. `services/use-cases/<use-case>/` — isolated backend implementation.
3. `config/use-cases/<use-case>/` — runtime configuration.
4. `evaluation/datasets/<use-case>/` and `evaluation/scenarios/<use-case>/` — AI evaluation assets.
5. `docs/use-cases/<use-case>/` — functional and technical documentation.
6. Additional MCP servers only if a genuinely reusable governed tool is required.

Do **not** place use-case-specific business logic in `services/platform/`, `packages/`, `mcp/shared/`, or the UI shell.

## Repository map

- `apps/portal-ui/` — one multi-use-case web application.
- `apis/HRUC.PlatformServices/` — one Azure Functions host referencing the staffing
  and logging libraries; see its [development and deployment guide](apis/HRUC.PlatformServices/README.md).
- `services/use-cases/` — business capabilities; independently owned/deployable backends.
- `services/platform/` — shared deterministic platform services.
- `packages/` — reusable libraries only; no business workflow logic.
- `mcp/` — governed tool servers exposed to agents.
- `data/` — database/search/blob definitions and migration assets.
- `infra/` — IaC modules and environment compositions.
- `config/` — configuration, feature flags and policy references.
- `evaluation/` — agent/prompt test data, scenarios and evaluation harness.
- `docs/` — architecture, ADRs, use-case docs and runbooks.
- `pipelines/` — CI/CD definitions.
- `scripts/` — repository/developer automation.
- `governance/` — structural rules, ownership and repository policy.

## Guardrails

Run:

```bash
python scripts/validate_repo_structure.py
```

The validator prevents unapproved top-level folders and checks that every use-case backend follows the expected bounded-context layout.

To add a new use case, copy an existing use-case skeleton and register it in `governance/repository-structure.json`.

## Important architectural boundaries

- The **workflow engine and application services own business state**.
- Agents may analyse, draft, classify, summarise and recommend; they do **not** autonomously approve or change authoritative workflow status.
- Store AI recommendations separately from the final human/business decision.
- Prompts and agent instructions are version-controlled outside application source code.
- Shared code must earn its way into `packages/`; avoid premature abstraction.
- Cross-use-case access happens through documented APIs/events/contracts, not direct imports into another use case's domain.
