import type { IUser } from "@/types";

export const CURRENT_USER: IUser = {
	avatar: "",
	first_name: "Иван",
	second_name: "Иванов",
	login: "ivanivanov",
	email: "example@mail.ru",
	display_name: "Иван Иванов",
	phone: "89876543210",
};

let currentUser = CURRENT_USER;

export function getCurrentUser(): IUser {
	return currentUser;
}

export function setCurrentUser(user: IUser): void {
	currentUser = user;
}

export function resetCurrentUser(): void {
	currentUser = CURRENT_USER;
}
