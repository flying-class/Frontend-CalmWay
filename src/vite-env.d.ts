/// <reference types="vite/client" />

interface ImportMetaEnv {
	/**
	 * API base URL used by the browser at runtime.
	 * - Absolute: https://api.example.com
	 * - Relative: /api (works with dev proxy)
	 */
	readonly VITE_API_BASE_URL?: string

	/** Vite dev-server proxy target (dev-only, read in vite.config.ts). */
	readonly VITE_DEV_PROXY_TARGET?: string
}

interface ImportMeta {
	readonly env: ImportMetaEnv
}
