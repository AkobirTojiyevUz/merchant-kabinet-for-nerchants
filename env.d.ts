/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_API_MOCK?: string;
  readonly VITE_EIMZO_API_KEYS?: string;
  readonly VITE_EDS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
