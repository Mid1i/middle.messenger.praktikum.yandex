import type { METHODS } from "@/constants/requests";

export type HTTPMethod = (typeof METHODS)[keyof typeof METHODS];

export type QueryParams = Record<string, unknown>;

export type RequestData = QueryParams | XMLHttpRequestBodyInit;

export interface IRequestOptions {
	headers?: Record<string, string>;
	method?: HTTPMethod;
	data?: RequestData;
	responseType?: XMLHttpRequestResponseType;
	timeout?: number;
};

export interface IHTTPErrorDetails {
	status?: number;
	statusText?: string;
	response?: unknown;
	reason?: "Request aborted" | "Network error" | "Request timeout";
	timeout?: number;
	request: XMLHttpRequest;
};

export type HTTPError = Error & IHTTPErrorDetails;