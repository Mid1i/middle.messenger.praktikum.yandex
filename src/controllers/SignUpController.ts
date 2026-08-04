import type { FormValues } from "@/components/BaseForm";
import type { ISignUpRequest } from "@/types/auth";

import SignUpAPI from "@/api/SignUpAPI";
import AuthController from "@/controllers/AuthController";

const signUpAPI = new SignUpAPI();

export default class SignUpController extends AuthController {
	public signUp(data: FormValues): Promise<void> {
		const password = this.getString(data, "password", false);
		const passwordRepeat = this.getString(data, "password-repeat", false);

		if (password !== passwordRepeat) {
			throw new Error("Пароли не совпадают");
		}

		const request: ISignUpRequest = {
			first_name: this.getString(data, "first_name"),
			second_name: this.getString(data, "second_name"),
			login: this.getString(data, "login"),
			email: this.getString(data, "email"),
			password,
			phone: this.getString(data, "phone"),
		};

		return this.authenticate(() => signUpAPI.request(request));
	}
}
