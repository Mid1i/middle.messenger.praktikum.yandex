import type { IChat } from "@/types/chats";

import { BASE_URL } from "@/constants/requests";
import HTTPTransport from "@/modules/HTTPTransport";

const chatAvatarTransport = new HTTPTransport();

export default class ChatAvatarAPI {
	public request(chatId: number, avatar: File): Promise<IChat> {
		const data = new FormData();

		data.append("chatId", String(chatId));
		data.append("avatar", avatar);

		return chatAvatarTransport.put<IChat>(`${BASE_URL}/chats/avatar`, { data });
	}
}
