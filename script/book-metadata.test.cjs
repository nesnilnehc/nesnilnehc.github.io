const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

test('book cards separate first publication from the selected edition', () => {
  const html = fs.readFileSync('_site/books/index.html', 'utf8');
  const cards = [...html.matchAll(/<article class="book-entry"[\s\S]*?<\/article>/g)].map(match => match[0]);
  const card = title => {
    const entry = cards.find(item => item.includes('<h2>' + title));
    assert.ok(entry, title);
    return entry;
  };
  const fields = entry => Object.fromEntries([...entry.matchAll(/<dt>([^<]+)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g)]
    .map(([, label, value]) => [label, value.replace(/<[^>]+>|\s+/g, '')]));

  for (const [title, first, edition, publisher] of [
    ['瓦尔登湖', '1854', '2009', '上海译文出版社'],
    ['就业、利息和货币通论', '1936', '1999', '商务印书馆'],
    ['JavaScript 高级程序设计（第 4 版）', '2005', '2020-09', '人民邮电出版社'],
    ['驱动力', '2009', '2023-07-01', '中国财政经济出版社'],
  ]) {
    const entry = card(title);
    const meta = fields(entry);
    assert.equal(meta.原作首版, first, title);
    assert.equal(meta.版本出版, edition + '/' + publisher, title);
    assert.equal(entry.match(/data-book-date="([^"]+)"/)[1].slice(0, 4), first);
    assert.ok(entry.includes('datetime="' + edition + '"'));
  }

  const novel = fields(card('平凡的世界'));
  assert.equal(novel.原作首版, '1986');
  assert.equal(novel.出版社, '北京十月文艺出版社');
  assert.equal(novel.版本出版, undefined);

  const ancient = fields(card('盐铁论'));
  assert.equal(ancient.成书, '西汉');
  assert.equal(ancient.版本出版, '2015-04/中华书局');
  assert.equal(ancient.原作首版, undefined);
  assert.equal(fields(card('塔木德')).原作首版, undefined);

  const work = fields(card('Minimalist Rulebook'));
  assert.equal(work.原作首版, '2020');
  assert.equal(work.版本, '待考');
  assert.equal(work.版本出版, undefined);
  assert.equal(work.出版社, undefined);
  assert.equal(fields(card('毛泽东选集')).原作首版, undefined);
  assert.ok(cards.every(entry => !entry.includes('<dt>出版</dt>') && !entry.includes('datetime=""')));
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
