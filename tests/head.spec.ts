import { test, expect } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import path from 'node:path';

const captures = path.resolve('.impeccable/review/head');
mkdirSync(captures, { recursive: true });

async function chromePixels(page: Page, screenshot: Buffer) {
  return page.evaluate(async ({ screenshot, silhouette }) => {
    const decode = async (data: string) => { const image = new Image(); image.src = 'data:image/png;base64,' + data; await image.decode(); return image; };
    const [frame, shape] = await Promise.all([decode(screenshot), decode(silhouette)]);
    const canvas = document.createElement('canvas'); canvas.width = frame.width; canvas.height = frame.height;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    context.drawImage(frame, 0, 0); const pixels = context.getImageData(0, 0, frame.width, frame.height).data;
    context.clearRect(0, 0, frame.width, frame.height);
    const scale = Math.min(frame.width / shape.width, frame.height / shape.height);
    context.drawImage(shape, (frame.width - shape.width * scale) / 2, (frame.height - shape.height * scale) / 2, shape.width * scale, shape.height * scale);
    const alpha = context.getImageData(0, 0, frame.width, frame.height).data;
    let count = 0, sumY = 0;
    for (let p = 0; p < frame.width * frame.height; p++) {
      if (alpha[p * 4 + 3] < 245) continue;
      const color = [pixels[p * 4], pixels[p * 4 + 1], pixels[p * 4 + 2]];
      if (Math.max(...color) - Math.min(...color) > 35) { count++; sumY += Math.floor(p / frame.width); }
    }
    return { count, centerY: count ? sumY / count : 0 };
  }, { screenshot: screenshot.toString('base64'), silhouette: readFileSync('assets/head/chrome-head.png').toString('base64') });
}

test('the full human head renders transparently, animates, responds to input and pauses', async ({ page }, info) => {
  test.setTimeout(45_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('body')).not.toHaveClass(/is-loading/);
  await expect(page.locator('.dither-veil')).toHaveAttribute('data-state', 'ready', { timeout: 20_000 });
  await expect(page.locator('.hero-photo, .hero-orb, .hero-sparkle')).toHaveCount(0);
  const figure = page.locator('.hero-head-visual');
  await figure.scrollIntoViewIfNeeded();
  const canvas = page.locator('.home-head canvas');
  await expect(canvas).toBeVisible();
  expect(await canvas.evaluate(element => {
    const canvas = element as HTMLCanvasElement, gl = canvas.getContext('webgl2')!;
    const program = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram;
    return { alpha: gl.getContextAttributes()!.alpha, linked: gl.getProgramParameter(program, gl.LINK_STATUS), width: canvas.width };
  })).toMatchObject({ alpha: true, linked: true });
  const frame = () => canvas.boundingBox().then(clip => page.screenshot({ clip: clip! }));
  const first = await frame();
  await page.waitForTimeout(350);
  expect((await chromePixels(page, await frame())).count).toBeLessThan(100);
  const box = (await canvas.boundingBox())!;
  if (info.project.name === 'mobile') await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  else await page.mouse.move(box.x + box.width * .55, box.y + box.height * .35);
  await page.waitForTimeout(250);
  expect((await chromePixels(page, await frame())).count).toBeGreaterThan(1000);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  if (info.project.name === 'mobile') await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  await page.getByRole('button', { name: 'Pause background animation', exact: true }).click();
  if (info.project.name === 'mobile') await page.getByRole('button', { name: 'Close navigation', exact: true }).click();
  await expect(page.locator('.home-head')).toHaveAttribute('data-head-paused', 'true');
  await page.waitForTimeout(1500);
  const paused = await canvas.screenshot();
  await page.waitForTimeout(300);
  expect((await canvas.screenshot()).equals(paused)).toBe(true);
  const metrics = await figure.evaluate(element => {
    const figure = element.getBoundingClientRect(), head = element.querySelector('.home-head-character')!.getBoundingClientRect();
    return { inside: head.left >= figure.left && head.right <= figure.right && head.top >= figure.top && head.bottom <= figure.bottom, background: getComputedStyle(element).backgroundColor };
  });
  expect(metrics).toEqual({ inside: true, background: 'rgba(0, 0, 0, 0)' });
  await figure.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.screenshot({ path: path.join(captures, `${info.project.name}-dark-head.png`) });
  if (info.project.name === 'mobile') await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  await page.locator('.theme-toggle').click();
  if (info.project.name === 'mobile') await page.getByRole('button', { name: 'Close navigation', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('.dither-veil')).toHaveAttribute('data-state', 'ready');
  await figure.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(captures, `${info.project.name}-light-head.png`) });
  expect(errors).toEqual([]);
});

