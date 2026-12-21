# Only sourced by Epic Live LAB; no command is evaluated from media.opts.
lab_option() {
    # Last exact value wins; a malformed line does not become a shell argument.
    sed -n "s/^$1=\\($2\\)$/\\1/p" "$T/media.opts" 2>/dev/null | tail -n 1
}
lab_rank() { case "$1" in full) echo 0;; medium) echo 1;; saver) echo 2;; *) echo -1;; esac; }
lab_name() { case "$1" in 0) echo full;; 1) echo medium;; 2) echo saver;; *) echo legacy;; esac; }
lab_need() { case "$1" in 0) echo 300;; 1) echo 220;; *) echo 0;; esac; }
lab_state() { sed -n "s/^$1=//p" "$S/lab-memprofile" 2>/dev/null | head -n 1; }
lab_profile() {
    LAB_PROFILE=legacy LAB_REASON=baseline
    LAB_REQUEST=$(lab_option memprofile 'legacy\|auto\|full\|medium\|saver')
    case "$LAB_REQUEST" in
      full|medium|saver) LAB_PROFILE=$LAB_REQUEST LAB_REASON=manual; return;;
      auto) ;;
      *) return;;
    esac
    # available_mb is the stable validated sampler. Do not select or persist a
    # new memory profile on incomplete input; preserve the legacy policy.
    if ! available_mb "$1"; then LAB_REASON=invalid-memory; return; fi
    LAB_TOTAL=$((total / 1024)); LAB_FREE=$a
    base=2
    [ "$LAB_TOTAL" -lt 1000 ] || base=1
    [ "$LAB_TOTAL" -lt 1700 ] || base=0
    level=$(lab_rank "$(lab_state level)")
    low=$(lab_state low); [ "$low" = 1 ] || low=0
    reset=$(lab_state reset)
    req=$(lab_option memreset '[0-9a-f]\{32\}')
    if [ "$level" -lt "$base" ] || { [ -n "$req" ] && [ "$req" != "$reset" ]; }; then
        level=$base; low=0
    fi
    [ -z "$req" ] || reset=$req
    case "$reset" in *[!0-9a-f]*) reset=;; esac
    if [ "${CN_LOADER_RETRY:-}" != 1 ]; then
        if [ "$level" -lt 2 ] && [ "$LAB_FREE" -lt "$(lab_need "$level")" ]; then
            if [ "$low" = 1 ]; then level=$((level + 1)); low=0; else low=1; fi
        else
            low=0
        fi
    fi
    LAB_PROFILE=$(lab_name "$level"); LAB_REASON=auto
    # Consume reset and advance level in a single rename. No write when unchanged.
    state=$(printf 'level=%s\nlow=%s\nreset=%s' "$LAB_PROFILE" "$low" "$reset")
    if [ "$(cat "$S/lab-memprofile" 2>/dev/null)" != "$state" ]; then
        (umask 077; printf '%s\n' "$state" > "$S/lab-memprofile.tmp") &&
            mv -f "$S/lab-memprofile.tmp" "$S/lab-memprofile" || :
    fi
}
lab_hdr() {
    CN_TV_HDR=0
    # No force-on with unknown TV support. Cached capability is not trusted.
    if [ "$(lab_option hdr 'on\|off')" = on ] && [ "${CN_MEDIA_HDR:-}" = 1 ] &&
       [ "${CN_NDL_API:-}" = new ] &&
       grep -q '"tv.model.supportHDR"[[:space:]]*:[[:space:]]*true[[:space:]]*[,}]' "$T/hdr.reply" 2>/dev/null &&
       grep -q '"returnValue"[[:space:]]*:[[:space:]]*true[[:space:]]*[,}]' "$T/hdr.reply" 2>/dev/null; then
        CN_TV_HDR=1
    fi
    export CN_TV_HDR
}
lab_audio() {
    # Only remove newly advertised Dolby formats, never advertise a decoder
    # that the native launcher did not supply. Explicit opt-in for A/B tests.
    [ "$(lab_option dolby 'on\|off')" != on ] || return 0
    if [ -n "${CN_MEDIA_ES_AUDIO:-}" ]; then
        audio=
        oldifs=$IFS; IFS=,
        for codec in $CN_MEDIA_ES_AUDIO; do
            case "$codec" in aac|opus) audio=${audio:+$audio,}$codec;; esac
        done
        IFS=$oldifs
        CN_MEDIA_ES_AUDIO=$audio
        export CN_MEDIA_ES_AUDIO
    fi
}
lab_native_options() {
    # The 1.1.38 filtered alarm ignores Epic's richer and timestamped samples
    # and conflicts with recovery hysteresis. Never expose it in this phase.
    unset CN_TVTOOLS_MEMORY CN_WEBOS_NAV_RECLAIM
    LAB_STORAGE= LAB_NTP_OFF=
    [ "$(lab_option storage 'separate\|in-process')" != in-process ] || LAB_STORAGE=--webos-in-process-storage
    [ "$(lab_option navtrim 'on\|off')" != on ] || export CN_WEBOS_NAV_RECLAIM=1
    [ "$(lab_option cachetrim 'legacy\|saver')" != saver ] || export CN_MEM_PURGE_MB=250
    case "$(lab_option newtab 'classic\|lite')" in
        lite) LAB_NTP_OFF=,NtpOneGoogleBar,NtpFooter;;
    esac
    lab_hdr
    lab_audio
}
