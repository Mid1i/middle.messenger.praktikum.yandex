export const METHODS = {
	GET: "GET",
	POST: "POST",
	PUT: "PUT",
	DELETE: "DELETE",
} as const;

export const DEFAULT_TIMEOUT = 5000;

export const BASE_URL = import.meta.env.VITE_BASE_URL;

const apiUrl = new URL(BASE_URL);

export const WS_BASE_URL = `${apiUrl.protocol === "https:" ? "wss:" : "ws:"}//${apiUrl.host}/ws/chats`;
