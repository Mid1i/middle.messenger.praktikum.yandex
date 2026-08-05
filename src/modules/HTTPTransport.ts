import type { IRequestOptions } from "@/types/requests";
import type { QueryParams } from "@/types/requests";

import { DEFAULT_TIMEOUT, METHODS } from "@/constants/requests";
import { createHTTPError, hasContentType, isPlainObject } from "@/services/requests";
import { parseResponse, queryStringify } from "@/services/requests";

type HTTPMethod = <R = unknown>(url: string, options?: IRequestOptions) => Promise<R>;

export default class HTTPTransport {
	public get: HTTPMethod = (url, options = {}) => {
		return this.request(url, { ...options, method: METHODS.GET });
	};

	public post: HTTPMethod = (url, options = {}) => {
		return this.request(url, { ...options, method: METHODS.POST });
	};

	public put: HTTPMethod = (url, options = {}) => {
		return this.request(url, { ...options, method: METHODS.PUT });
	};

	public delete: HTTPMethod = (url, options = {}) => {
		return this.request(url, { ...options, method: METHODS.DELETE });
	};

	public request<TResponse = unknown>(
		url: string,
		options: IRequestOptions = {},
	): Promise<TResponse> {
		const { headers = {}, method, data, responseType, timeout = DEFAULT_TIMEOUT } = options;

		return new Promise<TResponse>((resolve, reject) => {
			if (!method) {
				reject(new Error("Не указан метод HTTP-запроса"));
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
					createHTTPError(`Сервер вернул ошибку ${xhr.status}`, {
						status: xhr.status,
						statusText: xhr.statusText,
						response: parseResponse(xhr),
						request: xhr,
					}),
				);
			};

			xhr.onabort = () => {
				reject(
					createHTTPError("Запрос был отменён", {
						reason: "Request aborted",
						request: xhr,
					}),
				);
			};

			xhr.onerror = () => {
				reject(
					createHTTPError("Не удалось связаться с сервером", {
						reason: "Network error",
						request: xhr,
					}),
				);
			};

			xhr.ontimeout = () => {
				reject(
					createHTTPError("Сервер не ответил вовремя", {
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
