const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const url = process.env.TEST_URL || 'http://127.0.0.1:4173';
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });

async function open(t, width, path = '/books/') {
  const page = await browser.newPage({ viewport: { width, height: 760 }, reducedMotion: 'reduce' });
  t.after(() => page.close());
  page.setDefaultTimeout(4000);
  await page.goto(url + path);
  return page;
}

test('book filters preserve keyboard order and focus when changing widths', async t => {
  const page = await open(t, 1280);
  const controls = page.locator('[data-filter-group="book-author"]');
  const toggle = page.locator('[data-filter-group="book-author"] + .book-filter__toggle');
  const choices = controls.locator('button');
  const active = controls.locator('.is-active');

  assert.equal(await controls.locator('[inert]').count(), 0);
  assert.equal(await toggle.count(), 0);
  await page.setViewportSize({ width: 390, height: 760 });
  await toggle.waitFor({ state: 'visible' });
  const visible = await controls.evaluate(group => {
    const bottom = group.getBoundingClientRect().bottom;
    return [...group.children].filter(button => button.getBoundingClientRect().bottom <= bottom).length;
  });
  assert(visible > 0 && visible < await choices.count());
  await choices.nth(visible - 1).focus();
  await page.keyboard.press('Tab');
  assert(await toggle.evaluate(button => button === document.activeElement), 'Tab must skip clipped options');
  await page.keyboard.press('Enter');
  assert(await choices.nth(visible).evaluate(button => button === document.activeElement), 'Focus first revealed option');
  await toggle.focus();
  await page.keyboard.press('Enter');
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

  await page.setViewportSize({ width: 1280, height: 760 });
  await toggle.waitFor({ state: 'hidden' });
  assert(await active.evaluate(button => button === document.activeElement), 'Focus returns to the active author');
  assert.equal(await controls.locator('[inert]').count(), 0);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test('book filters show active choices, empty results and resets', async t => {
  const page = await open(t, 390);
  const status = page.locator('#book-filter-status');
  const entries = page.locator('.book-entry:not([hidden])');
  const total = await entries.count();
  const toggle = page.locator('[data-filter-group="book-author"] + .book-filter__toggle');
  await toggle.click();
  await page.locator('[data-book-author-filter="Mike Cohn"]').click();
  await toggle.click();
  assert.equal(await entries.count(), 1);
  assert(await status.isVisible());
  assert.match(await status.innerText(), /Mike Cohn.*1 本/);
  await page.locator('[data-book-category-filter="生活"]').click();
  assert.equal(await entries.count(), 0);
  assert.match(await status.innerText(), /Mike Cohn.*生活.*没有符合条件的书籍/);
  await page.locator('[data-book-category-filter="软件工程"]').click();
  assert.equal(await entries.count(), 1);
  await page.locator('[data-book-author-filter="all"]').click();
  assert.equal(await entries.count(), 2);
  assert.match(await status.innerText(), /2 本/);
  await page.locator('[data-book-category-filter="all"]').click();
  assert.equal(await entries.count(), total);
  assert(await status.isHidden());
});

test('each book search result links to its own card and edition', async t => {
  const page = await open(t, 390, '/search/?type=book&q=' + encodeURIComponent('创新者的窘境'));
  const links = page.locator('.search-result-title a').filter({ hasText: /^创新者的窘境$/ });
  assert.equal(await links.count(), 1);
  const href = await links.first().evaluate(link => link.href);
  assert.equal(new URL(href).hash, '#book-9787508642802');
  const books = await page.evaluate(() => window.siteSearchItems.filter(item => item.kind === 'book'));
  await links.first().click();
  await page.waitForURL(href);
  await page.waitForFunction(() => {
    const target = document.querySelector(':target');
    return target && target.getBoundingClientRect().top >= 0 && target.getBoundingClientRect().top < innerHeight;
  });
  const cards = await page.locator('.book-entry').evaluateAll(items => items.map(card => ({
    id: card.id, title: card.querySelector('h2').textContent, text: card.textContent,
  })));
  assert.equal(new Set(cards.map(card => card.id)).size, books.length);
  for (const book of books) {
    const id = decodeURIComponent(new URL(book.url, url).hash.slice(1));
    const card = cards.find(item => item.id === id);
    assert(card && card.title.startsWith(book.title), book.title);
    const isbn = book.content.match(/\b\d{13}\b/);
    if (isbn) assert(card.text.includes(isbn[0]), book.title);
  }
});
