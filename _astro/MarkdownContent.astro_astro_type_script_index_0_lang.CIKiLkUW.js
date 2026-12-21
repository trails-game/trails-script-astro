function e(e){let t=e.querySelector(`source`)?.getAttribute(`src`)||e.getAttribute(`src`)||``;if(!t)return`游戏原声 BGM`;let n=t.split(`/`).pop()?.split(`?`)[0]||t,r=n;try{r=decodeURIComponent(n)}catch{}return r.replace(/\.mp3$/i,``).replace(/^\d+_\d+_/,``).replace(/-/g,` `).trim()}function t(e){return Number.isFinite(e)?`${Math.floor(e/60)}:${String(Math.floor(e%60)).padStart(2,`0`)}`:`--:--`}function n(e,t){e.valueAsNumber=t,e.style.setProperty(`--fill`,`${100*t/Number(e.max)}%`)}function r(r){let i=document.createElement(`div`);i.className=`orbal-audio-card not-content`,i.setAttribute(`role`,`group`),i.setAttribute(`aria-label`,`导力留声机`),i.innerHTML=`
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
	`,i.querySelector(`.orbal-audio-title`).textContent=e(r);let a=i.querySelector(`[role="status"]`),o=i.querySelector(`.orbal-play`),s=i.querySelector(`.orbal-loop`),c=i.querySelector(`.orbal-mute`),l=i.querySelector(`.orbal-volume`),u=i.querySelector(`.orbal-timeline input`),d=i.querySelector(`.orbal-elapsed`),f=i.querySelector(`.orbal-duration`);function p(){let e=!r.paused&&!r.ended;i.classList.toggle(`is-playing`,e),o.title=e?`暂停`:`播放`,o.setAttribute(`aria-label`,o.title)}function m(){d.textContent=t(r.currentTime),n(u,r.currentTime),u.setAttribute(`aria-valuetext`,`${d.textContent} / ${f.textContent}`)}function h(){u.disabled=!Number.isFinite(r.duration)||r.duration<=0,u.max=u.disabled?`1`:String(Math.ceil(r.duration)),f.textContent=t(r.duration),m()}let g=r.volume||1;function _(){r.volume>0&&(g=r.volume);let e=r.muted||r.volume===0;c.classList.toggle(`is-muted`,e),c.title=e?`取消静音`:`静音`,c.setAttribute(`aria-label`,c.title),n(l,e?0:Math.round(r.volume*100))}function v(){s.setAttribute(`aria-pressed`,String(r.loop)),s.title=r.loop?`关闭单曲循环`:`开启单曲循环`}function y(){a.textContent=`音乐加载失败，点击播放重试`,p()}o.addEventListener(`click`,async()=>{if(!r.paused)return r.pause();a.textContent&&r.load(),a.textContent=``;try{await r.play()}catch(e){e instanceof DOMException&&e.name===`AbortError`||y()}}),s.addEventListener(`click`,()=>{r.loop=!r.loop,v()}),c.addEventListener(`click`,()=>{r.volume===0?(r.volume=g,r.muted=!1):r.muted=!r.muted}),l.addEventListener(`input`,()=>{r.volume=l.valueAsNumber/100,r.muted=!1}),u.addEventListener(`input`,()=>{r.currentTime=Math.min(u.valueAsNumber,r.duration),m()});for(let e of[`play`,`pause`,`ended`])r.addEventListener(e,p);r.addEventListener(`durationchange`,h),r.addEventListener(`timeupdate`,m),r.addEventListener(`volumechange`,_),r.addEventListener(`error`,y),r.querySelector(`source`)?.addEventListener(`error`,y),p(),h(),_(),v(),r.before(i),i.append(r),r.controls=!1,(r.error||r.networkState===r.NETWORK_NO_SOURCE)&&y()}function i(){document.querySelectorAll(`.featured-bgm-card > audio, #trails-script-body > audio:first-child, #trails-script-body > p:first-child > audio:first-child`).forEach(r)}function a(e){let t=e.replace(/^[【（(]|[】）)]$/g,``),n=0;for(let e=0;e<t.length;e++)n+=t.charCodeAt(e);return n%8}function o(e){return e.replace(/(<[^>]+>)|(\{([^{}<>\n]{1,45})\})/g,(e,t,n,r)=>t||`<span class="trails-gloss"><span class="rp">{</span>${r}<span class="rp">}</span></span>`)}function s(e){return e.replace(/(<[^>]+>)|(【[^】<>]{1,48}】|（[^）<>]{1,48}）)/g,(e,t,n)=>t||`<span class="dlg-action">${n}</span>`)}function c(e){if(!e.trim())return{html:e,changed:!1};if(/^\s*(?:<strong>)?\s*(?:【(?:场景|剧情时间|时间|章节标题|小剧情|主线|主线对话|地名介绍|拍照|黑色史书)】|——)/.test(e))return{html:`<span class="script-scene-line">${o(e)}</span>`,changed:!0};if(/^\s*(?:<strong>)?\s*【角色介绍】/.test(e))return{html:`<span class="script-char-line">${o(e)}</span>`,changed:!0};let t=/^\s*\d{1,2}：\d{2}\b/.test(e)?null:e.match(/^(\s*)(【[^】<>]{1,20}】|[^：:<>\n【（(“"「『※*\s][^：:<>\n【（(]{0,20})：(\s*)([\s\S]+)$/);if(t){let[,e,n,r,i]=t,c=a(n),l=o(s(i));return{html:`${e}<span class="dlg-line"><span class="dlg-speaker" data-hue="${c}">${o(n)}</span><span class="dlg-colon">：</span><span class="dlg-speech">${r}${l}</span></span>`,changed:!0}}return/^\s*(?:【[^】<>]+】|（[^）<>]+）)\s*$/.test(e)?{html:`<span class="script-stage-line">${o(e)}</span>`,changed:!0}:/\{[^{}<>\n]{1,45}\}/.test(e)?{html:o(e),changed:!0}:{html:e,changed:!1}}function l(e){if(e.dataset.enhanced===`1`||(e.dataset.enhanced=`1`,e.querySelector(`audio, img, a, table, pre, code`)))return;let t=e.innerHTML.split(/<br\s*\/?>\n?/i),n=!1,r=t.map(e=>{let t=c(e);return t.changed&&(n=!0),t.html});n&&(e.innerHTML=r.join(`<br>
`),e.classList.add(`has-script-lines`))}function u(e){if(e.querySelector(`.has-script-lines`))return;let t=document.querySelector(`[data-reader-mode-group]`);t&&!t.hidden&&(t.hidden=!0,document.dispatchEvent(new CustomEvent(`trails:script-mode-unavailable`)))}function d(e){if(!location.hash)return null;let t=location.hash.slice(1);try{t=decodeURIComponent(t)}catch{}let n=document.getElementById(t);return n&&e.contains(n)?n:null}function f(){let e=document.getElementById(`trails-script-body`);if(!e||e.dataset.isSummary===`1`)return;let t=Array.from(e.querySelectorAll(`:scope > p`)),n=d(e),r=0;if(n)for(;r<t.length&&!t[r].contains(n)&&t[r].compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING;)r++;let i=Math.max(60,r),a=t.slice(0,i);for(let e of a)l(e);n&&r>0&&performance.getEntriesByType(`navigation`)[0]?.type!==`back_forward`&&requestAnimationFrame(()=>n.scrollIntoView());let o=t.slice(i);if(o.length===0){u(e);return}let s=new Set(o),c=()=>{s.size===0&&u(e)},f=`IntersectionObserver`in window?new IntersectionObserver(e=>{for(let t of e){if(!t.isIntersecting)continue;let e=t.target;s.delete(e),f?.unobserve(e),l(e)}c()},{rootMargin:`800px 0px`}):null;for(let e of o)f?.observe(e);let p=window.requestIdleCallback||(e=>window.setTimeout(e,16));function m(){let e=0;for(let t of s)if(s.delete(t),f?.unobserve(t),l(t),e++,e>=80)break;s.size>0?p(m):c()}p(m)}i(),f();