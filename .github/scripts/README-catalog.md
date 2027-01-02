# Homebrew catalog verification

`repo.json` lists the published entries. `active-catalog-policy.json` is the
explicit authorization for the active apps, their publication branches, naming
conventions, and retired apps. The approved set and the catalog must match
exactly; this prevents accidental retirement or re-publication.

Regular numerical version updates do not require changes to the validator or
policy when the ID, publication branch and naming convention remain unchanged.
If an independent edition is added, removed, or moves branch, update the policy
and catalog together in the same commit, after publishing its artifacts.

The validator reads the actual public raw URLs used by Homebrew and verifies
the matching branch, version, title, source ZIP, icon, SHA-256, byte length,
IPK structure, control metadata, application and private service identities.
It never runs code from packages or writes to the published files. The source
ZIP check verifies availability and archive format, not a byte-for-byte build
from sources. Downloads retry transient failures at most twice; actual missing
or invalid artifacts still fail the check.

Before publishing changes to the checker, run:

    python3 -m unittest discover -s .github/scripts -p 'test_*.py' -v
    python3 .github/scripts/validate-catalog.py

The second command requires network access to the public repository. GitHub
Actions runs both commands automatically on relevant main-branch changes.
A green workflow validates distribution integrity, not physical TV playback.

For new releases, set `fileNaming` to `appId` to require canonical,
unescaped download paths named `<app-id>_<version>_all.ipk` and
`<app-id>_<version>_Fuentes.zip`. Older policies use the legacy display-name
format by default. Switching references does not require changing IPK bytes.
Retired catalog entries remain archived on their previous publication branches.
