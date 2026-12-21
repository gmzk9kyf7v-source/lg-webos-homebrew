# Only sourced by Epic Live LAB; no command is evaluated from media.opts.
lab_load_options() {
    # cnrun's native parser reads at most 255 bytes. Disable all LAB opt-ins
    # rather than disagree with it over a truncated or unreadable file.
    LAB_OPTIONS= LAB_OPTIONS_VALID=1
    [ -e "$T/media.opts" ] || return 0
    [ -f "$T/media.opts" ] && [ -r "$T/media.opts" ] || { LAB_OPTIONS_VALID=0; return 0; }
    # Snapshot one read in private RAM; never compare lengths from two
    # independent reads of the editable file. Reject truncation/NUL.
    copy="$T/.lab-options.$$"
    if ! (umask 077; LC_ALL=C head -c 256 "$T/media.opts" > "$copy"); then
        rm -f "$copy"; LAB_OPTIONS_VALID=0; return 0
    fi
    size=$(LC_ALL=C wc -c < "$copy")
    raw=$(cat "$copy"; printf '.')
    rm -f "$copy"
    case "$size" in ''|*[!0-9[:space:]]*) LAB_OPTIONS_VALID=0; return 0;; esac
    [ "$size" -le 255 ] 2>/dev/null || { LAB_OPTIONS_VALID=0; return 0; }
    raw=${raw%.}
    actual=$(printf '%s' "$raw" | LC_ALL=C wc -c)
    [ "$actual" -eq "$size" ] 2>/dev/null || { LAB_OPTIONS_VALID=0; return 0; }
    LAB_OPTIONS=$raw
}

lab_option() {
    [ "${LAB_OPTIONS_VALID:-0}" = 1 ] || return 0
    # Conflicting or malformed repeated values are ambiguous; fail closed.
    values=$(printf '%s\n' "$LAB_OPTIONS" | sed -n "s/^$1=//p" | LC_ALL=C sort -u)
    [ -n "$values" ] || return 0
    case "$values" in *'
'*) return 0;; esac
    printf '%s\n' "$values" | sed -n "s/^\\($2\\)$/\\1/p"
}
# These inherited shell-only options are read from the same validated snapshot.
# Native cnrun has already read its own options; its native parser is unchanged.
lab_boot_options() {
    LAB_GUARD=$(lab_option guard 'on\|off')
    LAB_PRESSURE=$(lab_option mempressure 'on\|off')
    LAB_WEBGPU=$(lab_option webgpu 'on\|off')
    LAB_OMNI=$(lab_option omnibox 'lite\|full')
    LAB_JS=$(lab_option js 'lite\|full')
    LAB_LANG=$(lab_option language 'es\|en-US')
}
lab_rank() { case "$1" in full) echo 0;; medium) echo 1;; saver) echo 2;; *) echo -1;; esac; }
lab_name() { case "$1" in 0) echo full;; 1) echo medium;; 2) echo saver;; *) echo legacy;; esac; }
lab_need() { case "$1" in 0) echo 300;; 1) echo 220;; *) echo 0;; esac; }
lab_state() { [ -f "$S/lab-memprofile" ] && [ ! -L "$S/lab-memprofile" ] || return 0; sed -n "s/^$1=//p" "$S/lab-memprofile" 2>/dev/null | head -n 1; }
# Only an ordinary file (or a missing path) can hold a state snapshot.
# In particular, mv accepts a directory destination and can falsely report
# success while placing the temporary file inside it.
lab_regular_or_absent() {
    [ ! -L "$1" ] && { [ ! -e "$1" ] || [ -f "$1" ]; }
}
lab_atomic_text() (
    output=$1; content=$2
    lab_regular_or_absent "$output" || exit 1
    [ ! -f "$output" ] || [ "$(cat "$output")" != "$content" ] || exit 0
    temp=$output.lab.$$
    rm -f "$temp" || exit 1
    (umask 077; printf '%s\n' "$content" > "$temp") &&
      lab_regular_or_absent "$output" && mv -f "$temp" "$output" &&
      [ -f "$output" ] && [ ! -L "$output" ] &&
      [ "$(cat "$output")" = "$content" ] && exit 0
    rm -f "$temp"; exit 1
)
lab_save_state() {
    state=$(printf 'mode=%s\nlevel=%s\nlow=%s\nreset=%s\ntotal=%s' "$1" "$2" "$3" "$4" "$5")
    lab_atomic_text "$S/lab-memprofile" "$state"
}

