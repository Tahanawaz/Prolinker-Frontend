/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** ProLinker API base: "/api/v1" in development (proxied), full URL in production. */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
