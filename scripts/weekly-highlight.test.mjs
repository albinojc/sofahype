import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../src/components/WeeklyHighlight.js', import.meta.url), 'utf8');
const resolver = source.slice(source.indexOf('function findConfiguredItem'), source.indexOf('\nfunction resolveSlide'));
const slugify = (value) => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
const findConfiguredItem = vm.runInNewContext(`${resolver}; findConfiguredItem`, { slugify });

test('destaque prioriza o slug exato e não confunde títulos em alfabetos não latinos', () => {
  const wrong = { slug: 'parasita', titulo_original: '기생충' };
  const correct = { slug: 'ne-zha-2', titulo_original: '哪吒之魔童闹海' };
  assert.equal(findConfiguredItem([wrong, correct], correct), correct);
  assert.equal(findConfiguredItem([wrong], correct), undefined);
});

test('os três destaques geram links para seus próprios registros do catálogo', () => {
  const catalog = JSON.parse(fs.readFileSync(new URL('../src/data/catalogo.json', import.meta.url), 'utf8'));
  const config = fs.readFileSync(new URL('../src/data/weeklyHighlight.js', import.meta.url), 'utf8');
  const highlights = vm.runInNewContext(config.replaceAll('export const ', 'const ') + '; weeklyHighlights');
  assert.equal(highlights.length, 3);
  for (const highlight of highlights) {
    const item = findConfiguredItem(catalog, highlight);
    assert.equal(item?.slug, highlight.slug);
    assert.notEqual(item.status, 'oculto');
  }
  assert.deepEqual(catalog.filter((item) => item.destaque_semana).map((item) => item.slug), [highlights[0].slug]);
});
