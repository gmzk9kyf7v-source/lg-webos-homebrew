#!/usr/bin/env python3
"""Fault-inject the generated startup script using disposable lab directories."""
import json, os, pathlib, shutil, subprocess, sys, tempfile
lab=pathlib.Path(sys.argv[1])
run=(lab/'overlay/bin/run.sh').read_text()
opts=(lab/'overlay/bin/lab-options.sh').read_text()
move=run[run.index('# one-time move of a profile made by older versions in /tmp'):run.index('# after the move:')]
with tempfile.TemporaryDirectory() as d:
    root=pathlib.Path(d)
    T=root/'ram';S=root/'flash';EXT=S/'ext/tvtools'
    env={**os.environ,'T':str(T),'S':str(S),'EXT':str(EXT)}
    def shell(cmd, prefix=''):
        return subprocess.run(['sh','-c',opts+'\n'+prefix+'\n'+cmd],env=env,text=True,capture_output=True,timeout=10)
    def reset():
        for p in (T,S):
            if p.exists():shutil.rmtree(p)
            p.mkdir()
        (T/'profile/Default').mkdir(parents=True)
        (T/'profile/Default/Bookmarks').write_text('original bookmark')
        (T/'profile/Default/Preferences').write_text('original preferences')
        (S/'profile').mkdir()
    reset()
    # Disk full or interrupted copy can create a Default directory before
    # reporting failure. It must not be eligible as the next real profile.
    r=shell(move, 'cp(){ mkdir -p "$3/Default"; echo partial > "$3/Default/Bookmarks"; return 1; }')
    assert not (S/'profile/Default').exists(), 'partial copy published as real profile'
    assert (T/'profile/Default/Bookmarks').read_text()=='original bookmark'
    assert r.returncode==78, (r.returncode,r.stderr)
    assert 'profile move failed' in (T/'start-check.log').read_text()
    # A retry starts from clean staging and commits the complete profile.
    r=shell(move);assert r.returncode==0,r.stderr
    assert (S/'profile/Default/Bookmarks').read_text()=='original bookmark'
    assert (S/'profile/Default/Preferences').read_text()=='original preferences'
    assert not (T/'profile').exists()
    # Commit rename failure: never delete the only copy.
    reset()
    r=shell(move, 'mv(){ return 1; }')
    assert r.returncode==78 and not (S/'profile/Default').exists()
    assert (T/'profile/Default/Preferences').read_text()=='original preferences'
    assert shell(move).returncode==0
    # Existing unknown content is never displaced. A real existing profile wins.
    reset();(S/'profile/Local State').write_text('keep')
    r=shell(move);assert r.returncode==78
    assert (S/'profile/Local State').read_text()=='keep'
    assert (T/'profile/Default/Bookmarks').exists()
    (S/'profile/Default').mkdir()
    (S/'profile/Default/Bookmarks').write_text('persistent bookmark')
    assert shell(move).returncode==0
    assert (S/'profile/Default/Bookmarks').read_text()=='persistent bookmark'
    assert (T/'profile/Default/Bookmarks').exists()
    # Interruption while staging: stale partial bytes are replaced only when
    # the complete original is available. If RAM is gone, preserve the
    # orphan rather than starting a blank profile or promoting unknown data.
    reset()
    stale=S/'.lab-profile-new/Default';stale.mkdir(parents=True)
    (stale/'Bookmarks').write_text('partial')
    assert shell(move).returncode==0
    assert (S/'profile/Default/Bookmarks').read_text()=='original bookmark'
    reset();shutil.rmtree(T/'profile')
    stale=S/'.lab-profile-new/Default';stale.mkdir(parents=True)
    (stale/'Bookmarks').write_text('possible recovery data')
    assert shell(move).returncode==78
    assert (stale/'Bookmarks').read_text()=='possible recovery data'
    assert not (S/'profile/Default').exists()
    shutil.rmtree(S/'.lab-profile-new')
    assert shell(move).returncode==0
    # A filesystem object other than a regular file must not masquerade as
    # success or trap a reader on a FIFO.
    EXT.mkdir(parents=True)
    (EXT/'hw.json').mkdir()
    r=shell("lab_write_hw '{\"hardware\":true}'")
    assert r.returncode!=0 and not list((EXT/'hw.json').iterdir()),'directory treated as hardware snapshot'
    (EXT/'hw.json').rmdir()
    outside=root/'unrelated';outside.write_text('untouched')
    (EXT/'hw.json').symlink_to(outside)
    assert shell("lab_write_hw '{\"hardware\":true}'").returncode!=0 and outside.read_text()=='untouched'
    (EXT/'hw.json').unlink();os.mkfifo(EXT/'hw.json')
    assert shell("lab_write_hw '{\"hardware\":true}'").returncode!=0
    (EXT/'hw.json').unlink()
    assert shell("lab_write_hw '{\"hardware\":true}'").returncode==0
    assert json.loads((EXT/'hw.json').read_text())=={'hardware':True}
    old=(EXT/'hw.json').read_bytes()
    assert shell("lab_write_hw '{\"hardware\":false}'",'mv(){ return 1; }').returncode!=0
    assert (EXT/'hw.json').read_bytes()==old and not list(EXT.glob('*.lab.*'))
    # Links can point at actual files only; a directory is not a successful link.
    (EXT/'mem.json').mkdir()
    assert shell('lab_link_sample "$T/mem.json" "$EXT/mem.json"').returncode!=0
    assert not list((EXT/'mem.json').iterdir())
    (EXT/'mem.json').rmdir();outside_dir=root/'external-dir';outside_dir.mkdir()
    (EXT/'mem.json').symlink_to(outside_dir)
    assert shell('lab_link_sample "$T/mem.json" "$EXT/mem.json"').returncode==0
    assert (EXT/'mem.json').is_symlink() and (EXT/'mem.json').readlink()==T/'mem.json'
    assert not list(outside_dir.iterdir())
    # Corrupted state destination must fail rather than report success.
    (S/'lab-memprofile').mkdir()
    assert shell("lab_save_state auto full 0 '' 1800").returncode!=0
    assert not list((S/'lab-memprofile').iterdir())
print('PASS LAB startup: partial profile copy, failed commit, retry, existing data, atomic state and hardware publication, malformed paths and sample links')
