import type { IBaseBlockOwnProps } from "@/components/BaseBlock";
import type { FormValues } from "@/components/BaseForm";
import type { IChat, IChatSocketMessage, IChatUser, IUserSearchResult } from "@/types/chats";
import type { IMessage, IUser, Nullable } from "@/types";

import BaseBlock from "@/components/BaseBlock";

import template from "./ChatsCommunication.hbs?raw";

import ChatsController from "@/controllers/ChatsController";
import { WS_BASE_URL } from "@/constants/requests";
import { getCurrentUser } from "@/models/UserModel";
import ChatWebSocket from "@/modules/ChatWebSocket";

const chatsController = new ChatsController();
const SELECTED_CHAT_KEY = "messenger:selected-chat-id";
const MESSAGES_BATCH_SIZE = 20;
const ALLOWED_AVATAR_TYPES = new Set([
	"image/png",
	"image/jpg",
	"image/jpeg",
	"image/webp",
	"image/gif",
]);

type ChatViewMessage = IMessage & {
	id: string;
	userId: number;
	isIncoming: boolean;
};

type CurrentChat = IChat & { history: ChatViewMessage[] };

export interface IChatsCommunicationProps extends IBaseBlockOwnProps {
	chats: IChat[];
	currentUser: IUser;
	selectedChatId: number | null;
	currentChat: Nullable<CurrentChat>;
	chatSearchQuery: string;
	isChatsLoading: boolean;
	chatsError?: string;
	isMessagesLoading: boolean;
	isOlderMessagesLoading: boolean;
	hasMoreMessages: boolean;
	isSocketConnected: boolean;
	messagesError?: string;
	chatAvatarPopupOpened: boolean;
	chatAvatarPreviewUrl?: string;
	chatAvatarError?: string;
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
	onMessageSubmit: (data: FormValues) => Promise<void>;
	onChatAvatarSubmit: () => Promise<void>;
	onLoadOlderMessages: () => void;
}

export default class ChatsCommunication extends BaseBlock<IChatsCommunicationProps> {
	public static componentName = "ChatsCommunication";

	protected template = template;
	private chatsRequested = false;
	private chatSocket: ChatWebSocket | null = null;
	private currentChatUsers: IChatUser[] = [];
	private chatRequestId = 0;
	private isDestroyed = false;
	private chatAvatarFile: File | null = null;
	private chatAvatarPreviewUrl: string | null = null;
	private chatSearchTimer: ReturnType<typeof setTimeout> | null = null;
	private chatSearchRequestId = 0;
	private loadedSocketMessageIds = new Set<string>();
	private messageScrollAnchorId: string | null = null;
	private shouldRestoreMessageFocus = false;

	constructor() {
		let selectChat: (chatId: number) => void = () => undefined;
		let openCreateChatPopup = (): void => undefined;
		let openUsersPopup = (): void => undefined;
		let createChat: (data: FormValues) => Promise<void> = () => Promise.resolve();
		let searchUsers: (data: FormValues) => Promise<void> = () => Promise.resolve();
		let sendMessage: (data: FormValues) => Promise<void> = () => Promise.resolve();
		let submitChatAvatar = (): Promise<void> => Promise.resolve();
		let loadOlderMessages = (): void => undefined;

		super({
			chats: [],
			currentUser: getCurrentUser(),
			selectedChatId: null,
			currentChat: null,
			chatSearchQuery: "",
			isChatsLoading: true,
			isMessagesLoading: false,
			isOlderMessagesLoading: false,
			hasMoreMessages: false,
			isSocketConnected: false,
			chatAvatarPopupOpened: false,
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
			onMessageSubmit: (data) => sendMessage(data),
			onChatAvatarSubmit: () => submitChatAvatar(),
			onLoadOlderMessages: () => loadOlderMessages(),
		});

		selectChat = (chatId) => {
			void this.selectChat(chatId);
		};
		openCreateChatPopup = () => this.setProps({ createChatPopupOpened: true });
		openUsersPopup = () => this.openUsersPopup();
		createChat = (data) => this.createChat(data);
		searchUsers = (data) => this.searchUsers(data);
		sendMessage = (data) => this.sendMessage(data);
		submitChatAvatar = () => this.submitChatAvatar();
		loadOlderMessages = () => this.loadOlderMessages();

		this.events = {
			click: this.handleClick,
			keydown: this.handleMessageKeyDown,
			change: this.handleChange,
			input: this.handleChatSearchInput,
			dragover: this.handleDragOver,
			drop: this.handleDrop,
		};
	}

