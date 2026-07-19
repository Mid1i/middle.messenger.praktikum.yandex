import type { IBaseBlockOwnProps } from "@/components/BaseBlock";
import type { FormValues } from "@/components/BaseForm";
import type { IBaseInputProps } from "@/components/BaseInput";

import BaseBlock from "@/components/BaseBlock";

import template from "./SignIn.hbs?raw";

import { SIGN_IN_INPUTS } from "./constants";
import SignInController from "@/controllers/SignInController";

const signInController = new SignInController();

export interface ISignInProps extends IBaseBlockOwnProps {
	formSchema: IBaseInputProps[];
	onSubmit: (data: FormValues) => Promise<void>;
}

export default class SignIn extends BaseBlock<ISignInProps> {
	public static componentName = "SignIn";

	protected template = template;

	constructor() {
		super({
			formSchema: SIGN_IN_INPUTS,
			onSubmit: (data) => signInController.signIn(data),
		});
	}
}
