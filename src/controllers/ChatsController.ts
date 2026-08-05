import type {
	IChat,
	IChatTokenResponse,
	IChatsRequest,
	IChatUser,
	IChatUsersFilter,
	IChatUsersRequest,
	IUserSearchResult,
} from "@/types/chats";

import ChatsAPI from "@/api/ChatsAPI";
import ChatAvatarAPI from "@/api/ChatAvatarAPI";
import ChatTokenAPI from "@/api/ChatTokenAPI";
import ChatUsersAPI from "@/api/ChatUsersAPI";
import UserSearchAPI from "@/api/UserSearchAPI";
import AuthController from "@/controllers/AuthController";
import Router from "@/router";
import { prepareAvatarUrl } from "@/services/user";

const chatsAPI = new ChatsAPI();
const chatAvatarAPI = new ChatAvatarAPI();
const chatTokenAPI = new ChatTokenAPI();
const chatUsersAPI = new ChatUsersAPI();
const userSearchAPI = new UserSearchAPI();

export default class ChatsController extends AuthController {
	public updateChatAvatar(chatId: number, avatar: File): Promise<IChat> {
		return chatAvatarAPI
			.request(chatId, avatar)
			.then((chat) => this.prepareChat(chat))
			.catch((error: unknown) => this.handleChatError(error));
	}

	public getChatToken(chatId: number): Promise<IChatTokenResponse> {
		return chatTokenAPI.request(chatId).catch((error: unknown) => this.handleChatError(error));
	}

	public getChats(filters: IChatsRequest = {}): Promise<IChat[]> {
		return chatsAPI
			.request(filters)
			.then((chats) => chats.map((chat) => this.prepareChat(chat)))
			.catch((error: unknown) => this.handleChatError(error));
	}

	public createChat(title: string): Promise<IChat[]> {
		const preparedTitle = title.trim();

		if (!preparedTitle) {
			return Promise.reject(new Error("Введите название чата"));
		}

		return chatsAPI
			.create({ title: preparedTitle })
			.then(() => chatsAPI.request())
			.then((chats) => chats.map((chat) => this.prepareChat(chat)))
			.catch((error: unknown) => this.handleChatError(error));
	}

	public deleteChat(chatId: number, filters: IChatsRequest = {}): Promise<IChat[]> {
		return chatsAPI
			.delete({ chatId })
			.then(() => chatsAPI.request(filters))
			.then((chats) => chats.map((chat) => this.prepareChat(chat)))
			.catch((error: unknown) => this.handleChatError(error));
	}

	public getChatUsers(chatId: number, filters: IChatUsersFilter = {}): Promise<IChatUser[]> {
		return chatUsersAPI
			.request(chatId, filters)
			.then((users) =>
				users.map((user) => ({ ...user, avatar: prepareAvatarUrl(user.avatar) })),
			)
			.catch((error: unknown) => this.handleChatError(error));
	}

	public addUsers(data: IChatUsersRequest): Promise<IChatUser[]> {
		return chatUsersAPI
			.add(data)
			.then(() => chatUsersAPI.request(data.chatId))
			.then((users) =>
				users.map((user) => ({ ...user, avatar: prepareAvatarUrl(user.avatar) })),
			)
			.catch((error: unknown) => this.handleChatError(error));
	}

	public deleteUsers(data: IChatUsersRequest): Promise<IChatUser[]> {
		return chatUsersAPI
			.delete(data)
			.then(() => chatUsersAPI.request(data.chatId))
			.then((users) =>
				users.map((user) => ({ ...user, avatar: prepareAvatarUrl(user.avatar) })),
			)
			.catch((error: unknown) => this.handleChatError(error));
	}

	public searchUsers(login: string): Promise<IUserSearchResult[]> {
		const preparedLogin = login.trim();

		if (!preparedLogin) {
			return Promise.reject(new Error("Введите логин пользователя"));
		}

		return userSearchAPI
			.request({ login: preparedLogin })
			.then((users) =>
				users.map((user) => ({ ...user, avatar: prepareAvatarUrl(user.avatar) })),
			)
			.catch((error: unknown) => this.handleChatError(error));
	}

	private handleChatError(error: unknown): never {
		if (!this.redirectOnHTTPError(error)) {
			this.prepareHTTPError(error);

			if (this.getHTTPStatus(error) === 401) {
				new Router("#app").go("/");
			}
		}

		throw error;
	}

	private prepareChat(chat: IChat): IChat {
		return {
			...chat,
			avatar: prepareAvatarUrl(chat.avatar),
			last_message: chat.last_message
				? {
						...chat.last_message,
						user: {
							...chat.last_message.user,
							avatar: prepareAvatarUrl(chat.last_message.user.avatar),
						},
					}
				: null,
		};
	}
}
