import { spawnSync } from 'node:child_process';

export interface DocGitDates {
	latestCommitDate?: Date;
	firstCommitDate?: Date;
}

/**
 * Commits authored at or before this time belong to the MkDocs migration and the
 * initial site setup (989a62c … e0e964a, 2026-11-21 05:56:37 UTC). They are
 * ignored so migrated docs keep their historical frontmatter dates. A date
 * cutoff (on the author date, which rebases and filter-repo keep) survives a
 * history rewrite, unlike hard-coded hashes.
 */
const MIGRATION_CUTOFF_EPOCH = 1795240597;
/** Also accepted by hash, in case author dates are ever rewritten. */
const IGNORED_COMMIT_PREFIXES = ['989a62c', 'e0e964a'];
/** Anywhere in the commit message (subject or body): do not bump "last updated". */
const SKIP_DATE_MARKER = '[skip-date]';
const DOC_PREFIX = 'src/content/docs/';
const HOME_DOC_PATH = 'src/content/docs/index.md';
const HOME_PROGRESS_SOURCES = new Set(['README.md', 'src/data/games.ts']);
const LOG_PATHS = ['src/content/docs', 'README.md', 'src/data/games.ts'];

let cachedMap: Map<string, DocGitDates> | null = null;

function normalizeDocPath(filePath: string): string {
	return filePath.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
}

function recordDate(
	map: Map<string, DocGitDates>,
	docPath: string,
	date: Date,
	opts: { latest: boolean; created: boolean }
): void {
	const entry = map.get(docPath) ?? {};
	if (opts.latest && (!entry.latestCommitDate || date > entry.latestCommitDate)) {
		entry.latestCommitDate = date;
	}
	if (opts.created && (!entry.firstCommitDate || date < entry.firstCommitDate)) {
		entry.firstCommitDate = date;
	}
	if (entry.latestCommitDate || entry.firstCommitDate) {
		map.set(docPath, entry);
	}
}

/**
 * Parses `git log --format='COMMIT %H %ct %at' --name-status -M --cc` output,
 * newest commit first.
 *
 * - Migration commits (see MIGRATION_CUTOFF_EPOCH) are ignored entirely.
 * - Commits in `skipDateHashes` still count towards a doc's creation date,
 *   but never bump its last-updated date.
 * - Renames are followed, so a renamed doc keeps its history and creation date.
 *   A pure rename (100% similarity) does not count as a content update.
 * - Merge commits list only files changed while resolving the merge (`--cc`).
 */
export function parseGitLogOutput(
	stdout: string,
	skipDateHashes: ReadonlySet<string> = new Set()
): Map<string, DocGitDates> {
	const map = new Map<string, DocGitDates>();
	// Historical path -> path the file has today (built while walking back in time).
	const renamedTo = new Map<string, string>();
	const currentPath = (path: string): string => {
		let cur = path;
		const seen = new Set<string>();
		while (renamedTo.has(cur) && !seen.has(cur)) {
			seen.add(cur);
			cur = renamedTo.get(cur)!;
		}
		return cur;
	};

	let commitDate: Date | null = null;
	let isSkipDate = false;

	const record = (rawPath: string, contentChanged: boolean) => {
		if (!commitDate) return;
		const path = currentPath(normalizeDocPath(rawPath));
		if (path.startsWith(DOC_PREFIX)) {
			recordDate(map, path, commitDate, { latest: contentChanged && !isSkipDate, created: true });
		} else if (HOME_PROGRESS_SOURCES.has(path) && contentChanged && !isSkipDate) {
			recordDate(map, HOME_DOC_PATH, commitDate, { latest: true, created: false });
		}
	};

	for (const rawLine of stdout.split(/\r?\n/)) {
		const line = rawLine.trim();
		if (!line) continue;

		if (line.startsWith('COMMIT ')) {
			const match = line.match(/^COMMIT\s+([0-9a-f]+)\s+(\d+)(?:\s+(\d+))?/i);
			commitDate = null;
			isSkipDate = false;
			if (!match) continue;
			const hash = match[1];
			const commitEpoch = Number(match[2]);
			const authorEpoch = match[3] ? Number(match[3]) : commitEpoch;
			const isMigration =
				authorEpoch <= MIGRATION_CUTOFF_EPOCH ||
				IGNORED_COMMIT_PREFIXES.some((prefix) => hash.startsWith(prefix));
			if (!isMigration && Number.isFinite(commitEpoch) && commitEpoch > 0) {
				commitDate = new Date(commitEpoch * 1000);
				isSkipDate = skipDateHashes.has(hash);
			}
			continue;
		}

		if (!commitDate) continue;

		// --name-status: "M\tpath", "A\tpath", "D\tpath", "R087\told\tnew", merges: "MM\tpath".
		const parts = rawLine.split('\t');
		if (parts.length < 2) continue;
		const status = parts[0].trim();

		if ((status.startsWith('R') || status.startsWith('C')) && parts.length >= 3) {
			const [, oldPath, newPath] = parts;
			const target = currentPath(normalizeDocPath(newPath));
			const similarity = Number(status.slice(1));
			record(newPath, !(status.startsWith('R') && similarity === 100));
			if (status.startsWith('R')) {
				renamedTo.set(normalizeDocPath(oldPath), target);
			}
			continue;
		}

		// Deleted files have no current page to date.
		if (/^D+$/.test(status)) continue;
		record(parts[parts.length - 1], true);
	}

	return map;
}

let warned = false;
function warnOnce(reason: string): void {
	if (warned) return;
	warned = true;
	console.warn(
		`[git-dates] Git history unavailable (${reason}). Pages fall back to frontmatter dates; ` +
			'docs without frontmatter dates will show no "last updated" or creation date.'
	);
}

function runGit(args: string[]): string | null {
	try {
		const res = spawnSync('git', ['-c', 'core.quotepath=false', ...args], {
			cwd: process.cwd(),
			encoding: 'utf-8',
			maxBuffer: 64 * 1024 * 1024,
		});
		if (res.error) {
			warnOnce(res.error.message);
			return null;
		}
		if (res.status !== 0) {
			warnOnce((res.stderr || `exit code ${res.status}`).trim().split('\n')[0]);
			return null;
		}
		return res.stdout;
	} catch (err) {
		warnOnce(err instanceof Error ? err.message : String(err));
		return null;
	}
}

function getGitDatesMap(): Map<string, DocGitDates> {
	if (cachedMap) return cachedMap;

	const log = runGit([
		'log',
		'-M',
		'--cc',
		'--format=COMMIT %H %ct %at',
		'--name-status',
		'--',
		...LOG_PATHS,
	]);
	if (log === null) {
		cachedMap = new Map();
		return cachedMap;
	}

	// `--grep` searches the whole commit message, so a marker in a squash-merge body is found too.
	const skipLog = runGit(['log', '--format=%H', '-F', `--grep=${SKIP_DATE_MARKER}`, '--', ...LOG_PATHS]);
	const skipDateHashes = new Set((skipLog ?? '').split(/\s+/).filter(Boolean));

	cachedMap = parseGitLogOutput(log, skipDateHashes);
	return cachedMap;
}

export function getGitDatesForDoc(filePath?: string): DocGitDates | undefined {
	if (!filePath) return undefined;
	return getGitDatesMap().get(normalizeDocPath(filePath));
}
