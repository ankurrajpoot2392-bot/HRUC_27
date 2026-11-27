# Adding a new use case

Example: `supplier-onboarding`

1. Create `apps/portal-ui/src/use-cases/supplier-onboarding/`.
2. Register its tile/route in the UI use-case registry.
3. Create `services/use-cases/supplier-onboarding/` with:
   - `api/`
   - `application/`
   - `domain/`
   - `infrastructure/`
   - `agents/`
   - `prompts/`
   - `tools/`
   - `workflows/`
   - `contracts/`
   - `tests/`
4. Create `config/use-cases/supplier-onboarding/`.
5. Create evaluation dataset/scenario folders.
6. Create `docs/use-cases/supplier-onboarding/`.
7. Add a feature flag.
8. Update `governance/CODEOWNERS`.
9. Add a new MCP server only if the capability is reusable, governed and should be callable by multiple agents/use cases.
10. Run `python scripts/validate_repo_structure.py`.

Do not add a new top-level folder for a use case.
