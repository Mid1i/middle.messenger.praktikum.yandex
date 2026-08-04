import type { IChat, IChatsRequest, ICreateChatRequest, ICreateChatResponse } from "@/types/chats";

import { BASE_URL } from "@/constants/requests";
import HTTPTransport from "@/modules/HTTPTransport";

const chatsTransport = new HTTPTransport();

export default class ChatsAPI {
	public request(filters: IChatsRequest = {}): Promise<IChat[]> {
		return chatsTransport.get<IChat[]>(`${BASE_URL}/chats`, { data: filters });
	}

	public create(data: ICreateChatRequest): Promise<ICreateChatResponse> {
		return chatsTransport.post<ICreateChatResponse>(`${BASE_URL}/chats`, { data });
	}
}
