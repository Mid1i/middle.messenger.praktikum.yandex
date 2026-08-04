import type { ViewConstructor } from "./Route";

import AuthUserAPI from "@/api/AuthUserAPI";
import { setCurrentUser } from "@/models/UserModel";
import prepareUser from "@/services/user";

import Route from "./Route";

const authUserAPI = new AuthUserAPI();

export default class Router {
	private static instance: Router;

	private readonly rootQuery!: string;
	private readonly routes: Route[] = [];
	private readonly history = window.history;
	private readonly protectedPaths = new Set(["/messenger", "/settings"]);

	private currentRoute: Route | null = null;
	private navigationId = 0;

	constructor(rootQuery: string) {
		if (Router.instance) {
			return Router.instance;
		}

		this.rootQuery = rootQuery;
		Router.instance = this;
	}

	public use(pathname: string, block: ViewConstructor): this {
		const route = new Route(pathname, block, { rootQuery: this.rootQuery });

		this.routes.push(route);

		return this;
	}

	public start() {
		window.onpopstate = (event) => {
			const target = event.currentTarget as Window;
			this.onRoute(target.location.pathname);
		};

		this.setupLinkNavigation();
		this.onRoute(window.location.pathname);
	}

	public go(pathname: string) {
		this.history.pushState({}, "", pathname);
		this.onRoute(pathname);
	}

	public getRoute(pathname: string): Route | undefined {
		return this.routes.find((route) => route.match(pathname));
	}

	private onRoute(pathname: string): void {
		const navigationId = ++this.navigationId;

		void this.resolvePath(pathname).then((resolvedPath) => {
			if (navigationId !== this.navigationId) {
				return;
			}

			if (resolvedPath !== pathname) {
				this.history.replaceState({}, "", resolvedPath);
			}

			this.renderRoute(resolvedPath);
		});
	}

	private resolvePath(pathname: string): Promise<string> {
		if (!this.protectedPaths.has(pathname)) {
			return Promise.resolve(pathname);
		}

		return authUserAPI
			.request()
			.then((user) => {
				setCurrentUser(prepareUser(user));
				return pathname;
			})
			.catch((error: unknown) => {
				const status = this.getHTTPStatus(error);

				if (status === 404) {
					return "/404";
				}

				if (status === undefined || status >= 500) {
					return "/500";
				}

				return "/";
			});
	}

	private renderRoute(pathname: string): void {
		let route = this.getRoute(pathname);

		if (!route) {
			this.history.replaceState({}, "", "/404");
			route = this.getRoute("/404");
		}

		if (!route) {
			return;
		}

		this.currentRoute?.leave();
		this.currentRoute = route;
		route.render();
	}

	private getHTTPStatus(error: unknown): number | undefined {
		if (error instanceof Error && "status" in error && typeof error.status === "number") {
			return error.status;
		}

		return undefined;
	}

	private setupLinkNavigation() {
		document.addEventListener("click", (event) => {
			const element = event.target;

			if (!(element instanceof Element)) {
				return;
			}

			const link = element.closest<HTMLAnchorElement>("a[data-href]");
			const pathname = link?.dataset.href;

			if (!pathname) {
				return;
			}

			event.preventDefault();
			this.go(pathname);
		});
	}
}
