#!/bin/sh
# Read-only external sampler for the exact Chromium executable (not a service).
# Usage: sh measure-webos.sh /absolute/.../com.local.khronlive[.lab]/browser/chrome 10 720 > trial.tsv
# No URLs, command lines, logs, network, GPU guesses, or profile reads/writes.
set -eu
[ "$#" -eq 3 ] || { echo "usage: $0 /absolute/app/browser/chrome interval_seconds samples" >&2; exit 64; }
exe=$1; interval=$2; samples=$3
case "$exe" in /*/com.local.khronlive/browser/chrome|/*/com.local.khronlive.lab/browser/chrome) ;; *) echo "not an Epic browser path" >&2;exit 64;; esac
uint(){ case "$1" in ''|*[!0-9]*|0[0-9]*) return 1;; *) [ "${#1}" -le 15 ];; esac; }
uint "$interval" && [ "$interval" -ge 5 ] && [ "$interval" -le 60 ] || { echo "interval 5..60 seconds" >&2;exit 64; }
uint "$samples" && [ "$samples" -ge 1 ] && [ "$samples" -le 720 ] || { echo "samples 1..720" >&2;exit 64; }
[ -f "$exe" ] && [ -x "$exe" ] || { echo "exact browser unavailable" >&2;exit 66; }
label=stable;case "$exe" in */com.local.khronlive.lab/*) label=lab;;esac
proc=${EPIC_PROC_FIXTURE:-/proc}
printf 'EPIC_METRICS\t2\t%s\t%s\n' "$label" "$interval"
i=1
while [ "$i" -le "$samples" ]; do
  uptime=NA; read -r uptime _ < "$proc/uptime" || uptime=NA
  total=NA
  if read -r tag user nice sys idle wait irq soft steal _ < "$proc/stat" && [ "$tag" = cpu ]; then
    ok=1;for n in "$user" "$nice" "$sys" "$idle" "$wait" "$irq" "$soft" "$steal";do uint "$n" || ok=0;done
    [ "$ok" = 0 ] || total=$((user+nice+sys+idle+wait+irq+soft+steal))
  fi
  avail=NA; mem=NA; swap=NA; swap_total=NA
  while read -r k n unit _; do
    [ "$unit" = kB ] && uint "$n" || continue
    case "$k" in MemAvailable:) avail=$n;; MemTotal:) mem=$n;; SwapFree:) swap=$n;; SwapTotal:) swap_total=$n;; esac
  done < "$proc/meminfo"
  # System-wide counters, not attributed to this browser. No assumption
  # about kernel page size; report pages/second, not MB/s.
  in_pages=NA; out_pages=NA; psi_full=NA
  if [ -r "$proc/vmstat" ]; then
    while read -r k n _; do
      uint "$n" || continue
      case "$k" in pswpin) in_pages=$n;; pswpout) out_pages=$n;; esac
    done < "$proc/vmstat"
  fi
  if [ -r "$proc/pressure/memory" ]; then
    while read -r kind _ _ _ counter _; do
      [ "$kind" = full ] || continue
      case "$counter" in total=*) n=${counter#total=}; uint "$n" && psi_full=$n;; esac
    done < "$proc/pressure/memory"
  fi
  printf 'S\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$i" "$uptime" "$total" "$avail" "$mem" "$swap" "$swap_total" "$in_pages" "$out_pages" "$psi_full" 
  for dir in "$proc"/[0-9]*;do
    [ "$dir/exe" -ef "$exe" ] || continue
    read -r stat < "$dir/stat" 2>/dev/null || continue
    # comm can contain spaces/parentheses; use the last closing delimiter.
    set -- ${stat##*) }
    [ "$#" -ge 20 ] || continue
    u=${12};s=${13};start=${20}; uint "$u" && uint "$s" && uint "$start" || continue
    rss=NA;sw=NA
    while read -r k n unit _;do
      [ "$unit" = kB ] && uint "$n" || continue
      case "$k" in VmRSS:) rss=$n;; VmSwap:) sw=$n;;esac
    done < "$dir/status" 2>/dev/null || :
    # Re-check identity after reading to reject PID reuse/exit during scan.
    [ "$dir/exe" -ef "$exe" ] || continue
    read -r stat < "$dir/stat" 2>/dev/null || continue
    set -- ${stat##*) }; [ "$#" -ge 20 ] && [ "${20}" = "$start" ] || continue
    printf 'P\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$i" "${dir##*/}" "$start" "$u" "$s" "$rss" "$sw"
  done
  printf 'E\t%s\n' "$i"
  i=$((i+1));[ "$i" -gt "$samples" ] || sleep "$interval"
done
