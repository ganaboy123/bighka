import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const captures = path.resolve('.impeccable/review/project-orbit');
mkdirSync(captures, { recursive: true });
const destinations = ['ganadevice', 'anansego', 'techserect', 'echoes'];

test.beforeEach(async ({ page }) => {
  // Isolate this motion from the site's separate WebGL background and head.
  await page.addInitScript(() => localStorage.setItem('hka-background-paused', 'true'));
});

async function openOrbit(page: import('@playwright/test').Page) {
  await page.goto('/');
  await expect(page.locator('body')).not.toHaveClass(/is-loading/);
  await expect(page.locator('.site-preloader')).toHaveCount(0);
  await expect(page.locator('.orbit-item')).toHaveCount(12);
  await expect(page.locator('.orbit-item:not([aria-hidden="true"])')).toHaveCount(4);
  await expect(page.locator('.orbit-container')).toHaveAttribute('data-orbit-layout', 'circular');
  await page.locator('.project-orbit-stage').scrollIntoViewIfNeeded();
}

test('project carousel moves, fits its stage without a connecting line, pauses, and resumes in both themes', async ({ page }, info) => {
  test.setTimeout(60_000);
  await openOrbit(page);
  const items = page.locator('.orbit-item');
  await expect(page.locator('.orbit-path-svg')).toBeHidden();
  await expect.poll(() => items.evaluateAll(elements => elements.every(element => element.style.transform.includes('translate3d')))).toBe(true);
  await expect.poll(() => page.locator('.orbit-container').evaluate(element => getComputedStyle(element).perspective)).not.toBe('none');
  await expect.poll(() => items.first().getAttribute('style')).toContain('rotateY');
  const initial = await items.first().getAttribute('style');
  await expect.poll(() => items.first().getAttribute('style')).not.toBe(initial);
  await page.getByRole('button', { name: 'Pause project carousel', exact: true }).click();
  await page.waitForTimeout(150);
  const paused = await items.evaluateAll(elements => elements.map(element => element.style.transform));
  await page.waitForTimeout(350);
  expect(await items.evaluateAll(elements => elements.map(element => element.style.transform))).toEqual(paused);
  await expect(page.locator('.featured-work .content-note')).toContainText('Project visuals are editorial imagery');
  const metrics = await page.locator('.orbit-container').evaluate(element => {
    const stage = element.getBoundingClientRect();
    return [...element.querySelectorAll('.orbit-item')].map(item => {
      const rect = item.getBoundingClientRect();
      return { width: rect.width, height: rect.height, inside: rect.left >= stage.left - 1 && rect.right <= stage.right + 1 && rect.top >= stage.top - 1 && rect.bottom <= stage.bottom + 1 };
    });
  });
  for (const item of metrics) {
    expect(item.inside).toBe(true);
    // Side-facing photos narrow naturally in 3D; their height stays readable.
    expect(item.height).toBeGreaterThanOrEqual(44);
    expect(item.width).toBeGreaterThan(0);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect.poll(() => items.locator('img').evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 100)), { timeout: 20_000 }).toBe(true);
  await page.locator('.featured-work').screenshot({ path: path.join(captures, `${info.project.name}-dark.png`) });
  await page.locator('.theme-toggle').evaluate(element => (element as HTMLButtonElement).click());
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.waitForTimeout(700);
  await page.locator('.featured-work').screenshot({ path: path.join(captures, `${info.project.name}-light.png`) });
  await page.getByRole('button', { name: 'Resume project carousel', exact: true }).click();
  await expect.poll(() => items.first().getAttribute('style')).not.toBe(await items.first().getAttribute('style'));
});

test('clicking or tapping each orbit image opens the correct project', async ({ page }, info) => {
  test.setTimeout(75_000);
  for (let index = 0; index < destinations.length; index++) {
    await openOrbit(page);
    await page.getByRole('button', { name: 'Pause project carousel', exact: true }).click();
    const item = page.locator('.orbit-item:not([aria-hidden="true"])').nth(index);
    if (index > 0) {
      // Keyboard focus brings a side or rear image to the front instantly.
      await page.keyboard.press('Tab');
      await item.focus();
    }
    if (info.project.name === 'mobile') await item.tap({ timeout: 10_000 });
    else await item.click({ timeout: 10_000 });
    await expect(page).toHaveURL(new RegExp(`${destinations[index]}\\.html$`));
    await expect(page.locator('h1')).toBeVisible();
  }
});

test('keyboard focus holds the image still and Enter opens its project', async ({ page }) => {
  await openOrbit(page);
  const link = page.locator('.orbit-item').first();
  await link.focus();
  await page.waitForTimeout(150);
  const position = await link.getAttribute('style');
  await page.waitForTimeout(350);
  expect(await link.getAttribute('style')).toBe(position);
  await link.press('Enter');
  await expect(page).toHaveURL(/ganadevice\.html$/);
});

test('a horizontal touch swipe spins the orbit without opening a project', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'Touch input is tested on the mobile viewport.');
  await openOrbit(page);
  await page.getByRole('button', { name: 'Pause project carousel', exact: true }).click();
  const root = page.locator('.orbit-container');
  const image = page.locator('.orbit-item:not([aria-hidden="true"])').first();
  await image.focus();
  const box = (await image.boundingBox())!;
  const initial = await page.locator('.orbit-item').first().getAttribute('style');
  const client = await page.context().newCDPSession(page);
  const x = box.x + box.width * .55, y = box.y + box.height * .5;
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (const distance of [12, 35, 65, 90]) {
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - distance, y }] });
    await page.waitForTimeout(30);
    await expect(root).toHaveAttribute('data-dragging', '');
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(root).not.toHaveAttribute('data-dragging');
  await expect.poll(() => page.locator('.orbit-item').first().getAttribute('style')).not.toBe(initial);
  await expect(page).toHaveURL(/\/$/);
  await client.detach();
});

test('reduced motion leaves all projects visible and stationary', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openOrbit(page);
  const items = page.locator('.orbit-item');
  await expect.poll(() => items.first().getAttribute('style')).toContain('translate3d');
  const initial = await items.evaluateAll(elements => elements.map(element => element.style.transform));
  await page.waitForTimeout(400);
  expect(await items.evaluateAll(elements => elements.map(element => element.style.transform))).toEqual(initial);
  await expect(page.getByRole('button', { name: 'Project carousel paused for reduced motion' })).toBeDisabled();
  await page.locator('.featured-work').screenshot({ path: path.join(captures, `${info.project.name}-reduced.png`) });
});
