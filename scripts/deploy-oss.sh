#!/bin/sh
# Uploads the built site to Aliyun OSS (or any S3-compatible store) with rclone.
#
# Only changed files are uploaded: rclone --checksum compares each file's MD5 with
# the object's ETag. Upload order keeps the live site consistent: hashed assets
# first, HTML last, then stale files are deleted.
#
# Required environment:
#   REMOTE                   rclone path of the bucket, e.g. "oss:my-bucket"
#                            (the remote itself is configured via RCLONE_CONFIG_* variables)
# Optional environment:
#   DIST_DIR                 build output directory (default: dist)
#   FULL_UPLOAD              "true" re-uploads every file, even unchanged ones
#   ASTRO_BUNDLE_RETENTION   keep unused _astro/ bundles this long (default: 30d)
#   CACHE_IMMUTABLE          Cache-Control for _astro/* (hashed file names)
#   CACHE_MEDIA              Cache-Control for images/ and bgms/
#   CACHE_REVALIDATE         Cache-Control for HTML and everything else
set -eu

: "${REMOTE:?REMOTE must be set, e.g. oss:bucket-name}"
REMOTE="${REMOTE%/}"
DIST_DIR="${DIST_DIR:-dist}"
FULL_UPLOAD="${FULL_UPLOAD:-false}"
ASTRO_BUNDLE_RETENTION="${ASTRO_BUNDLE_RETENTION:-30d}"
CACHE_IMMUTABLE="${CACHE_IMMUTABLE:-public, max-age=31536000, immutable}"
CACHE_MEDIA="${CACHE_MEDIA:-public, max-age=604800}"
CACHE_REVALIDATE="${CACHE_REVALIDATE:-no-cache}"

# Shared rclone settings (documented RCLONE_<FLAG> environment variables).
export RCLONE_FAST_LIST=true
export RCLONE_TRANSFERS="${RCLONE_TRANSFERS:-16}"
export RCLONE_CHECKERS="${RCLONE_CHECKERS:-32}"
export RCLONE_STATS=30s
export RCLONE_STATS_ONE_LINE=true
export RCLONE_VERBOSE=1

if [ ! -d "$DIST_DIR/_astro" ]; then
	echo "error: $DIST_DIR/_astro not found; build the site first" >&2
	exit 1
fi

# Skipped (unchanged) files keep the Cache-Control they were uploaded with. When the
# cache policy changes, or on the first deploy with this script, re-upload everything
# once so every object gets the current headers. The policy is recorded in the bucket.
POLICY="v1|$CACHE_IMMUTABLE|$CACHE_MEDIA|$CACHE_REVALIDATE"
MARKER="$REMOTE/.deploy/cache-policy.txt"
remote_policy="$(rclone cat "$MARKER" 2>/dev/null || true)"

FORCE=""
if [ "$FULL_UPLOAD" = "true" ]; then
	echo "Full upload requested: re-uploading every file."
	FORCE="--ignore-times"
elif [ "$remote_policy" != "$POLICY" ]; then
	echo "Cache policy changed or not yet recorded: re-uploading every file once."
	FORCE="--ignore-times"
fi

upload() {
	cache_control="$1"
	shift
	# $FORCE is intentionally unquoted: it is either empty or a single flag.
	# shellcheck disable=SC2086
	rclone copy "$DIST_DIR" "$REMOTE" --checksum $FORCE \
		--header-upload "Cache-Control: $cache_control" "$@"
}

echo "==> 1/7 Hashed build assets (_astro/)"
upload "$CACHE_IMMUTABLE" --include "/_astro/**"

echo "==> 2/7 Checking every _astro/ file is in place before publishing HTML"
rclone check "$DIST_DIR/_astro" "$REMOTE/_astro" --one-way

echo "==> 3/7 Images and music"
upload "$CACHE_MEDIA" --include "/images/**" --include "/bgms/**"

echo "==> 4/7 Other files (search index, sitemap, robots.txt, ...)"
upload "$CACHE_REVALIDATE" \
	--exclude "/_astro/**" --exclude "/images/**" --exclude "/bgms/**" --exclude "*.html"

echo "==> 5/7 HTML pages"
upload "$CACHE_REVALIDATE" --include "*.html"

echo "==> 6/7 Deleting files that are no longer in the build"
# Uploads nothing (--ignore-existing); excluded paths are never deleted. _astro/ is
# kept here so HTML still cached by browsers or the CDN keeps its styles.
rclone sync "$DIST_DIR" "$REMOTE" --checksum --ignore-existing \
	--exclude "/_astro/**" --exclude "/.deploy/**"

echo "==> 7/7 Pruning unused _astro/ bundles older than $ASTRO_BUNDLE_RETENTION"
current_list="$(mktemp)"
trap 'rm -f "$current_list"' EXIT
ls "$DIST_DIR/_astro" > "$current_list"
if grep -q '[][*?{}\\]' "$current_list"; then
	# Names are used as filter patterns; skip rather than risk deleting live files.
	echo "warning: unexpected characters in _astro/ file names; skipping prune" >&2
else
	rclone delete "$REMOTE/_astro" --min-age "$ASTRO_BUNDLE_RETENTION" \
		--exclude-from "$current_list"
fi

printf '%s\n' "$POLICY" | rclone rcat "$MARKER"
echo "==> Done"
