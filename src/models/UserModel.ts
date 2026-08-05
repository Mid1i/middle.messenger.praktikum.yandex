import type { IUser } from "@/types";

let currentUser: IUser | null = null;

export function getCurrentUser(): IUser {
	if (!currentUser) {
		throw new Error("Данные пользователя ещё не загружены");
	}

	return currentUser;
}

export function setCurrentUser(user: IUser): void {
	currentUser = user;
}

export function resetCurrentUser(): void {
	currentUser = null;
}
