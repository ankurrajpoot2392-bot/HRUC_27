# Use-case architecture contract

Every backend use case follows this dependency direction:

`api -> application -> domain`

Infrastructure, workflow and agent adapters implement interfaces defined inward. The domain must not import Azure SDKs, Foundry SDKs, database clients, HTTP clients or UI code.

## Folder responsibilities
- `api/`: HTTP/API endpoints, request/response mapping, auth boundary.
- `application/`: commands, queries, orchestration and use-case services.
- `domain/`: entities, value objects, invariants and business rules.
- `infrastructure/`: database, messaging, Azure SDK and external adapters.
- `agents/`: agents specific to this use case.
- `prompts/`: versioned system/task prompts and prompt metadata.
- `tools/`: agent-callable use-case tools/adapters; not global MCP tools.
- `workflows/`: deterministic state machine / durable workflow definitions.
- `contracts/`: API/event schemas owned by the use case.
- `tests/`: unit, integration and contract tests.

## Prohibited
- UI code.
- Direct dependency on another use case's internals.
- Business state transitions performed solely by an LLM/agent.
- Secrets committed to source control.