	protected componentDidMount(): void {
		document.addEventListener("keydown", this.handleKeyDown);
		this.scrollMessagesToBottom();
		this.restoreMessageFocus();

		if (this.chatsRequested) {
			return;
		}

		this.chatsRequested = true;

		void chatsController
			.getChats()
			.then((chats) => {
				this.setProps({ chats, isChatsLoading: false, chatsError: undefined });
				this.restoreSelectedChat(chats);
			})
			.catch((error: unknown) => {
				this.setProps({
					isChatsLoading: false,
					chatsError:
						error instanceof Error ? error.message : "Не удалось загрузить чаты",
				});
			});
	}

	protected componentDidUpdate(newProps: IChatsCommunicationProps): boolean {
		const activeElement = document.activeElement;

		this.shouldRestoreMessageFocus =
			activeElement instanceof HTMLTextAreaElement && activeElement.name === "message";

		return super.componentDidUpdate(newProps);
	}

	protected componentWillUnmount(): void {
		document.removeEventListener("keydown", this.handleKeyDown);
	}

	public destroy(): void {
		this.isDestroyed = true;
		this.chatRequestId += 1;
		this.chatSearchRequestId += 1;
		this.clearChatSearchTimer();
		this.disconnectChat();
		this.clearChatAvatarPreview();
		super.destroy();
	}

