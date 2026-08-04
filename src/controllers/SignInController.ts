import type { FormValues } from "@/components/BaseForm";
import type { ISignInRequest } from "@/types/auth";

import SignInAPI from "@/api/SignInAPI";
import AuthController from "@/controllers/AuthController";

const signInAPI = new SignInAPI();

export default class SignInController extends AuthController {
	public signIn(data: FormValues): Promise<void> {
		const request: ISignInRequest = {
			login: this.getString(data, "login"),
			password: this.getString(data, "password", false),
		};

		return this.authenticate(() => signInAPI.request(request));
	}
}
