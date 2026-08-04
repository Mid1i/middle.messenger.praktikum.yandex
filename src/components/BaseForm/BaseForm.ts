import type { IBaseBlockOwnProps } from "@/components/BaseBlock";
import type { ValidationRule } from "@/types";

import BaseBlock from "@/components/BaseBlock";

import template from "./BaseForm.hbs?raw";

import validateValue from "@/services/validation";

export interface IBaseFormProps extends IBaseBlockOwnProps {
	className?: string;
	onSubmit?: (data: FormValues) => void | Promise<void>;
}

export type FormValues = Record<string, FormDataEntryValue | FormDataEntryValue[]>;

export default class BaseForm extends BaseBlock<IBaseFormProps> {
	public static componentName = "BaseForm";

	protected template = template;

	constructor(props: IBaseFormProps) {
		super(props);

		this.events = {
			submit: this.handleSubmit,
		};
	}

	protected componentDidMount() {
		this.element().addEventListener("blur", this.handleBlur, true);
	}

	protected componentWillUnmount() {
		this.element().removeEventListener("blur", this.handleBlur, true);
	}

	private handleBlur = (event: Event) => {
		const field = event.target;

		if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
			this.validateField(field);
		}
	};

	private handleSubmit = (event: Event) => {
		void this.submit(event);
	};

	private async submit(event: Event): Promise<void> {
		event.preventDefault();

		const form = event.target as HTMLFormElement;

		this.setFormError("");

		const fields = form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
			"input[data-validation-rule], textarea[data-validation-rule]",
		);

		const result = Array.from(fields).map((field) => this.validateField(field));

		if (result.some((result) => !result)) {
			return;
		}

		if (!this.props.onSubmit) {
			return;
		}

		this.setPending(true);

		try {
			await this.props.onSubmit(this.collectFormData(form));
		} catch (error) {
			this.setFormError(
				error instanceof Error ? error.message : "Не удалось отправить форму",
			);
		} finally {
			this.setPending(false);
		}
	}

	private validateField(field: HTMLInputElement | HTMLTextAreaElement): boolean {
		const errorElement = this.element().querySelector(`[data-error-for="${field.id}"]`);

		if (field.readOnly || field.disabled) {
			field.classList.remove("base-input__input_invalid");
			field.setAttribute("aria-invalid", "false");

			if (errorElement) {
				errorElement.textContent = "";
			}

			return true;
		}

		const rule = field.dataset.validationRule as ValidationRule | undefined;

		if (!rule) {
			return true;
		}

		const error = validateValue(field.value, rule);

		field.classList.toggle("base-input__input_invalid", !!error);
		field.setAttribute("aria-invalid", String(!!error));

		if (errorElement) {
			errorElement.textContent = error ?? "";
		}

		return error === null;
	}

	private collectFormData(form: HTMLFormElement): FormValues {
		const result: FormValues = {};

		for (const [name, value] of new FormData(form)) {
			const previousValue = result[name];

			if (previousValue === undefined) {
				result[name] = value;
				continue;
			}

			if (Array.isArray(previousValue)) {
				previousValue.push(value);
				continue;
			}

			result[name] = [previousValue, value];
		}

		return result;
	}

	private setPending(isPending: boolean): void {
		const submitButton =
			this.element().querySelector<HTMLButtonElement>('button[type="submit"]');

		if (submitButton) {
			submitButton.disabled = isPending;
			submitButton.setAttribute("aria-busy", String(isPending));
		}
	}

	private setFormError(message: string): void {
		const errorElement = this.element().querySelector<HTMLElement>("[data-form-error]");

		if (errorElement) {
			errorElement.textContent = message;
		}
	}
}
