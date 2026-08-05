import { beforeEach, describe, expect, it, vi } from "vitest";

import BaseBlock from "@/components/BaseBlock";
import type { IBaseBlockOwnProps } from "@/components/BaseBlock";

const { authRequestMock, setCurrentUserMock } = vi.hoisted(() => ({
	authRequestMock: vi.fn(),
	setCurrentUserMock: vi.fn(),
}));

vi.mock("@/api/AuthUserAPI", () => ({
	default: class AuthUserAPIMock {
		public request(): Promise<unknown> {
			return authRequestMock() as Promise<unknown>;
		}
	},
}));

vi.mock("@/models/UserModel", () => ({
	setCurrentUser: setCurrentUserMock,
}));

vi.mock("@/services/user", () => ({
	default: (user: unknown) => user,
}));

class MainView extends BaseBlock<IBaseBlockOwnProps> {
	protected template = `<main>Главная</main>`;

	constructor() {
		super({});
	}
}

class MessengerView extends BaseBlock<IBaseBlockOwnProps> {
	protected template = `<main>Мессенджер</main>`;

	constructor() {
		super({});
	}
}

class NotFoundView extends BaseBlock<IBaseBlockOwnProps> {
	protected template = `<main>404</main>`;

	constructor() {
		super({});
	}
}

class ServerErrorView extends BaseBlock<IBaseBlockOwnProps> {
	protected template = `<main>500</main>`;

	constructor() {
		super({});
	}
}

async function createRouter() {
	vi.resetModules();
	const { default: Router } = await import("./Router");
	const router = new Router("#app");

	router
		.use("/", MainView)
		.use("/messenger", MessengerView)
		.use("/404", NotFoundView)
		.use("/500", ServerErrorView);

	return router;
}

beforeEach(() => {
	document.body.innerHTML = `<div id="app"></div>`;
	window.history.replaceState({}, "", "/");
	authRequestMock.mockReset();
	setCurrentUserMock.mockReset();
});

describe("Router", () => {
	it("переходит по публичному маршруту и отображает страницу", async () => {
		const router = await createRouter();

		router.go("/");

		await vi.waitFor(() => {
			expect(document.querySelector("#app")?.textContent).toBe("Главная");
		});
		expect(window.location.pathname).toBe("/");
	});

	it("перенаправляет неизвестный маршрут на 404", async () => {
		const router = await createRouter();

		router.go("/unknown");

		await vi.waitFor(() => {
			expect(document.querySelector("#app")?.textContent).toBe("404");
		});
		expect(window.location.pathname).toBe("/404");
	});

	it("открывает защищённый маршрут после успешной проверки пользователя", async () => {
		authRequestMock.mockResolvedValue({
			id: 1,
			first_name: "Иван",
			second_name: "Иванов",
			display_name: null,
			login: "ivan",
			email: "ivan@example.com",
			phone: "+79990000000",
			avatar: null,
		});
		const router = await createRouter();

		router.go("/messenger");

		await vi.waitFor(() => {
			expect(document.querySelector("#app")?.textContent).toBe("Мессенджер");
		});
		expect(setCurrentUserMock).toHaveBeenCalledOnce();
	});

	it("возвращает на авторизацию при ответе 401", async () => {
		authRequestMock.mockRejectedValue(
			Object.assign(new Error("Unauthorized"), { status: 401 }),
		);
		const router = await createRouter();

		router.go("/messenger");

		await vi.waitFor(() => {
			expect(document.querySelector("#app")?.textContent).toBe("Главная");
		});
		expect(window.location.pathname).toBe("/");
	});
});
