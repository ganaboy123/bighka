import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const names = ['React', 'Git', 'Tailwind CSS', 'Node.js', 'HTML', 'CSS', 'JavaScript', 'TypeScript', 'Vite'];
const captures = path.resolve('.impeccable/review/tech-stack');
mkdirSync(captures, { recursive: true });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('hka-background-paused', 'true'));
});

async function openStack(page: import('@playwright/test').Page) {
  await page.goto('/');
  await expect(page.locator('body')).not.toHaveClass(/is-loading/);
  await expect(page.locator('.site-preloader')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Tech stack & skills.' })).toBeVisible();
  await page.locator('.home-tech-stack').scrollIntoViewIfNeeded();
}

test('blue logos disappear completely while crossing the heading in both themes', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await openStack(page);
  const loop = page.getByRole('region', { name: 'Technology stack' });
  await expect(loop).toBeVisible();
  const labels = loop.locator('.logoloop__list:not([aria-hidden="true"]) .logoloop__label');
  await expect(labels).toHaveText(names);
  await expect(loop.locator('.logoloop__list[aria-hidden="true"]').first()).toBeAttached();
  await expect.poll(() => loop.evaluate(element => getComputedStyle(element).perspective)).toBe('none');
  await expect.poll(() => loop.locator('.logoloop__track').getAttribute('style')).toContain('translate3d');
  const layers = await loop.evaluate(element => {
    const section = element.closest('.home-tech-stack')!;
    const heading = section.querySelector('h2')!;
    const host = section.querySelector('[data-home-tech-stack]')!;
    const copy = section.querySelector('.home-tech-stack-copy')!;
    const bounds = element.getBoundingClientRect();
    const text = heading.getBoundingClientRect();
    const transform = new DOMMatrix(getComputedStyle(element.querySelector('.logoloop__track')!).transform);
    return {
      left: bounds.left, right: bounds.right, screen: innerWidth,
      crossesHeading: bounds.top < text.bottom && bounds.bottom > text.top,
      headingMasked: Number(getComputedStyle(host).zIndex) > Number(getComputedStyle(copy).zIndex) &&
        getComputedStyle(section.querySelector('.home-stack-loop')!).maskImage !== 'none',
      flat: transform.m11 === 1 && transform.m22 === 1 && transform.m33 === 1 &&
        transform.m12 === 0 && transform.m21 === 0 && transform.m13 === 0 && transform.m23 === 0
    };
  });
  expect(layers.left).toBeCloseTo(0, 0);
  expect(layers.right).toBeCloseTo(layers.screen, 0);
  expect(layers.crossesHeading).toBe(true);
  expect(layers.headingMasked).toBe(true);
  expect(layers.flat).toBe(true);
  const colors = await loop.locator('.logoloop__list:not([aria-hidden="true"]) .logoloop__node svg')
    .evaluateAll(icons => icons.map(icon => getComputedStyle(icon).color));
  expect(colors).toEqual(Array(names.length).fill('rgb(88, 220, 255)'));
  const maskCoverage = await page.locator('.home-stack-loop').evaluate(async lane => {
    const url = (lane as HTMLElement).style.maskImage.match(/url\(["']?(.*?)["']?\)$/)![1];
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width; canvas.height = image.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const bounds = lane.getBoundingClientRect();
    const heading = lane.closest('.home-tech-stack')!.querySelector('h2')!.getBoundingClientRect();
    const scale = image.width / bounds.width;
    const pixels = context.getImageData(Math.round((heading.left - bounds.left) * scale),
      Math.round((heading.top - bounds.top) * scale), Math.floor(heading.width * scale),
      Math.floor(heading.height * scale)).data;
    let revealed = 0;
    for (let index = 3; index < pixels.length; index += 4) if (pixels[index] > 128) revealed++;
    return revealed / (pixels.length / 4);
  });
  // No part of a logo may show inside or behind any of the heading's letters.
  expect(maskCoverage).toBe(0);
  await expect(page.getByRole('link', { name: 'Explore toolkit', exact: true })).toHaveAttribute('href', 'technologies.html');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const visible = await loop.evaluate(element => {
    const area = element.getBoundingClientRect();
    return [...element.querySelectorAll('.logoloop__node')].filter(node => {
      const rect = node.getBoundingClientRect();
      return rect.right > area.left + 15 && rect.left < area.right - 15 && rect.height > 20;
    }).length;
  });
  expect(visible).toBeGreaterThanOrEqual(2);
  await page.getByRole('button', { name: 'Pause tech stack animation' }).click();
  await page.mouse.move(0, 0);
  await page.waitForTimeout(200);
  await page.locator('.home-tech-stack').screenshot({ path: path.join(captures, `${info.project.name}-dark.png`) });
  await page.locator('.theme-toggle').evaluate(element => (element as HTMLButtonElement).click());
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.waitForTimeout(700);
  await page.locator('.home-tech-stack').screenshot({ path: path.join(captures, `${info.project.name}-light.png`) });
  expect(errors).toEqual([]);
});

test('the technology loop moves, pauses immediately, and resumes', async ({ page }) => {
  await openStack(page);
  const track = page.locator('.home-tech-stack .logoloop__track');
  await expect.poll(() => track.getAttribute('style')).toContain('translate3d');
  await expect(track).not.toHaveAttribute('style', /rotate[XY]/);
  const initial = await track.getAttribute('style');
  await expect.poll(() => track.getAttribute('style')).not.toBe(initial);
  await page.getByRole('button', { name: 'Pause tech stack animation' }).click();
  await page.waitForTimeout(120);
  const paused = await track.getAttribute('style');
  await page.waitForTimeout(350);
  expect(await track.getAttribute('style')).toBe(paused);
  await page.getByRole('button', { name: 'Resume tech stack animation' }).click();
  await expect.poll(() => track.getAttribute('style')).not.toBe(paused);
});

test('touch swiping can explore the technology loop while it is paused', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'Touch input is checked on the mobile viewport.');
  await openStack(page);
  await page.getByRole('button', { name: 'Pause tech stack animation' }).click();
  const box = (await page.locator('.logoloop').boundingBox())!;
  const track = page.locator('.logoloop__track');
  const initial = await track.getAttribute('style');
  const client = await page.context().newCDPSession(page);
  const x = box.x + box.width * .6, y = box.y + box.height * .5;
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (const distance of [12, 36, 68, 100]) {
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - distance, y }] });
    await page.waitForTimeout(30);
    await expect(page.locator('.logoloop')).toHaveAttribute('data-dragging', '');
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('.logoloop')).not.toHaveAttribute('data-dragging');
  await expect.poll(() => track.getAttribute('style')).not.toBe(initial);
  await expect(page).toHaveURL(/\/$/);
  await client.detach();
});

test('reduced motion shows all nine skills once in a readable still layout', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openStack(page);
  await expect(page.locator('.home-stack-still li span')).toHaveText(names);
  await expect(page.locator('.home-stack-still svg')).toHaveCount(names.length);
  await expect(page.locator('.home-tech-stack .logoloop')).toHaveCount(0);
  const layout = await page.locator('.home-stack-still').boundingBox();
  expect(layout!.width).toBeLessThanOrEqual(info.project.name === 'mobile' ? 390 : 1440);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('.home-tech-stack').screenshot({ path: path.join(captures, `${info.project.name}-reduced.png`) });
});
