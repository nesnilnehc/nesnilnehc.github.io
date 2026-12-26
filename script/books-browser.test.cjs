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

for (const width of [1280, 390]) {
  test(`book filter keyboard order and focus survive resizing at ${width}px`, async t => {
    const page = await open(t, width);
    const controls = page.locator('[data-filter-group="book-author"]');
    const toggle = page.locator('.book-filter__toggle').first();
    const visible = await controls.evaluate(group => {
      const bottom = group.getBoundingClientRect().bottom;
      return [...group.children].filter(button => button.getBoundingClientRect().bottom <= bottom).length;
    });
    const choices = controls.locator('button');
    await choices.nth(visible - 1).focus();
    await page.keyboard.press('Tab');
    assert(await toggle.evaluate(button => button === document.activeElement), 'Tab must skip clipped options');
    await page.keyboard.press('Enter');
    assert(await choices.nth(visible).evaluate(button => button === document.activeElement), 'Focus first revealed option');
    await toggle.focus();
    const categoryToggle = page.locator('[data-filter-group="book-category"] + button');
    const previousState = await categoryToggle.isVisible();
    await page.setViewportSize({ width: width === 390 ? 1280 : 390, height: 760 });
    await categoryToggle.waitFor({ state: previousState ? 'hidden' : 'visible' });
    assert(await toggle.evaluate(button => button === document.activeElement), 'Resize must retain focus');
    await page.keyboard.press('Enter');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  });
}

test('book filter status shows active choices, empty results and resets', async t => {
  const page = await open(t, 390);
  const status = page.locator('#book-filter-status');
  const entries = page.locator('.book-entry:not([hidden])');
  const total = await entries.count();
  const toggle = page.locator('.book-filter__toggle').first();
  await toggle.click();
  await page.locator('[data-book-author-filter="吴兢"]').click();
  await toggle.click();
  assert.equal(await entries.count(), 1);
  assert(await status.isVisible());
  assert.match(await status.innerText(), /吴兢.*1 本/);
  await toggle.click();
  await page.locator('[data-book-author-filter="Robert B. Cialdini"]').click();
  await toggle.click();
  const category = page.locator('[data-filter-group="book-category"]');
  if (await category.evaluate(group => group.classList.contains('is-collapsed'))) {
    await page.locator('.book-filter__toggle').nth(1).click();
  }
  await page.locator('[data-book-category-filter="古籍"]').click();
  assert.equal(await entries.count(), 0);
  assert.match(await status.innerText(), /Robert B. Cialdini.*古籍.*没有符合条件的书籍/);
  await page.locator('[data-book-category-filter="all"]').click();
  assert.equal(await entries.count(), 2);
  assert.match(await status.innerText(), /2 本/);
  await page.locator('[data-book-author-filter="all"]').click();
  assert.equal(await entries.count(), total);
  assert(await status.isHidden());
});

test('each book search result links to its own card, including both editions of 影响力', async t => {
  const page = await open(t, 390, '/search/?type=book&q=' + encodeURIComponent('影响力'));
  const links = page.locator('.search-result-title a').filter({ hasText: /^影响力$/ });
  assert.equal(await links.count(), 2);
  const hrefs = await links.evaluateAll(items => items.map(link => link.href));
  assert.notEqual(hrefs[0], hrefs[1]);
  const books = await page.evaluate(() => window.siteSearchItems.filter(item => item.kind === 'book'));
  await links.first().click();
  await page.waitForURL(hrefs[0]);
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
