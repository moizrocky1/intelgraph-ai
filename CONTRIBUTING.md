# Contributing to IntelGraph

You don't need to write code to help. [Request a feature](https://github.com/moizrocky1/intelgraph-ai/issues/new?template=feature_request.yml) or [report a problem](https://github.com/moizrocky1/intelgraph-ai/issues/new?template=bug_report.yml). A short example and your expected result help me reproduce the issue. Please check [existing issues](https://github.com/moizrocky1/intelgraph-ai/issues) first.

## Run the project locally

Use Node.js 24.12+ and run `npm ci` from the repository root. Start development with `npm run dev` and refresh after edits. Stop the development server before testing the production build.

```sh
npm test
npm run evaluate
npm run build
npx playwright install chromium
npm start
```

In a second terminal in the same folder, run `npm run smoke`. It uses an isolated browser profile and saves screenshots under /tmp. See the [checks workflow](.github/workflows/checks.yml) for the Linux setup.

## Send a change

1. Fork the project and create a branch for one change.
2. Keep domain rules under `src/core` and orchestration under `src/application`. Put browser and network dependencies in adapters. See the [design brief](docs/DESIGN.md).
3. For a new check, add a test that catches the error and a case that should remain unflagged. Include publication dates, links and section or table names for new reference notes.
4. Run the checks above. Open a pull request explaining the problem, how you tested it and any remaining limitations. For interface changes, use screenshots with fictional data.

Never post private drafts, access tokens or full research exports. For security issues, contact the maintainer privately using a contact method on the [maintainer profile](https://github.com/moizrocky1) if available. Keep sensitive details out of public issues.
