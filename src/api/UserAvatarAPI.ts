import type { IAuthUserResponse } from "@/types/auth";

import { BASE_URL } from "@/constants/requests";
import HTTPTransport from "@/modules/HTTPTransport";

const userTransport = new HTTPTransport();

export default class UserAvatarAPI {
	public request(avatar: File): Promise<IAuthUserResponse> {
		const data = new FormData();
		data.append("avatar", avatar);

		return userTransport.put<IAuthUserResponse>(`${BASE_URL}/user/profile/avatar`, { data });
	}
}
