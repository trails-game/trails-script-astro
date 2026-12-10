import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { stripBase } from './utils/paths';

/**
 * Set only when building the GitHub Pages mirror (see .github/workflows/ci.yaml).
 * The mirror then points its canonical URL and og:url at the same page on the
 * main site, and asks search engines not to index it, so the two sites do not
 * compete as duplicate content.
 */
const canonicalSite = process.env.ASTRO_CANONICAL_SITE?.trim();

export const onRequest = defineRouteMiddleware((context) => {
	if (!canonicalSite) return;

	const { head } = context.locals.starlightRoute;
	const canonicalHref = new URL(stripBase(context.url.pathname), canonicalSite).href;

	for (const entry of head) {
		if (entry.tag === 'link' && entry.attrs?.rel === 'canonical') {
			entry.attrs.href = canonicalHref;
		} else if (entry.tag === 'meta' && entry.attrs?.property === 'og:url') {
			entry.attrs.content = canonicalHref;
		}
	}

	head.push({ tag: 'meta', attrs: { name: 'robots', content: 'noindex, follow' } });
});
