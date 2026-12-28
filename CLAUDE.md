# CLAUDE.md

Guidance for working in this repository: the PseudoScience Speelgoed by Mark Joseph Antonius Knippenberg / ScepraX, published at pseudoscience.earth (GitHub Pages; Markdown files are served as `.html`).

The Speelgoed is a constructed modelling language for relationships, not a scientific theory. Its "Octaaf" documents ground it in real science and must withstand expert critique. **Truth comes first.** When the science weakens a claim, the document says so.

---

## Hard rule: no hedging

**The naked truth: what is the case, how it is known, and what is unknown. Nothing is added to make it pleasant, and nothing is left out to make it smooth.** The author builds an understanding from these sentences as a program builds its state from its input. A softened sentence is wrong input, and the error surfaces later, somewhere else. "Unknown" is a value too: report it as unknown, never as a guess and never as "no".

This rule covers every document, every reply and every progress note. It outranks tone, politeness and habit.

- **State it or cut it.** What is true is written as a plain statement. What is not supported comes out; it is never softened to stay in.
- **No softeners.** Not "may", "might", "could", "perhaps", "seems", "appears to", "arguably", "somewhat", "tends to", "in a sense", "it could be argued", "as far as I can tell", "I think" or "likely", where they only lower the commitment.
- **No cushioning.** No disclaimers, no apologies, no reassurance, no "it should be noted", no "this does not mean that", no sentence that defends a choice nobody attacked.
- **Uncertainty is a fact, so state it as one.** Once, flatly, with its number or its source: "Unknown." "Contested: A finds it, B does not." "Not tested." "In 54 of 59 runs." A limit of a claim is content: one sentence, in its place, never spread over the text.
- **One answer.** The verdict comes first. Recommend one option, not a survey of them.
- **Report results as results.** "Fixed." "Failed." "Not checked." A fault of Claude's own gets the same treatment: what was wrong, what caused it, what changed.
- **Last pass before anything is delivered:** read every sentence, and delete every word whose only work is to protect the writer.

The grades of the Octaven, a live question in *Open Problems* and a contested finding named as contested are not hedges. They are exact statements, and they stay.

---

## Repository map

