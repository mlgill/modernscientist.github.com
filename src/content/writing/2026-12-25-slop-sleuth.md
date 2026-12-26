---
title: "Slop Sleuth: A Font That Marks Up Your Drafts"
date: 2026-12-25
slug: "slop_sleuth_a_font_that_marks_up_your_drafts"
summary: "Slop Sleuth compiles writing rules into a font that underlines flagged phrases as you type and adds up penalty points with letter widths. Here's how the font works and how often it agrees with Python."
tags: ["artificial intelligence", "python", "mac"]
sharing: {"path":"/posts/2026/2026-12-25-slop_sleuth_a_font_that_marks_up_your_drafts/","X":"It's a holiday miracle: modernscientist (the blog) is back!\n\"Slop Sleuth: A Font That Marks Up Your Drafts\"\nIncluding a favorite Mac app, @markedapp","Mastodon":"It's a holiday miracle: modernscientist (the blog) is back!\n\"Slop Sleuth: A Font That Marks Up Your Drafts\"\nIncluding a favorite Mac app, @marked@indieapps.space","LinkedIn":"It's a holiday miracle: modernscientist (the blog) is back!\n\"Slop Sleuth: A Font That Marks Up Your Drafts\""}
---

I do a lot of my writing with agents these days, and I've come to recognize their habits.[^people] Every landscape is *dynamic*, every approach is *holistic*, and something is always being *unlocked*. I got tired of pointing these out one phrase at a time. So, I'd like to share [Slop Sleuth](https://github.com/mlgill/slop-sleuth/tree/v0.2.0), which checks a draft against a set of rules, underlines phrases caught by the rules, and scores the draft. An agent can run the same check on its own writing and fix what it finds while working.

[^people]: Humans have these habits too. The rules can't tell who wrote a passage, and a score isn't a definitive indicator of whether text was written by a human or AI.

Slop Sleuth started as a fork of [Eric Tramel's slop-guard](https://github.com/eric-tramel/slop-guard), which supplies the rule engine, the command line interface, and the MCP server. The fork became its own project, "Slop Sleuth", so I could add features and take it in a more experimental direction. The experiment I'm sharing today was inspired by [Slop Sans](https://github.com/context-dot-dev/slopsans/blob/5773ac559bea48bc2d12abc88c2ef1474c092f9d/DESIGN.md), which uses a font to underline clichés and score a passage of text.[^fonts]

[^fonts]: Font tricks have a long history. Both [Slop Sans](https://news.sulat.com/2026/12/23/slop-sans/) and another recent project called [Cloaked Sans PII](https://www.cloaked.com/models/cypher-pii), which uses a neural network inside a font to spot personal information, credit Shu Ding’s [Geist Mono Highlight](https://geist-mono-highlight.vercel.app/). Geist Mono Highlight is a font that highlights source code. However, the earliest example I could find was [Sans Bullshit Sans](https://pixelambacht.nl/2015/sans-bullshit-sans/) from 2015. It uses ligatures to replace corporate buzzwords with a censorship bar.

I wanted to play with Slop Sans’ idea myself and adapt the idea to Slop Sleuth. Could I get a font to underline phrases using Slop Sleuth’s handcrafted rules and add up the penalty points assigned by its rules?

## Playing Tricks with Glyphs

A font is more than a set of letter shapes. Think of a character as what you type and a glyph as what the font draws. Depending on the typeface, the two characters “f” and “i” can turn into a single glyph called a ligature. The instructions for the swap live in an OpenType table called GSUB (glyph substitution).

Slop Sans uses a list of handpicked phrases, phrases it found in writing samples, and a small classifier model that looks at pairs of words to decide what to underline.

Slop Sleuth's font started with the same base font as Slop Sans, called [Literata](https://github.com/mlgill/slop-sleuth/blob/v0.2.0/benchmark/font/BENCHMARKS.md). To automatically underline problematic text, two things must happen. Let’s take “in order to” in this sentence as an example: “We left early in order to catch the train.”

First, an underlined version of each required glyph, including the space, is added to the font. Each alternate glyph has a red bar underneath it and the same advance width as the original glyph. Second, the spellings in the Python phrase lists are converted into OpenType rules. The rule for “in order to” specifies a sequence of eleven glyphs. The first can be “i” or “I,” the second “n” or “N,” the third a space, and so on.

When the sentence is typed, the text engine first maps the characters to ordinary glyphs. It finds the sequence for “in order to” and GSUB swaps just those eleven glyphs for their underlined versions. “We left early” and “catch the train” stay as they were. If the final “o” in “in order to” is deleted, the sequence no longer matches and the underline disappears.

<link rel="stylesheet" href="/slop-sleuth/demo.css?v=5dd746d6e5fb">

<figure class="lab" id="glyphs"><div class="cap">One sentence · two sets of glyphs</div><div class="sample"><div><small>Marks off · ordinary glyphs</small><span class="face">We left early in order to catch the train.</span></div><div><small>Marks on · only the match changes</small><span class="face flagged">We left early in order to catch the train.</span></div></div></figure>

There are three variations of the rules, and the selected version is determined by a single line of CSS. The "default" version marks words like “robust,”[^robust] while "quality" identifies wordy phrases like “in order to,” clichés, and redundant word pairs. Both sets are combined by "all".

[^robust]: One of my test documents describes a "robust" suspension bridge made of drinking straws and dental floss. A rule can flag a word you meant to use.

In summary, both Slop Sans and Slop Sleuth swap in underlined glyphs for detected patterns. Slop Sans learned its patterns from examples of human and machine writing, while Slop Sleuth encodes desired patterns as Python rules. 

The next experiment is updating the scoring to match what Slop Sleuth implements.

## Teaching a Font to Count

How do you get a number out of a font? One way is to ask the browser how wide a line of text is. That gave me an excuse to play with GPOS, the glyph positioning table. Kerning uses this table to adjust the gap between letters such as “A” and “V," while Slop Sans uses it to do arithmetic.

Slop Sans learned which sequences of characters were more common in human or machine writing, and assigns each sequence a weight. This weight is used to widen or narrow the gaps between letters, and a score is derived from the change in the width of the passage.

Slop Sleuth applies the same idea to its existing scoring system. For each flagged phrase, the font adds extra space between the first two letters. The amount of space depends on the penalty assigned to the phrase, with each penalty point corresponding to 64 font units.

The scoring in Slop Sleuth chooses how much each finding costs. I like to think of the four profiles as different personas. "Baseline" is the full engine with standard penalties, while "Casual" goes easier on wordy phrases in personal writing. "Professional" charges twice as much for these phrases, which is fitting for a work email. The "Leadership" persona flags repeated passages.

At the size used for measuring (62.5 pixels), “in order to” is 312.6875 pixels wide with scoring off. The Baseline persona adds two penalty points to the first “i,” or 128 font units, which amounts to eight pixels, bringing the width to 320.6875 pixels. Casual adds just one point, or 4 pixels, for a total of 316.6875 pixels.

The spacing adjustments are only applied to a separate copy of the text that is maintained for scoring, so the words that are printed maintain their normal spacing. The browser measures each source line of the draft twice at 62.5 pixels, with the scoring feature off and then on. Literata uses 1,000 units per em. At that size, 64 font units come to four pixels, so the difference in width divided by four is the number of penalty points on that line. The browser reuses measurements for unchanged lines in the same profile.

Adding the points for all the lines gives the font total. Slop Sleuth also contains additional penalties not  easily embedded in a font,[^future] so the final tally is still performed by Python to maintain the additional penalties. It converts them to points per 1,000 words and rounds `100 × exp(−0.04 × points per 1,000 words)` to the nearest integer.

[^future]: I have an idea for this which I'm saving for a future post.

Try replacing “in order to” with “to” below. Then put “in order to” back and switch the scoring style from Baseline to Casual.

<section class="lab" id="experiment" aria-label="Try the Slop Sleuth font"><label for="draftText" class="cap">Edit the sentence · up to 140 characters in this demo</label><textarea id="draftText" rows="2" maxlength="140" spellcheck="false">We left early in order to catch the train.</textarea><div class="tools"><label for="persona">Scoring</label><select id="persona"><option>Baseline</option><option>Casual</option><option>Professional</option><option>Leadership</option></select><button type="button" id="restore">Reset</button></div><small>Visible text </small><div class="face flagged" id="drawn"></div><div class="cap">Offscreen measurement</div><div class="detail"><small>Scoring off</small><canvas id="plain"></canvas><small id="which"></small><canvas id="adjusted"></canvas></div><div id="zoom" hidden><div class="cap">A closer look at “in”</div><div class="compare"><div><small>Scoring off</small><canvas id="offZoom" width="280" height="218"></canvas></div><div><small id="zoomLabel"></small><canvas id="onZoom" width="280" height="218"></canvas></div></div><small id="zoomText"></small></div><div class="scale"><div id="normal"></div><div id="weighted"></div></div><output id="result" aria-live="polite">Loading the measuring font…</output><small>Widths are in CSS pixels, summed across typed lines.</small></section>

The demo shows the penalty points measured by the font. The font covers selected spellings from 15 rule families. The rest of the rules, the adjustment for length, and the score out of 100 are computed by Python.

So, while Slop Sans uses changes in letter spacing to add up weights learned from writing samples, Slop Sleuth uses this trick to add up penalty points defined by its writing rules.

## Putting the Font to Work

I wanted to see what the font was doing to my writing as I worked. The browser provides an easy, platform-independent method to [preview](https://github.com/mlgill/slop-sleuth/tree/v0.2.0#browser-preview) where documents can be edited with underlines and scores updated in real time. The rules marking the font can be changed and scoring profiles switched. The "Findings" tab can be expanded to see which rules were applied, and hovering over an underlined phrase shows which rule it triggered and how many points it cost.

[![Browser preview of the collaboration announcement with Findings expanded and a two-point penalty for “unlock”](/slop-sleuth/Collaboration/browser5.png)](/slop-sleuth/Collaboration/browser5.png)

This was a nice start, but [Marked](https://markedapp.com/), which is a Markdown preview app for the Mac, is my favorite editing environment and I really wanted this to work there. So controls were added to the top of the preview for selecting font marks and scoring profiles, and Marked uses the same hover feature for scoring as the browser version. Each time the file is saved, Marked refreshes the preview, so underlines and score are again updated in real time. The [README](https://github.com/mlgill/slop-sleuth/tree/v0.2.0#marked-on-mac) covers the setup.

[![The collaboration announcement with the Marked controls for font marks and scoring](/slop-sleuth/Collaboration/marked5.png)](/slop-sleuth/Collaboration/marked5.png)

*WebKit render of the Marked preprocessor output.*

## Benchmarking Python Against an OpenType Font

The font and the engine look for the same phrases in different ways, so I measured how often they agree. The test used 9,001 pages of public-domain newspaper OCR from [US-PD-Newspapers](https://huggingface.co/datasets/PleIAs/US-PD-Newspapers/tree/39dc0a2a0113609fdcc2f865a25a6d8bafd1f5e6).[^benchmark] A match requires the same page and the same character offsets.

[^benchmark]: The idea for this benchmark came from the newspaper benchmark Eric Tramel used for [slop-guard](https://github.com/eric-tramel/slop-guard).

[![Confusion matrices comparing font marks with Python findings for Default, Quality and All](/slop-sleuth/detection-agreement.png)](/slop-sleuth/detection-agreement.png)

With "All" marks selected, the font reproduced 40,536 of the 40,989 Python findings for the same rules and spellings (98.89%). It also drew 490 marks with no matching Python span, so 98.81% of its 41,026 marks agreed. "Quality" had no extras and missed 42 of 33,002 findings, while "Default" had 490 extras and missed 407 of 7,987.

Two things accounted for 451 of the 453 reported misses (99.6%). First, there are 404 cases where a word like “Absolutely” starts a new line. Python treats the beginning of a line as a possible sentence boundary, while the font expects punctuation followed by a space. Another 47 misses involved overlapping phrases which are counted independently by Python but not by the font.

<figure class="lab" id="overlap"><div class="compare"><div><div class="cap">Line breaks</div><small>Font · no mark</small><div class="face flagged">Fresh Hams.<br>Absolutely the finest lot of Hams!</div><small>Python · one finding</small><div class="face">Fresh Hams.<br><span class="outer">Absolutely</span> the finest lot of Hams!</div><figcaption>The line break comes just before “Absolutely.” Replace it with a space and the font flags the word too.</figcaption></div><div><div class="cap">Overlapping phrases</div><small>Font · one mark</small><div class="face flagged">in close proximity to</div><small>Python · two findings</small><div class="face"><span class="outer">in close proximity to</span></div><div class="face"><span style="visibility:hidden" aria-hidden="true">in </span><span class="inner">close proximity</span></div><figcaption>Python also found “close proximity” inside the longer phrase. The font drew one continuous underline.</figcaption></div></div></figure>

Speed was also evaluated, and the font was faster at finding and extracting marks with "Quality" selected, while Python was faster with "Default", and it's a toss-up with "All."  See the [methods and measurements](https://github.com/mlgill/slop-sleuth/blob/v0.2.0/benchmark/font/BENCHMARKS.md) for detailed results.

## Try It

The previews need Python 3.11 or later and [uv](https://docs.astral.sh/uv/). The browser preview also needs [Pandoc](https://pandoc.org/installing.html).

```sh
git clone --branch v0.2.0 https://github.com/mlgill/slop-sleuth.git
cd slop-sleuth
uv sync --locked --no-dev
uv run slop-sleuth-browser examples/library-workshop/before.md
```

Open the local address to see the workshop story from this post. Leaving off the filename opens the bundled samples. For [Marked](https://github.com/mlgill/slop-sleuth/tree/v0.2.0#marked-on-mac), configure a custom rule to run the Slop Sleuth preprocessor and then insert the referenced JavaScript file. 

The command line and MCP server only need Python, and they're on [PyPI](https://pypi.org/project/slop-sleuth/0.2.0/):

```sh
uv tool install slop-sleuth==0.2.0
slop-sleuth --preset all --threshold 60 draft.md
claude mcp add slop-sleuth -- slop-sleuth-mcp
```

The last line registers the server with Claude Code, and `codex mcp add slop-sleuth -- slop-sleuth-mcp` does the same for Codex. After that, an agent can call `check_slop` on its own draft and fix what it finds as you work. Just give it some facts first.

I have a few more experiments in mind for the font. Stay tuned!

<script src="/slop-sleuth/demo.js?v=990d09acaccf"></script>