	private handleClick = (event: Event): void => {
		const target = event.target;

		if (!(target instanceof Element)) {
			return;
		}

		if (target.closest("[data-open-chat-avatar-popup]")) {
			this.setProps({ chatAvatarPopupOpened: true, chatAvatarError: undefined });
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

		if (target.closest("[data-delete-chat]")) {
			void this.deleteCurrentChat();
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

			if (popupName === "Изменение аватара чата") {
				this.closeChatAvatarPopup();
			}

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

		if (this.props.chatAvatarPopupOpened) {
			this.closeChatAvatarPopup();
		} else if (this.props.usersPopupOpened) {
			this.closeUsersPopup();
		} else if (this.props.createChatPopupOpened) {
			this.closeCreateChatPopup();
		}
	};

	private handleChange = (event: Event): void => {
		const input = event.target;

		if (!(input instanceof HTMLInputElement) || !input.matches("[data-chat-avatar-input]")) {
			return;
		}

		const file = input.files?.[0];

		if (file) {
			this.setChatAvatarPreview(file);
		}
	};

	private handleChatSearchInput = (event: Event): void => {
		const input = event.target;

		if (!(input instanceof HTMLInputElement) || input.name !== "search") {
			return;
		}

		const query = input.value;
		const requestId = ++this.chatSearchRequestId;

		this.clearChatSearchTimer();
		this.chatSearchTimer = setTimeout(() => {
			this.chatSearchTimer = null;
			void this.searchChats(query, requestId);
		}, 300);
	};

	private handleDragOver = (event: Event): void => {
		if (event instanceof DragEvent && this.isChatAvatarDropzone(event.target)) {
			event.preventDefault();
		}
	};

	private handleDrop = (event: Event): void => {
		if (!(event instanceof DragEvent) || !this.isChatAvatarDropzone(event.target)) {
			return;
		}

		event.preventDefault();

		const file = event.dataTransfer?.files[0];

		if (file) {
			this.setChatAvatarPreview(file);
		}
	};

	private handleMessageKeyDown = (event: Event): void => {
		if (!(event instanceof KeyboardEvent)) {
			return;
		}

		const target = event.target;

		if (
			!(target instanceof HTMLTextAreaElement) ||
			target.name !== "message" ||
			event.key !== "Enter" ||
			event.shiftKey ||
			event.isComposing
		) {
			return;
		}

		event.preventDefault();
		target.form?.requestSubmit();
	};

	private isChatAvatarDropzone(target: EventTarget | null): boolean {
		return target instanceof Element && target.closest("[data-chat-avatar-dropzone]") !== null;
	}

	private setChatAvatarPreview(file: File): void {
		if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
			this.clearChatAvatarPreview();
			this.setProps({
				chatAvatarPreviewUrl: undefined,
				chatAvatarError: "Допустимы PNG, JPG, JPEG, WEBP и GIF",
			});
			return;
		}

		this.clearChatAvatarPreview();
		this.chatAvatarFile = file;
		this.chatAvatarPreviewUrl = URL.createObjectURL(file);

		this.setProps({
			chatAvatarPreviewUrl: this.chatAvatarPreviewUrl,
			chatAvatarError: undefined,
		});
	}

	private submitChatAvatar(): Promise<void> {
		const chatId = this.props.selectedChatId;

		if (chatId === null || !this.chatAvatarFile) {
			const error = new Error("Сначала выберите изображение");
			this.setProps({ chatAvatarError: error.message });
			return Promise.reject(error);
		}

		return chatsController.updateChatAvatar(chatId, this.chatAvatarFile).then((updatedChat) => {
			const currentChat = this.props.currentChat;

			this.clearChatAvatarPreview();
			this.setProps({
				chats: this.props.chats.map((chat) =>
					chat.id === updatedChat.id ? updatedChat : chat,
				),
				currentChat:
					currentChat?.id === updatedChat.id
						? { ...updatedChat, history: currentChat.history }
						: currentChat,
				chatAvatarPopupOpened: false,
				chatAvatarPreviewUrl: undefined,
				chatAvatarError: undefined,
			});
		});
	}

	private closeChatAvatarPopup(): void {
		this.clearChatAvatarPreview();
		this.setProps({
			chatAvatarPopupOpened: false,
			chatAvatarPreviewUrl: undefined,
			chatAvatarError: undefined,
		});
	}

	private clearChatAvatarPreview(): void {
		if (this.chatAvatarPreviewUrl) {
			URL.revokeObjectURL(this.chatAvatarPreviewUrl);
		}

		this.chatAvatarPreviewUrl = null;
		this.chatAvatarFile = null;
	}

	private searchChats(query: string, requestId: number): Promise<void> {
		const title = query.trim();

		return chatsController
			.getChats(title ? { title } : {})
			.then((chats) => {
				if (requestId !== this.chatSearchRequestId || this.isDestroyed) {
					return;
				}

				this.setProps({
					chats,
					chatSearchQuery: query,
					chatsError: undefined,
				});
			})
			.catch((error: unknown) => {
				if (requestId !== this.chatSearchRequestId || this.isDestroyed) {
					return;
				}

				this.setProps({
					chatSearchQuery: query,
					chatsError: error instanceof Error ? error.message : "Не удалось найти чаты",
				});
			});
	}

	private clearChatSearchTimer(): void {
		if (this.chatSearchTimer !== null) {
			clearTimeout(this.chatSearchTimer);
			this.chatSearchTimer = null;
		}
	}

	private async selectChat(chatId: number): Promise<void> {
		const chat = this.props.chats.find(({ id }) => id === chatId);

		if (!chat || (this.props.selectedChatId === chatId && this.props.isSocketConnected)) {
			return;
		}

		const requestId = ++this.chatRequestId;

		this.disconnectChat();
		this.currentChatUsers = [];
		this.loadedSocketMessageIds.clear();
		this.messageScrollAnchorId = null;
		sessionStorage.setItem(SELECTED_CHAT_KEY, String(chatId));

		this.setProps({
			selectedChatId: chatId,
			currentChat: { ...chat, history: [] },
			isMessagesLoading: true,
			isOlderMessagesLoading: false,
			hasMoreMessages: false,
			isSocketConnected: false,
			messagesError: undefined,
		});

		try {
			const [{ token }, users] = await Promise.all([
				chatsController.getChatToken(chatId),
				chatsController.getChatUsers(chatId),
			]);

			if (!this.isCurrentChatRequest(requestId, chatId)) {
				return;
			}

			this.currentChatUsers = users;

			const socket = new ChatWebSocket(
				`${WS_BASE_URL}/${this.props.currentUser.id}/${chatId}/${encodeURIComponent(token)}`,
				{
					onMessages: (messages, isHistory) => {
						if (this.isCurrentChatRequest(requestId, chatId)) {
							this.receiveMessages(messages, isHistory);
						}
					},
					onError: (error, isFatal) => {
						if (this.isCurrentChatRequest(requestId, chatId)) {
							this.setMessagesError(error, isFatal);
						}
					},
					onClose: () => {
						if (this.isCurrentChatRequest(requestId, chatId)) {
							this.setProps({
								isSocketConnected: false,
								messagesError: "Соединение с чатом прервано",
							});
						}
					},
				},
			);

			this.chatSocket = socket;
			await socket.connect();

			if (!this.isCurrentChatRequest(requestId, chatId)) {
				socket.disconnect();
				return;
			}

			this.setProps({ isSocketConnected: true, messagesError: undefined });
			socket.requestOldMessages(0);
		} catch (error) {
			if (this.isCurrentChatRequest(requestId, chatId)) {
				this.setMessagesError(error);
			}
		}
	}

	private sendMessage(data: FormValues): Promise<void> {
		const message = this.getFormString(data, "message").trim();

		if (!message) {
			return Promise.reject(new Error("Сообщение не должно быть пустым"));
		}

		if (!this.chatSocket || !this.props.isSocketConnected) {
			return Promise.reject(new Error("Соединение с чатом ещё не установлено"));
		}

		this.chatSocket.sendMessage(message);

		const messageField = this.refs.messageForm?.querySelector<HTMLTextAreaElement>(
			'textarea[name="message"]',
		);

		if (messageField) {
			messageField.value = "";
		}

		return Promise.resolve();
	}

	private receiveMessages(messages: IChatSocketMessage[], isHistory: boolean): void {
		const currentChat = this.props.currentChat;

		if (!currentChat) {
			return;
		}

		const preparedMessages = messages
			.filter((message) => message.type === "message")
			.map((message) => this.prepareMessage(message));
		const history = this.mergeMessages(currentChat.history, preparedMessages);

		messages.forEach((message) => this.loadedSocketMessageIds.add(this.getMessageId(message)));

		this.setProps({
			currentChat: { ...currentChat, history },
			isMessagesLoading: isHistory ? false : this.props.isMessagesLoading,
			isOlderMessagesLoading: isHistory ? false : this.props.isOlderMessagesLoading,
			hasMoreMessages: isHistory
				? messages.length === MESSAGES_BATCH_SIZE
				: this.props.hasMoreMessages,
			messagesError: undefined,
		});
	}

	private loadOlderMessages(): void {
		if (
			!this.chatSocket ||
			!this.props.isSocketConnected ||
			!this.props.hasMoreMessages ||
			this.props.isOlderMessagesLoading
		) {
			return;
		}

		this.messageScrollAnchorId = this.props.currentChat?.history[0]?.id ?? null;

		this.setProps({ isOlderMessagesLoading: true, messagesError: undefined });

		try {
			this.chatSocket.requestOldMessages(this.loadedSocketMessageIds.size);
		} catch (error) {
			this.setMessagesError(error);
		}
	}

	private prepareMessage(message: IChatSocketMessage): ChatViewMessage {
		const userId = Number(message.user_id);
		const user = this.currentChatUsers.find(({ id }) => id === userId);
		const isCurrentUser = userId === this.props.currentUser.id;

		return {
			id: this.getMessageId(message),
			userId,
			isIncoming: !isCurrentUser,
			time: message.time,
			content: message.content,
			user: isCurrentUser
				? this.props.currentUser
				: {
						first_name: user?.first_name ?? "Участник",
						second_name: user?.second_name ?? "чата",
						avatar: user?.avatar ?? "",
					},
		};
	}

	private mergeMessages(
		currentMessages: ChatViewMessage[],
		newMessages: ChatViewMessage[],
	): ChatViewMessage[] {
		const messages = new Map(currentMessages.map((message) => [message.id, message]));

		newMessages.forEach((message) => messages.set(message.id, message));

		return Array.from(messages.values()).sort((first, second) => {
			return new Date(first.time).getTime() - new Date(second.time).getTime();
		});
	}

	private getMessageId(message: IChatSocketMessage): string {
		return message.id === undefined
			? `${message.user_id}:${message.time}:${message.content}`
			: String(message.id);
	}

	private setMessagesError(error: unknown, disconnect = true): void {
		this.setProps({
			isMessagesLoading: false,
			isOlderMessagesLoading: false,
			isSocketConnected: disconnect ? false : this.props.isSocketConnected,
			messagesError:
				error instanceof Error ? error.message : "Не удалось подключиться к чату",
		});
	}

	private disconnectChat(): void {
		this.chatSocket?.disconnect();
		this.chatSocket = null;
	}

	private isCurrentChatRequest(requestId: number, chatId: number): boolean {
		return (
			!this.isDestroyed &&
			requestId === this.chatRequestId &&
			this.props.selectedChatId === chatId
		);
	}

	private restoreSelectedChat(chats: IChat[]): void {
		const storedChatId = Number(sessionStorage.getItem(SELECTED_CHAT_KEY));

		if (Number.isInteger(storedChatId) && chats.some(({ id }) => id === storedChatId)) {
			void this.selectChat(storedChatId);
		}
	}

	private scrollMessagesToBottom(): void {
		const messageList = this.element().querySelector<HTMLElement>(".chat-window__message-list");

		if (!messageList) {
			return;
		}

		if (this.messageScrollAnchorId) {
			if (this.props.isOlderMessagesLoading) {
				return;
			}

			const anchor = Array.from(
				messageList.querySelectorAll<HTMLElement>("[data-message-id]"),
			).find(({ dataset }) => dataset.messageId === this.messageScrollAnchorId);

			this.messageScrollAnchorId = null;

			if (anchor) {
				messageList.scrollTop = anchor.offsetTop - messageList.offsetTop;
				return;
			}
		}

		messageList.scrollTop = messageList.scrollHeight;
	}

	private restoreMessageFocus(): void {
		if (!this.shouldRestoreMessageFocus) {
			return;
		}

		this.shouldRestoreMessageFocus = false;

		const messageField = this.element().querySelector<HTMLTextAreaElement>(
			'textarea[name="message"]',
		);

		if (messageField) {
			messageField.focus({ preventScroll: true });
			messageField.setSelectionRange(messageField.value.length, messageField.value.length);
		}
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

	private deleteCurrentChat(): Promise<void> {
		const chatId = this.props.selectedChatId;
		const chatTitle = this.props.currentChat?.title ?? "этот чат";

		if (chatId === null || !window.confirm(`Удалить чат «${chatTitle}»?`)) {
			return Promise.resolve();
		}

		this.setProps({ usersError: undefined });

		const title = this.props.chatSearchQuery.trim();

		return chatsController
			.deleteChat(chatId, title ? { title } : {})
			.then((chats) => {
				this.chatRequestId += 1;
				this.disconnectChat();
				this.currentChatUsers = [];
				this.loadedSocketMessageIds.clear();
				this.messageScrollAnchorId = null;
				sessionStorage.removeItem(SELECTED_CHAT_KEY);
				this.setProps({
					chats,
					selectedChatId: null,
					currentChat: null,
					isMessagesLoading: false,
					isOlderMessagesLoading: false,
					hasMoreMessages: false,
					isSocketConnected: false,
					usersPopupOpened: false,
					chatUsers: [],
					userSearchResults: [],
					hasUserSearch: false,
					usersError: undefined,
				});
			})
			.catch((error: unknown) => this.setUsersError(error));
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
				if (this.props.selectedChatId === chatId) {
					this.currentChatUsers = chatUsers;
				}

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
				this.currentChatUsers = chatUsers;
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
			.then((chatUsers) => {
				this.currentChatUsers = chatUsers;
				this.setProps({ chatUsers });
			})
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
