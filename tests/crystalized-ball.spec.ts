import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const captures = path.resolve('.impeccable/review/crystalized-ball');
mkdirSync(captures, { recursive: true });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('hka-background-paused', 'true'));
});

test('Crystalized Ball replaces the field study and renders in both themes', async ({ page }, info) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/experiments.html');
  await expect(page.getByRole('heading', { name: 'Crystalized Ball.', exact: true })).toBeVisible();
  await expect(page.locator('#field, .field-label, .field-coords, .field-cross, #play-pulse')).toHaveCount(0);
  await expect(page.locator('.page-lead')).toContainText('glowing dust');
  const stage = page.getByRole('region', { name: 'Interactive Crystalized Ball' });
  await stage.scrollIntoViewIfNeeded();
  await expect(stage.locator('.crystalized-ball')).toHaveAttribute('data-render-state', 'ready');
  await expect(stage.locator('canvas')).toBeVisible();
  const renderer = await stage.locator('canvas').evaluate(element => {
    const canvas = element as HTMLCanvasElement;
    const gl = canvas.getContext('webgl2')!;
    const program = gl.getParameter(gl.CURRENT_PROGRAM);
    return { width: canvas.width, height: canvas.height, linked: Boolean(program && gl.getProgramParameter(program, gl.LINK_STATUS)) };
  });
  expect(renderer.width).toBeGreaterThan(200);
  expect(renderer.height).toBeGreaterThan(200);
  expect(renderer.linked).toBe(true);
  // Freeze the live WebGL effect for reliable captures on the software renderer.
  await page.getByRole('button', { name: 'Pause Crystalized Ball animation' }).click();
  await page.mouse.move(0, 0);
  for (const theme of ['dark', 'light']) {
    await page.evaluate(mode => document.documentElement.dataset.theme = mode, theme);
    await expect(stage.locator('.playground-crystal')).toHaveAttribute('data-theme', theme);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator('.play-hero').screenshot({ path: path.join(captures, `${info.project.name}-${theme}.png`) });
  }
  expect(errors).toEqual([]);
});

test('cursor and touch input work with mouse and keyboard pause controls', async ({ page }, info) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/experiments.html');
  const stage = page.getByRole('region', { name: 'Interactive Crystalized Ball' });
  await stage.scrollIntoViewIfNeeded();
  await expect(stage.locator('.crystalized-ball')).toHaveAttribute('data-render-state', 'ready');
  const pause = page.getByRole('button', { name: 'Pause Crystalized Ball animation' });
  await pause.focus();
  await pause.press('Space');
  await expect(stage.locator('.playground-crystal')).toHaveAttribute('data-motion', 'paused');
  await page.getByRole('button', { name: 'Resume Crystalized Ball animation' }).press('Enter');
  const box = (await stage.boundingBox())!;
  if (info.project.name === 'mobile') await stage.tap();
  else {
    await page.mouse.move(box.x + box.width * .4, box.y + box.height * .5);
    await page.mouse.move(box.x + box.width * .6, box.y + box.height * .4, { steps: 3 });
    await stage.click();
  }
  await pause.focus();
  await pause.press('Space');
  await expect(stage.locator('.playground-crystal')).toHaveAttribute('data-motion', 'paused');
  await page.getByRole('button', { name: 'Resume Crystalized Ball animation' }).press('Enter');
  await expect(stage.locator('.playground-crystal')).toHaveAttribute('data-motion', 'playing');
  expect(errors).toEqual([]);
});

test('the sphere remains visible with reduced motion and on narrow screens', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/experiments.html');
  await expect(page.locator('.playground-crystal')).toHaveAttribute('data-motion', 'reduced');
  await expect(page.getByRole('button', { name: 'Crystalized Ball motion reduced' })).toBeDisabled();
  await expect(page.locator('.crystalized-ball canvas')).toBeVisible();
  const heading = (await page.locator('h1').boundingBox())!;
  expect(heading.x).toBeGreaterThanOrEqual(0);
  expect(heading.x + heading.width).toBeLessThanOrEqual(321);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
