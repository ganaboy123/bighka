import { test, expect, type Page } from '@playwright/test';

async function ballFrame(page: Page) {
  return page.locator('.ballpit-container canvas').evaluate(async element => {
    // Request a fresh frame, including when physics is paused.
    document.dispatchEvent(new Event('visibilitychange'));
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    const canvas = element as HTMLCanvasElement;
    const gl = canvas.getContext('webgl2')!;
    const pixels = new Uint8Array(canvas.width * canvas.height * 4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    let visible = 0;
    let blue = 0;
    let white = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 32) continue;
      visible++;
      const [r, g, b] = pixels.subarray(i, i + 3);
      if (b > r + 20 && b > g + 10) blue++;
      if (Math.max(r, g, b) - Math.min(r, g, b) < 18 && Math.min(r, g, b) > 45) white++;
    }
    const digest = await crypto.subtle.digest('SHA-256', pixels);
    return { hash: [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join(''), visible, blue, white };
  });
}

async function openMotionControls(page: Page, mobile: boolean) {
  if (mobile) await page.getByRole('button', { name: 'Open menu', exact: true }).click();
}

async function closeMotionControls(page: Page, mobile: boolean) {
  if (mobile) await page.getByRole('button', { name: 'Close navigation', exact: true }).click();
}

for (const theme of ['dark', 'light']) {
  test(`Services balls are blue and white, move, pause and honor reduced motion in ${theme}`, async ({ page }, testInfo) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(mode => {
      localStorage.setItem('harrison-theme-cinematic', mode);
      localStorage.setItem('hka-background-paused', 'false');
    }, theme);
    await page.goto('/services.html', { waitUntil: 'domcontentloaded' });
    const balls = page.locator('.ballpit-container');
    await expect(balls).toHaveAttribute('data-renderer', 'webgl', { timeout: 30_000 });
    await expect(balls).toHaveAttribute('data-paused', 'false');
    const bodyCopy = await page.locator('.page-lead, .service-description p, .service-end p, .service-end a').evaluateAll(elements => {
      const luminance = (rgb: number[]) => rgb.map(value => {
        const c = value / 255;
        return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
      }).reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0);
      const paper = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim().slice(1);
      const paperRGB = [0, 2, 4].map(offset => parseInt(paper.slice(offset, offset + 2), 16));
      // Check the reading surfaces against either white or blue passing behind them.
      const surfaces = [[255, 255, 255], [29, 124, 255]].map(ball => luminance(paperRGB.map((c, i) => c * .91 + ball[i] * .09)));
      return elements.filter(element => (element as HTMLElement).offsetHeight > 0).map(element => {
        const style = getComputedStyle(element);
        const foreground = luminance(style.color.match(/[\d.]+/g)!.slice(0, 3).map(Number));
        return { size: parseFloat(style.fontSize), contrast: Math.min(...surfaces.map(background => (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05))) };
      });
    });
    for (const copy of bodyCopy) {
      expect(copy.size).toBeGreaterThanOrEqual(14);
      expect(copy.contrast).toBeGreaterThanOrEqual(4.5);
    }
    const first = await ballFrame(page);
    expect(first.visible).toBeGreaterThan(1_000);
    expect(first.blue).toBeGreaterThan(500);
    expect(first.white).toBeGreaterThan(500);
    await page.waitForTimeout(800);
    expect((await ballFrame(page)).hash).not.toBe(first.hash);

    const mobile = testInfo.project.name === 'mobile';
    await openMotionControls(page, mobile);
    await page.getByRole('button', { name: 'Pause background animation', exact: true }).click();
    await closeMotionControls(page, mobile);
    await expect(balls).toHaveAttribute('data-paused', 'true');
    const frozen = await ballFrame(page);
    expect(frozen.visible).toBeGreaterThan(1_000);
    await page.waitForTimeout(500);
    expect((await ballFrame(page)).hash).toBe(frozen.hash);

    // A theme switch changes the reading surfaces without recoloring the balls.
    await openMotionControls(page, mobile);
    await page.locator('.theme-toggle').click();
    await closeMotionControls(page, mobile);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme === 'dark' ? 'light' : 'dark');
    expect((await ballFrame(page)).hash).toBe(frozen.hash);

    await openMotionControls(page, mobile);
    await page.getByRole('button', { name: 'Resume background animation', exact: true }).click();
    await closeMotionControls(page, mobile);
    await expect(balls).toHaveAttribute('data-paused', 'false');
    await page.waitForTimeout(500);
    expect((await ballFrame(page)).hash).not.toBe(frozen.hash);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(balls).toHaveAttribute('data-paused', 'true');
    const reduced = await ballFrame(page);
    expect(reduced.visible).toBeGreaterThan(1_000);
    await page.waitForTimeout(500);
    expect((await ballFrame(page)).hash).toBe(reduced.hash);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(balls).toHaveAttribute('data-paused', 'false');
    expect(errors).toEqual([]);
  });
}

test('Services content remains interactive and the Contact ring is preserved', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('hka-background-paused', 'true'));
  await page.goto('/services.html');
  const web = page.locator('.service-item').filter({ hasText: 'Web applications' });
  await web.locator('button').click();
  await expect(web.locator('button')).toHaveAttribute('aria-expanded', 'true');
  await expect(web.locator('.service-description')).toBeVisible();
  const selected = await page.locator('.page-lead').evaluate(element => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const selection = window.getSelection()!;
    selection.removeAllRanges();
    selection.addRange(range);
    return selection.toString();
  });
  expect(selected).toContain('working digital products');
  await page.evaluate(() => window.getSelection()?.removeAllRanges());
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: /Tell me about it/ }).click();
  await expect(page).toHaveURL(/contact\.html$/);
  await expect(page.locator('body')).toHaveAttribute('data-background-effect', 'orb');
  await expect(page.locator('.ballpit-container')).toHaveCount(0);
});

test('Services retains visible balls when WebGL is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('harrison-theme-cinematic', 'light');
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind: string, ...args: unknown[]) {
      if (kind === 'webgl2') return null;
      return original.apply(this, [kind, ...args] as never);
    } as typeof original;
  });
  await page.goto('/services.html');
  await expect(page.locator('.ballpit-fallback')).toBeVisible();
  await expect(page.locator('.ballpit-fallback > span')).toHaveCount(12);
  await expect(page.locator('h1')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
