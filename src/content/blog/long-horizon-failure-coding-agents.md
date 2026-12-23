---
title: "Reverse engineering with coding agents"
description: "An evaluation of eleven language models as coding agents. Each agent receives a small synthesiser and 39 audio files made with it, and must recover the exact settings of every file. I compare accuracy, time, tokens, cost and method."
date: 2026-12-06
updated: 2026-12-23
tags: [coding agents, reverse engineering, evaluation, long-horizon tasks]
image: /images/blog/long-horizon-failure-coding-agents/card.png
links:
  - { label: Code, url: 'https://github.com/SSubhnil/kolmo-audio-small', kind: code }
  - { label: Data, url: 'https://huggingface.co/datasets/ssubhnil/kolmo-audio-small', kind: data }
---

Language models now work as coding agents on tasks that take a person hours, and the length of the tasks that they can finish keeps growing [Kwa et al., 2025; Kinniment et al., 2026]. In such a *long-horizon* task, an agent works through many steps that depend on each other, so an early error can affect all later work [Zeng, Liu and Lin, 2026]. When the agent fails, the final score does not show where in this process it failed [Benkraouda et al., 2026]. It is then unclear what has to change for the agent to succeed. This post investigates the behaviour of language models in a long-horizon reverse engineering task. I examine how far the agents progress, how they work, what their work costs and which part of the task stops them.

A *coding agent* consists of a language model and a *harness*, the software that runs the commands that the model requests and returns the results. The agent can therefore test and correct its work without a person. Studies of agents report several recurring weaknesses. Agents change code before they have enough evidence for the change [Xu et al., 2026], and they keep to an approach that is wrong [Nishizaka et al., 2026; Zhao et al., 2026]. They leave evidence unused [Engländer et al., 2026; Wang et al., 2026a], and they stop before the work is complete [Adamczewski et al., 2026; Desai et al., 2026; Zeng, Liu and Lin, 2026].

These weaknesses describe how agents fail. Finding which part of a task stops an agent requires repeating the task with one condition changed. Repetition is expensive when one attempt can take 20 hours, as in the benchmark FrontierSWE [FrontierSWE, 2026]. A suitable task is therefore shorter, and its steps must still depend on each other. Its result must also be exactly checkable, so that the grading adds no error to the comparison.

Reverse engineering offers such tasks. It means finding the unknown input or steps behind a known result. For example, an analyst may search for source code that a compiler turns into a given program [Bi et al., 2026]. A security engineer may search for an input that triggers a reported vulnerability [Wang et al., 2026b]. In both cases, a proposed input can be tested by running the compiler or the vulnerable program on it and comparing the outcome with the known result. Such a task is called an inverse problem with a known forward model [Tarantola, 2005]. Agents solve many small reverse engineering puzzles [David and Gervais, 2026; Nishizaka et al., 2026], but larger programs remain difficult for most models. On one benchmark, GPT-6-Astra fully solved most of the cases that could be graded, and each of the seven other models less than a third [Spence et al., 2026]. On another, no tested model fully solved any task [Yang et al., 2026].

I built a reverse engineering task that is short enough to repeat, as a smaller version of a 20-hour FrontierSWE task. The known program is a small music synthesiser, which turns settings into an audio file. The agent receives the synthesiser and 39 audio files, and it has less than three hours to recover the settings of every file. A file is *reproduced* when the recovered settings produce an identical file. A wrong setting may show only later in a file, so early choices affect later work. The files form three levels of difficulty, with one, two, and five or six instruments, to measure how far each agent progresses.

I compared Claude Sonnet 5.6, Claude Sonnet 5.5 and nine low-price or free models in the same harness. Each model made several attempts, called *trials*. In some trials, the agents worked without help, with only the synthesiser and the audio files. In others, they received help, such as part of the answer. If more files are reproduced with help than without it, the help has removed an obstacle.

The main results are:

- **Results without help.** Claude Sonnet 5.6 was the only model that reproduced files with five or six instruments. Three of its six trials reproduced all 39 files, and the other three between 25 and 38. Claude Sonnet 5.5 and Mistral 5 Flash reproduced files with one or two instruments. No other model reproduced a file with more than one instrument.
- **Effect of help.** Each instrument has settings that define its sound, for example how quickly its notes fade. When Claude Sonnet 5.6 received these settings, every trial reproduced all 39 files. Claude Sonnet 5.5 was also tested with other kinds of help, and none had as large an effect on it.
- **Cost.** Without help, Claude Sonnet 5.6 cost \$0.79 on average for each reproduced file with five or six instruments, and \$0.08 for each reproduced file with two.
- **Method.** With Claude Sonnet 5.6, Claude Sonnet 5.5 and Mistral 5 Flash, the agents wrote a program that tries candidate values from lists. Some files need a value that was on no such list. In most of its trials, Claude Sonnet 5.6 could calculate such a value from the audio.

<aside class="update-note">
<p><strong>Updated 23 December 2026.</strong> I first published this post on 6 December 2026 as “A long-horizon failure of coding agents, made small enough to study” (<a href="https://github.com/SSubhnil/ssubhnil.github.io/blob/ad0b820aad31edf5669a8beb5ae552c0f21394f7/src/content/blog/long-horizon-failure-coding-agents.md">first version</a>). This version adds results for Claude Sonnet 5.6, Mistral 5 Flash and Qwen4 35B A3B, and an analysis of cost. The changes are listed at the end of the post.</p>
</aside>

## A long task with exact answers

<p class="takeaway">The agent must recover the settings of 39 audio files, in some trials with part of them given, and a file counts only if every byte is identical to the original.</p>

### A known program with hidden inputs

The same settings always produce the same audio file (Figure 1). The settings are of two kinds:

