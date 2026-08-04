import type { IBaseInputProps } from "@/components/BaseInput";

import { CURRENT_USER } from "@/models/UserModel";
import type { IUser } from "@/types";

const PROFILE_INPUTS_TEMPLATE: IBaseInputProps[] = [
	{
		label: "Логин",
		name: "login",
		id: "login",
		placeholder: "ivanivanov",
		type: "text",
		validationRule: "login",
	},
	{
		label: "Имя",
		name: "first_name",
		id: "first_name",
		placeholder: "Иван",
		type: "text",
		validationRule: "name",
	},
	{
		label: "Фамилия",
		name: "second_name",
		id: "second_name",
		placeholder: "Иванов",
		type: "text",
		validationRule: "name",
	},
	{
		label: "Отображаемое имя",
		name: "display_name",
		id: "display_name",
		placeholder: "Иван",
		type: "text",
		validationRule: "login",
	},
	{
		label: "Email",
		name: "email",
		id: "email",
		placeholder: "example@yandex.ru",
		type: "text",
		validationRule: "email",
	},
	{
		label: "Телефон",
		name: "phone",
		id: "phone",
		placeholder: "+7 (900) 111-11-11",
		type: "text",
		validationRule: "phone",
	},
];

export function getProfileInputs(user: IUser): IBaseInputProps[] {
	return PROFILE_INPUTS_TEMPLATE.map((input) => ({
		...input,
		defaultValue: String(user[input.name as keyof IUser] ?? ""),
	}));
}

export const PROFILE_INPUTS = getProfileInputs(CURRENT_USER);

export const PASSWORD_INPUTS: IBaseInputProps[] = [
	{
		label: "Старый пароль",
		name: "old_password",
		id: "old_password",
		placeholder: "● ● ● ● ● ● ● ● ● ● ● ●",
		type: "password",
		validationRule: "password",
	},
	{
		label: "Новый пароль",
		name: "new_password",
		id: "new_password",
		placeholder: "● ● ● ● ● ● ● ● ● ● ● ●",
		type: "password",
		validationRule: "password",
	},
	{
		label: "Повторите новый пароль",
		name: "new_password-repeat",
		id: "new_password-repeat",
		placeholder: "● ● ● ● ● ● ● ● ● ● ● ●",
		type: "password",
		validationRule: "password",
	},
];
