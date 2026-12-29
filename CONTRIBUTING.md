# Contributing to Response Time Checker

Use Node 24 and npm ci. Work on a topic branch. Start with a failing case in tests/check.mjs and include the smallest input that demonstrates the issue. Preserve the durationUs contract and document breaking changes.

Run npm test and npm run bench. The test command builds strict declarations and enforces 86% line coverage across compiled source. Keep reference logic independent. For algorithm changes compare outputs on duplicates and boundary inputs, include timings and disclose regressions.

Open a pull request with the decision, alternatives, test evidence and relevant screenshots. Use only synthetic examples. Maintainers should review API compatibility, memory bounds and worker cancellation before merging. For a release, update the version and lockfile, test a clean build, tag the reviewed commit and deploy from main.
