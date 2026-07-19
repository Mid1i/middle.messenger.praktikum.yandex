import type { IBaseBlockOwnProps } from "@/components/BaseBlock";
import type { IChatsItem, IMessage, IUser, Nullable } from "@/types";

import BaseBlock from "@/components/BaseBlock";

import template from "./ChatsCommunication.hbs?raw";

import { CHATS, CURRENT_CHAT } from "@/models/ChatsModel";
import { getCurrentUser } from "@/models/UserModel";

export interface IChatsCommunicationProps extends IBaseBlockOwnProps {
	chats: IChatsItem[];
	currentUser: IUser;
	currentChat: Nullable<{
		history: IMessage[];
	}>;
}

export default class ChatsCommunication extends BaseBlock<IChatsCommunicationProps> {
	public static componentName = "ChatsCommunication";

	protected template = template;

	constructor() {
		super({
			chats: CHATS,
			currentUser: getCurrentUser(),
			currentChat: CURRENT_CHAT,
		});
	}
}