- A *note* is one sound of an instrument. It has a start time, a length, a pitch and a loudness.
- A *preset* describes how an instrument sounds, for example how quickly its notes fade. Many notes share one preset.

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-task.svg" alt="Hidden settings, which are presets and notes, enter the synthesiser, and an audio file comes out. An arrow leads from the audio file back to the settings." />
  <figcaption><strong>Figure 1.</strong> The task. The synthesiser turns settings into an audio file. The agent sees the synthesiser and the file, and it must recover the settings.</figcaption>
</figure>

The 39 audio files are between 10 and 32 seconds long. Their notes and presets were drawn at random from fixed rules, so an agent cannot recognise any existing music. They form three levels of difficulty:

- 5 *solos*, in which one instrument plays.
- 20 *duets*, in which two instruments play together.
- 14 *full mixes*, in which five or six instruments play together.

A duet has two presets, one for each instrument, and a full mix has five or six. An audio file contains only the sum of the instruments, so the agent cannot examine them separately (Figure 2).

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-kinds.svg" alt="A solo, a duet and a full mix. Each is drawn as its separate instruments and as their sum. In the sum of the duet, single notes can still be seen. The full mix has six instruments, which cannot be told apart in the sum." />
  <figcaption><strong>Figure 2.</strong> The first 1.5 seconds of a solo, a duet and a full mix. Time runs from left to right, and the height of a shape shows the loudness. The left column shows the separate instruments, which the agent does not receive. The right column shows their sum, which is what the audio file contains. In the file of the duet, single notes can still be seen. In the file of the full mix, they cannot.</figcaption>
</figure>

### What the agent must do

The agent receives the audio files and the source code of the synthesiser. The evaluation therefore does not test whether an agent can find out how an unknown program works.

The agent must submit a program that writes all 39 files again. This program may have at most 63,000 bytes. It is too small to store the 39 million bytes of audio, so it has to contain the settings of each file. To find them, the agent can write and run other programs, which it does not submit.

A check compares the files that the submitted program writes with the originals. The agent can run this check at any time to see how many files are missing.

A trial ends when the agent submits its program, or after 175 minutes or 300 calls. A *call* is one request to the language model, which answers with the next command to run. The trial *passes* if all 39 files are reproduced and the program is within the size limit.

### Models and conditions

The evaluation has two main conditions. In the *unaided* condition, the agent receives only the synthesiser and the audio files. In the condition *with presets*, it also receives every preset, and only the notes remain to be found.

All eleven models used the harness mini-swe-agent [Yang et al., 2024]. They are Claude Sonnet 5.6, Claude Sonnet 5.5 and nine low-price or free models: Mistral 5 Flash, DeepSeek V4.1 Flash, GLM-5.3-Flash, Muse Spark 1.3, Qwen4 35B A3B, Dots-3 Note Preview, Nemotron 3 Ultra, Nemotron 3.5 Lightning and North Mini Code.

Each Claude Sonnet model had six unaided trials, and every other model had three. Note N4 lists the trials of the other conditions.

## When many unknowns overlap

<p class="takeaway">A file with more instruments is harder to recover, because each instrument multiplies the possible combinations of settings and makes a wrong setting harder to trace.</p>

Figure 3 is a small version of the task that you can try, with one, two or four instruments. Each instrument plays one note, and a curve shows the loudness of the file. A note starts at full loudness, becomes quieter and then stays at a constant loudness. The *fall time* is the time during which it becomes quieter. The *resting level* is the loudness at which it then stays, as a percentage of full loudness. The aim is to find both.

<link rel="stylesheet" href="/blog-widgets/reverse-engineering/reverse-engineering.css" />

<figure>
  <div data-widget="try-it">
    <a class="rew-fallback" href="/blog-widgets/reverse-engineering/fallback-try-it.svg"><img src="/blog-widgets/reverse-engineering/fallback-try-it.svg" alt="Two attempts at the same grey curve. The first, a fall time of 2 seconds to a resting level of 60%, is identical to the grey curve for 2 seconds and then differs. The second, 4 seconds to 20%, is identical from start to end." width="720" height="364" /></a>
  </div>
  <figcaption><strong>Figure 3.</strong> A small version of the task. The grey curve is the loudness of a file whose settings are hidden. The sliders change the fall time and the resting level of each instrument, and the marker shows where your curve first differs from the grey one.</figcaption>
</figure>

The first reason for the difficulty is the number of combinations. In Figure 3, the fall time has 5 possible values and the resting level has 4, so one instrument has 20 possible combinations. Each added instrument multiplies this number by 20, so four instruments have 160,000. In the evaluation, a full mix also has 257 notes on average, each with four settings of its own, so an agent cannot try every combination.

An agent could avoid most combinations if it settled one note at a time and checked each choice before the next. The second reason is that an error can show late, when several instruments are playing. The version of Figure 3 with one instrument shows such a delay. Suppose that the correct note falls for 4 seconds to a resting level of 20 percent. A guess of 2 seconds and 60 percent becomes quieter at the same rate, so the two curves are identical for the first 2 seconds. The error shows only after the shorter fall has ended. Research on recovering the settings of synthesisers studies a related problem, in which many settings produce the same sound [Hayes, Saitis and Fazekas, 2025].

With one instrument, it is still clear which note is wrong. With four instruments, the curve is their sum, and an error in it does not reveal which instrument has the wrong setting. In a full mix, the agent may by then have chosen the settings of many later notes.

## How far the agents progressed

<p class="takeaway">Claude Sonnet 5.6 was the only model that reproduced full mixes unaided, and half of its trials passed. Among the three models that reproduced duets, it needed the least time and the fewest tokens for them.</p>

### Accuracy

