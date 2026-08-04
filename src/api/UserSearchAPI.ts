import type { IUserSearchRequest, IUserSearchResult } from "@/types/chats";

import { BASE_URL } from "@/constants/requests";
import HTTPTransport from "@/modules/HTTPTransport";

const userSearchTransport = new HTTPTransport();

export default class UserSearchAPI {
	public request(data: IUserSearchRequest): Promise<IUserSearchResult[]> {
		return userSearchTransport.post<IUserSearchResult[]>(`${BASE_URL}/user/search`, { data });
	}
}
