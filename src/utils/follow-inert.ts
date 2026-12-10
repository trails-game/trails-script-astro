/**
 * Starlight traps focus in the open mobile menu by marking `.main-frame` as
 * `inert`. Controls that we move onto `<body>` (to escape stacking contexts)
 * sit outside that subtree, so this keeps them inert in step with it.
 */
export function followMainFrameInert(el: HTMLElement, onInert?: () => void): void {
	const frame = document.querySelector('.main-frame');
	if (!frame) return;
	const sync = () => {
		const inert = frame.hasAttribute('inert');
		el.toggleAttribute('inert', inert);
		if (inert) onInert?.();
	};
	sync();
	new MutationObserver(sync).observe(frame, { attributes: true, attributeFilter: ['inert'] });
}
