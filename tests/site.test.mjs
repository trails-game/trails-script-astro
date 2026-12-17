import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import remarkMkdocsCompat from '../src/plugins/remark-mkdocs-compat.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const DOCS_DIR = path.join(ROOT, 'src/content/docs');

function collectSlugs(items, out = []) {
	for (const item of items) {
		if (typeof item.slug === 'string') {
			out.push(item.slug);
		} else if (Array.isArray(item.items)) {
			collectSlugs(item.items, out);
		}
	}
	return out;
}

test('navigation.json slugs all resolve to existing docs with no duplicates', () => {
	const nav = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/navigation.json'), 'utf8'));
	assert.ok(Array.isArray(nav.sections) && nav.sections.length > 0, 'sections must be non-empty');

	const seen = new Set();
	for (const section of nav.sections) {
		assert.ok(section.prefix, 'section prefix must be set');
		const slugs = collectSlugs(section.sidebar.items);
		assert.ok(slugs.length > 0, `section ${section.prefix} must have at least one sidebar item`);

		for (const slug of slugs) {
			assert.ok(!seen.has(slug), `duplicate navigation slug: ${slug}`);
			seen.add(slug);

			const mdPath = path.join(DOCS_DIR, `${slug}.md`);
			const mdxPath = path.join(DOCS_DIR, `${slug}.mdx`);
			assert.ok(
				fs.existsSync(mdPath) || fs.existsSync(mdxPath),
				`missing doc file for navigation slug: ${slug}`
			);
		}
	}
});

test('remarkMkdocsCompat parses attr_list, preserves furigana, converts emojis, and prefixes base paths', () => {
	const transform = remarkMkdocsCompat({ base: '/trails-script-astro' });
	const tree = {
		type: 'root',
		children: [
			{
				type: 'paragraph',
				children: [
					{ type: 'image', url: '/images/test.webp', title: 'scene' },
					{ type: 'text', value: '{.imgLightbox tag=2} 《漂泊的魔王{范格兰茨·赛恩}》 :heavy_check_mark: :o:' },
				],
			},
			{
				type: 'paragraph',
				children: [
					{ type: 'link', url: 'https://example.com', children: [{ type: 'text', value: 'video' }] },
					{ type: 'text', value: '{' },
					{ type: 'textDirective', name: 'target' },
					{ type: 'text', value: '="_blank"}' },
				],
			},
			{
				type: 'definition',
				identifier: 'ref1',
				url: '/sen3/chapter-1/',
			},
			{
				type: 'html',
				value: '<audio controls><source src="/bgms/sen3/Things-Entrusted.mp3" type="audio/mpeg"></audio>',
			},
		],
	};

	transform(tree);

	const img = tree.children[0].children[0];
	assert.equal(img.url, '/trails-script-astro/images/test.webp');
	assert.deepEqual(img.data.hProperties.className, ['imgLightbox']);
	assert.equal(img.data.hProperties['data-gallery'], 't2');
	assert.equal(img.data.hProperties.loading, 'lazy');

	const paraText = tree.children[0].children[1].value;
	assert.equal(paraText, ' 《漂泊的魔王{范格兰茨·赛恩}》 ✔️ ⭕');

	const link = tree.children[1].children[0];
	assert.equal(link.url, 'https://example.com');
	assert.equal(link.data.hProperties.target, '_blank');
	assert.equal(link.data.hProperties.rel, 'noopener noreferrer');
	assert.equal(tree.children[1].children.length, 1);

	assert.equal(tree.children[2].url, '/trails-script-astro/sen3/chapter-1/');
	assert.ok(tree.children[3].value.includes('src="/trails-script-astro/bgms/sen3/Things-Entrusted.mp3"'));
});

test('HomePortal search trigger stops event propagation so Starlight search modal stays open', () => {
	const src = fs.readFileSync(path.join(ROOT, 'src/components/HomePortal.astro'), 'utf8');
	const handlerMatch = src.match(/searchTrigger\?\.addEventListener\(\s*'click'\s*,[\s\S]*?\}\);/);
	assert.ok(handlerMatch, 'searchTrigger click listener must exist in HomePortal.astro');
	assert.match(
		handlerMatch[0],
		/\.stopPropagation\(\)/,
		'searchTrigger click listener must call stopPropagation() before clicking Starlight search button'
	);
});

test('LastUpdated dates are rendered at the top of pages instead of the footer', () => {
	const footerSrc = fs.readFileSync(path.join(ROOT, 'src/components/Footer.astro'), 'utf8');
	const pageTitleSrc = fs.readFileSync(path.join(ROOT, 'src/components/PageTitle.astro'), 'utf8');
	const homePortalSrc = fs.readFileSync(path.join(ROOT, 'src/components/HomePortal.astro'), 'utf8');

	assert.doesNotMatch(footerSrc, /LastUpdated/, 'Footer.astro must not render LastUpdated');
	assert.match(pageTitleSrc, /<LastUpdated\s*\/>/, 'PageTitle.astro must render LastUpdated');
	assert.match(
		pageTitleSrc,
		/\{isHome\s*\?\s*null\s*:/,
		'PageTitle.astro must continue returning null for isHome so empty panel hiding works'
	);

	const heroMatch = homePortalSrc.match(/<section class="orbal-hero">[\s\S]*?<\/section>/);
	assert.ok(heroMatch, 'HomePortal.astro must contain .orbal-hero section');
	assert.match(heroMatch[0], /<LastUpdated\s*\/>/, 'HomePortal.astro must render LastUpdated inside .orbal-hero');
});
