import type { ISignUpRequest, ISignUpResponse } from "@/types/auth";

import { BASE_URL } from "@/constants/requests";
import HTTPTransport from "@/modules/HTTPTransport";

const authTransport = new HTTPTransport();

export default class SignUpAPI {
	public request(data: ISignUpRequest): Promise<ISignUpResponse> {
		return authTransport.post<ISignUpResponse>(`${BASE_URL}/auth/signup`, { data });
	}
}
