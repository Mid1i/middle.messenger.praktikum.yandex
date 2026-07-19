import type { IAuthUserResponse } from "@/types/auth";

import { BASE_URL } from "@/constants/requests";
import HTTPTransport from "@/modules/HTTPTransport";

const authTransport = new HTTPTransport();

export default class AuthUserAPI {
	public request(): Promise<IAuthUserResponse> {
		return authTransport.get<IAuthUserResponse>(`${BASE_URL}/auth/user`);
	}
}
