import type { IBaseBlockOwnProps } from "@/components/BaseBlock";
import type { IChatsItem } from "@/types";

import BaseBlock from "@/components/BaseBlock";

import template from "./ChatsListItem.hbs?raw";

export interface IChatsListItemProps extends IBaseBlockOwnProps, IChatsItem {
	isActive: boolean;
	onSelect?: (chatId: number) => void;
}

export default class ChatsListItem extends BaseBlock<IChatsListItemProps> {
	public static componentName = "ChatsListItem";

	protected template = template;

	constructor(props: IChatsListItemProps) {
		super(props);

		this.events = {
			click: () => this.props.onSelect?.(this.props.id),
		};
	}
}
