import type { IChatUser, IChatUsersFilter, IChatUsersRequest } from "@/types/chats";

import { BASE_URL } from "@/constants/requests";
import HTTPTransport from "@/modules/HTTPTransport";

const chatUsersTransport = new HTTPTransport();

export default class ChatUsersAPI {
	public request(chatId: number, filters: IChatUsersFilter = {}): Promise<IChatUser[]> {
		return chatUsersTransport.get<IChatUser[]>(`${BASE_URL}/chats/${chatId}/users`, {
			data: filters,
		});
	}

	public add(data: IChatUsersRequest): Promise<void> {
		return chatUsersTransport.put<void>(`${BASE_URL}/chats/users`, { data });
	}

	public delete(data: IChatUsersRequest): Promise<void> {
		return chatUsersTransport.delete<void>(`${BASE_URL}/chats/users`, { data });
	}
}
