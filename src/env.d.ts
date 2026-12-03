/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Umami's website id. Without it no analytics script is added. */
  readonly VITE_UMAMI_WEBSITE_ID?: string
  /** Umami's script, for a self-hosted Umami. Defaults to Umami Cloud's. */
  readonly VITE_UMAMI_SRC?: string
}
