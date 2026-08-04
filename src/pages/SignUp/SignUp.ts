import type { IBaseBlockOwnProps } from "@/components/BaseBlock";
import type { FormValues } from "@/components/BaseForm";
import type { IBaseInputProps } from "@/components/BaseInput";

import BaseBlock from "@/components/BaseBlock";

import template from "./SignUp.hbs?raw";

import { SIGN_UP_INPUTS } from "./constants";
import SignUpController from "@/controllers/SignUpController";

const signUpController = new SignUpController();

export interface ISignUpProps extends IBaseBlockOwnProps {
	formSchema: IBaseInputProps[];
	onSubmit: (data: FormValues) => Promise<void>;
}

export default class SignUp extends BaseBlock<ISignUpProps> {
	public static componentName = "SignUp";

	protected template = template;

	constructor() {
		super({
			formSchema: SIGN_UP_INPUTS,
			onSubmit: (data) => signUpController.signUp(data),
		});
	}
}
