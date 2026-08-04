import type BaseBlock from "@/components/BaseBlock";
import type { IBaseBlockOwnProps } from "@/components/BaseBlock";
import isEqual from "@/helpers/isEqual";

export type ViewConstructor = new () => BaseBlock<IBaseBlockOwnProps>;

interface IRouteProps {
	rootQuery: string;
}

export default class Route {
	private pathname: string;
	private readonly blockClass: ViewConstructor;
	private block: BaseBlock<IBaseBlockOwnProps> | null = null;
	private readonly props: IRouteProps;

	constructor(pathname: string, view: ViewConstructor, props: IRouteProps) {
		this.pathname = pathname;
		this.blockClass = view;
		this.props = props;
	}

	public navigate(pathname: string) {
		if (this.match(pathname)) {
			this.pathname = pathname;
			this.render();
		}
	}

	public leave() {
		this.block?.destroy();
		this.block = null;
	}

	public match(pathname: string): boolean {
		return isEqual(pathname, this.pathname);
	}

	public render() {
		const root = document.querySelector(this.props.rootQuery);

		if (!root) {
			return;
		}

		this.block = new this.blockClass();
		root.replaceChildren(this.block.element());
	}
}
