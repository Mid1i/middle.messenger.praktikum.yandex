import type { HTTPError, IHTTPErrorDetails, QueryParams } from "@/types/requests";

export function queryStringify(data: QueryParams): string {
	if (!isPlainObject(data)) {
		throw new Error("Input must be a plain object");
	}

	const query = getParams(data)
		.map(([key, value]) => `${encodeURIComponent(key)}=${value}`)
		.join("&");

	return query ? `?${query}` : "";
}

export function isPlainObject(data: unknown): data is QueryParams {
	return (
		typeof data === "object" &&
		data !== null &&
		data.constructor === Object &&
		Object.prototype.toString.call(data) === "[object Object]"
	);
}

function isArray(data: unknown): data is unknown[] {
	return Array.isArray(data);
}

function isArrayOrObject(data: unknown): data is QueryParams | unknown[] {
	return isPlainObject(data) || isArray(data);
}

function getKey(key: string, parentKey?: string): string {
	return parentKey ? `${parentKey}[${key}]` : key;
}

function getParams(data: QueryParams | unknown[], parentKey?: string): [string, string][] {
	const result: [string, string][] = [];

	Object.entries(data).forEach(([key, value]) => {
		const fullKey = getKey(key, parentKey);

		if (isArrayOrObject(value)) {
			result.push(...getParams(value, fullKey));
			return;
		}

		result.push([fullKey, encodeURIComponent(String(value))]);
	});

	return result;
}

export function hasContentType(headers: Record<string, string>): boolean {
	return Object.keys(headers).some((header) => header.toLowerCase() === "content-type");
}

export function createHTTPError(message: string, details: IHTTPErrorDetails): HTTPError {
	return Object.assign(new Error(message), details);
}

export function parseResponse(xhr: XMLHttpRequest): unknown {
	if (xhr.responseType) {
		return xhr.response;
	}

	const contentType = xhr.getResponseHeader("Content-Type");

	if (contentType?.includes("application/json")) {
		try {
			return JSON.parse(xhr.responseText) as unknown;
		} catch {
			return xhr.responseText;
		}
	}

	return xhr.responseText;
}