test('reduced motion keeps the complete head visible and still', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/');
  await expect(page.locator('.dither-veil')).toHaveAttribute('data-state', 'ready');
  await page.locator('.hero-head-visual').scrollIntoViewIfNeeded();
  const canvas = page.locator('.home-head canvas');
  await page.waitForTimeout(100); const first = await canvas.screenshot();
  await page.waitForTimeout(250);
  expect((await canvas.screenshot()).equals(first)).toBe(true);
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width * .55, box.y + box.height * .35);
  await page.waitForTimeout(60);
  expect((await chromePixels(page, await canvas.screenshot())).count).toBeGreaterThan(100);
  await page.mouse.move(0, 0); await page.waitForTimeout(60);
  expect((await chromePixels(page, await canvas.screenshot())).count).toBeLessThan(20);
  await page.screenshot({ path: path.join(captures, `${info.project.name}-reduced-motion.png`) });
});

test('pointer reveal follows the head, clears after leaving, and works with the background paused', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'The desktop sweep is paired with the mobile touch check above.');
  await page.addInitScript(() => localStorage.setItem('hka-background-paused', 'true'));
  await page.goto('/'); await expect(page.locator('body')).not.toHaveClass(/is-loading/);
  await expect(page.locator('.dither-veil')).toHaveAttribute('data-state', 'ready');
  const canvas = page.locator('.home-head canvas'), box = (await canvas.boundingBox())!;
  const baseline = await canvas.screenshot();
  const baseColors = (await chromePixels(page, baseline)).count;
  expect(baseColors).toBeLessThan(100);
  await page.mouse.move(box.x + box.width * .5, box.y + box.height * .8); await page.waitForTimeout(300);
  const neck = await chromePixels(page, await canvas.screenshot()); expect(neck.count).toBeGreaterThan(baseColors + 1000);
  await page.mouse.move(box.x + box.width * .56, box.y + box.height * .32); await page.waitForTimeout(1200);
  const eye = await chromePixels(page, await canvas.screenshot()); expect(eye.count).toBeGreaterThan(1000);
  expect(eye.centerY).toBeLessThan(neck.centerY - 30);
  await page.mouse.move(0, 0); await page.waitForTimeout(1500);
  expect((await chromePixels(page, await canvas.screenshot())).count).toBeLessThanOrEqual(baseColors + 2);
  const settledBox = (await canvas.boundingBox())!;
  expect(Math.abs(settledBox.x - box.x) + Math.abs(settledBox.y - box.y)).toBeLessThan(0.1);
});

test('unsupported WebGL for the head retains the local image and usable homepage', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, attributes: any) {
      if (type === 'webgl2' && attributes?.alpha === true) return null;
      return original.call(this, type as any, attributes);
    } as typeof original;
  });
  await page.goto('/');
  await expect(page.locator('.dither-veil')).toHaveAttribute('data-state', 'fallback');
  const image = page.locator('.home-head-character .home-head-fallback');
  await expect(image).toBeVisible();
  expect(await image.evaluate(element => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(300);
  await expect(page.locator('h1')).toContainText('Harrison');
  await expect(page.locator('.site-background-grid canvas')).toBeVisible();
});

test('the head remains exclusive to the homepage', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', request => { if (/chrome-head|HomeHead-|DitherVeil/.test(request.url())) requests.push(request.url()); });
  for (const route of ['services', 'about', 'projects', 'lab']) {
    await page.goto(`/${route}.html`); await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.home-head')).toHaveCount(0);
  }
  expect(requests).toEqual([]);
});
