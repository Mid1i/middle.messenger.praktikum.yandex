import { BASE_URL } from "@/constants/requests";
import HTTPTransport from "@/modules/HTTPTransport";

const authTransport = new HTTPTransport();

export default class LogoutAPI {
	public request(): Promise<void> {
		return authTransport.post<void>(`${BASE_URL}/auth/logout`);
	}
}
