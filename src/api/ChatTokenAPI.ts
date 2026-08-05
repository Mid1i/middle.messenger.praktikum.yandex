import type { IChatTokenResponse } from "@/types/chats";

import { BASE_URL } from "@/constants/requests";
import HTTPTransport from "@/modules/HTTPTransport";

const chatTokenTransport = new HTTPTransport();

export default class ChatTokenAPI {
	public request(chatId: number): Promise<IChatTokenResponse> {
		return chatTokenTransport.post<IChatTokenResponse>(`${BASE_URL}/chats/token/${chatId}`);
	}
}
