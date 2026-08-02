import type { IBaseBlockOwnProps } from "@/components/BaseBlock";
import type { FormValues } from "@/components/BaseForm";
import type { IChat, IChatUser, IUserSearchResult } from "@/types/chats";
import type { IMessage, IUser, Nullable } from "@/types";

import BaseBlock from "@/components/BaseBlock";

import template from "./ChatsCommunication.hbs?raw";

import ChatsController from "@/controllers/ChatsController";
import { getCurrentUser } from "@/models/UserModel";

const chatsController = new ChatsController();

type CurrentChat = IChat & { history: IMessage[] };

export interface IChatsCommunicationProps extends IBaseBlockOwnProps {
	chats: IChat[];
	currentUser: IUser;
	selectedChatId: number | null;
	currentChat: Nullable<CurrentChat>;
	isChatsLoading: boolean;
	chatsError?: string;
	createChatPopupOpened: boolean;
	usersPopupOpened: boolean;
	chatUsers: IChatUser[];
	userSearchResults: IUserSearchResult[];
	isChatUsersLoading: boolean;
	hasUserSearch: boolean;
	usersError?: string;
	onSelectChat: (chatId: number) => void;
	onOpenCreateChatPopup: () => void;
	onOpenUsersPopup: () => void;
	onCreateChatSubmit: (data: FormValues) => Promise<void>;
	onUserSearchSubmit: (data: FormValues) => Promise<void>;
}

export default class ChatsCommunication extends BaseBlock<IChatsCommunicationProps> {
	public static componentName = "ChatsCommunication";

	protected template = template;
	private chatsRequested = false;

	constructor() {
		let selectChat: (chatId: number) => void = () => undefined;
		let openCreateChatPopup = (): void => undefined;
		let openUsersPopup = (): void => undefined;
		let createChat: (data: FormValues) => Promise<void> = () => Promise.resolve();
		let searchUsers: (data: FormValues) => Promise<void> = () => Promise.resolve();

		super({
			chats: [],
			currentUser: getCurrentUser(),
			selectedChatId: null,
			currentChat: null,
			isChatsLoading: true,
			createChatPopupOpened: false,
			usersPopupOpened: false,
			chatUsers: [],
			userSearchResults: [],
			isChatUsersLoading: false,
			hasUserSearch: false,
			onSelectChat: (chatId) => selectChat(chatId),
			onOpenCreateChatPopup: () => openCreateChatPopup(),
			onOpenUsersPopup: () => openUsersPopup(),
			onCreateChatSubmit: (data) => createChat(data),
			onUserSearchSubmit: (data) => searchUsers(data),
		});

		selectChat = (chatId) => this.selectChat(chatId);
		openCreateChatPopup = () => this.setProps({ createChatPopupOpened: true });
		openUsersPopup = () => this.openUsersPopup();
		createChat = (data) => this.createChat(data);
		searchUsers = (data) => this.searchUsers(data);

		this.events = { click: this.handleClick };
	}

	protected componentDidMount(): void {
		document.addEventListener("keydown", this.handleKeyDown);

		if (this.chatsRequested) {
			return;
		}

		this.chatsRequested = true;

		void chatsController
			.getChats()
			.then((chats) => {
				this.setProps({ chats, isChatsLoading: false, chatsError: undefined });
			})
			.catch((error: unknown) => {
				this.setProps({
					isChatsLoading: false,
					chatsError:
						error instanceof Error ? error.message : "Не удалось загрузить чаты",
				});
			});
	}

	protected componentWillUnmount(): void {
		document.removeEventListener("keydown", this.handleKeyDown);
	}

