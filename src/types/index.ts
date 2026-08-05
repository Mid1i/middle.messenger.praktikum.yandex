export type BaseObj = Record<string, unknown>;

export type Nullable<T> = T | null;

export type ValidationRule = "name" | "login" | "email" | "password" | "phone" | "message";

export type PageType = "signIn" | "signUp" | "notFound" | "serverError" | "chats" | "profile";

export interface IUser {
	id: number;
	first_name: string;
	second_name: string;
	display_name?: string;
	avatar: string;
	email: string;
	login: string;
	phone: string;
}

export interface IMessageUser {
	first_name: string;
	second_name: string;
	avatar: string;
}

export type { IChat as IChatsItem } from "@/types/chats";

export interface IMessage {
	user: IMessageUser;
	time: string;
	content: string;
}

export type EventListType = Partial<Record<keyof HTMLElementEventMap, (e: Event) => void>>;
