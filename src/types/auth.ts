import type { QueryParams } from "@/types/requests";

export interface IAuthUserResponse {
	id: number;
	first_name: string;
	second_name: string;
	display_name: string | null;
	login: string;
	email: string;
	phone: string;
	avatar: string | null;
}

export interface ISignInRequest extends QueryParams {
	login: string;
	password: string;
}

export interface ISignUpRequest extends QueryParams {
	first_name: string;
	second_name: string;
	login: string;
	email: string;
	password: string;
	phone: string;
}

export interface ISignUpResponse {
	id: number;
}

export interface IUserProfileRequest extends QueryParams {
	first_name: string;
	second_name: string;
	display_name: string;
	login: string;
	email: string;
	phone: string;
}

export interface IChangePasswordRequest extends QueryParams {
	oldPassword: string;
	newPassword: string;
}

export interface IErrorResponse {
	reason: string;
}