| Path | What it is |
|---|---|
| `PseudoScienceSpeelgoed.md` | The canonical Speelgoed text, and its **only copy** (see *Single source of truth* below). It comes in four Schriften (`##`): I Relatiegids, II Formal Structure++, III Weefsel, IV Mensen en Parasieten, each holding its chapters (`###`), numbered afresh in every Schrift, then the Sources in a `<details>` block. |
| `index.html` | The site, as a shell. When GitHub Pages builds the site, Jekyll writes the `.md` into `#speelgoed-text` (the front matter and the `include_relative` line do this), so crawlers and readers without JavaScript get the full text. Never paste text into it. It also holds *The Scrolls* (every document, to read and to download), `oracle-prompt` (the charge; the visible charge is written from it), JSON-LD dates, and `article:modified_time`. |
| `_layouts/default.html` | The page of every other Markdown document on the site: the Scrolls, the Newcomer's Guide, the full text, Surtalogi's README. Jekyll puts the document in it; `speelgoed.js` shapes it and writes its headings into the menu. |
| `speelgoed.js` | Arranges the text on the page, and reads everything else from the same source: Schriften, chapters, menu, equations, tables, the footer Maxim and the Lexicon words. A ```` ```mermaid ```` flowchart in the text is drawn as an SVG in the site's style (graph/flowchart, nodes with labels, `-->`, `-.->` and `==>` arrows with `|labels|`; anything else stays as source text). A Check, a short line (the jokes among them), a quoted line and verse each get a look of their own, told apart by how they are written; an equation or an algorithm is set in pieces that wrap whole. The Oracle prompt is the charge followed by the Oracle copy. Kept ids, Schriften and figures are configured at the top of the file. |
| `PseudoScienceSpeelgoed - Oracle.txt` | The **Oracle copy**: the Introduction and Schrift I whole, its Lexicon included, without the Checks; the Formal Structure, the Weefsel, Mensen en Parasieten and the Sources stay out. Readers attach it as a file, so it has no length target, but it carries nothing a chat model doesn't need. It is generated; never edit it by hand. |
| `_tools/oracle.py` | Makes the Oracle copy from the `.md`: `python _tools/oracle.py` (`--report` lists what each part keeps). What it keeps is set by `KEEP` and `DROP` at its top. |
| `scripts.js`, `styles.css` | Site effects and styling. `scripts.js` styles prose at runtime, before the text opens (the Tri-Unity: nouns capitalised, verbs bold, adjectives and adverbs italic; a word in two roles takes both marks), so no copy of the text carries that formatting. Checks, short lines, quotes, captions and table heads stay unmarked, and the other documents are read plain. The size of the text, the length of its lines and its gaps are set once, at the top of `styles.css`. |
| `lib/marked.min.js` | marked 12.0.2 (MIT). Used only when the page holds no text, as in a local preview. |
| `_tools/serve.py` | Local preview: `python _tools/serve.py`, then open http://127.0.0.1:8000/. It shows the documents in their layout too. Folders starting with `_` are not published. |
| `_tools/check.py` | The checks of the single source: `python _tools/check.py` (`-v` lists every unfound quote). |
| `_tools/solar/` | Makes `SolarSystem/solar-system-data.js` (`generate_solar_data.py`) and `SolarSystem/solar-system-past.js` (`solar_past.py`) from JPL Horizons. |
| `Scrolls/` | The twelve Octaaf documents (Thermodynamic, Cosmic, Quantum, Neuroscience, Ecological, Cellular, Social, Chemical, Planetary, Immunological, Taste, Stilte) and the MHD paper (`.txt`). The Taste Octaaf was written anew on 27 December 2026; before that it was an essay, first called *The Echo of Origin*. |
| `PseudoScienceSpeelgoed - Newcomer's Guide.md` | Plain-language introduction. |
| `Diagrams/` | The twelve SVG diagrams, of §II.3, §VI.3, §VI.5, §VII.5, §VIII.2, §IX.2, §X, *Formal Structure* §II, §VI, §VII and §XIII, *Mensen en Parasieten* §IV.1, placed in the text by `FIGURES` in `speelgoed.js`. When the text they draw changes, redraw them. A figure stands after the first paragraph that holds the words of its `after`; where those words are gone the page leaves it out, and `check.py` reports it. `styles.css` greys every image, so a diagram carries its meaning by shape, solid and hollow, never by colour alone. |
| `Surtalogi/` | The engine of both simulations: a JavaScript library without dependencies that runs *Formal Structure* event by event. `src/veld.js` holds the schedule and the border with the host, `src/wetten/speelgoed.js` the mechanism, `src/formulas.js` its formulas, `test/` the tests. Its `README.md` names the date of the *Formal Structure* it follows, what it leaves out and what it simplifies. |
| `Veld/` | *The Veld in Motion*: Relaties form, nest, bear and end. `veld-surtalogi.js` opens the Veld, its values in `DEFAULTS`, and reads it; `veld.js` draws it. |
| `SolarSystem/` | *The Solar System as a Veld*: every body is a Solo on its course, bent by gravity (`gravity.js`). `solar-system-veld.js` opens the Veld, `solar-system.js` draws it. The two data files are generated; never edit them by hand. |
| `animations.js`, `animations.css` | The Oracle's visions: the two simulations in the crystal ball on the homepage, and the links between their pages. A new vision is one entry in `VISIONS`, with a `still.jpg` beside its page and an embed view (`?embed=1`). |
| `404.html`, `README.md`, `_config.yml` | The not-found page; the repository's front page on GitHub; the settings of Jekyll and kramdown, with what the site leaves out (this file). |
| `feed.xml`, `sitemap.xml` | RSS feed and sitemap. |

**`_tools/` and `lib/` are in `.gitignore`.** They exist on the author's machine alone: a fresh clone has no checks, no Oracle builder and no local preview.

---

## Editing the Speelgoed

