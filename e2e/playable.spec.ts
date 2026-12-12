import { test, expect } from "@playwright/test";

test("a player can create an ancient world, raise a militia, advance a day and reload a save", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /山河破碎，英雄聚義/ })).toBeVisible();
  await page.getByLabel("天下種子").fill("20261122");
  await page.getByRole("button", { name: /生成天下/ }).click();
  await expect(page.getByText("大衡 22 州府 · 66 座城池")).toBeVisible();

  await page.getByRole("button", { name: "天下地圖", exact: true }).click();
  await expect(page.getByText("大衡天下・22 州府")).toBeVisible();

  let chosen = false;
  const counties = page.locator(".county-tile");
  for (let countyIndex = 0; countyIndex < await counties.count() && !chosen; countyIndex++) {
    await counties.nth(countyIndex).click();
    const rows = page.locator(".district-row");
    for (let i = 0; i < await rows.count(); i++) {
      const row = rows.nth(i);
      const label = await row.innerText();
      if (label.includes("無主城池") || label.includes("中立鄉里")) {
        await row.click();
        chosen = true;
        break;
      }
    }
  }
  expect(chosen).toBeTruthy();
  await page.getByLabel("義軍名稱").fill("青石義軍");
  await page.getByLabel(/主角姓名/).fill("林懷瑾");
  await page.getByRole("button", { name: "選擇此城並立旗聚義" }).click();
  await expect(page.locator(".world-message")).toContainText("義軍已立旗");

  await page.getByRole("button", { name: /結束今日・明日軍議/ }).click();
  await expect(page.locator(".world-heading")).toContainText("第 2 日");
  await page.locator(".save-slot-actions").getByRole("button", { name: "儲存至 01" }).click();
  await expect(page.locator(".world-message")).toContainText("已存入卷宗存檔 01");
  await page.getByRole("button", { name: "立即存入卷宗" }).click();
  await expect(page.locator(".world-message")).toContainText("已立即存入卷宗");

  await page.reload();
  const saveCard = page.locator(".home-save-card").filter({ hasText: "青石義軍" });
  await expect(saveCard).toBeVisible();
  await saveCard.getByRole("button", { name: /載入天下/ }).click();
  await expect(page.locator(".world-heading")).toContainText("第 2 日");
  await expect(page.locator(".overview-card").filter({ hasText: "義軍經營" })).toContainText("青石義軍");
});

test("the ancient map remains usable at a mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("天下種子").fill("20261123");
  await page.getByRole("button", { name: /生成天下/ }).click();
  await page.getByRole("button", { name: "天下地圖", exact: true }).click();
  await expect(page.locator(".county-map")).toBeVisible();
  await expect(page.locator(".district-panel")).toBeVisible();
  const mapWidth = await page.locator(".county-map").evaluate(element => element.getBoundingClientRect().width);
  expect(mapWidth).toBeGreaterThan(0);
});
