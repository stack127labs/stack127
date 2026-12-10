#!/bin/sh
# Run one ad-network job against production. Usage: run-job.sh <job> [refresh.mjs options]
# Only sync holds a database lock (refresh.mjs exits 75 when it is taken). Daily and
# weekly jobs retry their sync for up to 6 hours. Hourly jobs never wait: the check-tier
# runners and seller-file reads only write SQLite, and the hourly sync job publishes
# them; if its lock is taken, the sync that holds it or the next hour's sync sends the rows.
set -u
job=$1; shift
case "$job" in
  sync|discovery-sellers|verification|verification-*) hourly=1 ;;
  *) hourly= ;;
esac
# Fail visibly even after a hard-killed updater has released its OS locks.
if [ -e /srv/stack127-data/checkout/update-in-progress ]; then
  exec >>"/srv/stack127-data/logs/$job.log" 2>&1
  echo "== $(date -u +%FT%TZ) start $job $*"
  echo 'ERROR: checkout update in progress or interrupted'
  echo "== $(date -u +%FT%TZ) end $job exit 1"
  exit 1
fi
cd /srv/stack127 || exit 1
set -a; . /srv/stack127-data/ad-networks.env; set +a
pending=/tmp/adn-pending-$job-$$
exec >>"/srv/stack127-data/logs/$job.log" 2>&1
if [ -z "$hourly" ]; then
  trap 'rm -f "$pending"' 0
  trap 'exit 130' INT
  trap 'exit 143' TERM
  printf '%s\n' "$$" > "$pending" || exit 1
fi
echo "== $(date -u +%FT%TZ) start $job $*"
tries=0
sync_only=
while :; do
  rc=0
  nice -n 10 flock -n -E 76 "/tmp/adn-$job.lock" sh -c '[ ! -e /srv/stack127-data/checkout/update-in-progress ] || { echo "ERROR: checkout update in progress or interrupted"; exit 1; }; exec "$@"' sh node --no-warnings --experimental-strip-types scripts/ad-networks/refresh.mjs \
    --job "$job" --environment production --confirm stack127-production --apply \
    --local-database "$AD_NETWORK_DB_PATH" --state-directory "$AD_NETWORKS_STATE_DIRECTORY" $sync_only "$@" || rc=$?
  [ "$rc" = 76 ] && { echo "already running"; break; }
  [ "$rc" = 75 ] && [ -z "$hourly" ] && [ "$tries" -lt 360 ] || break
  sync_only=--sync-only
  tries=$((tries + 1)); sleep 60
done
echo "== $(date -u +%FT%TZ) end $job exit $rc"
exit $rc
