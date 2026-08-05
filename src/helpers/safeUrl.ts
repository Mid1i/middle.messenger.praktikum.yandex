const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

export default function safeUrl(value: unknown): string {
	if (typeof value !== "string") {
		return "";
	}

	const url = value.trim();

	if (!url || (url.startsWith("/") && !url.startsWith("//"))) {
		return url;
	}

	try {
		const parsedUrl = new URL(url, window.location.origin);

		return ALLOWED_PROTOCOLS.has(parsedUrl.protocol) ? url : "";
	} catch {
		return "";
	}
}
