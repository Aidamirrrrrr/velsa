import { test, expect } from "@playwright/test";
for (const width of [1920, 768, 375, 360]) {
    test("Сравнение: выбор с карточки и товара, размер и очистка на " + width, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("/catalog/mattresses");
        const card = page
            .getByRole("article")
            .filter({ has: page.getByRole("link", { name: "Вельса Классик", exact: true }) });
        const compare = card.getByRole("button", { name: "Добавить в сравнение" });
        await expect(compare).toBeEnabled();
        await compare.press("Enter");
        await expect(
            page.getByRole("banner").getByRole("link", { name: "Сравнение, товаров: 1" }),
        ).toBeVisible();
        await page.goto("/product/velsa-night");
        await page
            .getByRole("button", { name: "Добавить в сравнение", exact: true })
            .first()
            .click();
        await page
            .getByRole("banner")
            .getByRole("link", { name: "Сравнение, товаров: 2" })
            .press("Enter");
        const table = page.getByRole("table", { name: "Сравнение выбранных товаров" });
        await expect(table.getByRole("link", { name: "Вельса Ночь" })).toBeVisible();
        await expect(table.getByRole("link", { name: "Вельса Классик" })).toBeVisible();
        await expect(table.getByRole("rowheader", { name: "Жёсткость" })).toBeVisible();
        const row = table.getByRole("row").filter({ hasText: "Цена" });
        const before = await row.innerText();
        await page.getByLabel("Размер для сравнения").selectOption("160×200");
        await expect.poll(() => row.innerText()).not.toBe(before);
        await expect
            .poll(() =>
                page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
            )
            .toBeLessThanOrEqual(1);
        if (!process.env.CI && process.env.VELSA_LOCAL_CAPTURES === "1" && width === 768) {
            await expect(page.locator("#comparison-feedback")).toHaveCount(0, { timeout: 8000 });
            await page.getByRole("main").screenshot({
                path: test.info().outputPath("comparison-candidate.jpg"),
                type: "jpeg",
                animations: "disabled",
                quality: 80,
                style: "nextjs-portal{display:none}",
            });
        }
        await table.getByRole("button", { name: "Убрать из сравнения: Вельса Ночь" }).click();
        await expect(table.getByRole("link", { name: "Вельса Ночь" })).toHaveCount(0);
        await page.reload();
        await expect(table.getByRole("link", { name: "Вельса Классик" })).toBeVisible();
        await page.getByRole("button", { name: "Очистить сравнение" }).click();
        await expect(page.getByText("Список сравнения пуст")).toBeVisible();
        await expect(
            page.getByRole("main").getByRole("link", { name: "Перейти в каталог" }),
        ).toBeVisible();
    });
}
test("Сравнение четырёх доступных моделей: прокрутка таблицы на 375 px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 900 });
    await page.goto("/catalog/mattresses");
    const names = ["Вельса Классик", "Вельса Ночь", "Вельса Орто Плюс", "Вельса Кокос"];
    const fifth = "Вельса Латекс";
    for (const name of [...names, fifth]) {
        const card = page
            .getByRole("article")
            .filter({ has: page.getByRole("link", { name, exact: true }) });
        await card.getByRole("button", { name: "Добавить в сравнение" }).click();
    }
    await expect(page.getByText(/Можно сравнить не больше четырёх товаров/)).toBeVisible();
    await page.getByRole("banner").getByRole("link", { name: "Сравнение, товаров: 4" }).click();
    const heading = page.getByRole("heading", { name: "Сравнение товаров", level: 1 });
    const region = page.getByRole("region", {
        name: "Таблица характеристик с горизонтальной прокруткой",
    });
    const table = region.getByRole("table", { name: "Сравнение выбранных товаров" });
    const modelLinks = table.getByRole("rowgroup").first().getByRole("link");
    await expect(modelLinks).toHaveText(names);
    await expect(table.getByRole("link", { name: fifth })).toHaveCount(0);
    await expect(page.getByText(/Некоторых товаров больше нет в каталоге/)).toHaveCount(0);
    await page.getByLabel("Размер для сравнения").selectOption("160×200");
    const priceRow = table.getByRole("row").filter({
        has: page.getByRole("rowheader", { name: "Цена", exact: true }),
    });
    await expect(priceRow.getByRole("cell")).toHaveText([
        "32 540 ₽",
        "35 400 ₽",
        "42 900 ₽",
        "28 900 ₽",
    ]);
    const availabilityRow = table.getByRole("row").filter({
        has: page.getByRole("rowheader", { name: "Наличие", exact: true }),
    });
    await expect(availabilityRow.getByRole("cell")).toHaveText(Array(4).fill("В наличии"));

    const loadLabel = table.getByRole("rowheader", { name: "Максимальная нагрузка" });
    await page.evaluate(async () => {
        await document.fonts.ready;
    });
    for (const width of [360, 375]) {
        await page.setViewportSize({ width, height: 900 });
        await expect(loadLabel).toBeVisible();
        const wordLines = await loadLabel.evaluate((cell) => {
            const text = cell.firstChild;
            if (!(text instanceof Text)) return 0;
            const word = "Максимальная";
            const start = text.data.indexOf(word);
            if (start < 0) return 0;
            const range = document.createRange();
            range.setStart(text, start);
            range.setEnd(text, start + word.length);
            return new Set(Array.from(range.getClientRects(), (rect) => rect.top)).size;
        });
        expect.soft(wordLines, `Целое слово «Максимальная» на ${width} px`).toBe(1);
        await expect
            .poll(() =>
                page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
            )
            .toBeLessThanOrEqual(1);
    }
    await expect
        .poll(() => region.evaluate((el) => el.scrollWidth - el.clientWidth))
        .toBeGreaterThan(0);

    async function captureEdge(edge: "start" | "end") {
        if (!process.env.CI && process.env.VELSA_LOCAL_CAPTURES === "1") {
            await expect(page.locator("#comparison-feedback")).toHaveCount(0, { timeout: 8000 });
            await page.getByRole("main").screenshot({
                path: test.info().outputPath(`comparison-four-375-${edge}.png`),
                animations: "disabled",
                style: "nextjs-portal{display:none}",
            });
        }
    }
    await captureEdge("start");
    await region.focus();
    await expect(region).toBeFocused();
    await region.press("ArrowRight");
    await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    await region.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: "instant" }));
    const label = priceRow.getByRole("rowheader");
    const lastPrice = priceRow.getByRole("cell").last();
    await expect
        .poll(async () => {
            const [pane, sticky, price] = await Promise.all([
                region.boundingBox(),
                label.boundingBox(),
                lastPrice.boundingBox(),
            ]);
            return Boolean(
                pane &&
                sticky &&
                price &&
                Math.abs(sticky.x - pane.x) <= 2 &&
                price.x >= sticky.x + sticky.width - 1 &&
                price.x + price.width <= pane.x + pane.width + 1,
            );
        })
        .toBe(true);
    await captureEdge("end");

    await table.getByRole("button", { name: "Убрать из сравнения: " + names[3] }).click();
    await expect(heading).toBeFocused();
    await expect(modelLinks).toHaveText(names.slice(0, 3));
    await page.reload();
    await expect(modelLinks).toHaveText(names.slice(0, 3));
});

test("Лимит, удалённая модель и восстановление после повреждённого списка", async ({ page }) => {
    await page.goto("/compare");
    await page.evaluate(() => localStorage.setItem("velsa-compare", "{"));
    await page.reload();
    await expect(page.getByText("Список сравнения пуст")).toBeVisible();
    await page.evaluate(() =>
        localStorage.setItem(
            "velsa-compare",
            JSON.stringify(["missing1", "missing2", "missing3", "missing4"]),
        ),
    );
    await page.goto("/product/velsa-night");
    await page.getByRole("button", { name: "Добавить в сравнение", exact: true }).first().click();
    await expect(page.getByText(/Можно сравнить не больше четырёх товаров/)).toBeVisible();
    await page.getByRole("banner").getByRole("link", { name: "Сравнение, товаров: 4" }).click();
    await expect(page.getByRole("button", { name: "Убрать недоступные товары" })).toBeVisible();
    await page.getByRole("button", { name: "Убрать недоступные товары" }).click();
    await expect(page.getByText("Список сравнения пуст")).toBeVisible();
});
