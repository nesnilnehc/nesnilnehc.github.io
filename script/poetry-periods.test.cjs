const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

test('poetry author count excludes anonymous works but retains their byline', () => {
  const html = fs.readFileSync('_site/poetry/index.html', 'utf8');
  const bylines = [...html.matchAll(/<span class="credit-name">([^<]+)<\/span>/g)].map(m => m[1]);
  assert.ok(bylines.includes('佚名'));
  const expectedCount = new Set(bylines.filter(name => name !== '佚名')).size;
  const count = html.match(/<span class="collection-summary__value">(\d+)<\/span>\s*<span class="collection-summary__label">位作者<\/span>/);
  assert.ok(count);
  assert.equal(Number(count[1]), expectedCount);
});

test('generated poetry page orders the timeline oldest first and works newest first', () => {
  const html = fs.readFileSync('_site/poetry/index.html', 'utf8');
  const periods = [...html.matchAll(/data-poetry-period-filter="([^"]+)"/g)].map(m => m[1]);
  const expectedPeriods = ['all', '春秋战国', '三国', '唐', '北宋', '20 世纪'];
  assert.deepEqual(periods.filter(p => expectedPeriods.includes(p)), expectedPeriods);
  const works = [...html.matchAll(/<details class="poetry-entry" id="([^"]+)"/g)].map(m => m[1]);
  const expectedWorks = ['learn-the-rules-like-a-pro', 'ji-you-song-feng-ting', 'meihua-ji', 'jiezi-shu', 'ruzi-ge'];
  assert.deepEqual(works.filter(id => expectedWorks.includes(id)), expectedWorks);
  const indexes = [...html.matchAll(/<span class="poetry-entry__index">(\d+)<\/span>/g)].map(m => m[1]);
  assert.deepEqual(indexes, works.map((_, i) => String(i + 1).padStart(2, '0').slice(-2)));
  assert.match(html, /三国[\s\S]*?220—280 年/);
});

test('author bylines include lifespan labels and sources without a timeline', () => {
  const html = fs.readFileSync('_site/poetry/index.html', 'utf8');
  assert.doesNotMatch(html, /author-timeline/);
  assert.match(html, /credit-name">李商隐<\/span>[\s\S]*?（约 812—858 年）/);
  assert.match(html, /约 812—858 年/);
  assert.doesNotMatch(html, /生卒年待考/);
  assert.match(html, /u60fa76c74742f.pdf/);
  const anonymousNun = html.match(/id="meihua-ji"[\s\S]*?<\/summary>/)[0];
  assert.doesNotMatch(anonymousNun, /poetry-entry__lifespan/);
  assert.doesNotMatch(html, /虚线/);
});

test('poetry renders pinyin in titles, verse and prose', () => {
  const html = fs.readFileSync('_site/poetry/index.html', 'utf8');
  const getWork = id => html.match(new RegExp(`id="${id}"[\\s\\S]*?</details>`))[0];

  assert.match(getWork('meihua-ji'), /poetry-entry__title">梅花<ruby>偈<rp>（<\/rp><rt>jì<\/rt>/);
  assert.match(getWork('wen-liu-shi-jiu'), /绿蚁新<ruby>醅<rp>（<\/rp><rt>pēi<\/rt><rp>）<\/rp><\/ruby>酒/);
  assert.match(getWork('ji-you-song-feng-ting'), /嘉<ruby>祐<rp>（<\/rp><rt>yòu<\/rt><rp>）<\/rp><\/ruby>寺/);
  assert.equal([...getWork('ruzi-ge').matchAll(/<ruby>濯<rp>（<\/rp><rt>zhuó<\/rt>/g)].length, 2);
  assert.doesNotMatch(getWork('learn-the-rules-like-a-pro'), /<ruby>/);
});

test('poetry shows sourced background only for works that have it', () => {
  const html = fs.readFileSync('_site/poetry/index.html', 'utf8');
  const getWork = id => html.match(new RegExp(`id="${id}"[\\s\\S]*?</details>`))[0];

  const poem = getWork('wen-liu-shi-jiu');
  assert.match(poem, /<\/blockquote>[\s\S]*?作品背景<\/h2>[\s\S]*?邀请[\s\S]*?jilei_shi_055\.pdf/);
  assert.match(getWork('meihua-ji'), /作品背景<\/h2>[\s\S]*?相传/);
  assert.doesNotMatch(getWork('learn-the-rules-like-a-pro'), /作品背景/);
});

test('content validation rejects malformed poetry annotations and unsourced backgrounds', t => {
  const root = path.resolve(__dirname, '..');
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'poetry-content-'));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  const data = path.join(fixture, '_data');
  fs.mkdirSync(data);
  for (const file of fs.readdirSync(path.join(root, '_data'))) {
    if (file !== 'literature.yml') fs.symlinkSync(path.join(root, '_data', file), path.join(data, file));
  }
  fs.symlinkSync(path.join(root, 'assets'), path.join(fixture, 'assets'));

  const work = {
    author: '佚名', period: '唐', region: '', type: '诗', form: 'verse', language: 'zh',
    aliases: [], content: ['绿蚁新醅酒'], translated_content: [], note: '',
    source_label: '原文', source_url: 'https://example.org/original',
  };
  const works = [
    { ...work, id: 'bad-annotations', title: '注音格式错误', pronunciations: [] },
    { ...work, id: 'bad-key', title: '错误的注音键', pronunciations: { 新醅: 'xīn pēi' } },
    { ...work, id: 'absent-character', title: '原文无此字', pronunciations: { 馀: 'yú' } },
    { ...work, id: 'bad-pinyin', title: '缺少声调', pronunciations: { 醅: 'pei' } },
    { ...work, id: 'bad-story', title: '背景格式错误', story: true },
    { ...work, id: 'no-source', title: '缺少背景来源', story: { paragraphs: ['背景。'], sources: [] } },
    { ...work, id: 'no-story', title: '缺少背景正文', story: { paragraphs: [' '], sources: [] } },
    { ...work, id: 'bad-source', title: '无效背景链接', story: {
      paragraphs: ['背景。'], sources: [{ label: '来源', url: '/source' }],
    } },
  ];
  fs.writeFileSync(path.join(data, 'literature.yml'), JSON.stringify(works));

  const result = spawnSync('ruby', [path.join(root, 'script/validate_content.rb')], { cwd: fixture, encoding: 'utf8' });
  assert.equal(result.status, 1, result.stderr || result.stdout);
  assert.match(result.stderr, /注音格式错误 pronunciations must be a character-to-pinyin mapping/);
  assert.match(result.stderr, /错误的注音键 pronunciations.*single Chinese character/);
  assert.match(result.stderr, /原文无此字 pronunciations.*title or content/);
  assert.match(result.stderr, /缺少声调 pronunciations.*tone mark/);
  assert.match(result.stderr, /背景格式错误 story must be a mapping/);
  assert.match(result.stderr, /缺少背景来源 story\.sources/);
  assert.match(result.stderr, /缺少背景正文 story\.paragraphs/);
  assert.match(result.stderr, /无效背景链接 story\.sources\[0\].*HTTP or HTTPS/);
});