- **Single source of truth.** The Speelgoed exists in one file, `PseudoScienceSpeelgoed.md`. Edit only that file; the site follows when GitHub Pages rebuilds. There is no build step and no copy to update:
  - Jekyll inserts the homepage text at deploy time;
  - `speelgoed.js` reads the Schriften, chapters, menu, footer Maxim and Lexicon words from the text;
  - `scripts.js` formats prose at runtime, so the `.md` keeps only its own `**` and `*`;
  - the Oracle copy is the one generated file: remake it with `python _tools/oracle.py` after every edit.

  Keep the `.md` free of Liquid (`{{`, `{%`), kramdown attribute lists (`{:`) and `$$`, which Jekyll would interpret. A bare `|` in prose makes kramdown turn the line into a table; escape it as `\|`. The Sources' `<summary markdown="span">` keeps that attribute: without it kramdown never closes the summary, and the Sources show open. Every chapter appears in the menu under its Schrift; one whose id must stay fixed for links goes in `CHAPTERS` there.

  After editing, and before committing, run `python _tools/oracle.py`, then `python _tools/check.py`. It reports:
  - kramdown hazards in every published `.md`;
  - an Oracle copy out of date with the `.md`, and the Oracle's size;
  - Octaaf quotes that the last commit's text holds and the current text does not, and section references the text no longer has (a Revision Note records the text of its own date, so it is skipped);
  - a figure whose anchor words the text no longer has, or whose drawing is missing;
  - retired terms anywhere on the site;
  - XML errors in the feed and sitemap, and an `index.html` that is no longer a shell.

  Once an edit is committed, it no longer sees the quotes that edit left behind. It never reads equations, paraphrases, or a claim that the Speelgoed does not say something: check those against the `.md` with a script.

  Preview locally with `_tools/serve.py`. It renders with marked and the live site with kramdown, so check the live page after pushing.
- **What follows an edit.** The homepage follows by itself. These hold words or rules of the text and are brought in line by hand:
  - the Octaven that quote or paraphrase it (*Octaaf documents*, below), and the Newcomer's Guide;
  - the diagrams: their labels, and their anchors and alt texts in `FIGURES`;
  - the notes and messages of the `Veld/` and `SolarSystem/` pages, and Surtalogi's `README.md`;
  - Surtalogi's rules and tests, where *Formal Structure* changes a mechanic (*The simulations*, below);
  - the dates (*Publishing*, below).
- **Prefer wording over mechanics.** Change the Speelgoed's claims or mechanics only on the author's explicit decision. Propose the exact wording first.
- **Inclusion rule.** A behaviour enters the Speelgoed only when **at least three Octaven confirm it**. Behaviour that first appears at one Octaaf and persists upward stays in that Octaaf's document. The Speelgoed must not reveal much about the Octaven, and must not become a catalogue of what each Octaaf adds; that way lies the rabbit hole.
- **There is never a single outcome.** Every Drempel separates two named poles, and both stay available (§II). Stilte's Trek is never off (*Formal Structure* §II). Nothing is deterministic, even though it usually looks that way. When translating physics, read single-state or zero-hysteresis cases as **limits** (for example, a Marge narrowing toward nothing), never as a world with one outcome. This is an essential detail; correct it quietly, without drama.
- **Tijd is being worked out (since 4 October 2026).** In the Speelgoed, each Zelf has a Tijd of its own, and its pace is how fast that Zelf passes through its own Stilte. That pace changes only at Vonken (a Winst quickens it, a Verlies slows it), Greep quickens it, and a Lid inherits it from the Relaties that hold it (§IV.1; *Formal Structure* §II gives `tᵢ = t̄ᵢ · exp(εᵢ / T_t)`). It is never a reading that only grows, no single pace rules the whole Veld, and no Tijd is fast or slow to itself, only against another pace. Propose Tijd wording to the author before writing it.
  - The arrow of time, temperature-dependent rates and a Zeno rate were withdrawn as mappings and stay withdrawn.
  - Clock rates in gravity, GPS included, are now the Speelgoed's own Check of nested Tijd (§IV.1). An Octaaf may cite them in that sense, as one pace read against another, never as Tijd being a clock reading.
  - Since 5 October 2026 the Chemical, Cellular, Thermodynamic, Neuroscience, Social and Planetary Octaven ground Tijd as a pace or a rhythm (never a clock reading). The others leave it Open until the author decides otherwise: the Cosmic, Ecological, Quantum and Taste Octaven with "No mapping attempted", the Immunological and Stilte Octaven in words of their own.
  - Never frame time as linear. §IV.1 reads a deeply held Relatie as running slow from outside while the world's Echoes reach it faster from inside; quote that reading where it applies, but don't generalise it into a symmetric binary of your own. Physics measures time as one number per clock, so any mapping of Tijd to measured time imports that shape. When fixing facts in a passage that touches time, reread what the passage claims, not only its numbers.
