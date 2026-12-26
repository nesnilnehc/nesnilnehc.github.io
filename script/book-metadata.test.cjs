const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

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
