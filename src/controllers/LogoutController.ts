import LogoutAPI from "@/api/LogoutAPI";
import AuthController from "@/controllers/AuthController";
import { resetCurrentUser } from "@/models/UserModel";
import Router from "@/router";

const logoutAPI = new LogoutAPI();

export default class LogoutController extends AuthController {
	public logout(): Promise<void> {
		const router = new Router("#app");

		return logoutAPI
			.request()
			.then(() => {
				resetCurrentUser();
				router.go("/");
			})
			.catch((error: unknown) => {
				if (!this.redirectOnHTTPError(error)) {
					router.go("/500");
				}
			});
	}
}
