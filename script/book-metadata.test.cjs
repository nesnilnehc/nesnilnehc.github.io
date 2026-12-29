const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function bookCards(html) {
  const cards = [...html.matchAll(/<article class="book-entry"[\s\S]*?<\/article>/g)].map(match => match[0]);
  const card = title => {
    const entry = cards.find(item => item.includes('<h2>' + title));
    assert.ok(entry, title);
    return entry;
  };
  const fields = entry => Object.fromEntries([...entry.matchAll(/<dt>([^<]+)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g)]
    .map(([, label, value]) => [label, value.replace(/<[^>]+>|\s+/g, '')]));

  assert.ok(cards.length);
  assert.ok(cards.every(entry => !entry.includes('<dt>出版</dt>') && !entry.includes('datetime=""')));
  return { card, fields };
}

test('book cards separate first publication from the selected edition', () => {
  const { card, fields } = bookCards(fs.readFileSync('_site/books/index.html', 'utf8'));
  for (const [title, first, edition, publisher] of [
    ['如何阅读一本书', '1940', '2004-01', '商务印书馆'],
    ['创新者的窘境', '1997', '2014-01', '中信出版社'],
    ['深度工作', '2016', '2017', '江西人民出版社'],
    ['软件工程：实践者的研究方法（原书第 9 版）', '1982', '2021-07', '机械工业出版社'],
  ]) {
    const entry = card(title);
    const meta = fields(entry);
    assert.equal(meta.原作首版, first, title);
    assert.equal(meta.版本出版, edition + '/' + publisher, title);
    assert.equal(entry.match(/data-book-date="([^"]+)"/)[1].slice(0, 4), first);
    assert.ok(entry.includes('datetime="' + edition + '"'));
  }
});

test('the books template handles undated editions, ancient works and unconfirmed versions', t => {
  const root = path.resolve(__dirname, '..');
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'book-render-'));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  fs.mkdirSync(path.join(fixture, '_data'));
  fs.cpSync(path.join(root, '_includes'), path.join(fixture, '_includes'), { recursive: true });
  for (const page of ['books.md', 'search.md']) {
    const source = fs.readFileSync(path.join(root, '_pages', page), 'utf8');
    fs.writeFileSync(path.join(fixture, page), source.replace(/^layout: .*$/m, 'layout: null'));
  }

  const common = { authors: ['示例作者'], category: '示例', tags: [] };
  const edition = { ...common, publisher: '示例出版社' };
  const books = [
    { ...edition, original_title: '无出版日期', original_publish_date: '1986', isbn: '9787508642802' },
    { ...edition, original_title: '古籍', composition_period: '西汉', edition_publish_date: '2015-04', isbn: '9787101107517' },
    { ...edition, original_title: '再版古籍', edition_publish_date: '2015-07', isbn: '9787542651273' },
    { ...common, original_title: '待考作品', work_only: true, original_publish_date: '2020' },
    { ...common, original_title: '待考古籍', work_only: true },
    { ...edition, original_title: '同名书', isbn: '9787547012123', chinese_publish_date: '2010-01-01' },
    { ...edition, original_title: '同名书', isbn: '9787500432180', chinese_publish_date: '2001-12' },
  ];
  fs.writeFileSync(path.join(fixture, '_data/books.json'), JSON.stringify(books));
  const destination = path.join(fixture, '_site');
  const build = spawnSync('bundle', [
    'exec', 'jekyll', 'build', '--source', fixture, '--destination', destination, '--quiet',
  ], {
    cwd: root, encoding: 'utf8',
  });
  assert.equal(build.status, 0, build.stderr);
  const read = page => fs.readFileSync(path.join(destination, page, 'index.html'), 'utf8');
  const html = read('books');
  const { card, fields } = bookCards(html);
  const novel = fields(card('无出版日期'));
  assert.equal(novel.原作首版, '1986');
  assert.equal(novel.出版社, '示例出版社');
  assert.equal(novel.版本出版, undefined);

  const ancient = fields(card('古籍'));
  assert.equal(ancient.成书, '西汉');
  assert.equal(ancient.版本出版, '2015-04/示例出版社');
  assert.equal(ancient.原作首版, undefined);
  assert.equal(fields(card('再版古籍')).原作首版, undefined);

  const work = fields(card('待考作品'));
  assert.equal(work.原作首版, '2020');
  assert.equal(work.版本, '待考');
  assert.equal(work.版本出版, undefined);
  assert.equal(work.出版社, undefined);
  assert.equal(fields(card('待考古籍')).原作首版, undefined);

  const search = read('search');
  for (const { isbn } of books.filter(book => book.original_title === '同名书')) {
    assert.ok(html.includes('id="book-' + isbn + '"'));
    assert.ok(search.includes('url: "/books/#book-' + isbn + '"'));
  }
});

test('book validation distinguishes works, editions and historical periods', t => {
  const root = path.resolve(__dirname, '..');
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'book-content-'));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  const data = path.join(fixture, '_data');
  fs.mkdirSync(data);
  for (const file of fs.readdirSync(path.join(root, '_data'))) {
    if (file !== 'books.yml') fs.symlinkSync(path.join(root, '_data', file), path.join(data, file));
  }
  fs.symlinkSync(path.join(root, 'assets'), path.join(fixture, 'assets'));

  const common = {
    authors: ['桓宽'], count: 1, category: '古籍',
    tags: ['历史'], source_url: 'https://example.org/book', note: '',
  };
  const work = { ...common, original_title: '示例作品', work_only: true };
  const edition = {
    ...common, original_title: '示例版本', isbn: '9787101107517', publisher: '示例出版社',
    edition_publish_date: '2015-04', composition_period: '西汉',
  };
  const validate = books => {
    fs.writeFileSync(path.join(data, 'books.yml'), JSON.stringify(books));
    return spawnSync('ruby', [path.join(root, 'script/validate_content.rb')], { cwd: fixture, encoding: 'utf8' });
  };

  const valid = validate([work, { ...work, original_title: '闰日出版', original_publish_date: '2000-02-29' }, edition]);
  assert.equal(valid.status, 0, valid.stderr);
  const invalid = validate([
    { ...work, original_title: '年份缺失', original_publish_date: '0000' },
    { ...edition, edition_publish_date: '0000-05' },
    { ...work, original_title: '日期无效', original_publish_date: '2023-02-29' },
    { ...work, original_title: '版本混用', isbn: edition.isbn },
    { ...edition, original_title: '年代混用', original_publish_date: '2015' },
  ]);
  assert.equal(invalid.status, 1, invalid.stderr);
  assert.match(invalid.stderr, /年份缺失 invalid original_publish_date/);
  assert.match(invalid.stderr, /示例版本 invalid edition_publish_date/);
  assert.match(invalid.stderr, /日期无效 invalid original_publish_date/);
  assert.match(invalid.stderr, /版本混用 unexpected isbn for work_only/);
  assert.match(invalid.stderr, /年代混用 invalid composition_period/);
});
