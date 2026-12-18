function extractTrackName(audio: HTMLAudioElement): string {
	const source = audio.querySelector('source');
	const rawSrc = source?.getAttribute('src') || audio.getAttribute('src') || '';
	if (!rawSrc) return '游戏原声 BGM';
	const filename = rawSrc.split('/').pop()?.split('?')[0] || rawSrc;
	let decoded = filename;
	try {
		decoded = decodeURIComponent(filename);
	} catch {
		// keep original if malformed URI
	}
	return decoded
		.replace(/\.mp3$/i, '')
		.replace(/^\d+_\d+_/, '')
		.replace(/-/g, ' ')
		.trim();
}

function formatTime(seconds: number) {
	if (!Number.isFinite(seconds)) return '--:--';
	return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

function setRange(input: HTMLInputElement, value: number) {
	input.valueAsNumber = value;
	input.style.setProperty('--fill', `${(100 * value) / Number(input.max)}%`);
}

function createPlayer(audio: HTMLAudioElement) {
	const card = document.createElement('div');
	card.className = 'orbal-audio-card not-content';
	card.setAttribute('role', 'group');
	card.setAttribute('aria-label', '导力留声机');
	card.innerHTML = `
		<div class="orbal-player">
			<button type="button" class="orbal-play">
				<svg class="orbal-disc" viewBox="-40 -40 80 80" fill="none" stroke="currentColor" aria-hidden="true">
					<circle r="36" opacity=".45"/>
					<circle r="32" stroke-width="3" stroke-dasharray="1 4.027" opacity=".65"/>
					<circle r="28" stroke-dasharray="33 11" stroke-dashoffset="-5.5" stroke-width="1.5"/>
					<path d="M0-40 4-36 0-32-4-36Z M0 40 4 36 0 32-4 36Z M-40 0-36 4-32 0-36-4Z M40 0 36 4 32 0 36-4Z"
						fill="var(--archive-gold)" stroke="none"/>
				</svg>
				<svg viewBox="0 0 24 24" fill="white" aria-hidden="true">
					<path class="orbal-start" d="M7 5a1.3 1.3 0 0 1 2-1l11 7a1.2 1.2 0 0 1 0 2L9 20a1.3 1.3 0 0 1-2-1Z"/>
					<path class="orbal-pause" d="M6 5h4v14H6zm8 0h4v14h-4z"/>
				</svg>
			</button>
			<div class="orbal-audio-meta">
				<span class="orbal-audio-label">
					<span class="orbal-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
					导力留声机 · BGM
				</span>
				<span class="orbal-audio-title"></span>
				<span role="status"></span>
			</div>
			<div class="orbal-tools">
				<button type="button" class="orbal-loop" aria-label="单曲循环">
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="m16 2 4 4-4 4M20 6H7a4 4 0 0 0-4 4v2m5 10-4-4 4-4m-4 4h13a4 4 0 0 0 4-4v-2"/>
					</svg>
				</button>
				<button type="button" class="orbal-mute">
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M3 9h4l5-5v16l-5-5H3Z"/>
						<path class="orbal-sound" d="M16 9q3 3 0 6m3-9q6 6 0 12"/>
						<path class="orbal-silent" d="m16 10 5 5m0-5-5 5"/>
					</svg>
				</button>
				<input type="range" class="orbal-volume" aria-label="音量" min="0" max="100" />
			</div>
			<div class="orbal-timeline">
				<span class="orbal-elapsed"></span>
				<input type="range" aria-label="播放进度" min="0" step="1" />
				<span class="orbal-duration"></span>
			</div>
		</div>
	`;

	card.querySelector('.orbal-audio-title')!.textContent = extractTrackName(audio);
	const status = card.querySelector('[role="status"]')!;
	const play = card.querySelector<HTMLButtonElement>('.orbal-play')!;
	const loop = card.querySelector<HTMLButtonElement>('.orbal-loop')!;
	const mute = card.querySelector<HTMLButtonElement>('.orbal-mute')!;
	const volume = card.querySelector<HTMLInputElement>('.orbal-volume')!;
	const seek = card.querySelector<HTMLInputElement>('.orbal-timeline input')!;
	const elapsed = card.querySelector('.orbal-elapsed')!;
	const duration = card.querySelector('.orbal-duration')!;

	function syncPlayback() {
		const playing = !audio.paused && !audio.ended;
		card.classList.toggle('is-playing', playing);
		play.title = playing ? '暂停' : '播放';
		play.setAttribute('aria-label', play.title);
	}

	function syncProgress() {
		elapsed.textContent = formatTime(audio.currentTime);
		setRange(seek, audio.currentTime);
		seek.setAttribute('aria-valuetext', `${elapsed.textContent} / ${duration.textContent}`);
	}

	function syncDuration() {
		seek.disabled = !Number.isFinite(audio.duration) || audio.duration <= 0;
		seek.max = seek.disabled ? '1' : String(Math.ceil(audio.duration));
		duration.textContent = formatTime(audio.duration);
		syncProgress();
	}

	let lastVolume = audio.volume || 1;
	function syncVolume() {
		if (audio.volume > 0) lastVolume = audio.volume;
		const silent = audio.muted || audio.volume === 0;
		mute.classList.toggle('is-muted', silent);
		mute.title = silent ? '取消静音' : '静音';
		mute.setAttribute('aria-label', mute.title);
		setRange(volume, silent ? 0 : Math.round(audio.volume * 100));
	}

	function syncLoop() {
		loop.setAttribute('aria-pressed', String(audio.loop));
		loop.title = audio.loop ? '关闭单曲循环' : '开启单曲循环';
	}

	function showError() {
		status.textContent = '音乐加载失败，点击播放重试';
		syncPlayback();
	}

	play.addEventListener('click', async () => {
		if (!audio.paused) return audio.pause();
		if (status.textContent) audio.load();
		status.textContent = '';
		try {
			await audio.play();
		} catch (error) {
			if (!(error instanceof DOMException && error.name === 'AbortError')) showError();
		}
	});
	loop.addEventListener('click', () => {
		audio.loop = !audio.loop;
		syncLoop();
	});
	mute.addEventListener('click', () => {
		if (audio.volume === 0) {
			audio.volume = lastVolume;
			audio.muted = false;
		} else {
			audio.muted = !audio.muted;
		}
	});
	volume.addEventListener('input', () => {
		audio.volume = volume.valueAsNumber / 100;
		audio.muted = false;
	});
	seek.addEventListener('input', () => {
		audio.currentTime = Math.min(seek.valueAsNumber, audio.duration);
		syncProgress();
	});

	for (const event of ['play', 'pause', 'ended']) audio.addEventListener(event, syncPlayback);
	audio.addEventListener('durationchange', syncDuration);
	audio.addEventListener('timeupdate', syncProgress);
	audio.addEventListener('volumechange', syncVolume);
	audio.addEventListener('error', showError);
	audio.querySelector('source')?.addEventListener('error', showError);
	syncPlayback();
	syncDuration();
	syncVolume();
	syncLoop();

	// Keep native controls usable until the replacement is ready.
	audio.before(card);
	card.append(audio);
	audio.controls = false;
	if (audio.error || audio.networkState === audio.NETWORK_NO_SOURCE) showError();
}

export function enhanceAudioPlayers() {
	const selector = [
		'.featured-bgm-card > audio',
		'#trails-script-body > audio:first-child',
		'#trails-script-body > p:first-child > audio:first-child',
	].join(', ');
	document.querySelectorAll<HTMLAudioElement>(selector).forEach(createPlayer);
}
