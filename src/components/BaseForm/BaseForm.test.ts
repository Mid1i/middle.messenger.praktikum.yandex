import { afterEach, describe, expect, it, vi } from "vitest";

import BaseForm from "./BaseForm";

afterEach(() => {
	document.body.replaceChildren();
});

describe("BaseForm", () => {
	it("собирает значения и вызывает onSubmit для валидной формы", async () => {
		const onSubmit = vi.fn();
		const form = new BaseForm({
			onSubmit,
			slot: `
				<textarea id="message" name="message" data-validation-rule="message">Привет</textarea>
				<button type="submit">Отправить</button>
			`,
		});

		document.body.append(form.element());
		(form.element() as HTMLFormElement).requestSubmit();

		await vi.waitFor(() => {
			expect(onSubmit).toHaveBeenCalledWith({ message: "Привет" });
		});
	});

	it("не отправляет форму с невалидным полем", async () => {
		const onSubmit = vi.fn();
		const form = new BaseForm({
			onSubmit,
			slot: `
				<textarea id="message" name="message" data-validation-rule="message">   </textarea>
				<span data-error-for="message"></span>
				<button type="submit">Отправить</button>
			`,
		});

		document.body.append(form.element());
		(form.element() as HTMLFormElement).requestSubmit();

		await Promise.resolve();

		expect(onSubmit).not.toHaveBeenCalled();
		expect(form.element().querySelector("[data-error-for=message]")?.textContent).toBe(
			"Сообщение не должно быть пустым",
		);
	});
});
