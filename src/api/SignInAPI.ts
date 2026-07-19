import type { ISignInRequest } from "@/types/auth";

import { BASE_URL } from "@/constants/requests";
import HTTPTransport from "@/modules/HTTPTransport";

const authTransport = new HTTPTransport();

export default class SignInAPI {
	public request(data: ISignInRequest): Promise<void> {
		return authTransport.post<void>(`${BASE_URL}/auth/signin`, { data });
	}
}
