import type { IRequestOptions } from "@/types/requests";
import type { QueryParams } from "@/types/requests";

import { DEFAULT_TIMEOUT, METHODS } from "@/constants/requests";
import { createHTTPError, hasContentType, isPlainObject } from "@/services/requests";
import { parseResponse, queryStringify } from "@/services/requests";

export default class HTTPTransport {
	public get<TResponse = unknown>(
		url: string,
		options: IRequestOptions = {},
	): Promise<TResponse> {
		return this.request<TResponse>(url, { ...options, method: METHODS.GET });
	}

	public post<TResponse = unknown>(
		url: string,
		options: IRequestOptions = {},
	): Promise<TResponse> {
		return this.request<TResponse>(url, { ...options, method: METHODS.POST });
	}

	public put<TResponse = unknown>(
		url: string,
		options: IRequestOptions = {},
	): Promise<TResponse> {
		return this.request<TResponse>(url, { ...options, method: METHODS.PUT });
	}

	public delete<TResponse = unknown>(
		url: string,
		options: IRequestOptions = {},
	): Promise<TResponse> {
		return this.request<TResponse>(url, { ...options, method: METHODS.DELETE });
	}

	public request<TResponse = unknown>(
		url: string,
		options: IRequestOptions = {},
	): Promise<TResponse> {
		const { headers = {}, method, data, responseType, timeout = DEFAULT_TIMEOUT } = options;

		return new Promise<TResponse>((resolve, reject) => {
			if (!method) {
				reject(new Error("HTTP method is required"));
				return;
			}

			const xhr = new XMLHttpRequest();
			const isGet = method === METHODS.GET;
			const requestUrl =
				isGet && data !== undefined ? `${url}${queryStringify(data as QueryParams)}` : url;

			xhr.open(method, requestUrl);
			xhr.withCredentials = true;
			xhr.timeout = timeout;

			if (responseType) {
				xhr.responseType = responseType;
			}

			Object.entries(headers).forEach(([key, value]) => {
				xhr.setRequestHeader(key, value);
			});

			xhr.onload = () => {
				if (xhr.status >= 200 && xhr.status < 300) {
					resolve(parseResponse(xhr) as TResponse);
					return;
				}

				reject(
					createHTTPError(`Request failed with status ${xhr.status}`, {
						status: xhr.status,
						statusText: xhr.statusText,
						response: parseResponse(xhr),
						request: xhr,
					}),
				);
			};

			xhr.onabort = () => {
				reject(
					createHTTPError("Request aborted", { reason: "Request aborted", request: xhr }),
				);
			};

			xhr.onerror = () => {
				reject(createHTTPError("Network error", { reason: "Network error", request: xhr }));
			};

			xhr.ontimeout = () => {
				reject(
					createHTTPError("Request timeout", {
						reason: "Request timeout",
						timeout,
						request: xhr,
					}),
				);
			};

			if (isGet || data === undefined || data === null) {
				xhr.send();
			} else if (isPlainObject(data)) {
				if (!hasContentType(headers)) {
					xhr.setRequestHeader("Content-Type", "application/json");
				}

				xhr.send(JSON.stringify(data));
			} else {
				xhr.send(data);
			}
		});
	}
}
