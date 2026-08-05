import type { IChatSocketMessage } from "@/types/chats";

const PING_INTERVAL = 10_000;
const CONNECTION_TIMEOUT = 10_000;
const MAX_MESSAGE_SIZE = 1_000_000;

interface IChatWebSocketHandlers {
	onMessages: (messages: IChatSocketMessage[], isHistory: boolean) => void;
	onError: (error: Error, isFatal: boolean) => void;
	onClose: (wasClean: boolean) => void;
}

export default class ChatWebSocket {
	private socket: WebSocket | null = null;
	private pingTimer: ReturnType<typeof setInterval> | null = null;
	private closedManually = false;

	constructor(
		private readonly url: string,
		private readonly handlers: IChatWebSocketHandlers,
	) {}

	public connect(): Promise<void> {
		this.disconnect();
		this.closedManually = false;

		return new Promise((resolve, reject) => {
			const socket = new WebSocket(this.url);
			let connectionSettled = false;
			const connectionTimer = setTimeout(() => {
				if (this.socket !== socket || socket.readyState === WebSocket.OPEN) {
					return;
				}

				const error = new Error("Не удалось подключиться к чату: превышено время ожидания");

				connectionSettled = true;
				this.handlers.onError(error, true);
				reject(error);
				socket.close();
			}, CONNECTION_TIMEOUT);

			this.socket = socket;

			socket.addEventListener("open", () => {
				if (this.socket !== socket) {
					return;
				}

				clearTimeout(connectionTimer);
				connectionSettled = true;
				this.startPing();
				resolve();
			});

			socket.addEventListener("message", (event) => {
				if (this.socket !== socket || typeof event.data !== "string") {
					return;
				}

				this.handleMessage(event.data);
			});

			socket.addEventListener("error", () => {
				const error = new Error("Ошибка соединения с чатом");

				clearTimeout(connectionTimer);
				this.handlers.onError(error, true);

				if (!connectionSettled) {
					connectionSettled = true;
					reject(error);
				}
			});

			socket.addEventListener("close", (event) => {
				clearTimeout(connectionTimer);

				if (this.socket === socket) {
					this.socket = null;
				}

				this.stopPing();

				if (!connectionSettled) {
					connectionSettled = true;
					reject(new Error("Не удалось подключиться к чату"));
				}

				if (!this.closedManually) {
					this.handlers.onClose(event.wasClean);
				}
			});
		});
	}

	public requestOldMessages(offset = 0): void {
		this.send({ content: String(offset), type: "get old" });
	}

	public sendMessage(content: string): void {
		this.send({ content, type: "message" });
	}

	public disconnect(): void {
		this.closedManually = true;
		this.stopPing();

		if (this.socket) {
			this.socket.close(1000, "Chat changed");
			this.socket = null;
		}
	}

	private handleMessage(data: string): void {
		if (data.length > MAX_MESSAGE_SIZE) {
			this.handlers.onError(new Error("Получено слишком большое сообщение"), false);
			return;
		}

		let payload: unknown;

		try {
			payload = JSON.parse(data);
		} catch {
			this.handlers.onError(new Error("Сервер вернул некорректное сообщение"), false);
			return;
		}

		if (Array.isArray(payload)) {
			this.handlers.onMessages(payload.filter(isChatSocketMessage), true);
			return;
		}

		if (isChatSocketMessage(payload)) {
			this.handlers.onMessages([payload], false);
		}
	}

	private send(payload: object): void {
		if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
			throw new Error("Соединение с чатом ещё не установлено");
		}

		this.socket.send(JSON.stringify(payload));
	}

	private startPing(): void {
		this.stopPing();
		this.pingTimer = setInterval(() => {
			if (this.socket?.readyState === WebSocket.OPEN) {
				this.socket.send(JSON.stringify({ type: "ping" }));
			}
		}, PING_INTERVAL);
	}

	private stopPing(): void {
		if (this.pingTimer !== null) {
			clearInterval(this.pingTimer);
			this.pingTimer = null;
		}
	}
}

function isChatSocketMessage(value: unknown): value is IChatSocketMessage {
	if (typeof value !== "object" || value === null) {
		return false;
	}

	const message = value as Partial<IChatSocketMessage>;

	return (
		(message.type === "message" || message.type === "file") &&
		typeof message.time === "string" &&
		(typeof message.user_id === "number" || typeof message.user_id === "string") &&
		typeof message.content === "string"
	);
}
