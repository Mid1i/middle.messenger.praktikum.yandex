import type { IAuthUserResponse } from "@/types/auth";
import type { IUser } from "@/types";

import { BASE_URL } from "@/constants/requests";

export default function prepareUser(user: IAuthUserResponse): IUser {
	return {
		first_name: user.first_name,
		second_name: user.second_name,
		display_name: user.display_name ?? undefined,
		login: user.login,
		email: user.email,
		phone: user.phone,
		avatar: user.avatar ? `${BASE_URL}/resources${user.avatar}` : "",
	};
}
