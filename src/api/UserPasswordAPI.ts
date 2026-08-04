import type { IChangePasswordRequest } from "@/types/auth";

import { BASE_URL } from "@/constants/requests";
import HTTPTransport from "@/modules/HTTPTransport";

const userTransport = new HTTPTransport();

export default class UserPasswordAPI {
	public request(data: IChangePasswordRequest): Promise<void> {
		return userTransport.put<void>(`${BASE_URL}/user/password`, { data });
	}
}
