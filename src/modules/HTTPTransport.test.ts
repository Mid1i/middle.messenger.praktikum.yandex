import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import HTTPTransport from "./HTTPTransport";

class FakeXMLHttpRequest {
	public static instances: FakeXMLHttpRequest[] = [];

	public method = "";
	public url = "";
	public withCredentials = false;
	public timeout = 0;
	public responseType: XMLHttpRequestResponseType = "";
	public response: unknown = null;
	public responseText = "";
	public status = 0;
	public statusText = "";
	public sentBody: Document | XMLHttpRequestBodyInit | null = null;
	public readonly headers = new Map<string, string>();
	public responseContentType: string | null = null;

	public onload: (() => void) | null = null;
	public onabort: (() => void) | null = null;
	public onerror: (() => void) | null = null;
	public ontimeout: (() => void) | null = null;

	constructor() {
		FakeXMLHttpRequest.instances.push(this);
	}

	public open(method: string, url: string): void {
		this.method = method;
		this.url = url;
	}

	public setRequestHeader(name: string, value: string): void {
		this.headers.set(name, value);
	}

	public getResponseHeader(name: string): string | null {
		return name.toLowerCase() === "content-type" ? this.responseContentType : null;
	}

	public send(body: Document | XMLHttpRequestBodyInit | null = null): void {
		this.sentBody = body;
	}
}

beforeEach(() => {
	FakeXMLHttpRequest.instances = [];
	vi.stubGlobal("XMLHttpRequest", FakeXMLHttpRequest);
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("HTTPTransport", () => {
	it("сериализует GET-параметры и отправляет запрос с cookie", async () => {
		const transport = new HTTPTransport();
		const responsePromise = transport.get<string>("https://example.test/chats", {
			data: { title: "Общий чат" },
		});
		const xhr = FakeXMLHttpRequest.instances[0];

		expect(xhr.url).toBe(
			"https://example.test/chats?title=%D0%9E%D0%B1%D1%89%D0%B8%D0%B9%20%D1%87%D0%B0%D1%82",
		);
		expect(xhr.method).toBe("GET");
		expect(xhr.withCredentials).toBe(true);

		xhr.status = 200;
		xhr.responseText = "ok";
		xhr.onload?.();

		await expect(responsePromise).resolves.toBe("ok");
	});

	it("отправляет объект как JSON и разбирает JSON-ответ", async () => {
		const transport = new HTTPTransport();
		const responsePromise = transport.post<{ id: number }>("https://example.test/chats", {
			data: { title: "Новый чат" },
		});
		const xhr = FakeXMLHttpRequest.instances[0];

		expect(xhr.headers.get("Content-Type")).toBe("application/json");
		expect(xhr.sentBody).toBe(JSON.stringify({ title: "Новый чат" }));

		xhr.status = 200;
		xhr.responseText = JSON.stringify({ id: 42 });
		xhr.responseContentType = "application/json; charset=utf-8";
		xhr.onload?.();

		await expect(responsePromise).resolves.toEqual({ id: 42 });
	});

	it("отклоняет Promise для ошибочного HTTP-статуса", async () => {
		const transport = new HTTPTransport();
		const responsePromise = transport.get("https://example.test/chats");
		const xhr = FakeXMLHttpRequest.instances[0];

		xhr.status = 500;
		xhr.statusText = "Server Error";
		xhr.responseText = JSON.stringify({ reason: "Ошибка сервера" });
		xhr.responseContentType = "application/json";
		xhr.onload?.();

		await expect(responsePromise).rejects.toMatchObject({
			message: "Сервер вернул ошибку 500",
			status: 500,
			response: { reason: "Ошибка сервера" },
		});
	});

	it("обрабатывает сетевую ошибку и таймаут", async () => {
		const transport = new HTTPTransport();
		const networkPromise = transport.get("https://example.test/network");
		const networkXhr = FakeXMLHttpRequest.instances[0];

		networkXhr.onerror?.();

		await expect(networkPromise).rejects.toMatchObject({
			message: "Не удалось связаться с сервером",
			reason: "Network error",
		});

		const timeoutPromise = transport.get("https://example.test/timeout", { timeout: 100 });
		const timeoutXhr = FakeXMLHttpRequest.instances[1];

		timeoutXhr.ontimeout?.();

		await expect(timeoutPromise).rejects.toMatchObject({
			message: "Сервер не ответил вовремя",
			reason: "Request timeout",
			timeout: 100,
		});
	});
});
