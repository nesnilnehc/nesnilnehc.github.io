const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const url = process.env.TEST_URL || 'http://127.0.0.1:4173';
let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });

for (const width of [1280, 360, 390, 430]) {
  test(`footnote returns preserve the acceptance example at ${width}px`, async t => {
    const page = await browser.newPage({
      viewport: { width, height: 820 },
      isMobile: width < 600,
      hasTouch: width < 600,
      reducedMotion: 'reduce',
    });
    t.after(() => page.close());
    page.setDefaultTimeout(4000);
    await page.goto(url + '/tech/ai-assisted-spec-driven-development/');

    const references = page.locator('a[role="doc-noteref"]');
    const ieee = page.locator('[id="fnref:ieee-se"] a');
    assert.equal(await ieee.getAttribute('href'), '#fn:ieee-se');
    for (const reference of await references.all()) {
      const target = await reference.getAttribute('href');
      const note = page.locator(`[id="${target.slice(1)}"]`);
      const back = note.locator('a[role="doc-backlink"]');
      const returnTarget = await reference.evaluate(link => '#' + link.parentElement.id);
      assert.equal(await back.getAttribute('href'), returnTarget);

      await reference.click();
      assert.equal(new URL(page.url()).hash, target);
      assert(await back.evaluate(link => {
        const box = link.getBoundingClientRect();
        return box.top >= 0 && box.bottom <= innerHeight;
      }), `${target}: return link must be visible`);
      await back.click();
      assert.equal(new URL(page.url()).hash, returnTarget);
      assert(await reference.evaluate(link => {
        const box = link.getBoundingClientRect();
        return box.top >= -1 && box.bottom <= innerHeight;
      }), `${returnTarget}: reference must be visible`);

      if (target === '#fn:ieee-se') {
        const paragraph = page.locator('p').filter({ has: ieee });
        assert.match(await paragraph.innerText(), /用开始读取数据的时间减去请求受理时间.*比团队约定的上限多了 1 秒。/);
        const box = await paragraph.boundingBox();
        assert(box.y >= 0 && box.y + box.height <= 820,
          `Both sentences must be visible after returning, paragraph top: ${box.y}px`);
      }
    }
  });
}
