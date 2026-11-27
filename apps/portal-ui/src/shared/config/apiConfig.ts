// Vite loads .env.development for npm run dev and .env.production for npm run build.
// Development uses the local /api proxy; production calls the deployed Function App.
// An explicit base URL must include the API route prefix (for example, https://api.example/api).
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') || '/api';
