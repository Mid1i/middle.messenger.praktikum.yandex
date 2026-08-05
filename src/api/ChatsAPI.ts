import type {
	IChat,
	IChatsRequest,
	ICreateChatRequest,
	ICreateChatResponse,
	IDeleteChatRequest,
} from "@/types/chats";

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

	public delete(data: IDeleteChatRequest): Promise<void> {
		return chatsTransport.delete<void>(`${BASE_URL}/chats`, { data });
	}
}
