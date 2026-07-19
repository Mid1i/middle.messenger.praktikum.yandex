import type { IBaseBlockOwnProps } from "@/components/BaseBlock";

import BaseBlock from "@/components/BaseBlock";

import template from "./BaseAvatar.hbs?raw";

export interface IBaseAvatarProps extends IBaseBlockOwnProps {
	url?: string;
	alt?: string;
}

export default class BaseAvatar extends BaseBlock<IBaseAvatarProps> {
	public static componentName = "BaseAvatar";

	protected template = template;

	protected componentDidMount(): void {
		this.element().querySelector("img")?.addEventListener("error", this.handleImageError);
	}

	protected componentWillUnmount(): void {
		this.element().querySelector("img")?.removeEventListener("error", this.handleImageError);
	}

	private handleImageError = (event: Event): void => {
		const image = event.currentTarget;

		if (image instanceof HTMLImageElement) {
			image.remove();
		}
	};
}
