# Request Api

Shared API conventions/gateway-facing request handling. Keep actual use-case endpoints in their bounded context unless they are truly platform-wide.

This component must remain reusable and must not encode staffing, budget or another specific business workflow.