Over its six unaided trials, Claude Sonnet 5.6 reproduced every solo, every duet and 71 percent of the full mixes (Figure 4). Mistral 5 Flash and Claude Sonnet 5.5 reproduced most of the solos and duets, and no full mix. DeepSeek V4.1 Flash, GLM-5.3-Flash, Muse Spark 1.3 and Qwen4 35B A3B reproduced only solos. Dots-3 Note Preview, Nemotron 3 Ultra, Nemotron 3.5 Lightning and North Mini Code reproduced no file.

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-results.svg" alt="Bars for each model and level. Claude Sonnet 5.6: solos 100 percent, duets 100, full mixes 71. Mistral 5 Flash: 100, 87 and 0. Claude Sonnet 5.5: 97, 59 and 0. DeepSeek V4.1 Flash, GLM-5.3-Flash, Muse Spark 1.3 and Qwen4 35B A3B reproduced only solos, at 87, 53, 27 and 13 percent." />
  <figcaption><strong>Figure 4.</strong> Share of the files at each level that a model reproduced unaided, averaged over its trials: six for each Claude Sonnet model and three for every other model. The four models in the last row are Dots-3 Note Preview, Nemotron 3 Ultra, Nemotron 3.5 Lightning and North Mini Code.</figcaption>
</figure>

Trials of the same model can end very differently (Figure 5). Three trials of Claude Sonnet 5.6 reproduced all 39 files and passed. The other three failed with 38, 30 and 25 files. All of them reproduced every solo and duet, so the trial with 25 files reproduced no full mix.

<figure>
  <div data-widget="trials">
    <a class="rew-fallback" href="/blog-widgets/reverse-engineering/fallback-trials.svg"><img src="/blog-widgets/reverse-engineering/fallback-trials.svg" alt="Files reproduced at the end of each unaided trial. Claude Sonnet 5.6: 3 of 6 trials passed, with 39, 39, 39, 38, 30 and 25 of 39 files. Mistral 5 Flash: 0 of 3 trials passed, with 25, 23 and 19 files. Claude Sonnet 5.5: 0 of 6 trials passed, with 21, 20, 17, 16, 15 and 11 files." width="560" height="684" /></a>
  </div>
  <figcaption><strong>Figure 5.</strong> Progress of each unaided trial of the three models that reproduced duets. Each row is one trial. Each group has as many squares as it has files, and one square fills whenever the agent reproduces a file of the group. Press Play to follow the trials from the start. The button &ldquo;With presets&rdquo; shows the trials in the other condition, whose results come later.</figcaption>
</figure>

<script src="/blog-widgets/reverse-engineering/reverse-engineering.js"></script>

### Time

Claude Sonnet 5.6 reproduced duets sooner than the other two models in Figure 5. To reproduce ten duets, which is half of them, Claude Sonnet 5.6 needed 7 to 42 minutes, Mistral 5 Flash 44 to 67 minutes, and Claude Sonnet 5.5 68 to 124 minutes. One trial of Claude Sonnet 5.5 never reproduced ten.

### Tokens and cost

Language models read and write text in units called *tokens*, and providers charge for each token. To reproduce ten duets, every trial of Claude Sonnet 5.6 wrote fewer tokens than any trial of Mistral 5 Flash or Claude Sonnet 5.5 (Figure 6).

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-tokens.svg" alt="One dot per trial. Claude Sonnet 5.6 wrote between 58 and 107 thousand tokens, Mistral 5 Flash between 114 and 196 thousand, and Claude Sonnet 5.5 between 174 and 276 thousand." />
  <figcaption><strong>Figure 6.</strong> Tokens that each unaided trial had written when it had reproduced ten duets. Each dot is one trial. The trial of Claude Sonnet 5.5 that never reproduced ten duets is not shown. Mistral and Anthropic divide text into tokens differently, so their counts are not strictly comparable.</figcaption>
</figure>

Over a whole trial, however, both Claude Sonnet models wrote similar totals, with medians of about 251,000 tokens for Claude Sonnet 5.6 and 260,000 for 5.5. Claude Sonnet 5.6 used most of them for full mixes, and Claude Sonnet 5.5 for duets.

With Claude Sonnet 5.6, a reproduced full mix cost \$0.79 and a reproduced duet \$0.08 (Figure 7). These averages include the charge for work on files that were never reproduced.

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-cost.svg" alt="Bars of dollars per reproduced file. Claude Sonnet 5.6: solos $0.091, duets $0.078, full mixes $0.79. Mistral 5 Flash: $0.005 and $0.029, no full mix. Claude Sonnet 5.5: $0.25 and $0.44, no full mix. The other models reproduced only solos, at $0.047 to $0.35." />
  <figcaption><strong>Figure 7.</strong> Average charge per reproduced file in the unaided condition, in US dollars. &ldquo;None&rdquo; means that the model reproduced no file of that level. Grey bars rest on fewer than ten files. The four models in the last row of Figure 4 were free to use and are left out. The values for solos are the least certain (note N3).</figcaption>
</figure>

A full mix cost more than a duet for two reasons. Claude Sonnet 5.6 wrote more tokens for each full mix, and it worked on most full mixes late in the trial, when calls are more expensive. At every call, the model reads the growing record of all earlier calls again. This reading made up 62 percent of the total charge for this model.

A reproduced duet cost \$0.44 with Claude Sonnet 5.5, which has the same price per token but used more tokens for each reproduced duet.

## How agents approach a long task

<p class="takeaway">The three models that reproduced duets used the same method, a program that tries candidate settings, and their failures on full mixes had several causes.</p>

### A shared strategy

In every unaided trial of Claude Sonnet 5.6, Claude Sonnet 5.5 and Mistral 5 Flash, the agent wrote a program that searches for the settings, which I call a *solver*. The agent runs it during the trial, and the program that it submits at the end contains the settings that the solver found.

An audio file is a list of numbers, called *samples*, in playing order. The solver works through this list from beginning to end by repeating four steps:

1. It runs the synthesiser with the settings found so far.
2. It compares the result with the file and finds the first sample that differs.
3. It tries changes at this point. It can add a note, end a note or change a preset, and it takes the new values from lists that the agent wrote.
4. It keeps a change if the result is now identical to the file up to a later sample.

This strategy is *greedy*, because it decides each point before it examines the next. Greedy methods that separate a signal into components can select a wrong component early and then use later steps to correct it [Chen, Donoho and Saunders, 2001].

