import Router from "@/router";

import ChatsCommunication from "@/pages/ChatsCommunication";
import ProfileSettings from "@/pages/ProfileSettings";
import ServerError from "@/pages/ServerError";
import NotFound from "@/pages/NotFound";
import SignIn from "@/pages/SignIn";
import SignUp from "@/pages/SignUp";

export default class AppController {
	private readonly router: Router;

	constructor() {
		this.router = new Router("#app");
	}

	public start() {
		this.router
			.use("/", SignIn)
			.use("/sign-up", SignUp)
			.use("/settings", ProfileSettings)
			.use("/messenger", ChatsCommunication)
			.use("/404", NotFound)
			.use("/500", ServerError)
			.start();
	}
}
