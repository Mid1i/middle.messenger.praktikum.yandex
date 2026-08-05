import { afterEach, describe, expect, it, vi } from "vitest";

import BaseBlock from "./BaseBlock";
import type { IBaseBlockOwnProps } from "./BaseBlock";

interface ITestBlockProps extends IBaseBlockOwnProps {
	text: string;
}

class TestBlock extends BaseBlock<ITestBlockProps> {
	protected template = `<button type="button">{{ text }}</button>`;

	public mountCount = 0;
	public unmountCount = 0;

	constructor(props: ITestBlockProps, onClick?: () => void) {
		super(props);

		if (onClick) {
			this.events = { click: onClick };
		}
	}

	protected componentDidMount(): void {
		this.mountCount += 1;
	}

	protected componentWillUnmount(): void {
		this.unmountCount += 1;
	}
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("BaseBlock", () => {
	it("экранирует пользовательский текст при рендеринге", () => {
		const block = new TestBlock({ text: `<img src=x onerror="alert(1)">` });

		document.body.append(block.element());

		expect(block.element().textContent).toBe(`<img src=x onerror="alert(1)">`);
		expect(block.element().querySelector("img")).toBeNull();
	});

	it("подключает события и обновляет DOM при изменении props", () => {
		const onClick = vi.fn();
		const block = new TestBlock({ text: "Первый текст" }, onClick);

		document.body.append(block.element());
		block.element().dispatchEvent(new MouseEvent("click", { bubbles: true }));
		block.setProps({ text: "Второй текст" });

		expect(onClick).toHaveBeenCalledOnce();
		expect(block.element().textContent).toBe("Второй текст");
		expect(block.mountCount).toBe(2);
		expect(block.unmountCount).toBe(1);
	});

	it("удаляет элемент и вызывает lifecycle при destroy", () => {
		const block = new TestBlock({ text: "Удалить" });
		const element = block.element();

		document.body.append(element);
		block.destroy();

		expect(element.isConnected).toBe(false);
		expect(block.unmountCount).toBe(1);
	});
});