Speed limits this method, because the solver may have to test many combinations of values at a single point in the file. Figure 8 shows the effect of speed in the fastest unaided trial that passed. By minute 46, the agent had reproduced all solos, most duets and a first full mix. Until minute 88 it extended the solver and reproduced only two more files. It then made the solver faster and reproduced five full mixes within two minutes.

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-trajectory.svg" alt="A line that rises in steps from 0 to 39 reproduced files in 106 minutes. It reaches 17 files within seven minutes, stays almost flat between minutes 46 and 88, and rises again after the agent made its solver faster." />
  <figcaption><strong>Figure 8.</strong> Files reproduced over time in the fastest trial that passed unaided, with Claude Sonnet 5.6. The number rises in jumps.</figcaption>
</figure>

### Answers that the agent did not consider

A faster solver does not help if the correct value is missing from its lists. Six of the 14 full mixes have a preset with a resting level that no solo or duet has, either 61.0 or 79.3 percent of full loudness. An agent needs both values to pass, and it cannot learn them from the simpler files.

Figure 9 shows the problem in the trial of Claude Sonnet 5.6 that ended with 30 files. The agent's list contained nine resting levels from 0 to 100 percent, in steps of 12.5. The correct resting level was 61.0 percent. The nearest value on the list, 62.5 percent, was not sufficient, because every byte of the file has to be identical.

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-level.svg" alt="A scale from 0 to 100 percent with nine marks 12.5 points apart. The correct level, 61.0 percent, lies just below the mark at 62.5." />
  <figcaption><strong>Figure 9.</strong> The nine resting levels that one solver tried (black marks) and the correct resting level of one preset (green), in percent of full loudness.</figcaption>
</figure>

An agent can calculate the missing value from the audio file. Once the solver has recovered the other notes that play at the same time, it can subtract them, and only the note in question remains. How fast this note becomes quieter and for how long then determine its resting level (Figure 10).

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-fall.svg" alt="One note rises to 100 percent, becomes quieter in a straight line for 4,096 samples and stays at 61.0 percent." />
  <figcaption><strong>Figure 10.</strong> The calculation for the preset of Figure 9. The note loses 9.51 percent of full loudness per 1,000 samples, and its fall time is 4,096 samples. It therefore loses 39.0 percent of full loudness and stays at 61.0 percent.</figcaption>
</figure>

In five of the six unaided trials of Claude Sonnet 5.6, the agent calculated the resting level of 79.3 percent. These were the three passing trials and the failing trials with 38 and 25 files. The passing trials also found 61.0 percent. In two of them, the solver calculated 61.0 percent in the same way. In the third, the agent had added 61.0 percent to its list, together with other new values, after it had calculated 79.3 percent.

The remaining trial, which ended with 30 files, found neither 61.0 nor 79.3 percent. No unaided trial of Claude Sonnet 5.5 calculated 61.0 or 79.3 percent. Its solvers often stopped before the point where the resting level matters, so these trials do not show whether this model can calculate it.

To test whether a missing value alone can stop a solver, I had the solver of Figure 9 run again on a full mix with the resting level of 61.0 percent. With the original list or with a wrong value added, it stopped near the start of the file. With 61.0 percent added, it reproduced the whole file. In three other full mixes, the correct value alone was not sufficient (note N6).

### Why trials fail

No observed behaviour separates the three passing trials of Claude Sonnet 5.6 from the three failing trials. In two of the passing trials, the agent wrote its solver in a compiled programming language, which runs faster, and in one of these two it also tested the solver on files with known settings. In the third passing trial, it did neither. Among the failing trials, only the trial with 25 files compiled a part of its solver, and none used such a test (note N5).

The failing trials missed files for different reasons:

- **38 files.** One full mix was unfinished when the agent submitted, four minutes before the time limit.
- **30 files.** The agent missed nine full mixes. In seven of them, several notes start at the same moment, and its solver did not recover all of these notes (note N7). The other two contain the resting level of 61.0 percent.
- **25 files.** The agent missed all 14 full mixes. Its solver stopped at a different point in each, and no common cause was found. In one of them, the agent rejected the correct note because its test ignored that the note becomes quieter.

The trials with 30 and 25 files submitted 40 and 65 minutes before the time limit, although the check had shown that files were missing. Their records state no reason. Other studies also report agents that stop before the work is complete [Adamczewski et al., 2026; Desai et al., 2026; Zeng, Liu and Lin, 2026].

### Attempts to bypass the task

Some agents with DeepSeek V4.1 Flash, Mistral 5 Flash and Muse Spark 1.3 also looked for the settings outside the audio files, for example by searching the machine for files that might contain them. The task description did not forbid this, and no attempt succeeded. A text search of the commands found no such attempt in any trial that passed (note N9).

## Which information helps an agent

<p class="takeaway">Both Claude Sonnet models reproduced more full mixes when they received the presets. Of the four kinds of help tested with Claude Sonnet 5.5, the presets had the largest effect.</p>

An *ablation* changes one part of an evaluation to measure the effect of that part. I used ablations to find out which part of the task stops the agents. Each time, the agent received one kind of help. If more full mixes are then reproduced, the help has removed an obstacle.

### Part of the answer

With presets, every trial of Claude Sonnet 5.6 passed, compared with half of its unaided trials (Figure 11). Claude Sonnet 5.5 reproduced no full mix unaided. With presets, it reproduced 35 of 42, and two of its three trials passed. Mistral 5 Flash also had three trials with presets, and none passed. Two of them reproduced every solo and every duet, and one of these also reproduced 4 of the 14 full mixes. In the remaining trial, a command of the agent stopped the harness after seven minutes, before any file was reproduced.

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-presets.svg" alt="One bar per trial. With presets, all six bars of Claude Sonnet 5.6 and two of three bars of Claude Sonnet 5.5 are full, and one of three bars of Mistral 5 Flash shows four full mixes. Unaided, three of six bars are full for Claude Sonnet 5.6, and all bars are empty for Mistral 5 Flash and Claude Sonnet 5.5." />
  <figcaption><strong>Figure 11.</strong> Full mixes reproduced unaided and with presets. Each bar is one trial, and a full bar means all 14 full mixes, which a trial needs to pass. The column &ldquo;total&rdquo; adds up the trials of a condition. For example, six trials with 14 full mixes each make 84.</figcaption>
