/// <reference types="vite/client" />

interface ImportMetaEnv {
	/**
	 * API base URL used by the browser at runtime.
	 * - Absolute: https://api.example.com
	 * - Relative: /api (works with dev proxy)
	 */
	readonly VITE_API_BASE_URL?: string
	readonly NEXT_PUBLIC_API_URL?: string

	/**
	 * Public storage URL used to compose view links from object keys.
	 * Example: http://localhost:9000/flyingclass-kyc-dev
	 */
	readonly NEXT_PUBLIC_STORAGE_URL?: string
	readonly VITE_STORAGE_BASE_URL?: string

	/** Vite dev-server proxy target (dev-only, read in vite.config.ts). */
	readonly VITE_DEV_PROXY_TARGET?: string
}

interface ImportMeta {
	readonly env: ImportMetaEnv
}
