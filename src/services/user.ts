import type { IAuthUserResponse } from "@/types/auth";
import type { IUser } from "@/types";

import { BASE_URL } from "@/constants/requests";

export function prepareAvatarUrl(avatar: string | null): string {
	if (!avatar) {
		return "";
	}

	if (/^https?:\/\//.test(avatar)) {
		return avatar;
	}

	return `${BASE_URL}/resources${avatar}`;
}

export default function prepareUser(user: IAuthUserResponse): IUser {
	return {
		id: user.id,
		first_name: user.first_name,
		second_name: user.second_name,
		display_name: user.display_name ?? undefined,
		login: user.login,
		email: user.email,
		phone: user.phone,
		avatar: prepareAvatarUrl(user.avatar),
	};
}
