import type { IBaseBlockOwnProps } from "@/components/BaseBlock";
import type { FormValues } from "@/components/BaseForm";
import type { IBaseInputProps } from "@/components/BaseInput";
import type { IUser } from "@/types";

import BaseBlock from "@/components/BaseBlock";

import template from "./ProfileSettings.hbs?raw";

import LogoutController from "@/controllers/LogoutController";
import ProfileSettingsController from "@/controllers/ProfileSettingsController";
import { getCurrentUser } from "@/models/UserModel";
import { getProfileInputs, PASSWORD_INPUTS } from "./constants";

const logoutController = new LogoutController();
const profileSettingsController = new ProfileSettingsController();
const ALLOWED_AVATAR_TYPES = new Set([
	"image/png",
	"image/jpg",
	"image/jpeg",
	"image/webp",
	"image/gif",
]);

export interface IProfileSettingsProps extends IBaseBlockOwnProps {
	currentUser: IUser;
	formSchema: IBaseInputProps[];
	passwordFormSchema: IBaseInputProps[];
	avatarPopupOpened: boolean;
	passwordPopupOpened: boolean;
	avatarPreviewUrl?: string;
	avatarFileName?: string;
	avatarError?: string;
	isProfileEditing: boolean;
	profileReadonly: boolean;
	onLogout: () => Promise<void>;
	onAvatarSubmit: () => Promise<void>;
	onPasswordSubmit: (data: FormValues) => Promise<void>;
	onProfileSubmit: (data: FormValues) => Promise<void>;
}

export default class ProfileSettings extends BaseBlock<IProfileSettingsProps> {
	public static componentName = "ProfileSettings";

	protected template = template;
	private avatarFile: File | null = null;
	private avatarPreviewUrl: string | null = null;

	constructor() {
		const currentUser = getCurrentUser();
		let submitAvatar = (): Promise<void> => Promise.resolve();
		let submitPassword: (data: FormValues) => Promise<void> = () => Promise.resolve();
		let submitProfile: (data: FormValues) => Promise<void> = () => Promise.resolve();

		super({
			currentUser,
			formSchema: getProfileInputs(currentUser),
			passwordFormSchema: PASSWORD_INPUTS,
			avatarPopupOpened: false,
			passwordPopupOpened: false,
			isProfileEditing: false,
			profileReadonly: true,
			onLogout: () => logoutController.logout(),
			onAvatarSubmit: () => submitAvatar(),
			onPasswordSubmit: (data) => submitPassword(data),
			onProfileSubmit: (data) => submitProfile(data),
		});

		submitAvatar = () => this.submitAvatar();
		submitPassword = (data) => this.submitPassword(data);
		submitProfile = (data) => this.submitProfile(data);

		this.events = {
			click: this.handleClick,
			change: this.handleChange,
			dragover: this.handleDragOver,
			drop: this.handleDrop,
		};
	}

	protected componentDidMount(): void {
		document.addEventListener("keydown", this.handleKeyDown);
	}

	protected componentWillUnmount(): void {
		document.removeEventListener("keydown", this.handleKeyDown);
	}

	public destroy(): void {
		this.clearAvatarPreview();
		super.destroy();
	}

	private handleClick = (event: Event): void => {
		const target = event.target;

		if (!(target instanceof Element)) {
			return;
		}

		if (target.closest("[data-open-avatar-popup]")) {
			this.setProps({ avatarPopupOpened: true, avatarError: undefined });
			return;
		}

		if (target.closest("[data-open-password-popup]")) {
			this.setProps({ passwordPopupOpened: true });
			return;
		}

		if (target.classList.contains("base-popup")) {
			const popupName = target.getAttribute("aria-label");

			if (popupName === "Изменение аватара" && this.props.avatarPopupOpened) {
				this.closeAvatarPopup();
			}

			if (popupName === "Изменение пароля" && this.props.passwordPopupOpened) {
				this.closePasswordPopup();
			}
		}
	};

	private handleChange = (event: Event): void => {
		const input = event.target;

		if (!(input instanceof HTMLInputElement) || !input.matches("[data-avatar-input]")) {
			return;
		}

		const file = input.files?.[0];

		if (file) {
			this.setAvatarPreview(file);
		}
	};

	private handleDragOver = (event: Event): void => {
		if (event instanceof DragEvent && this.isAvatarDropzone(event.target)) {
			event.preventDefault();
		}
	};

	private handleDrop = (event: Event): void => {
		if (!(event instanceof DragEvent) || !this.isAvatarDropzone(event.target)) {
			return;
		}

		event.preventDefault();

		const file = event.dataTransfer?.files[0];

		if (file) {
			this.setAvatarPreview(file);
		}
	};

	private handleKeyDown = (event: KeyboardEvent): void => {
		if (event.key !== "Escape") {
			return;
		}

		if (this.props.avatarPopupOpened) {
			this.closeAvatarPopup();
		} else if (this.props.passwordPopupOpened) {
			this.closePasswordPopup();
		}
	};

	private isAvatarDropzone(target: EventTarget | null): boolean {
		return target instanceof Element && target.closest("[data-avatar-dropzone]") !== null;
	}

	private setAvatarPreview(file: File): void {
		if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
			this.setProps({ avatarError: "Допустимы PNG, JPG, JPEG, WEBP и GIF" });
			return;
		}

		this.clearAvatarPreview();
		this.avatarFile = file;
		this.avatarPreviewUrl = URL.createObjectURL(file);

		this.setProps({
			avatarPreviewUrl: this.avatarPreviewUrl,
			avatarFileName: file.name,
			avatarError: undefined,
		});
	}

	private submitAvatar(): Promise<void> {
		if (!this.avatarFile) {
			const error = new Error("Сначала выберите изображение");
			this.setProps({ avatarError: error.message });
			return Promise.reject(error);
		}

		return profileSettingsController.updateAvatar(this.avatarFile).then((currentUser) => {
			this.clearAvatarPreview();
			this.setProps({
				currentUser,
				formSchema: getProfileInputs(currentUser),
				avatarPopupOpened: false,
				avatarPreviewUrl: undefined,
				avatarFileName: undefined,
				avatarError: undefined,
			});
		});
	}

	private submitProfile(data: FormValues): Promise<void> {
		if (!this.props.isProfileEditing) {
			this.setProps({ isProfileEditing: true, profileReadonly: false });
			return Promise.resolve();
		}

		return profileSettingsController.updateProfile(data).then((currentUser) => {
			this.setProps({
				currentUser,
				formSchema: getProfileInputs(currentUser),
				isProfileEditing: false,
				profileReadonly: true,
			});
		});
	}

	private submitPassword(data: FormValues): Promise<void> {
		return profileSettingsController.updatePassword(data).then(() => {
			this.setProps({ passwordPopupOpened: false });
		});
	}

	private closeAvatarPopup(): void {
		this.clearAvatarPreview();
		this.setProps({
			avatarPopupOpened: false,
			avatarPreviewUrl: undefined,
			avatarFileName: undefined,
			avatarError: undefined,
		});
	}

	private closePasswordPopup(): void {
		this.setProps({ passwordPopupOpened: false });
	}

	private clearAvatarPreview(): void {
		if (this.avatarPreviewUrl) {
			URL.revokeObjectURL(this.avatarPreviewUrl);
		}

		this.avatarPreviewUrl = null;
		this.avatarFile = null;
	}
}