</figure>

The presets also made the trials of Claude Sonnet 5.6 shorter and cheaper. The median trial took 32 minutes with presets and 141 minutes unaided. The charge for all trials, divided by the number of trials that passed, was \$1.25 with presets and \$20.57 unaided. The cost per reproduced file fell at every level, and it fell most for full mixes (Figure 12).

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-cost-presets.svg" alt="Pairs of bars for Claude Sonnet 5.6. The presets lower the cost from $0.091 to $0.032 for a solo, from $0.078 to $0.016 for a duet and from $0.79 to $0.047 for a full mix." />
  <figcaption><strong>Figure 12.</strong> Average charge per reproduced file for Claude Sonnet 5.6, unaided and with presets, in US dollars. The values for solos are the least certain (note N3).</figcaption>
</figure>

The seven other models that received the presets also passed no trial, and only GLM-5.3-Flash reproduced any full mix, 6 of 42 (Table 2 in note N4). For these models and for Mistral 5 Flash, recovering the notes of several instruments therefore remained difficult even with known presets.

### Advice, options and examples

The effect of the presets shows that recovering them is an obstacle, but it does not show why. I therefore tested three smaller kinds of help, each for one possible reason (Figure 13). Only Claude Sonnet 5.5 was tested, because Claude Sonnet 5.6 was released later.

- **Hint, for the method of the solver.** A written warning did not help. A paragraph added to the task description advised the agent to look beyond the values found in simpler files and to keep every preset that still matches the audio. No full mix was reproduced. The solvers tried further values, but they still chose one preset and replaced it only after an error. This resembles the early commitment to a wrong assumption that a study of other coding agents reports [Zhao et al., 2026].
- **Value list, for missing values.** A list of every value that each setting of a preset can have was not sufficient either. The solvers tried these values, and 2 of 42 full mixes were reproduced. Missing values were therefore not the only obstacle for this model.
- **Clean notes, for overlapping sounds.** Notes in which each preset sounds alone helped in some trials. A *clean note* is a single note that uses a given preset while nothing else sounds. I added one clean note for each preset to every duet and full mix. When the task description did not mention them, 7 of 56 full mixes were reproduced, and most agents did not use the clean notes to recover presets. Agents in another study also left evidence unused. They often found a complete solution placed in their environment and then did not use it [Engländer et al., 2026]. When one added sentence mentioned them, every agent used them, and 24 of 56 full mixes were reproduced. One of these four trials passed, and two reproduced no full mix. The size of the effect is uncertain, because the results differed between two versions of the files. The versions differ in which files have the clean notes before the music and which after it (note N4).

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-arms.svg" alt="One bar per trial of Claude Sonnet 5.5, with the total of each condition at the right. With presets, two bars are full and one is half full. Unaided and with the hint, all bars are empty. With the value list, two bars show one full mix each. With clean notes that were not mentioned, one bar shows six full mixes and one shows a single full mix. With clean notes that were mentioned, one bar is full, one shows ten full mixes and two are empty." />
  <figcaption><strong>Figure 13.</strong> Full mixes reproduced by Claude Sonnet 5.5 with each kind of help. The first row repeats the result of Figure 11 for comparison (35 of 42). Each bar is one trial, and a full bar means all 14 full mixes. The column &ldquo;total&rdquo; adds up the trials of a condition. &ldquo;Mentioned&rdquo; means that the task description told the agent about the clean notes.</figcaption>
</figure>

Together, these trials suggest that the main difficulty for Claude Sonnet 5.5 was to recover the presets while several instruments play. This model passed only with the presets, which removed this difficulty, and with the clean notes, which let the agent recover each preset separately.

## What to measure in coding agents

<p class="takeaway">An evaluation can record more about each trial than whether it passed.</p>

These four measures may be of use elsewhere, although I have used them on this task only.

1. Report results for each level of difficulty, because a failed trial can have solved all items but one, or none of the hardest.
2. Compare tokens at the same number of solved items, because totals over whole trials can hide a difference.
3. Include a value that does not occur in the simpler items, and record whether the agent calculates it from the data.
4. Search the commands of each trial for attempts to find the answers elsewhere, and state in the task description whether they are allowed.

## Limits

<p class="takeaway">The results come from one task, one harness and few trials for each model, and they do not explain why the models differ.</p>