- **Older sections have a house style:** bold key terms with their symbol in brackets on first use, and spaced ` - ` used as a dash.

---

## Octaaf documents

**Structure.** All twelve follow it:

- `# The X Octaaf`, a byline, and an italic status line.
- `## 0. Preface`:
  - 0.1: what this document is, an **Instantie** that supplies *Formal Structure* §XIV's open quantities from science;
  - 0.2: the grades table;
  - 0.3: conventions (notation, quotations, references).
- `## 1. The Instantie Table` (Speelgoed term, value at this Octaaf, grade, section).
- `## 2.` the groundings, then `## 3. The Primitives at This Octaaf` (in the Stilte Octaaf, *The Stilte Side, as People Have Met It*).
- `## 4. Where the Speelgoed Meets Resistance`, then `## 5. Open Problems`.
- `## 6. Closing`, ending "That is the *how*. The *why* is for the Speelgoed to say."
- A `## Revision Note` when replacing an earlier version, then `## References`.

**Grades,** with these exact definitions (the Cosmic, Quantum and Thermodynamic Octaven name their own physics in them, and the Stilte Octaaf's Constraint says "The evidence"):

- **Identity:** "The Speelgoed equation and the scientific model are the same equation under a stated substitution of symbols."
- **Constraint:** "The science fixes, bounds, or forbids a choice the Speelgoed leaves open to its Instantie."
- **Correspondence:** "Same structure and same qualitative behaviour, but no shared equation."
- **Tension:** "The Speelgoed as written conflicts with established findings. A repair is proposed."
- **Open:** "Not resolved."

**Mapping rules.**

- One primitive maps to one mechanism or measurement. Never map one structure (such as a brain region) to many primitives.
- Shared quantities such as Trouw ("one value for both", *Formal Structure* §II) can only be measured on pairs.
- Octaaf-specific behaviour is graded at the Octaaf level, never as a Tension that asks for a Speelgoed change.

**Octaaf documents are not mirrors.** Don't copy Speelgoed additions into them. Touch them only when asked, or when a Speelgoed edit leaves them quoting or paraphrasing text that no longer exists; then fix that minimally.

**Quotations.**

- Quotes from the Speelgoed are verbatim, except that bold markup and bracketed symbols such as "(J)" are omitted.
- Verify every quote against the `.md` with a script. Normalise `**`, bracketed symbols, curly quotes, and dash variants, then check substring presence.

**References and notation.**

- `§II` and `§VIII.3` refer to Schrift I of the Speelgoed. Chapter numbers restart in every Schrift, so the later ones are cited by name: `*Formal Structure* §VI`, `*Weefsel* §IV`, `*Mensen en Parasieten* §X.4` (check.py reads each reference in its own Schrift). `§2.1` refers to the document itself; companion documents are cited as `*Thermodynamic Octaaf* §2.2`.
- Write equations in Unicode inside code blocks or backticks. **No LaTeX**: the site has no MathJax.

---

## The simulations

- **The text decides.** Surtalogi runs *Formal Structure*. Where a mechanic there changes, the engine follows: its rule, the words it reports of itself (`capabilities`), its tests and its `README.md`, and last the date that `README.md` names.
- **One rule for every level.** A Relatie of any count, at any depth, runs by the same rule, never by a special case for a count. The engine has no dependencies and stays light.
- **A page chooses values, never rules.** What *Formal Structure* §XIV leaves open is the page's to set: `DEFAULTS` in `Veld/veld-surtalogi.js`, and the values in `SolarSystem/solar-system-veld.js`.
- **A Veld can die out and turn (§IV.3). It never locks.** Something that waits for what never comes is a fault, in the values or in the engine.
- **Run the tests** with `npm test` in `Surtalogi/`, or without Node in a browser (the end of its `README.md`). Every Veld runs by chance, so repeat a test many times before a pass counts.
- **After a change in looks, crossings, births or endings,** also run many Velds for half an hour of Veld time each, and count:
  - errors, and books that do not close;
  - every Eigen past its Drempel that neither stands across nor waits there;
  - long stretches without a Vonk, and what stands in them.

---

## Truthfulness and sources

- **Verify every reference:** authors, year, title, journal, volume and pages, and that the source actually supports the specific claim. AI-generated references in this repository have previously turned out misattributed or nonexistent (see the revision note of *The Taste Octaaf*). Never cite from memory unchecked.
- **Label contested findings.** Check the replication status of psychology, neuroscience and social findings; for example, oxytocin and trust failed a registered replication.
- **Compute every number with a script** before stating it.
- **Check for prior work** before presenting a derivation or result as new.
- **Say what an Identity shows.** It proves that the Speelgoed uses the same mathematics as the science, which is a test of consistency, not evidence of extra explanatory power. Which scientific quantity a term maps to is a choice, and it can differ between Octaven.
- **Report physics honestly when it shrinks a claim.** The MHD paper is the model: corrected physics, honest magnitudes, and withdrawn claims listed.
- **Cite web sources** used in a session.

---

## Publishing

- **A commit is a publish.** It is pushed to `master`, and GitHub Pages builds the site from it. **Don't commit unless asked.**
- **On content changes, update the dates:**
  - `feed.xml`: the item's `<pubDate>` and `<lastBuildDate>`;
  - `sitemap.xml`: the URL's `<lastmod>`;
  - for Speelgoed changes, also `index.html` (`article:modified_time` and both JSON-LD `dateModified`) and the feed items for the homepage and the full text;
  - the Newcomer's Guide and the two simulation pages have a feed item and a sitemap entry of their own.
- **New documents in `Scrolls/`** get a feed item and a sitemap entry. Feed items are newest first, with category `Scrolls` (a simulation page: `Animation`). Sitemap entries use `changefreq` `monthly` and priority `0.7000` (a simulation page: `0.8000`).
- **Date formats:** feed in local time, `Thu, 01 Oct 2026 12:00:00 +0200` (`+0100` in winter); sitemap in UTC, `2026-10-01T10:00:00+00:00`.
- **Validate both XML files** after editing.
- **After a push, look at the live site:** its files against the commit, the changed pages at desktop and phone width, the figures and chapter links, and the simulations over a long run.

---

## Line endings

- **CRLF:** `index.html`, `PseudoScienceSpeelgoed.md`, the Newcomer's Guide, `Scrolls/*.md`, `CLAUDE.md`, `scripts.js`, `speelgoed.js`, `animations.js`, `image.svg`, `robots.txt`, `_tools/*.py`. **LF:** `feed.xml`, `sitemap.xml`, `styles.css`, `animations.css`, `404.html`, `README.md`, `LICENSE`, `.gitignore`, `_config.yml`, `_layouts/*`, `Surtalogi/*`, `Veld/*`, `SolarSystem/*`, `Diagrams/*.svg`, the Oracle copy, the MHD `.txt`. `lib/marked.min.js` stays as published. `core.autocrlf` is false.
- **Check endings with `git ls-files --eol`** or Python. In Git Bash, `grep $'\r$'` miscounts them.
- **The Edit tool preserves endings.** Full rewrites with Write, and Python text-mode writes, produce LF. Convert back in binary mode.
- **Always compare `git diff --stat` with the expected size.** A diff touching every line means the line endings changed.

---

## Working with the author

- **Division of strengths.** The author's strength is logic and non-linear thinking: the framework's internal coherence. Claude's is facts and statistics. So:
  - check facts thoroughly;
  - be most careful with logic about the framework itself. Before proposing any change to the Speelgoed's logic, test it against its axioms (two live poles at every Drempel, Stilte's Trek never off, the inclusion rule). Most errors in past sessions came from importing outside framings that break those axioms.

- **Do all the work yourself; don't be a manager.** Use no subagents, no multi-agent workflows, and no separate sessions to hand work to. Everything happens in the session, by you: the reasoning, the Speelgoed mappings, the writing, the checks and the reviews, including verifying every claim an argument rests on.
- **Ask before decisions that change the Speelgoed's claims.** Present options with exact wording and a recommendation. Answer conceptual questions directly before proposing edits.
- **Let some mystery exist.** The author wants readers to carry the thoughts further and think about what lies ahead. Keep facts exact, but leave the framework's open edges open: write Open problems as live questions that point ahead, don't close every gap, and don't neutralise an evocative passage merely because it invites speculation.
- **Watch boundaries.** An Octaaf's science stays in its Octaaf: no single domain's proof closes the Speelgoed, and none should harden into its rules. Keep the work in Zweven, still closing, and don't let fixed framings or checking for its own sake lock it into Dood.
- **Keep proportion.** Fix small issues cleanly, without turning them into big productions.
