import type { QueryParams } from "@/types/requests";

export interface IChatsRequest extends QueryParams {
	offset?: number;
	limit?: number;
	title?: string;
}

export interface ICreateChatRequest extends QueryParams {
	title: string;
}

export interface ICreateChatResponse {
	id: number;
}

export interface IDeleteChatRequest extends QueryParams {
	chatId: number;
}

export interface IChatTokenResponse {
	token: string;
}

export interface IChatSocketFile {
	id: number;
	user_id: number;
	path: string;
	filename: string;
	content_type: string;
	content_size: number;
	upload_date: string;
}

export interface IChatSocketMessage {
	id?: number | string;
	chat_id?: number;
	time: string;
	type: "message" | "file";
	user_id: number | string;
	content: string;
	file?: IChatSocketFile;
}

export interface IChatLastMessageUser {
	first_name: string;
	second_name: string;
	avatar: string | null;
	email: string;
	login: string;
	phone: string;
}

export interface IChatLastMessage {
	user: IChatLastMessageUser;
	time: string;
	content: string;
}

export interface IChat {
	id: number;
	title: string;
	avatar: string | null;
	unread_count: number;
	created_by: number;
	last_message: IChatLastMessage | null;
}

export interface IChatUsersRequest extends QueryParams {
	users: number[];
	chatId: number;
}

export interface IChatUsersFilter extends QueryParams {
	offset?: number;
	limit?: number;
	name?: string;
	email?: string;
}

export interface IChatUser {
	id: number;
	first_name: string;
	second_name: string;
	display_name: string | null;
	login: string;
	avatar: string | null;
	role: string;
}

export interface IUserSearchRequest extends QueryParams {
	login: string;
}

export interface IUserSearchResult {
	id: number;
	first_name: string;
	second_name: string;
	display_name: string | null;
	login: string;
	email: string;
	phone: string;
	avatar: string | null;
}
