# Solution boundaries

## UI
`apps/portal-ui` is the only end-user web application in this starter. Each use case is exposed as a tile/widget and route. UI modules call backend APIs through the shared API SDK.

## Use-case backends
Each folder under `services/use-cases` is a bounded context. It owns its API, application orchestration, domain rules, use-case agents, prompts, tools/adapters, workflows and tests.

## Platform services
`services/platform` contains capabilities that are reusable without knowing a use case: audit, notification, validation, reporting, integration handling, agent runtime and MCP gateway.

## Shared packages
`packages` holds libraries that are safe to reuse across services. If a library contains terms/rules that only make sense for staffing or budget approval, it belongs in that use case instead.

## MCP
MCP servers expose governed tools to agents. Tool implementations should enforce identity, authorization, validation, logging and least privilege.

## Data
Each use case should own its transactional schema logically. Shared reference data should be accessed through governed services/contracts rather than copied ad hoc.

## AI / workflow separation
Agent output is advisory. Deterministic workflows and human approval remain authoritative. Persist recommendation, rationale, model/prompt version, timestamp and human disposition separately from the official decision.
