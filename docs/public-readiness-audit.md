# Public-readiness audit

Audited on August 24, 2026, at commit `64b9811`, while the GitHub repository was private; this audit
did not change its visibility. The repository has since been made public, after the history and
advisory checks were re-run (section 7 of
[`openspec/changes/release-evergreen-preview/tasks.md`](../openspec/changes/release-evergreen-preview/tasks.md)).

| Area | Result | Evidence |
| --- | --- | --- |
| Secrets | Pass | The complete, non-shallow history and tracked tree contain no high-confidence AWS, Google, GitHub, OpenAI-style, or private-key pattern. |
| Private data | Pass | No credential, environment, key, certificate, database, dump, or backup artifact is tracked or present in 4,135 reviewed history objects. Existing architecture tests reject real-patient inputs and identifiers. |
| Repository license | Pass | `LICENSE` and `package.json` consistently declare MIT. GitHub recognizes the MIT license. |
| Dependency licenses | Pass | All 405 locked packages declare license metadata. The 6 shipped packages are MIT-licensed; build-only transitive licenses are classified and no AGPL, SSPL, BUSL, Commons Clause, Elastic 2.0, or unlicensed package is present. |
| Dependency advisories | Pass | `npm audit --json` reported 0 known vulnerabilities across 405 dependencies. |
| Contributor identity | Pass | The complete history contains 1 expected contributor name/email identity. It was reviewed as intentional public commit metadata. |

`npm run public-ready` repeats the tracked-tree, repository-license, and dependency-license gates in
CI. `npm run public-ready:history` additionally requires a complete clone and scans all reachable
history paths and content plus contributor metadata. `npm audit` remains a release-time network
check because advisory data changes independently of the repository.

This is a point-in-time readiness result, not permission to make the repository public. Repeat the
history and advisory checks immediately before any visibility change.

## Relationship to the publication decision

The decision to publish the corpus without clinical sign-off is recorded separately in
[`openspec/changes/release-evergreen-preview/`](../openspec/changes/release-evergreen-preview/) and
turns on clinical governance, not on this audit. This document covers only whether the repository is
safe to make public — secrets, private data, licensing, advisories, and contributor metadata — and
it neither authorizes nor blocks that decision. Both must hold before publication: a clean
readiness re-run, and the honesty surfaces the release gate requires.
