import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { navigationCards } from '../src/navigation';
import { backgroundProfiles } from '../src/background-profiles';

const captures = path.resolve('.impeccable/review/card-nav');
mkdirSync(captures, { recursive: true });

for (const theme of ['dark', 'light']) {
  test(`header and footer expose every destination in ${theme}`, async ({ page }, info) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(mode => {
      localStorage.setItem('harrison-theme-cinematic', mode);
      localStorage.setItem('hka-background-paused', 'true');
    }, theme);
    await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('body')).not.toHaveClass(/is-loading/);
    await expect(page.locator('.chrome-threads, .threads-canvas')).toHaveCount(0);
    await expect(page.locator('.site-background-grid canvas')).toBeVisible();
    for (const area of ['header', 'footer']) {
      const root = page.locator(`.site-${area} .card-nav`);
      const menu = root.locator('.card-nav__menu');
      await menu.scrollIntoViewIfNeeded();
      if (info.project.name === 'desktop') await menu.hover();
      else await menu.click();
      await expect(menu).toHaveAttribute('aria-expanded', 'true');
      const logoBox = await root.locator('.card-nav__logo').boundingBox();
      const menuBox = await menu.boundingBox();
      const overlapX = Math.min(logoBox!.x + logoBox!.width, menuBox!.x + menuBox!.width) - Math.max(logoBox!.x, menuBox!.x);
      const overlapY = Math.min(logoBox!.y + logoBox!.height, menuBox!.y + menuBox!.height) - Math.max(logoBox!.y, menuBox!.y);
      expect(overlapX <= 0 || overlapY <= 0, 'Logo and menu button must not overlap').toBe(true);
      for (const link of navigationCards.flatMap(card => card.links)) {
        const anchor = root.getByRole('link', { name: link.label, exact: true });
        await anchor.scrollIntoViewIfNeeded();
        await expect(anchor).toBeInViewport();
        await expect(anchor).toHaveAttribute('href', link.href);
        expect(await anchor.evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(14);
      }
      await root.locator('.card-nav__content').evaluate(element => element.scrollTop = 0);
      await page.waitForTimeout(500);
      const bounds = await root.locator('.card-nav__panel').boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(page.viewportSize()!.width + 1);
      expect(bounds!.y).toBeGreaterThanOrEqual(-1);
      expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(page.viewportSize()!.height + 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: path.join(captures, `${area}-${theme}-${info.project.name}.png`) });
      await page.keyboard.press('Escape');
      await expect(menu).toHaveAttribute('aria-expanded', 'false');
    }
    expect(errors).toEqual([]);
    if (info.project.name === 'desktop') await page.locator('.site-footer .card-nav__menu').press('Enter');
    else await page.locator('.site-footer .card-nav__menu').click();
    await page.locator('.site-footer .card-nav').getByRole('link', { name: 'Contact', exact: true }).click();
    await expect(page).toHaveURL(/\/contact\.html$/);
  });
}

test('keyboard, theme switching and reduced motion keep the menus usable', async ({ page }) => {
  await page.goto('/signal-study.html');
  const header = page.locator('.site-header .card-nav');
  const menu = header.locator('.card-nav__menu');
  await menu.focus();
  await menu.press('Enter');
  // Focus can open the hover menu; Enter also acts as an explicit toggle.
  if (await menu.getAttribute('aria-expanded') !== 'true') await menu.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await menu.press('Tab');
  await expect(header.locator('.card-nav__logo')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeFocused();
  const initial = await page.locator('html').getAttribute('data-theme');
  await page.locator('.theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', initial === 'dark' ? 'light' : 'dark');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await menu.press('Enter');
  if (await menu.getAttribute('aria-expanded') !== 'true') await menu.press('Enter');
  await expect(header.getByRole('link', { name: 'Home', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
});

test('short phones and tablets can scroll to every link', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 568 });
    await page.goto('/signal-study.html');
    for (const area of ['header', 'footer']) {
      const root = page.locator(`.site-${area} .card-nav`);
      await root.locator('.card-nav__menu').scrollIntoViewIfNeeded();
      await root.locator('.card-nav__menu').click();
      // A fine pointer opens on approach; use the keyboard to toggle if that click closed it.
      if (await root.locator('.card-nav__menu').getAttribute('aria-expanded') !== 'true') await root.locator('.card-nav__menu').press('Enter');
      for (const link of navigationCards.flatMap(card => card.links)) {
        const anchor = root.getByRole('link', { name: link.label, exact: true });
        await anchor.scrollIntoViewIfNeeded();
        await expect(anchor).toBeInViewport();
      }
      await page.screenshot({ path: path.join(captures, `${area}-${width}.png`) });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.keyboard.press('Escape');
    }
  }
});

test('every portfolio route mounts both menus without bringing back the waves', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const route of Object.keys(backgroundProfiles)) {
    await page.goto(`/${route}.html`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.site-header .card-nav')).toHaveCount(1);
    await expect(page.locator('.site-footer .card-nav')).toHaveCount(1);
    await expect(page.locator('.site-header canvas, .site-footer canvas, main .card-nav')).toHaveCount(0);
  }
});