# Move only this LAB's RAM profile, and never publish a partially copied
# Default directory. Copy to a reserved path on the same filesystem, then
# remove ONLY an empty destination and rename the complete staged tree.
# The RAM original remains intact on copy/rename/precondition failure.
lab_move_ram_profile() (
    [ "$S" != "$T" ] && [ ! -d "$S/profile/Default" ] || exit 0
    stage=$S/.lab-profile-new
    # After power loss RAM may be gone. An orphaned stage is untrusted but
    # could contain the only surviving copy: refuse to erase or auto-promote.
    if [ ! -d "$T/profile/Default" ]; then
        [ ! -e "$stage" ] && [ ! -L "$stage" ]; exit $?
    fi
    [ ! -L "$T/profile" ] && [ ! -L "$T/profile/Default" ] &&
      [ ! -L "$S" ] && [ ! -L "$S/profile" ] || exit 1
    rm -rf "$stage" && mkdir -m 700 "$stage" || exit 1
    if ! cp -a "$T/profile/." "$stage" || [ ! -d "$stage/Default" ]; then
        rm -rf "$stage"; exit 1
    fi
    if ! rmdir "$S/profile" || [ -e "$S/profile" ] || [ -L "$S/profile" ]; then
        rm -rf "$stage"; exit 1
    fi
    if ! mv "$stage" "$S/profile" || [ ! -d "$S/profile/Default" ] || [ -d "$S/profile/.lab-profile-new" ]; then
        rm -rf "$stage"
        # Restore the empty placeholder only if there is no replacement.
        [ -e "$S/profile" ] || mkdir -m 700 "$S/profile"
        exit 1
    fi
    rm -rf "$T/profile" || :
    exit 0
)
# Explicit removal of a reserved old link prevents ln -sf from following
# a directory (or a symlink to a directory) and reporting false success.
lab_link_sample() (
    rm -f "$2" && ln -s "$1" "$2" && [ -L "$2" ]
)
lab_profile() {
    LAB_PROFILE=legacy LAB_REASON=baseline
    LAB_REQUEST=$(lab_option memprofile 'legacy\|auto\|full\|medium\|saver')
    case "$LAB_REQUEST" in
      full|medium|saver)
        LAB_PROFILE=$LAB_REQUEST LAB_REASON=manual
        lab_save_state manual "$LAB_PROFILE" 0 '' '' || LAB_REASON=manual-state-write-failed
        return;;
      auto) ;;
      *)
        # Preserve state on invalid input. An explicit return to legacy resets
        # Auto on the next entry; no write on an untouched default profile.
        if [ "$LAB_REQUEST" = legacy ] || { [ "${LAB_OPTIONS_VALID:-0}" = 1 ] && [ -f "$S/lab-memprofile" ] && ! printf '%s\n' "$LAB_OPTIONS" | grep -q '^memprofile='; }; then
            [ ! -f "$S/lab-memprofile" ] || lab_save_state legacy legacy 0 '' '' || LAB_REASON=legacy-state-write-failed
        fi
        return;;
    esac
    lab_regular_or_absent "$S/lab-memprofile" || { LAB_REASON=invalid-state; return; }
    if ! available_mb "$1"; then LAB_REASON=invalid-memory; return; fi
    LAB_TOTAL=$((total / 1024)); LAB_FREE=$a
    base=2
    [ "$LAB_TOTAL" -lt 1000 ] || base=1
    [ "$LAB_TOTAL" -lt 1700 ] || base=0
    level=$(lab_rank "$(lab_state level)")
    low=$(lab_state low); [ "$low" = 1 ] || low=0
    reset=$(lab_state reset)
    req=$(lab_option memreset '[0-9a-f]\{32\}')
    case "$reset" in *[!0-9a-f]*) reset=;; esac
    [ "${#reset}" = 32 ] || reset=
    if [ "$(lab_state mode)" != auto ] || [ "$(lab_state total)" != "$LAB_TOTAL" ] ||
       [ "$level" -lt "$base" ] || { [ -n "$req" ] && [ "$req" != "$reset" ]; }; then
        level=$base; low=0
    fi
    [ -z "$req" ] || reset=$req
    if [ "${CN_LOADER_RETRY:-}" != 1 ]; then
        if [ "$level" -lt 2 ] && [ "$LAB_FREE" -lt "$(lab_need "$level")" ]; then
            if [ "$low" = 1 ]; then level=$((level + 1)); low=0; else low=1; fi
        else
            low=0
        fi
    fi
    LAB_PROFILE=$(lab_name "$level"); LAB_REASON=auto
    lab_save_state auto "$LAB_PROFILE" "$low" "$reset" "$LAB_TOTAL" || {
        LAB_PROFILE=legacy LAB_REASON=auto-state-write-failed
    }
}
lab_hdr() {
    CN_TV_HDR=0
    # Recognize the complete, successful, single-key config response; reject
    # unrelated/nested/duplicate keys, errors, incomplete JSON and stale files.
    # Other valid response shapes conservatively remain SDR pending LG testing.
    reply=${LAB_HDR_REPLY:-}
    if [ "$(lab_option hdr 'on\|off')" = on ] && [ "${CN_MEDIA_HDR:-}" = 1 ] &&
       [ "${CN_NDL_API:-}" = new ] && [ -n "$reply" ] && [ -f "$reply" ]; then
        size=$(LC_ALL=C head -c 2049 "$reply" | wc -c)
        if [ "$size" -le 2048 ] 2>/dev/null; then
            ws='[[:space:]]*'
            cap='"configs"'$ws':'$ws'\{'$ws'"tv\.model\.supportHDR"'$ws':'$ws'true'$ws'\}'
            ok='"returnValue"'$ws':'$ws'true'
            if LC_ALL=C tr '\n\r\t' '   ' < "$reply" | grep -Eq "^$ws\{$ws($ok$ws,$ws$cap|$cap$ws,$ws$ok)$ws\}$ws\$"; then
                CN_TV_HDR=1
            fi
        fi
    fi
    export CN_TV_HDR
}
lab_audio() {
    # Only the native launcher's exact list may advertise new Dolby codecs.
    [ "$(lab_option dolby 'on\|off')" = on ] && [ "${CN_NDL_API:-}" = new ] || {
        if [ -n "${CN_MEDIA_ES_AUDIO:-}" ]; then
            audio=
            case ",$CN_MEDIA_ES_AUDIO," in *,aac,*) audio=aac;; esac
            case ",$CN_MEDIA_ES_AUDIO," in *,opus,*) audio=${audio:+$audio,}opus;; esac
            CN_MEDIA_ES_AUDIO=$audio
            export CN_MEDIA_ES_AUDIO
        fi
    }
}
lab_maintenance() {
    LAB_MAINTENANCE=classic
    [ "$(lab_option maintenance 'classic\|adaptive')" != adaptive ] || LAB_MAINTENANCE=adaptive
}
lab_start_page() {
    # Never replace a target supplied by webOS or user-defined session restore.
    # The startpage choice is independent of the optional new-tab override.
    [ -z "$URL" ] && [ -z "$FULL" ] || return 0
    case "${RESTORE:-}" in ''|5) ;; *) return 0;; esac
    [ "$(lab_option startpage 'classic\|lite')" = lite ] || return 0
    [ "$TVT" = ikkplgnegbekkbamfelhaeahnaddgnma ] || return 0
    URL=chrome-extension://$TVT/home.html
}
lab_native_options() {
    # 0080 cannot safely filter Epic's rich/stale pressure samples.
    unset CN_TVTOOLS_MEMORY CN_WEBOS_NAV_RECLAIM
    LAB_STORAGE= LAB_NTP_OFF=
    [ "$(lab_option storage 'separate\|in-process')" != in-process ] || LAB_STORAGE=--webos-in-process-storage
    [ "$(lab_option navtrim 'on\|off')" != on ] || export CN_WEBOS_NAV_RECLAIM=1
    # Preserve explicit native pressure-disable test override; never re-enable
    # a timed purge when the original setting disabled it.
    if [ "$(lab_option cachetrim 'legacy\|saver')" = saver ] && [ "${CN_MEM_PURGE_MB:-}" != 1 ] && [ "${CN_MEM_CRITICAL_MB:-}" != 1 ]; then
        export CN_MEM_PURGE_MB=250
    fi
    case "$(lab_option newtab 'classic\|lite\|home')" in
        lite|home) LAB_NTP_OFF=,NtpOneGoogleBar,NtpFooter;;
        classic) ;;
        *) if ! printf '%s\n' "${LAB_OPTIONS:-}" | grep -q '^newtab='; then
               case "${LAB_PROFILE:-legacy}" in medium|saver) LAB_NTP_OFF=,NtpOneGoogleBar,NtpFooter;; esac
           fi;;
    esac
    lab_hdr
    lab_audio
}
# Only an exact opt-in selects the packaged new-tab variant. Compare the
# chosen manifest at every boot, even if the package version did not change.
lab_select_manifest() {
    LAB_MANIFEST=$D/ext/tvtools/manifest.json
    if [ "$(lab_option newtab 'classic\|lite\|home')" = home ]; then
        LAB_MANIFEST=$D/bin/lab-newtab.json
    fi
}
lab_stage_manifest() {
    [ "$LAB_MANIFEST" = "$D/bin/lab-newtab.json" ] || return 0
    [ -f "$LAB_MANIFEST" ] && [ ! -L "$LAB_MANIFEST" ] &&
      [ -d "$1" ] && [ ! -L "$1" ] &&
      [ -f "$1/manifest.json" ] && [ ! -L "$1/manifest.json" ] &&
      cp "$LAB_MANIFEST" "$1/manifest.json"
}
lab_extension_matches() {
    # Compare shipped code and UI, not session-generated hw/mem/settings files.
    target=$1
    [ -d "$target" ] && [ ! -L "$target" ] && [ -f "$target/manifest.json" ] && [ ! -L "$target/manifest.json" ] || return 1
    cmp -s "${LAB_MANIFEST:-$D/ext/tvtools/manifest.json}" "$target/manifest.json" &&
      [ -r "$target/worker-lab-0115.js" ] && [ -r "$target/trust-lab.js" ] && [ -r "$target/mutation-lab.js" ] &&
      [ -r "$target/lab-health-ui.js" ] && [ -r "$target/lab-config.js" ] && [ -r "$target/lab-home.html" ] || return 1
    [ -d "$target/icons" ] && [ ! -L "$target/icons" ] || return 1
    for resource in "$D/ext/tvtools/"*.js "$D/ext/tvtools/"*.html "$D/ext/tvtools/"*.css "$D/ext/tvtools/icons/"*.png; do
        relative=${resource#"$D/ext/tvtools/"}
        [ -f "$resource" ] && [ -f "$target/$relative" ] && [ ! -L "$target/$relative" ] &&
            cmp -s "$resource" "$target/$relative" || return 1
    done
}
lab_require_extension() {
    # Never boot LAB with an unrefreshable, incomplete or corrupted code overlay.
    [ "$EXT" = "$S/ext/tvtools" ] &&
      [ ! -L "$S/ext" ] && [ -f "$S/ext/.version" ] && [ ! -L "$S/ext/.version" ] &&
      [ "$(cat "$S/ext/.version" 2>/dev/null)" = "$V $X" ] &&
      lab_extension_matches "$EXT" &&
      (umask 077; : > "$EXT/.lab-writable.$$") &&
      rm -f "$EXT/.lab-writable.$$"
}
lab_write_hw() {
    lab_atomic_text "$EXT/hw.json" "$1"
}