	private handleClick = (event: Event): void => {
		const target = event.target;

		if (!(target instanceof Element)) {
			return;
		}

		if (target.closest("[data-close-create-chat-popup]")) {
			this.closeCreateChatPopup();
			return;
		}

		if (target.closest("[data-close-users-popup]")) {
			this.closeUsersPopup();
			return;
		}

		const addUserButton = target.closest<HTMLElement>("[data-add-user-id]");
		const deleteUserButton = target.closest<HTMLElement>("[data-delete-user-id]");

		if (addUserButton?.dataset.addUserId) {
			void this.addUser(Number(addUserButton.dataset.addUserId));
			return;
		}

		if (deleteUserButton?.dataset.deleteUserId) {
			void this.deleteUser(Number(deleteUserButton.dataset.deleteUserId));
			return;
		}

		if (target.classList.contains("base-popup")) {
			const popupName = target.getAttribute("aria-label");

			if (popupName === "Создание чата") {
				this.closeCreateChatPopup();
			}

			if (popupName === "Участники чата") {
				this.closeUsersPopup();
			}
		}
	};

	private handleKeyDown = (event: KeyboardEvent): void => {
		if (event.key !== "Escape") {
			return;
		}

		if (this.props.usersPopupOpened) {
			this.closeUsersPopup();
		} else if (this.props.createChatPopupOpened) {
			this.closeCreateChatPopup();
		}
	};

	private selectChat(chatId: number): void {
		const chat = this.props.chats.find(({ id }) => id === chatId);

		if (!chat) {
			return;
		}

		this.setProps({
			selectedChatId: chatId,
			currentChat: { ...chat, history: [] },
		});
	}

	private createChat(data: FormValues): Promise<void> {
		return chatsController.createChat(this.getFormString(data, "title")).then((chats) => {
			this.setProps({
				chats,
				createChatPopupOpened: false,
				chatsError: undefined,
			});
		});
	}

	private openUsersPopup(): void {
		const chatId = this.props.selectedChatId;

		if (chatId === null) {
			return;
		}

		this.setProps({
			usersPopupOpened: true,
			isChatUsersLoading: true,
			chatUsers: [],
			userSearchResults: [],
			hasUserSearch: false,
			usersError: undefined,
		});

		void chatsController
			.getChatUsers(chatId)
			.then((chatUsers) => {
				this.setProps({ chatUsers, isChatUsersLoading: false });
			})
			.catch((error: unknown) => {
				this.setProps({
					isChatUsersLoading: false,
					usersError:
						error instanceof Error ? error.message : "Не удалось загрузить участников",
				});
			});
	}

	private searchUsers(data: FormValues): Promise<void> {
		return chatsController.searchUsers(this.getFormString(data, "login")).then((users) => {
			const memberIds = new Set(this.props.chatUsers.map(({ id }) => id));

			this.setProps({
				userSearchResults: users.filter(({ id }) => !memberIds.has(id)),
				hasUserSearch: true,
				usersError: undefined,
			});
		});
	}

	private addUser(userId: number): Promise<void> {
		const chatId = this.props.selectedChatId;

		if (chatId === null) {
			return Promise.resolve();
		}

		this.setProps({ usersError: undefined });

		return chatsController
			.addUsers({ users: [userId], chatId })
			.then((chatUsers) => {
				this.setProps({ chatUsers, userSearchResults: [], hasUserSearch: false });
			})
			.catch((error: unknown) => this.setUsersError(error));
	}

	private deleteUser(userId: number): Promise<void> {
		const chatId = this.props.selectedChatId;

		if (chatId === null) {
			return Promise.resolve();
		}

		this.setProps({ usersError: undefined });

		return chatsController
			.deleteUsers({ users: [userId], chatId })
			.then((chatUsers) => this.setProps({ chatUsers }))
			.catch((error: unknown) => this.setUsersError(error));
	}

	private setUsersError(error: unknown): void {
		this.setProps({
			usersError: error instanceof Error ? error.message : "Не удалось изменить участников",
		});
	}

	private closeCreateChatPopup(): void {
		this.setProps({ createChatPopupOpened: false });
	}

	private closeUsersPopup(): void {
		this.setProps({
			usersPopupOpened: false,
			chatUsers: [],
			userSearchResults: [],
			hasUserSearch: false,
			usersError: undefined,
		});
	}

	private getFormString(data: FormValues, field: string): string {
		const value = data[field];

		if (typeof value !== "string") {
			throw new Error(`Некорректное значение поля ${field}`);
		}

		return value;
	}
}
