import type { FormValues } from "@/components/BaseForm";
import type { IErrorResponse } from "@/types/auth";
import type { HTTPError } from "@/types/requests";

import Router from "@/router";

export default abstract class AuthController {
	protected authenticate(request: () => Promise<unknown>): Promise<void> {
		const router = new Router("#app");

		return request()
			.then(() => router.go("/messenger"))
			.catch((error: unknown) => {
				if (this.redirectOnHTTPError(error)) {
					return;
				}

				this.prepareHTTPError(error);

				throw error;
			});
	}

	protected getString(data: FormValues, field: string, trim = true): string {
		const value = data[field];

		if (typeof value !== "string") {
			throw new Error(`Некорректное значение поля ${field}`);
		}

		return trim ? value.trim() : value;
	}

	protected redirectOnHTTPError(error: unknown): boolean {
		if (!this.isHTTPError(error)) {
			return false;
		}

		const router = new Router("#app");
		const status = this.getHTTPStatus(error);

		if (
			this.isErrorResponse(error.response) &&
			error.response.reason === "User already in system"
		) {
			router.go("/messenger");
			return true;
		}

		if (status === 404) {
			router.go("/404");
			return true;
		}

		if (status !== undefined && status >= 500) {
			router.go("/500");
			return true;
		}

		return false;
	}

	protected prepareHTTPError(error: unknown): void {
		if (this.isHTTPError(error) && this.isErrorResponse(error.response)) {
			error.message = error.response.reason;
		}
	}

	protected getHTTPStatus(error: unknown): number | undefined {
		return this.isHTTPError(error) ? error.status : undefined;
	}

	private isHTTPError(error: unknown): error is HTTPError {
		return error instanceof Error && "request" in error;
	}

	private isErrorResponse(response: unknown): response is IErrorResponse {
		return (
			typeof response === "object" &&
			response !== null &&
			"reason" in response &&
			typeof response.reason === "string"
		);
	}
}
