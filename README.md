# IntelGraph AI

**Check the numbers in a draft and see what the sources actually support.**

A conversion rate goes from 20% to 25%. Can you write that it “grew by 5%”? The increase was **5 percentage points**, or **25% relative growth**. IntelGraph catches that mistake and shows the math. For claims that need more than arithmetic, you can inspect the source, revise the sentence and export the review.

[Get started](#get-started) · [User guide](docs/GUIDE.md) · [Command line](#check-a-file-in-the-terminal) · [Request a feature](https://github.com/moizrocky1/intelgraph-ai/issues/new?template=feature_request.yml)

![IntelGraph showing a draft claim, a suggested correction and the survey evidence behind it](docs/review.png)

## Who it's for

| If you… | Start here |
| --- | --- |
| Write articles, newsletters or campaign reports | **Verify** a draft and compare each flagged sentence with its evidence. |
| Research a market or prepare a pitch | **Discover** relevant passages, then use **Challenge** to look for counterevidence. |
| Maintain reports that reuse the same sources | **Watchlist** can flag changes while the app is open. |
| Review Markdown or text in a development workflow | **CLI** checks percentage comparisons offline and can fail a build when it finds an error. |

IntelGraph is a single-user beta that runs on your computer. GitHub hosts the source code. You can try the examples without an account, API key or AI model.

## Get started

1. Install [Node.js](https://nodejs.org/en/download) **24.12 or newer**. It includes npm. Check your version with `node -v`.
2. [Download the ZIP](https://github.com/moizrocky1/intelgraph-ai/archive/refs/heads/main.zip), extract it and open a terminal in the folder containing `package.json`. If you use Git, run the following instead.

   ```sh
   git clone https://github.com/moizrocky1/intelgraph-ai.git
   cd intelgraph-ai
   ```

3. Run these commands one at a time. The first downloads the dependencies. The second builds the interface. The last starts the local server.

   ```sh
   npm ci
   npm run build
   npm start
   ```

4. Open [http://localhost:4173](http://localhost:4173) in your browser. Keep the terminal open. Press **Ctrl+C** there to stop the app. Next time, run only `npm start` from the same folder.

> **Working with private material?** Web search starts enabled. Turn **Web** off before running a check and use local files. URL imports still contact the specified site. [See what leaves your device](docs/GUIDE.md#privacy-and-storage).

## Your first review

1. In **Library**, open **AI adoption among developers**. Select “84% of developers use AI tools daily.”
2. Read **Evidence**. The [2025 survey](https://survey.stackoverflow.co/2025/ai) combines use and planned use for the 84% figure. The daily figure is 51% for professional developers surveyed. Both the behavior and the group matter.
3. Choose **Apply edit** and open **Draft**. Check the revised wording and select **Copy draft**. For a report with citations, choose **Export → Markdown report**.

Now select **New research → Verify** to paste your own text. Use the paperclip to open a document or attach supporting evidence. To start with a question, switch to **Discover**.

[See the workspace](docs/workspace.png) · [Mobile layout](docs/mobile.png) · [Walk through every workflow](docs/GUIDE.md) · [Setup and troubleshooting](docs/GUIDE.md#troubleshooting)

## Check a file in the terminal

With Node installed and the project downloaded, you can skip npm, the browser and the model. From the project folder, run the [sample brief](examples/brief.md).

```sh
node src/cli.ts examples/brief.md
```

The first of three comparisons contains a deliberate error.

```text
examples/brief.md:3:1  ERROR  Trial conversion rose by 5% from 20% to 25%.
  25% − 20% = 5 percentage points. Relative change is 25%. This checks the arithmetic only.
```

Change “5%” to “5 percentage points” and run it again. The error should disappear. [See JSON output, standard input and CI exit codes](docs/GUIDE.md#command-line).

## How much can I trust the results?

The arithmetic checker handles specific English percentage comparisons. The workspace also checks passage matches and includes a small set of rules for [historical examples](src/core/catalog.ts). With [optional Ollama analysis](docs/GUIDE.md#optional-local-ai), it can assess other claims against retrieved material. **Needs evidence** means the available material was insufficient. Before publishing, read the original source and check the dates, population and units yourself.

The [12 development cases](evaluation/claims.json) helped shape the rules. They don't establish accuracy on unseen documents. [Architecture](docs/DESIGN.md) · [Tests and contributions](CONTRIBUTING.md) · [License](LICENSE)

## What would make this more useful?

If there's a feature you'd like me to build, [send me a feature request](https://github.com/moizrocky1/intelgraph-ai/issues/new?template=feature_request.yml). Tell me what you were trying to do and show me what a helpful result would look like. A made-up example is perfect.

Found a wrong verdict or something broken? [Report a problem](https://github.com/moizrocky1/intelgraph-ai/issues/new?template=bug_report.yml). Issues are public, so please leave out private drafts, personal details and API keys.