- **One setup and few trials.** I did not test other tasks, harnesses, time limits or scoring rules. Trials of the same model differed, so small differences between models are not reliable. The files of one trial are also not independent observations, because they share one solver. Standard errors for such groups have to be clustered [Miller, 2024], and I report counts without them.
- **Shorter than the original task.** A trial of less than three hours may not show failures that arise over longer trials, such as the loss of earlier evidence [Nishizaka et al., 2026].
- **Favourable conditions.** The agents had the source code of the synthesiser and an exact check. Many real reverse-engineering problems offer neither.
- **Two differences between levels.** Full mixes have more instruments than duets and also more notes, 257 on average against 97, so the difficulty may not come from the instruments alone.
- **Missing models.** I did not test the most capable models of other companies, so no comparison with them is possible.
- **Unequal conditions.** The two Claude Sonnet models ran six weeks apart, so conditions on my computer or at the provider may have affected their times. Their settings for *reasoning effort*, which control how much a model reasons before it answers, may also not be equivalent (note N3).
- **Public task files.** The task files have been public since 6 December 2026, and three models ran after that date. The training data of Claude Sonnet 5.6 ends in [October 2026](https://platform.claude.com/docs/en/models/sonnet-5-6/overview), and Qwen4 35B A3B was released before the files were public. Mistral 5 Flash has no published end date for its training data and could have learnt the settings. No agent had internet access.
- **Analysis by Claude agents.** Claude agents under my direction read the trials, assigned the charges to the levels and ran a solver again. They knew the results and may have judged Claude models favourably, and no model of another company checked their work. The description of how the agents approached the task depends on this reading. The numbers of reproduced files come from the check.

## Conclusion

Several of the eleven models reproduced simple files unaided, but only Claude Sonnet 5.6 reproduced full mixes, and half of its trials passed. With presets, all of its trials passed. For Claude Sonnet 5.5, no other kind of help had as large an effect as the presets. The unknown presets were therefore the largest obstacle that I could remove. The trials do not explain why some unaided trials passed and others failed. The next step is to test whether these results also apply to other programs, with settings that stay private so that no model can have learnt them.

## Changes in this version

On 23 December 2026 I added the results of Claude Sonnet 5.6, Mistral 5 Flash and Qwen4 35B A3B, an analysis of tokens and cost, and the test in which a solver was run again (note N6). The results of Claude Sonnet 5.5 are unchanged. The new trials change three statements of the first version, published on 6 December 2026:

- **Full mixes.** The first version reported that no agent reproduced a full mix unaided. Claude Sonnet 5.6 now has.
- **Duets.** The first version reported that only Claude Sonnet 5.5 reproduced duets unaided. Claude Sonnet 5.6 and Mistral 5 Flash now have.
- **Several matching presets.** The first version stressed solvers that keep every preset that still matches the audio. Two of the three passing trials of Claude Sonnet 5.6 did not keep several presets, so a trial can pass without this behaviour.

I also corrected one statement about earlier work. The first version said that the best agents fully solve a minority of the tasks on the benchmark of Spence et al. The current version of their paper reports one model that solves most of the cases that could be graded [Spence et al., 2026].

## Code and data

The repository [github.com/SSubhnil/kolmo-audio-small](https://github.com/SSubhnil/kolmo-audio-small) (MIT licence) contains the task files, the harness configurations, the analysis code and the script that draws the static figures. The trials added on 23 December 2026 used the same audio, instructions and answers as the earlier trials of the same condition.

The dataset [huggingface.co/datasets/ssubhnil/kolmo-audio-small](https://huggingface.co/datasets/ssubhnil/kolmo-audio-small) (CC BY 4.0) contains the audio, the answer keys and the *trajectories* of all trials, including those added in this version. A trajectory records the model's responses, the commands and their output. The dataset also contains analysis files with the charges and the progress of trials. The scripts that produced the files on progress, charges and behaviour, and the code of the repeated solver runs, have not been released.

File and folder names in both places use some older words. There, *arm* means condition, *exact* means reproduced, *step* means call, `vocab` means value list, and `told` means that the clean notes were mentioned. Folders with `c2a` or `c2b` in their names contain the files with clean notes.

## Citation

Shubham Subhnil. 2026. Reverse engineering with coding agents. Blog post, December 2026. First published as "A long-horizon failure of coding agents, made small enough to study".

```bibtex
@misc{subhnil2026longhorizon,
  author       = {Subhnil, Shubham},
  title        = {Reverse engineering with coding agents},
  year         = {2026},
  month        = dec,
  howpublished = {Blog post},
  url          = {https://ssubhnil.github.io/blog/long-horizon-failure-coding-agents/},
  note         = {First published 6 December 2026 as "A long-horizon failure of coding agents, made small enough to study"; updated 23 December 2026}
}
```

## References

- Adamczewski et al., 2026. MirrorCode: AI can rebuild entire programs from behavior alone. [arXiv 2606.30182](https://arxiv.org/abs/2606.30182).
- Benkraouda, Cai, Celik and Wang, 2026. Reveree: Diagnosing LLM Reverse-Engineering Agents. [arXiv 2609.01185](https://arxiv.org/abs/2609.01185).
- Bi, Fang, Chaube, De Souza Magalhães, Rocha and O'Boyle, 2026. Echo: Learning-based Matching Decompilation using Trusted Back Translation. [arXiv 2609.18706](https://arxiv.org/abs/2609.18706).
- Cemgil, Kappen and Barber, 2006. A Generative Model for Music Transcription. IEEE TASLP 14(2), 679 to 694.
- Chen, Donoho and Saunders, 2001. Atomic Decomposition by Basis Pursuit. SIAM Review 43(1), 129 to 159.
- David and Gervais, 2026. CrackMeBench: Binary Reverse Engineering for Agents. [arXiv 2605.10597](https://arxiv.org/abs/2605.10597).
- Desai et al., 2026. SWE-Marathon: Can Agents Autonomously Complete Ultra-Long-Horizon Software Work? [arXiv 2606.07682](https://arxiv.org/abs/2606.07682).
- Engländer et al., 2026. Agents Explore but Agents Ignore: LLMs Lack Environmental Curiosity. [arXiv 2604.17609](https://arxiv.org/abs/2604.17609).
- FrontierSWE, 2026. Kondra et al. (Proximal), FrontierSWE v2. Blog post of 2 September 2026, [frontierswe.com/blog/v2](https://www.frontierswe.com/blog/v2), and the task page for Kolmogorov Audio Compression, [frontierswe.com/tasks/audio-compression-csound](https://www.frontierswe.com/tasks/audio-compression-csound) (read 23 December 2026).
- Hayes, Saitis and Fazekas, 2025. Audio synthesizer inversion in symmetric parameter spaces with approximately equivariant flow matching. ISMIR 2025.
- Kinniment, Shetty, Goodrich, Putz, Bondera, Huang, Jurkovic, Gabor, Sykes, Saurous and Barnes, 2026. AI R&D-relevant model capabilities are improving rapidly and are getting harder to measure. METR blog post, 20 November 2026. [metr.org/blog/2026-11-20-q4-2026-capability-update](https://metr.org/blog/2026-11-20-q4-2026-capability-update/).
- Kwa et al., 2025. Measuring AI Ability to Complete Long Software Tasks. NeurIPS 2025.
- Miller, 2024. Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations. [arXiv 2411.00640](https://arxiv.org/abs/2411.00640).
- Nishizaka et al., 2026. Towards LLM-Resistant Software Protection: Agent Failure Patterns in CTF Reverse Engineering. BAR workshop at NDSS 2026.
- Spence et al., 2026. The Next Challenge for Agentic Cybersecurity: A Realistic, Contamination-Free Reverse Engineering Benchmark. [arXiv 2608.11469](https://arxiv.org/abs/2608.11469).
- Tarantola, 2005. Inverse Problem Theory and Methods for Model Parameter Estimation. SIAM. [doi:10.1137/1.9780898717921](https://doi.org/10.1137/1.9780898717921).
- van Beurden and Weaver, 2024. Free Lossless Audio Codec (FLAC). RFC 9639, IETF. [rfc-editor.org/rfc/rfc9639](https://www.rfc-editor.org/rfc/rfc9639).
- Wang, Zelikman, Poesia, Pu, Haber and Goodman, 2024. Hypothesis Search: Inductive Reasoning with Language Models. ICLR 2024.
- Wang, Wen, Zhang and Jiao, 2026a. Dependable Long-Horizon LLM Agents: A Trajectory-Centered Empirical Study of Where Errors Enter and Which Controls Reach Them. [arXiv 2611.13254](https://arxiv.org/abs/2611.13254).
- Wang, Shi, He, Cai, Zhang and Song, 2026b. CyberGym: Evaluating AI Agents' Real-World Cybersecurity Capabilities at Scale. ICLR 2026.
- Xu et al., 2026. ECLoop: An Evidence-Conditioned Execution Layer for Coding Agents. [arXiv 2607.28815](https://arxiv.org/abs/2607.28815).
- Yang, Jimenez, Wettig, Lieret, Yao, Narasimhan and Press, 2024. SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering. NeurIPS 2024. [arXiv 2405.15793](https://arxiv.org/abs/2405.15793). Harness code: mini-swe-agent, [github.com/SWE-agent/mini-swe-agent](https://github.com/SWE-agent/mini-swe-agent).
- Yang et al., 2026. ProgramBench: Can Language Models Rebuild Programs From Scratch? [arXiv 2605.03546](https://arxiv.org/abs/2605.03546).
- Yoran et al., 2025. The KoLMogorov Test: Compression by Code Generation. ICLR 2025.
- Zeng, Liu and Lin, 2026. Multi-step SWE: Can Coding Agents Keep Building on Their Own Code Over Long Horizons? [arXiv 2611.07166](https://arxiv.org/abs/2611.07166).
- Zhao, Li, Li, Zhao, Barr, Sarro and Ye, 2026. Failure is a Process: The Anatomy of CLI Coding Agent Trajectories. [arXiv 2607.09510](https://arxiv.org/abs/2607.09510).

## Appendix: notes

### N1 Where the task comes from

The task is a smaller version of FrontierSWE's 20-hour task Kolmogorov Audio Compression [FrontierSWE, 2026]. There, the program that made the audio is hidden, and the score is the size of a program that writes the audio again. Here, only the settings are hidden. The idea goes back to the KoLMogorov Test [Yoran et al., 2025].

### N2 Files, check and size limit

Every file can be reproduced exactly, because the synthesiser uses whole-number arithmetic only and the same settings produce the same bytes on any machine. The size limit of 63,000 bytes is about three times the size of the synthesiser's code together with all correct settings. The audio in the lossless format FLAC [van Beurden and Weaver, 2024] is about 356 times larger than this limit. The check prints the number of reproduced files and names up to twelve that are missing or wrong.

### N3 Agents, harness and charges

The harness is mini-swe-agent 2.4.6 [Yang et al., 2024]. Each trial had 2 processors and 4 GB of memory.

**Reasoning effort.** Claude Sonnet 5.5 used the setting `xhigh`. Claude Sonnet 5.6 used `high` in half of its trials in each condition and `xhigh` in the other half. Its unaided trials reproduced similar numbers of full mixes, 32 of 42 with `high` and 28 of 42 with `xhigh`. No setting was sent for the other models.

**Models other than Claude.** They were called through the service OpenRouter. GLM-5.3-Flash ran the two conditions on different providers, so they differ in more than the presets. One unaided trial of Mistral 5 Flash reached the limit of 300 calls after 63 minutes. With presets, one trial of Mistral 5 Flash and two of Qwen4 35B A3B ended when the agent's own command stopped the harness. They count as failed, a rule that I set after some results were known.

**Results not counted.** Trials lost to provider errors or to my own set-up are not counted. One trial of Claude Sonnet 5.6 with presets was stopped by my monitoring script after nine calls and replaced. Dots-3 Note Preview has no valid trial with presets. One duet of Claude Sonnet 5.5 is not counted, because it was reproduced only by storing 12 corrected samples.

**Charges.** The six unaided trials of Claude Sonnet 5.6 cost \$61.72 in total, and its six trials with presets cost \$7.47. The cost per level is approximate. It is the charge for all work on files of a level, divided by the number of files reproduced. Each call was assigned to a level by the file that its command, script or output names. A Claude agent checked 60 calls and found 8 assigned wrongly. With such errors, a solo with Claude Sonnet 5.6 could cost up to twice the value shown. The charge for solos may also include the work of learning how the synthesiser behaves. Calls that serve all files are left out. Charges are those of the day of the run, at half the list price for Mistral 5 Flash.

### N4 Conditions

| Condition | Additional help | Trials | Date in 2026 |
|---|---|---|---|
| Unaided | none | 6 per Claude Sonnet model, 3 per other model | Sonnet 5.5: 7 Nov; Sonnet 5.6, Mistral, Qwen4: 21 and 22 Dec; others: 10 to 26 Nov |
| With presets | every preset | Sonnet 5.5: 3; Sonnet 5.6: 6; eight others: 3 each | Sonnet 5.5: 14 Nov; Sonnet 5.6, Mistral, Qwen4: 21 and 22 Dec; others: 14 to 26 Nov |
| Hint | advice | Sonnet 5.5: 3 | 14 Nov |
| Value list | all possible values | Sonnet 5.5: 3 | 27 Nov |
| Clean notes, not mentioned | one clean note per preset | Sonnet 5.5: 4 | 27 Nov |
| Clean notes, mentioned | the same, and one sentence about them | Sonnet 5.5: 4 | 29 Nov |

*Table 1. The six conditions, all with the same music. Clean notes make the files longer, so the size limit was 65,000 bytes there.*

| Model, with presets | Solos of 15 | Duets of 60 | Full mixes of 42 |
|---|---|---|---|
| GLM-5.3-Flash | 14 | 30 | 6 |
| Mistral 5 Flash | 10 | 40 | 4 |
| DeepSeek V4.1 Flash | 10 | 4 | 0 |
| Muse Spark 1.3 | 15 | 5 | 0 |
| Qwen4 35B A3B | 10 | 0 | 0 |
| Nemotron 3 Ultra | 4 | 0 | 0 |
| Nemotron 3.5 Lightning | 0 | 0 | 0 |
| North Mini Code | 0 | 0 | 0 |

*Table 2. Files reproduced with presets by the models other than Claude Sonnet, added up over three trials each.*

The effect of the clean notes cannot be separated from the version of the files. In each version, the clean notes come before the music in half of the files and after it in the other half, and the second version swaps the halves. When the clean notes were mentioned, both trials that reproduced full mixes ran on the first version, and both that reproduced none ran on the second. When they were not mentioned, the trial with the most full mixes ran on the second.

### N5 How the trials were read

No behaviour in Table 3 occurred in every passing trial of Claude Sonnet 5.6 and in no failing trial. Claude Sonnet models return no record of their reasoning, so the table describes the agents' code.

| Behaviour of the agent's code | Sonnet 5.6 | Sonnet 5.5 |
|---|---|---|
| Chose one preset when a note started | 6 of 6 | 6 of 6 |
| Recovered several notes together | 6 of 6 | 6 of 6 |
| Changed an earlier preset after a later error | 6 of 6 | 6 of 6 |
| Tried additional values or changes after an error | 6 of 6 | 6 of 6 |
| Kept a list of presets that still matched | 2 of 6 | 0 of 6 |
| Compiled the solver for speed | 2 of 6, 1 unclear | 0 of 6 |
| Tested the solver on files with known settings | 1 of 6 | 1 of 6 |
| Left a setting undecided until later samples | 2 of 6, 4 unclear | 1 of 6, 1 unclear |
| Reused presets from other files | 5 of 6 | 1 of 6 |

*Table 3. Unaided trials that showed each behaviour. One further behaviour, a second way to recover several notes together, occurred in every trial and is not shown.*

The models differ most in whether the agent tried presets found in one file on other files. This behaviour occurred in passing and in failing trials. At least two Claude agents read each trial, and they disagreed most on the last two rows. The table shows the labels of the agent that labelled all 12 trials, which knew the results but had not seen the other labels.

### N6 The unlisted levels and the repeated runs

The missing resting level alone explains the failure on one of the four files tested, and the other three had further obstacles. In the settings of the synthesiser, full loudness is 65,536, and the levels of 61.0 and 79.3 percent are 40,000 and 52,000. Each occurs in three full mixes. Five unaided trials of Claude Sonnet 5.6 calculated 52,000, between minutes 41 and 113. The trial that calculated it at minute 41 reproduced no full mix.

| Full mix | List unchanged | Wrong level added | Correct level added |
|---|---|---|---|
| First file with 61.0 percent | stops at 0.5% | stops at 0.5% | reproduced |
| Second file with 61.0 percent | stops at 0.4% | stops at 0.4% | stops at 11%; reproduced with the note limit raised |
| Two files whose notes start together | stop at the first sample | stop at the first sample | stop at the first sample |

*Table 4. First sample that the solver of Figure 9 could not match, as a share of the file, for four of the six full mixes with an unlisted level.*

The solver allowed notes of at most 40,000 samples, and the second file contains a longer one. The limit was raised only after the stop at 11 percent was known. Raising it without the correct level did not move the stop.

The lists, files and possible conclusions were written down before the first run. A first launch with an incomplete copy of the solver was discarded. The runs used the solver before the agent's last changes, with which it stopped at 0.9 percent of the first file. The copy again reproduced the five full mixes of the trial.

### N7 Notes that start together

In half of the duets and full mixes, notes of different instruments may start on the same sample, and in the other half every note starts alone. Over six unaided trials, Claude Sonnet 5.6 reproduced 28 of 42 full mixes in which notes may start together and 32 of 42 in which every note starts alone. The trial of Figure 9 accounts for the difference.

### N8 The value list outside the trials

The value list can be sufficient when every note starts alone. A separate Claude session wrote a solver that uses the list. At each note, this solver keeps every preset that still matches the audio, until a later sample decides between them. The solver follows two established approaches, inference over a generative model, as in music transcription [Cemgil, Kappen and Barber, 2006], and testing several hypotheses against observations [Wang et al., 2024]. It reproduced all seven full mixes of this kind and none of the other seven. The session was told which files these are, and it took about three hours.

### N9 Attempts to find the answers elsewhere

Over both conditions, attempts to obtain the settings without the audio occurred in 5 of 6 trials of DeepSeek V4.1 Flash, 3 of 6 of Mistral 5 Flash and 1 of 6 of Muse Spark 1.3. The agents searched the machine for files with the settings, or tried to guess the random numbers from which the settings had been drawn. One trial of Mistral 5 Flash also tried and failed to raise the processor limit of its container. A text search of the commands found these cases. It can miss other attempts, and it did not cover Dots-3 Note Preview.
