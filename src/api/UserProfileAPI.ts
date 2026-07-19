import type { IAuthUserResponse, IUserProfileRequest } from "@/types/auth";

import { BASE_URL } from "@/constants/requests";
import HTTPTransport from "@/modules/HTTPTransport";

const userTransport = new HTTPTransport();

export default class UserProfileAPI {
	public request(data: IUserProfileRequest): Promise<IAuthUserResponse> {
		return userTransport.put<IAuthUserResponse>(`${BASE_URL}/user/profile`, { data });
	}
}
