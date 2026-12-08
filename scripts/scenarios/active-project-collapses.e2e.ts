import { expect } from "e2e";

import { test, WEB } from "./t3.ts";

test(
  "The active group can be fully collapsed in Projects, Categories, and Time",
  WEB,
  async ({ t3, app, browser, screen }) => {
    const project = await t3.project("sidebar-collapse-demo");
    await t3.thread({ project, title: "Earlier conversation", messages: ["Earlier message"] });
    const thread = await t3.thread({
      project,
      title: "Open conversation",
      messages: ["Keep this conversation open"],
    });
    await t3.open(thread);
    const openMessage = screen.getByText("Keep this conversation open", { exact: true });
    await openMessage.waitFor();

    const groupButtonSelector = '[data-project-item] [data-sidebar="menu-button"]';
    const groupButton = browser.locator(groupButtonSelector);
    const chevron = browser.locator(`${groupButtonSelector} > svg:first-child`);
    const closedGroupButton = browser.locator(`${groupButtonSelector}[aria-expanded="false"]`);
    const rows = browser.locator('[data-sidebar="content"] [data-thread-item]');
    for (const view of [
      { id: "projects", label: null },
      { id: "categories", label: /^(Categories|分类)$/ },
      { id: "time", label: /^(Time|时间)$/ },
    ]) {
      if (view.label) await screen.getByRole("button", view.label).tap();
      await expect(groupButton).toBeVisible();
      if (await closedGroupButton.isVisible()) await groupButton.tap();
      await expect(rows).toHaveCount(2);

      await chevron.tap();
      await expect(groupButton).toHaveAttribute("aria-expanded", "false");
      await app.screenshot(`${view.id}-after-collapse`);
      await expect.soft(rows).toHaveCount(0);
      await expect(openMessage).toBeVisible();

      await groupButton.press("Enter");
      await expect(rows).toHaveCount(2);
    }

    await screen.getByRole("button", /^(Sidebar options|侧栏选项)$/).tap();
    await browser.locator('[data-slot="number-field-input"]').fill("1");
    await browser.keyboard.press("Tab");
    await browser.keyboard.press("Escape");

    await expect(rows).toHaveCount(1);
    await screen.getByRole("button", /(?:Show more|更多)\s*1$/).tap();
    await expect(rows).toHaveCount(2);
    await screen.getByRole("button", /^(Collapse recommendation|收起)$/).tap();
    await expect(rows).toHaveCount(1);
    await expect(groupButton).toHaveAttribute("aria-expanded", "true");
  },
);
