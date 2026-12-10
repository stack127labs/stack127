#!/usr/bin/env python3
"""Change only the ad-network lines in the OVH crontab; every other line stays.

  cron-lines.py pause    comment out every active ad-network line (saves the crontab first)
  cron-lines.py install  replace all ad-network lines with the ones in crontab.txt
  cron-lines.py restore  put back the ad-network lines from the saved crontab

The first pause or install saves the whole crontab to
/srv/stack127-data/state/crontab-before-tiers.txt and never overwrites it.
"""
import pathlib
import subprocess
import sys

MARKER = b"/srv/stack127/scripts/ad-networks/ovh/run-job.sh "
PAUSE = b"# paused-for-tiers-release "
HERE = pathlib.Path(__file__).resolve().parent
SAVED = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else "/srv/stack127-data/state/crontab-before-tiers.txt")


def job_lines(text):
    return [line for line in text.splitlines(keepends=True) if MARKER in line]


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    if mode not in ("pause", "install", "restore"):
        sys.exit(__doc__)
    current = subprocess.check_output(["crontab", "-l"])
    if mode != "restore" and not SAVED.exists():
        SAVED.write_bytes(current)
    lines = current.splitlines(keepends=True)
    if mode == "pause":
        updated = [PAUSE + line if MARKER in line and not line.lstrip().startswith(b"#") else line for line in lines]
    else:
        source = (HERE / "crontab.txt").read_bytes() if mode == "install" else SAVED.read_bytes()
        wanted = [line if line.endswith(b"\n") else line + b"\n" for line in job_lines(source)
                  if mode == "restore" or not line.lstrip().startswith(b"#")]
        if not wanted:
            sys.exit("No ad-network lines found to install")
        first = next((index for index, line in enumerate(lines) if MARKER in line), len(lines))
        kept = [line for line in lines if MARKER not in line]
        updated = kept[:first] + wanted + kept[first:]
    updated = b"".join(updated)
    if subprocess.check_output(["crontab", "-l"]) != current:
        sys.exit("Crontab changed while editing; run again")
    subprocess.run(["crontab", "-"], input=updated, check=True)
    if subprocess.check_output(["crontab", "-l"]) != updated:
        sys.exit("Installed crontab differs from the intended one")
    sys.stdout.write(updated.decode())


main()
