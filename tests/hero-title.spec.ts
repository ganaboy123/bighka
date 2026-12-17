import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const captures = path.resolve('.impeccable/review/hero-rotation');
mkdirSync(captures, { recursive: true });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('hka-background-paused', 'true'));
});
async function openHero(page: import('@playwright/test').Page) {
  await page.goto('/');
  await expect(page.locator('body')).not.toHaveClass(/is-loading/);
  await expect(page.locator('.hero-title-visual')).toHaveAttribute('data-title-motion', 'playing');
}

test('the name and all three creative phrases repeat with readable, stable layouts in both themes', async ({ page }, info) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await openHero(page);
  const visual = page.locator('.hero-title-visual');
  const heading = page.locator('[data-home-hero-title]');
  await expect(visual).toHaveAttribute('data-title-step', 'name');
  const originalHeight = (await heading.boundingBox())!.height;
  expect(originalHeight).toBeGreaterThan(80);
  expect(await visual.evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThan(32);
  for (const theme of ['dark', 'light']) {
    await page.evaluate(mode => document.documentElement.dataset.theme = mode, theme);
    for (const state of ['name', 'thinking', 'coding', 'components']) {
      await expect(visual).toHaveAttribute('data-title-step', state, { timeout: 10_000 });
      await page.getByRole('button', { name: 'Pause headline animation' }).click();
      if (state === 'name') await expect(visual.locator('.outlined')).toHaveText('Appiah.');
      else await expect(visual.locator('.text-rotate-highlight > .text-rotate-sr-only')).toHaveText(state);
      // Let the staggered letters settle, then verify the pixels shown to the visitor.
      await page.waitForTimeout(1100);
      const bounds = await heading.boundingBox();
      expect(bounds!.height).toBeCloseTo(originalHeight, 0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const block = visual.locator('.text-rotate-highlight');
      if (state !== 'name') {
        const box = (await block.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(bounds!.x - 1);
        expect(box.x + box.width).toBeLessThanOrEqual(bounds!.x + bounds!.width + 2);
        await expect.poll(() => block.locator('.text-rotate-element').evaluateAll((nodes, text) =>
          nodes.map(node => node.textContent).join('') === text && nodes.every(node => {
            const style = getComputedStyle(node);
            return Number(style.opacity) > .98 && Math.abs(new DOMMatrix(style.transform).m42) < 1;
          }), state), { timeout: 3000 }).toBe(true);
        if (state === 'components') await page.locator('.home-hero').screenshot({ path: path.join(captures, `${info.project.name}-${theme}-full.png`) });
      }
      await page.locator('.hero-left').screenshot({ path: path.join(captures, `${info.project.name}-${theme}-${state}.png`) });
      await page.getByRole('button', { name: 'Resume headline animation' }).click();
    }
    await expect(visual).toHaveAttribute('data-title-step', 'name', { timeout: 10_000 });
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Harrison Appiah. Creative thinking, creative coding, creative components.');
  expect(errors).toEqual([]);
});

test('the headline pauses with keyboard controls and while it is offscreen', async ({ page }) => {
  test.setTimeout(45_000);
  await openHero(page);
  const visual = page.locator('.hero-title-visual');
  await page.getByRole('button', { name: 'Pause headline animation' }).focus();
  await page.keyboard.press('Space');
  await expect(visual).toHaveAttribute('data-title-motion', 'paused');
  const paused = await visual.getAttribute('data-title-step');
  await page.waitForTimeout(3600);
  await expect(visual).toHaveAttribute('data-title-step', paused!);
  await page.getByRole('button', { name: 'Resume headline animation' }).press('Enter');
  await expect(visual).toHaveAttribute('data-title-motion', 'playing');
  await expect(visual).not.toHaveAttribute('data-title-step', paused!, { timeout: 6000 });
  await page.locator('.home-tech-stack').scrollIntoViewIfNeeded();
  await expect(visual).toHaveAttribute('data-title-motion', 'waiting');
  const offscreen = await visual.getAttribute('data-title-step');
  await page.waitForTimeout(3000);
  await expect(visual).toHaveAttribute('data-title-step', offscreen!);
  await page.locator('.hero-left').scrollIntoViewIfNeeded();
  await expect(visual).toHaveAttribute('data-title-motion', 'playing');
});

test('reduced motion keeps the name still and the longest phrase fits at 320 pixels', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/');
  const visual = page.locator('.hero-title-visual');
  await expect(visual).toHaveAttribute('data-title-motion', 'reduced');
  await expect(visual).toHaveAttribute('data-title-step', 'name');
  await expect(visual).toHaveText('HarrisonAppiah.');
  expect((await visual.boundingBox())!.height).toBeGreaterThan(80);
  expect(await visual.evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThan(32);
  await expect(page.getByRole('button', { name: 'Pause headline animation' })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('.hero-left').screenshot({ path: path.join(captures, `${info.project.name}-320-reduced.png`) });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(visual).toHaveAttribute('data-title-step', 'components', { timeout: 14_000 });
  await page.waitForTimeout(1100);
  const block = (await visual.locator('.text-rotate-highlight').boundingBox())!;
  expect(block.x + block.width).toBeLessThanOrEqual(321);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
