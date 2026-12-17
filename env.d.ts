/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_EIMZO_API_KEYS?: string;
  readonly VITE_YANDEX_MAPS_API_KEY?: string;
  /** Dev only, from a gitignored `.env.development.local`: `[{name, login, password}]` quick sign-in buttons. */
  readonly VITE_DEV_ACCOUNTS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
