/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_API_SCOPE?: string;
  readonly VITE_ENTRA_CLIENT_ID?: string;
  readonly VITE_ENTRA_TENANT_ID?: string;
  readonly VITE_ENTRA_AUTHORITY?: string;
  readonly VITE_ENTRA_SCOPE?: string;
  readonly VITE_ENTRA_REDIRECT_URI?: string;
  readonly VITE_ENTRA_ADMIN_ROLE?: string;
  readonly VITE_ENTRA_FINANCE_APPROVER_ROLE?: string;
  readonly VITE_ENTRA_REQUESTER_ROLE?: string;
  readonly VITE_ENTRA_REQUIRE_APP_ROLE?: string;
}
