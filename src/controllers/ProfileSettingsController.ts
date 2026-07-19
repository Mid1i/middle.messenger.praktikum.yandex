import type { FormValues } from "@/components/BaseForm";
import type { IChangePasswordRequest } from "@/types/auth";
import type { IAuthUserResponse } from "@/types/auth";
import type { IUserProfileRequest } from "@/types/auth";
import type { IUser } from "@/types";

import UserAvatarAPI from "@/api/UserAvatarAPI";
import UserPasswordAPI from "@/api/UserPasswordAPI";
import UserProfileAPI from "@/api/UserProfileAPI";
import AuthController from "@/controllers/AuthController";
import { setCurrentUser } from "@/models/UserModel";
import Router from "@/router";
import prepareUser from "@/services/user";

const userAvatarAPI = new UserAvatarAPI();
const userPasswordAPI = new UserPasswordAPI();
const userProfileAPI = new UserProfileAPI();

export default class ProfileSettingsController extends AuthController {
	public updateAvatar(avatar: File): Promise<IUser> {
		return userAvatarAPI
			.request(avatar)
			.then((user) => this.saveUser(user))
			.catch((error: unknown) => this.handleUserError(error));
	}

	public updateProfile(data: FormValues): Promise<IUser> {
		const request: IUserProfileRequest = {
			first_name: this.getString(data, "first_name"),
			second_name: this.getString(data, "second_name"),
			display_name: this.getString(data, "display_name"),
			login: this.getString(data, "login"),
			email: this.getString(data, "email"),
			phone: this.getString(data, "phone"),
		};

		return userProfileAPI
			.request(request)
			.then((user) => this.saveUser(user))
			.catch((error: unknown) => this.handleUserError(error));
	}

	public updatePassword(data: FormValues): Promise<void> {
		const newPassword = this.getString(data, "new_password", false);
		const repeatedPassword = this.getString(data, "new_password-repeat", false);

		if (newPassword !== repeatedPassword) {
			throw new Error("Новые пароли не совпадают");
		}

		const request: IChangePasswordRequest = {
			oldPassword: this.getString(data, "old_password", false),
			newPassword,
		};

		return userPasswordAPI
			.request(request)
			.catch((error: unknown) => this.handleUserError(error));
	}

	private saveUser(response: IAuthUserResponse): IUser {
		const user = prepareUser(response);
		setCurrentUser(user);
		return user;
	}

	private handleUserError(error: unknown): never {
		if (!this.redirectOnHTTPError(error)) {
			this.prepareHTTPError(error);

			if (this.getHTTPStatus(error) === 401) {
				new Router("#app").go("/");
			}
		}

		throw error;
	}
}
