import type { ViewConstructor } from "./Route";

import Route from "./Route";

export default class Router {
	private static instance: Router;

	private readonly rootQuery!: string;
	private readonly routes: Route[] = [];
	private readonly history = window.history;

	private currentRoute: Route | null = null;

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

	private onRoute(pathname: string) {
		const route = this.getRoute(pathname) ?? this.getRoute("/404");

		if (!route) {
			return;
		}

		this.currentRoute?.leave();
		this.currentRoute = route;
		route.render();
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
