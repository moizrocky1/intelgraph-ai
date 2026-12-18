# Using IntelGraph AI

[Install and start](../README.md#get-started) · [Verify](#verify-a-draft) · [Discover](#research-a-question) · [Library](#organize-and-export) · [Watchlist](#watch-for-changes) · [CLI](#command-line) · [Settings](#optional-local-ai) · [Troubleshooting](#troubleshooting)

![IntelGraph home with Verify and Discover controls, file attachment and Web search](workspace.png)

## Choose a starting point

- **I already wrote something.** Pick **Verify** to check statements in a draft.
- **I have a question.** Pick **Discover** to collect source material and identify gaps.
- **I only need to check the math.** Run the [offline command](#command-line) on a text file.

On a phone-sized screen, open the menu at the top left for the sidebar. In the input box, **Enter** runs a check and **Shift+Enter** adds a new line. The up arrow starts research. The square button stops waiting for a result.

## Verify a draft

1. Select **New research → Verify**. For a quick offline check, turn **Web** off and paste this sentence.

   > Trial conversion rose by 5% from 20% to 25%.

2. Press **Enter**. The app should flag **Contradicted**. Subtracting 20 from 25 gives a change of five percentage points. Dividing the difference by 20 gives a relative increase of 25%.
3. Select the claim to read the explanation. **Edit wording → Save edit** lets you write “Trial conversion rose from 20% to 25%, a gain of 5 percentage points.” Use **Apply edit** when a proposed correction is available or **Undo** to restore the sentence.
4. Open **Draft** to read the result in context. **Copy draft** copies the text. The assessment still describes the original sentence. To verify revised wording, paste the revised text into a new check.

A correct calculation still leaves an important question. Where did the two rates come from? Attach the original report to check the evidence.

### Open a document or add evidence

| What you have | What to do |
| --- | --- |
| Draft file | Click the paperclip → **Open a document to verify**. This replaces the input. You can also drop a file into an empty Verify box. |
| Web article to check | Paste its public HTTPS URL alone in the input and press Enter. The app imports a snapshot and switches to Verify. |
| File that supports a claim | Click the paperclip → **Attach supporting evidence**. This keeps your input. Click the attached file chip to remove it. |
| Web page that supports a claim | Click the paperclip, paste the HTTPS address under **Reference URL**, then select **Add source**. |

Use a text-based PDF, DOCX, TXT, Markdown (.md) or CSV file. The limit is 8 MB per file, 70,000 characters per text and five supporting references. Scanned PDFs need text recognition first. Check imported numbers carefully when tables or columns are involved. CSV and Word files are read as text.

**Coverage limits.** Verify checks the first 80 sentences. Web search uses up to three sentences, prioritizing those containing numbers. When available, the model receives up to 12 unresolved sentences and selected excerpts. For a long report, split it by section. Text beyond the review limit can still appear in the exported draft.

### Read the verdict

| Label | What to check next |
| --- | --- |
| Supported | Read the passage and confirm it covers the same group, year and measure. |
| Misleading | A detail such as frequency, sample or denominator may have changed. Narrow the wording. |
| Contradicted | Check the arithmetic or compare the statement with the cited evidence. |
| Outdated | Check the release date. An earlier estimate can still be correct when quoted as historical. |
| Disputed | Compare definitions and methods before choosing among conflicting sources. |
| Needs evidence | Attach a more direct source or qualify the statement. The claim might still be true. |

The **Evidence** panel shows the references for the selected claim. On narrow screens, look below the explanation. Select the source title to open the original when a link is available. The **Sources** tab shows which items cite each reference. **Used in** appears when another report shares the same URL. An origin count groups publisher labels. Several links can repeat the same underlying study.

## Research a question

1. Choose **Discover**. Try “How much new renewable power capacity came online in 2024?” with Web off to see a built-in example. For other topics, attach a source or enable Web.
2. Open **Findings**. Without a model, the app shows retrieved passages. With a compatible model, it can also summarize evidence. A **Finding** is presented as a sourced statement. An **Inference** is an interpretation to evaluate.
3. Read **Sources** and **Research gaps**. For a market brief, separate the number of people who use a product from the number who pay for it.
4. Select an item and choose **Challenge**. Review the suggested follow-up question, check the Web setting, add any missing references and submit. This starts a separate search for counterevidence.

## Organize and export

Completed research saves automatically in **Library**. Use **Search** or **⌘ K / Ctrl K** to find a title, input or source. Filter by Verify or Discover in the library.

- **Rename or file a report.** Use **+** beside Collections to create a folder. Open the report’s **…** menu, select the collection, adjust the title and click **Save**. Deleting a collection keeps its reports in the library.
- **Keep a favorite.** Select the star on a report to see it under **Starred**. Select it again to remove the star.
- **Delete a report.** Choose **… → Delete research** and confirm. A modified example offers **Restore original example** instead.
- **Export.** Open a report and choose **Export**. Markdown includes the reviewed draft or question, assessments, edits and references. JSON includes inputs and source material. Print uses the current view. Expand the item you want visible before printing.

## Watch for changes

Select **Watch for changes** on a report or **… → Add to watchlist**. Reports with Web enabled or linked supporting references are eligible for a daily check. Leave the app running in a visible, idle tab on **Home**, **Library** or **Watchlist**, outside a report or dialog. Closing the app stops checks. There are no email alerts.

**Recheck** runs a manual check against the original input, refreshing web searches and linked supporting references. It does not reimport a URL used as the draft. Submit that URL again to check a new article version. Static local files and built-in examples do not update themselves.

Open a change notice to inspect the previous passages. Changes can reflect different search results as well as changed wording. Select **Mark reviewed** to clear the notice. Remove the report from Watchlist to stop automatic checks.

## Command line

Use Node.js 24.12+ in the project directory. The command reads UTF-8 text or Markdown locally and makes no network requests.

```sh
node src/cli.ts examples/brief.md
node src/cli.ts --strict examples/brief.md
node src/cli.ts --json examples/brief.md
echo "Churn fell from 8% to 6%, a decrease of 25%." | node src/cli.ts --json -
```

Replace the example path with your own file path. Quote paths containing spaces. The final dash reads standard input. The deliberate error on line 3 of the example produces exit code 1 in strict mode.

| Exit | Meaning |
| --- | --- |
| 0 | The command ran. Without `--strict`, review the output even on success. |
| 1 | Strict mode found one or more arithmetic errors. |
| 2 | Check the arguments, path or file permissions. |

Each JSON result includes `path`, `checked`, `errors` and `findings`. A finding includes the original sentence, one-based line and column, validity and explanation. Use `--strict --json` together for automation. Zero checks means the parser found no supported comparison.

Use explicit English wording, with both endpoints and the claimed change in one sentence on one line. The parser distinguishes percentages from percentage points and rounds to the precision of the claimed change. It skips fenced code, ambiguous comparisons and relative changes from zero. It cannot verify the original measurements.

## Optional local AI

The examples, arithmetic checks and source matching work without Ollama. For model-assisted review, install [Ollama](https://ollama.com/download) and start it. If you use the terminal server, run `ollama serve` in a separate terminal. Skip that command if the Ollama app is already running.

1. Run `ollama pull gemma4:e4b` to download the default model. This requires an internet connection and disk space.
2. Run `ollama list` and check that the model name matches.
3. Reload IntelGraph, open **Settings** and enable **Local AI analysis**. The model name should appear. If it stays offline, check the server and port.

### Configuration

Set variables in the terminal that starts IntelGraph. Restart the server after changing them. For another installed model, use its exact name. It must support structured JSON replies and requests with thinking disabled.

| Variable | Default | Purpose |
| --- | --- | --- |
| `OLLAMA_MODEL` | `gemma4:e4b` | Installed model name |
| `OLLAMA_URL` | `http://127.0.0.1:11434` | Trusted model server |
| `BRAVE_SEARCH_API_KEY` | Unset | Use Brave Search instead of Wikipedia. Requires your own key. |
| `PORT` | `4173` | Local app port |

For example, to use port 4180 on macOS or Linux, run `PORT=4180 npm start`. In PowerShell, run `$env:PORT = "4180"` and then `npm start`. Visit http://localhost:4180. For a key, use the same environment variable mechanism and keep the value out of Git, screenshots and client-side settings.

**Docker option.** With Docker Compose installed, run `docker compose up --build` from the project directory instead of starting the Node server. Visit http://localhost:4173. Run `docker compose down` to stop it. Local AI requires the container to reach Ollama at `host.docker.internal:11434`. The native Node setup is the tested path.

## Privacy and storage

- Web starts enabled. The Web button changes the current input. **Settings → Web search** sets the default for new research. Rechecks use the saved report's Web setting. Remove sensitive reports from Watchlist before changing defaults.
- Web queries use up to 240 characters per selected sentence or question. Wikipedia receives filtered terms. Brave receives query text and the server requests selected results. URL imports contact their destination even with Web off.
- The model receives excerpts and questions or unresolved claims. For a private draft, disable Web, avoid URLs and use a local model or turn off AI. A remote model server receives your material.
- The browser saves reports in IndexedDB and preferences in local storage. Use the same browser profile, hostname and port. There is no cloud account or sync. Clearing site data removes the workspace. JSON exports are readable archives with no restore button.
- The server reuses search results for five minutes and keeps up to 60 recent queries in memory until eviction or restart. Logs contain operation names, response codes and timings. This single-user server has no login. Keep it on your own computer.

## Troubleshooting

| Problem | Try this |
| --- | --- |
| The terminal can't find `node` or `npm` | Install Node.js 24.12+ and reopen the terminal. On Windows, try Command Prompt if PowerShell blocks npm scripts. |
| npm can't find `package.json` | Change to the extracted project folder. Check that it contains both `package.json` and `package-lock.json`. |
| The browser cannot connect or shows a blank page | Run `npm run build`, then `npm start`. Leave the terminal open and visit the printed URL. Don't open index.html directly. |
| Port 4173 is busy | Use the [alternate port instructions](#configuration). A new port has its own browser storage. |
| A PDF or URL has no readable text | Use a public HTTPS page with selectable text. Paste a short excerpt if the page needs a login, scripts or text recognition. |
| Discover has no findings | Turn on Web or attach a source. Wikipedia coverage is limited for recent market data. Try a shorter, more specific question. |
| AI is offline or the model response was rejected | Check `ollama list` and Settings. The app falls back to reference checks when model output is unusable. |
| My library looks empty | Check the browser profile and exact address. For example, localhost and 127.0.0.1 have separate storage. |

Still stuck? [Report a problem](https://github.com/moizrocky1/intelgraph-ai/issues/new?template=bug_report.yml) or [tell me what you'd like to see next](https://github.com/moizrocky1/intelgraph-ai/issues/new?template=feature_request.yml). Please use fictional examples in public issues.
