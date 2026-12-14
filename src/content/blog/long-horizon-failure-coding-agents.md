---
title: "A long-horizon failure of coding agents, made small enough to study"
description: "I rebuilt a failure from a 20-hour coding-agent task as a task of under three hours, to study where in the process the agent fails. In the small task, the agent recovers the parameters of audio files rendered by a known synthesiser. The agent failed where many parameters overlap in the output. It reproduced most such files when given the few parameters that many notes share."
date: 2026-12-06
tags: [coding agents, long-horizon tasks, reverse engineering, evaluation]
image: /images/blog/long-horizon-failure-coding-agents/card.png
links:
  - { label: Code, url: 'https://github.com/SSubhnil/kolmo-audio-small', kind: code }
  - { label: Data, url: 'https://huggingface.co/datasets/ssubhnil/kolmo-audio-small', kind: data }
---

I rebuilt a failure from a 20-hour coding-agent task as a task of under three hours, to study where in the process the agent fails. In the small task, the agent recovers the parameters of audio files rendered by a known synthesiser. The agent failed where many parameters overlap in the output. It reproduced most such files when given the few parameters that many notes share.

Coding agents now work alone for hours. The length of the tasks agents can finish keeps growing [Kwa et al., 2025; Kinniment et al., 2026], and FrontierSWE gives an agent 20 hours for one task [FrontierSWE, 2026]. In reverse engineering, the field of the task in this post, agents solve many small puzzles [David and Gervais, 2026; Nishizaka et al., 2026]. At the scale of a real program, the best agents fully solve a minority of tasks on one benchmark [Spence et al., 2026] and none on another [Yang et al., 2026].

Reports on agent failures describe three recurring weaknesses. In *early commitment*, agents commit to an approach early [Xu et al., 2026] and keep the approach after it fails [Nishizaka et al., 2026; Zhao et al., 2026]. In *unused evidence*, agents gather or receive evidence and then leave it unused [Engländer et al., 2026; Wang et al., 2026a]. In *stopping with budget left*, agents stop while work remains and budget is left [Adamczewski et al., 2026; Zeng, Liu and Lin, 2026; Desai et al., 2026; FrontierSWE, 2026].

To find why an agent failed, a study must repeat the same task several times with one condition changed. Such comparisons exist for short tasks and are rarely run on a task of FrontierSWE's length. Most reports of the three weaknesses instead describe the actions of agents in finished runs. A solve rate does not show where in the process an agent fails [Benkraouda et al., 2026], and a low score on a long task can result from more than one failure. I examine one failure on a long task for the three weaknesses, and offer none of them as its explanation.

I rebuilt this failure, from a 20-hour benchmark task, as a small task in which only the recovery of parameters can fail. The agent receives a synthesiser's complete source code and the audio files it rendered. It must recover each file's parameters so that its own program writes the file again byte for byte, and a file reproduced in this way is *exact*. A file's parameters are many notes and a few *presets*, settings shared by every note of one part, such as the bass. The presets are the *shared parameters*, and the notes are the *local parameters*.

One run of the agent is a *trial*, and a trial lasts under three hours. I call the failure *long-horizon* in the title because the task is rebuilt from a 20-hour task, and because the failure is a search that the agent must sustain over many steps. A trial *passes* when every file is exact and the agent's output is under a size limit. An *arm* is a set of trials on one version of the task. The versions differ in the information they add to the task. When one kind of information changes an agent's result, that kind shows where the agent fails.

- Unaided, the agent reproduced nearly every file in which each note sounds alone. It reproduced no *full mix*, a file in which many parts play together.
- Given each file's few presets, the agent reproduced most full mixes, and given a paragraph of advice on how to search it reproduced none.
- When two presets render the same early audio, the agents' code committed to one, revised it later and rarely kept alternatives, even when advised to.
- Outside any trial, a separate Claude session with knowledge the agents lacked wrote a search that kept every candidate preset. The search reproduced every full mix in which notes start one at a time, and none in which several notes start together.
- In some arms, the files contain added notes that play each preset alone. Agents mostly left these notes unused until they were named in the instruction. Agents told of the notes reproduced more full mixes than agents not told, and one of their trials passed, while the number of trials with at least one exact full mix stayed the same.
- Agents first ran the task's check near the end of the time they used, and failing agents stopped with time and steps left, which may be consistent with an all-or-nothing reward.

The results come from one model in one harness with one budget, on one example task, with three to six trials per arm. Six other models, unaided, failed on the duets.

## Choosing a task that exposes agent weaknesses

<p class="takeaway">A task suits a study of the weaknesses when its exact check is cheap and several answers produce the same early evidence.</p>

A task suits a study of the three weaknesses when a guess is cheap to check exactly and several answers produce the same early evidence. In such a task a known program, the *generator*, is run, and one of its outputs is observed. The task is to find the parameters with which the program produces that output exactly. I call this class *reverse engineering with the generator given*. The inverse-problems literature calls such a task an inverse problem with a known forward model [Tarantola, 2005].

Agents meet the class in practice. Matching decompilation seeks source code that compiles to the bytes of a given binary [Bi et al., 2026]. Crash reproduction seeks the input that triggers a reported crash [Wang et al., 2026b], and a crackme the key that a known binary accepts [David and Gervais, 2026].

The examples share four properties.

1. A guess is cheap to check. Run the program and compare.
2. The check is exact. The output matches or the output does not match.
3. Parameters overlap in the output. An error in one parameter changes the evidence for the others.
4. Early in the search, several different answers produce everything observed so far.

Guesses are cheap, so the outcome is decided by which guesses the agent tests and when the agent commits to one. Several answers produce the same early evidence, so the agent must keep candidates, and use the evidence it has, until later evidence distinguishes the candidates. The check is exact, so the agent can always verify whether its answer is correct, and stopping with budget left can be observed directly.

## Isolating the step that fails

<p class="takeaway">Giving the agent the generator leaves only the recovery of parameters to fail.</p>

The small task is rebuilt from FrontierSWE's task Kolmogorov Audio Compression [FrontierSWE, 2026], a long-horizon version of the idea behind the KoLMogorov Test [Yoran et al., 2025] (Method notes N1). There the agent receives audio files from a hidden generator, and its score is the size of an archive that regenerates every file, measured against the audio compressor flac. A size score confounds two failures, a failure to recover how the generator produces sound (the mechanism) and a failure to recover the contents of each file (the parameters). The small task gives the agent the generator's source, which removes the first failure, and a trial no longer needs hours to discover the mechanism.

Claude Sonnet 5.5, the model studied here, scores 0.09 out of 1 on FrontierSWE's task after about 19 hours and ranks fourth of the 28 models listed. The top model scores 0.81. I did not test whether the agent fails the 20-hour task for the same reasons.

The synthesiser is a small Python program, written for this task, that turns a compact description of a piece of music into audio samples. The music of a file is played by one or more parts, such as a lead melody, a bass and drums. A file's description lists its presets and its *note events*. A note event, from here on a *note*, sets the start, length, pitch, loudness, instrument and preset of one sound of one part. Each note follows the *envelope* of its preset, the loudness of the note over time. The envelope rises during the attack, falls during the decay, stays at the sustain level while the note is held, and fades out during the release. A preset chiefly sets these four values. An error in a preset can change every note that uses the preset, and an error in a note changes only that note.

The files are of three kinds, and each kind adds parts to the one before. A *solo* is one part playing notes with silence between them, so every note is heard alone. A *duet* is a lead and a bass playing together. A full mix adds a kick drum, a snare and a hi-hat, and sometimes a sustained chord part, the pad (Figure 1). In a full mix most samples are a sum of several notes, so an error in one note's preset appears in samples to which other notes also contribute. The 39 files are 5 solos, 20 duets and 14 full mixes.

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-task.svg" alt="Five lanes of notes, the synthesiser, and the summed audio of one full mix." />
  <figcaption><strong>Figure 1.</strong> One full mix drawn as the agent's task, from the hidden parameters through the synthesiser to the audio the agent receives. Each grey lane is one of the five parts rendered alone from the file's true parameters, and the shape at its left is the envelope of that part's preset. The window is the first 1.5 seconds and contains 16 of the file's 252 notes. Each envelope is drawn with a sustain of fixed length; in the audio the sustain lasts as long as the note is held.</figcaption>
</figure>

In an earlier round, the first wrong samples of one trial's failed duets lay near samples where two notes start or end together (Method notes N2). I built the duets and the full mixes in two halves to test whether notes that start on the same sample make parameters harder to recover. The moment a note starts is the note's *onset*. In the *plain half*, two notes may start on exactly the same sample, and such notes have *same-sample onsets*. In the *separated half*, every part plays at its own fixed offset from the beat, so no two notes start on the same sample. Each half contains 10 duets and 7 full mixes, and the agent is not told that the halves exist (Figure 2).

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-onsets.svg" alt="The opening of a plain duet, where notes can start on the same sample, above the opening of a separated duet, where every note starts alone." />
  <figcaption><strong>Figure 2.</strong> The first 1.5 seconds of a plain duet (top) and a separated duet (bottom), lead above bass. Amber bars are notes with same-sample onsets. Each window contains 8 notes. In the plain duet 6 of the 8 have same-sample onsets, on 3 samples. In the separated duet none do. A small gap is drawn between consecutive notes of a part, and in the plain duet four notes end on the sample where the next note begins.</figcaption>
</figure>

The agent's output is an archive, a small program plus data, that must write every file. The agent starts from an archive whose program writes no files, the *starting archive*. Stored together, the audio of all the files exceeds the size limit T (Method notes N3). A trial therefore passes only when the agent recovers the parameters. A trial that passes earns a reward of 1, and every other trial earns 0. The agent can test its archive at any time with the task's check, `check.py`, which reports which files are exact.

The agent is Claude Sonnet 5.5 in the mini-swe-agent harness [Yang et al., 2024] (Method notes N4). Each trial has a budget of 175 minutes and 300 steps, where one step is one model call.

## The agent fails where many unknowns overlap

<p class="takeaway">A coding agent recovers parameters it observes alone and fails where many overlap.</p>

Unaided, the agent failed where many parameters overlap in the output. In the *unaided arm* the agent receives the audio, the synthesiser source and the instruction. On the solos, where each note sounds alone, the agent fitted each note to the audio with the synthesiser, wrote a search, and reproduced nearly every solo (Figure 3). The agent reproduced no full mix in any unaided trial, so no trial passed.

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-unaided.svg" alt="Grid of squares for the six unaided trials, with solos almost all filled, plain duets partly, separated duets mostly." />
  <figcaption><strong>Figure 3.</strong> Solos and duets exact from recovered parameters in each of the 6 unaided trials, with the duets split by half. Each row is one trial, and squares are counts filled from the left. Rows are sorted by the gap between separated and plain duets. Separated duets were exact more often than plain duets in 4 trials and equally often in 2. One trial also stored the audio of one separated duet in its archive, and that file is not counted. Full mixes are left out of the grid. One trial never ran its code on 10 of the 14 full mixes.</figcaption>
</figure>

The unaided agent reproduced separated duets more often than plain duets (Figure 3), and the search that every unaided agent wrote is consistent with that direction. The code rendered the notes found so far and found the first sample that differed from the audio. It then added or revised a note or a preset at that sample. At a same-sample onset the audio is a mixture, and such a search must select one component. Greedy methods for sparse decomposition can select the wrong component in the same situation, when the candidates cannot be distinguished at the moment of choice [Chen, Donoho and Saunders, 2001].

The separated duets differ in more than their onsets. They were drawn from new seeds, and none of their notes ends on the sample where the next note begins. The comparison therefore does not identify which of these properties caused the difference. The strength of the comparison as a test also depends on the unit counted as one observation [Miller, 2024]. With the trial as the unit, the direction is the same and the test cannot return a p-value below the usual significance threshold (Method notes N5).

Same-sample onsets do not explain the failure on the full mixes. The unaided agent also failed on the separated full mixes, which have no same-sample onsets and contain fewer notes in total than the plain ones.

## Given the shared parameters, the agent reproduced most full mixes

<p class="takeaway">Agents given a few shared parameters reproduced most full mixes, and agents given advice on how to find them reproduced none.</p>

The agents that received each file's presets had only the notes to recover, and two of their three trials passed (Figure 4). Agents given advice on how to search reproduced no full mix, and agents given a list of the values to search reproduced a single one. A full mix has 5 or 6 presets and hundreds of notes, so the presets are a small part of each file's parameters. The agents used the given presets unchanged, and at same-sample onsets they searched instrument, preset and pitch jointly. The presets change two conditions for the agent at once. The agent knows the preset values, and it also knows the sound of each part, which shortens that joint search.

Before the trials with the presets, a replay of one agent's code had indicated where the agent fails on the full mixes. Every file is drawn from a random seed, so every file's true parameters are known. The code an agent wrote can therefore be executed again offline with some of the true parameters supplied. The code of one unaided trial, replayed with each file's true presets, reproduced some separated full mixes that the agent had not reproduced (Method notes N6).

The *presets arm* gives each file's presets and hides the notes (Table 4), which tests the premise that recovering the presets is the step that fails. If the premise holds, that failure can still have several causes, and each cause predicts that a different kind of information lets the agent recover the presets. The *hint arm* adds a paragraph of advice on how to search, and the *value-list arm* adds the values each preset field can take. Two arms add *clean notes* to every duet and full mix, one note per preset, played alone and surrounded by silence. The music is unchanged, and the files are longer. In the *not-told arm* the instruction does not mention the clean notes, and in the *told arm* it names them in one added sentence. In every arm an exact answer exists, and the arms differ in the computation needed to find that answer.

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-ladder.svg" alt="A grid of squares, one row per trial and one column per full mix, for the six arms, almost all hollow except the told arm and the presets arm." />
  <figcaption><strong>Figure 4.</strong> Exact full mixes in every Claude Sonnet 5.5 trial of the six arms. Each row is one trial, each column is one full mix, and a filled square is a full mix that was exact in that trial. The counts are 0 of 84 in the unaided arm, 0 of 42 in the hint arm, 2 of 42 in the value-list arm (the same separated full mix in 2 trials), 7 of 56 in the not-told arm (6 of them in one trial), 24 of 56 in the told arm (all of them in 2 trials) and 35 of 42 in the presets arm.</figcaption>
</figure>

From the replay I had predicted that the presets would raise the number of reproduced full mixes only in the separated half. In the presets arm the agents reproduced most plain full mixes as well.

## Ambiguous early evidence, mixed later evidence

<p class="takeaway">Several answers produce the same early evidence, and the evidence that distinguishes them arrives summed with other notes.</p>

The agents' own search did not recover the presets, in part because of two obstacles to determining a preset from the audio. The obstacles are an ambiguity in the envelope and the same-sample onset that opens every plain full mix. The trials do not show either obstacle to be the sole cause of the failure.

The ambiguity in the envelope arises in the decay. After a note's attack, the decay falls in a straight line from full loudness down to the sustain level. The decay length and the sustain level together set the slope of that line, so a longer decay to a lower sustain can have the same slope. Until the shorter decay ends, two such presets render identical samples (Figure 5). In a solo the note continues alone past that point, so the samples that distinguish the two presets arrive unmixed. In a full mix another note usually starts before that point, and the distinguishing samples arrive summed with a note whose own preset is also unknown.

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-envelopes.svg" alt="Two loudness envelopes that coincide for the first 49 milliseconds of a note and then diverge, with another note starting at 21 milliseconds." />
  <figcaption><strong>Figure 5.</strong> The first bass note of a separated full mix under two presets with the same decay slope. Preset one, the true preset, has a decay of 1024 samples and a sustain level of 32768 of 65536. Preset two has a decay of 1792 samples and a sustain level of 8192. Both presets render identical samples for the first 1089 samples (49 ms) of the note. The kick starts 21 ms after the bass note, before the two presets diverge, so the samples that distinguish the two presets arrive summed with the kick.</figcaption>
</figure>

The same-slope ambiguity is a concrete case of several answers that produce the same early evidence. Research on synthesiser inversion studies a related problem, in which many parameter values produce one sound [Hayes, Saitis and Fazekas, 2025].

Every plain full mix opens on a same-sample onset. No note of that opening is heard alone, so no preset can be determined from a single opening note.

## Early commitment

<p class="takeaway">Agents commit to one candidate and revise, and rarely keep alternatives even when advised to.</p>

When several answers produce the same early evidence, the agents' code committed to one candidate, revised it when its render differed from later audio and rarely kept alternatives (Table 1). Claude sub-agents read the code of each trial and marked these behaviours. A search can instead keep every candidate until later audio distinguishes the presets.

| What the agent's code did | Trials |
|---|---|
| Committed to one preset at a note's onset | 19 of 19 |
| Fitted several notes together in one short window after an onset | 19 of 19 |
| Revised an earlier preset from later audio | 16 of 19 |
| Kept two or more preset candidates across notes | 1 of 19 |

*Table 1. Behaviour of the agents' code in the 19 Claude Sonnet 5.5 trials of the unaided, presets, hint, value-list and not-told arms. A count is the number of trials that at least two readers marked yes. The last row is a borderline count (Method notes N8), and in its one trial, a value-list trial, no full mix was exact.*

Committing at the onset resembles the early commitment reported for coding agents [Xu et al., 2026]. The counts of Table 1 do not establish candidate-keeping as the explanation of the failure. The code of the two passing trials in the table, both with the presets given, also kept one candidate at a time.

No hint-arm agent's final code followed the advice to keep candidates from one note to the next. The hint said that a file's presets may contain values absent from the solos and duets, described the same-slope ambiguity, and advised keeping every matching candidate until later audio distinguishes the candidates. Every hint-arm agent acted on the description of the ambiguity. Each added a repair that, after a mismatch, substituted a preset with the same slope. The agents turned the hint into a repair that their code applied after a failure. In its closing message, one hint-arm agent wrote of its own code, "My greedy decoder had no way to keep several candidates alive and choose later."

## What a candidate-keeping search can recover

<p class="takeaway">Given knowledge the agents lacked, a search that keeps candidates recovered presets where notes start one at a time.</p>

The *reference solver*, a search that keeps candidates, reproduced every separated full mix and no plain one. Outside any trial's budget, a separate Claude session wrote the solver in about three hours (Method notes N9). The session knew the two obstacles. The solver received the audio, the synthesiser source, the value lists and which full mixes are separated. Its search applies only to notes that start one at a time, and every plain full mix begins with several notes that start together. The value-list agents received the same audio and value lists, and no agent knew which full mixes are separated.

For each preset, the solver keeps every candidate from the value lists that still renders the audio heard so far exactly (Figure 6). A same-slope pair therefore stays in the set until the audio distinguishes the two presets. The solver follows two established approaches, inference over a generative model, as in music transcription [Cemgil, Kappen and Barber, 2006], and testing several hypotheses against observations [Wang et al., 2024].

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-candidates.svg" alt="One lane per preset of a full mix, each showing a bundle of candidate presets that narrows to one or two as more audio is heard." />
  <figcaption><strong>Figure 6.</strong> The reference solver on the first 0.75 seconds of the separated full mix of Figure 1. Each lane is one preset, and grey bars are the notes of that part. The lead and the bass narrow to one candidate only after a note of that part has ended and its release has been heard. By then notes of other parts have started. The kick keeps 2 candidates to the end of the file.</figcaption>
</figure>

Code that commits at the onset, as the unaided code did, keeps one of the solver's candidates while every candidate still renders the audio heard so far exactly. If the kept candidate is wrong, the error first appears where other notes also sound (Method notes N6).

In the value-list trials, the value lists alone did not suffice (Table 2). The agents used the lists as the grid of their preset search. The lists exclude some same-slope alternatives, among them preset two of Figure 5. The one full mix that the value-list agents reproduced has no same-slope alternative within the lists.

| | separated full mixes | plain full mixes |
|---|---|---|
| Reference solver | 7 of 7 exact, 23 minutes of compute | 0 of 7 |
| Agents with the same audio and value lists (3 trials) | 2 of 21 | 0 of 21 |

*Table 2. The reference solver against the value-list arm. The solver's time covers one pass over the 7 separated full mixes.*

The solver shows that keeping candidates, with bounds written for these files, suffices on the separated full mixes. The bounds are exact limits on where a note can start and how loud it can be. The solver was never run with candidate-keeping removed, and the changes made while debugging it were prompted by failures on the same files on which it was scored. The solver therefore does not show whether candidate-keeping is the necessary part of the search. The trials also leave open whether an agent could design and finish such a search inside its budget.

## Unused evidence

<p class="takeaway">Agents left evidence in the task mostly unused until it was named, and agents told of it reproduced more full mixes, in no more trials.</p>

Agents can leave evidence unused when the instruction does not name it, even when that evidence reveals every shared parameter. Every not-told agent except one printed the clean notes, transcribed them as ordinary notes, and wrote no code that used them as evidence for presets. Every told agent fitted each clean note as a single note, although the sentence that names the clean notes states no method.

A clean note is heard alone, as in a solo. The single-note fit that the agents had already written for the solos therefore recovers the preset of a clean note directly. An agent that fits every clean note starts the music with every preset known, as in the presets arm. One not-told agent recovered every preset in this way before starting on the music and still reproduced fewer than half of the full mixes. The cause of its failure on the other full mixes was not determined.

The told agents reproduced more full mixes than the not-told agents, and one told trial passed, the only pass outside the presets arm. The number of trials with at least one exact full mix stayed the same (Table 5).

Timing, the file build and the trial records limit the comparison. The told trials ran two days after the not-told trials, while other jobs loaded the same host. The clean-note files exist in two builds that differ in where the clean notes are placed. Both told trials with an exact full mix ran on one build, and both with none ran on the other. The trials did not record the model's reasoning text. An agent that never noticed the clean notes therefore cannot be distinguished from one that noticed them and left them unused.

Unused evidence has been reported before. Agents in one study found a complete solution planted in the environment in most runs and used it in a substantial minority [Engländer et al., 2026]. The clean notes differ from that setting in being partial evidence that belongs to the task.

## Stopping with budget left

<p class="takeaway">Agents first ran the check near the end of the time they used and stopped with budget left, as an all-or-nothing reward allows.</p>

The agents first ran `check.py` near the end of the time they used, and every failing trial ended with time and steps left (Figure 7). The exact check let every agent determine at any time whether every file was exact. Before the first run of `check.py`, the agents tested parameters with their own renders and byte comparisons, which do not test the packed archive that `check.py` grades.

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-anatomy.svg" alt="One bar per trial showing the time used out of 175 minutes, with ticks where the agent ran the check, mostly near the end, and the unused budget left hollow." />
  <figcaption><strong>Figure 7.</strong> How each of the 23 Claude Sonnet 5.5 trials spent the 175-minute time budget, grouped by arm. An amber tick is a step that ran <code>check.py</code>, and the number at the right is the count of files exact at the trial's last check. Hollow is budget left at submission. The 20 failing trials had 12 to 70 minutes and 30 to 125 steps left, and the 3 passing trials had 79 to 101 minutes left. Among the 22 trials that ran <code>check.py</code>, the median first run came after 94% of the time used. In 18 of the 20 failing trials the last run came at most five steps before submission. In one it came 32 steps before, and one trial never ran the check.</figcaption>
</figure>

The three passing trials submitted with more than an hour left, so the time budget sufficed for a pass once the presets were known.

The instruction states the all-or-nothing reward. Once a pass appears unattainable, further partial progress earns nothing, so stopping at that point may be consistent with the reward. Every recorded closing message said that the trial would not earn the reward (Method notes N10). One told agent submitted the starting archive unmodified, after stating that it could not reproduce every file.

No arm varied the reward or the harness, so the model, the reward and the harness all remain candidate causes of the stopping. The harness showed the steps used and the minutes left after every command and did not ask the agent to continue. FrontierSWE's harness, also built on mini-swe-agent, reports the remaining time when the agent submits and lets the agent continue [FrontierSWE, 2026]. Unlike the trials here, most failed trials of command-line coding agents in another study keep executing after the failure is settled [Zhao et al., 2026].

## Other models failed on the duets

<p class="takeaway">Unaided, six other models failed on the duets, and no larger Claude model ran on the current version.</p>

Every result so far comes from Claude Sonnet 5.5, so the failure could be specific to that model. Unaided, six other models failed already on the duets, where parts first overlap (Figure 8). The six ran on the unaided arm and the presets arm, in the same harness with the same budget.

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-models.svg" alt="A grid with one row per model and one column per kind of file, showing the share of files exact in the unaided arm and the presets arm: almost empty except for Claude Sonnet 5.5 and one other model." />
  <figcaption><strong>Figure 8.</strong> Exact files from recovered parameters for six other models in the unaided arm (upper track) and the presets arm (lower track), with Claude Sonnet 5.5 as the reference row. The teal fill is the share of files exact, and the count is printed wherever it is above zero. Every row has 3 valid trials per arm except the unaided Claude Sonnet 5.5 arm, which has 6; trials lost to provider or infrastructure errors are not counted. No trial in the six other rows passed. A seventh model, Dots-3 Note Preview, reproduced no file in 3 unaided trials and has no valid presets trial.</figcaption>
</figure>

Given the presets, one of the six reproduced more separated full mixes than it had unaided, and no more plain ones (Figure 8). That model ran its unaided and presets trials on different providers, so its gain may result from the change of provider as well as from the presets (Method notes N11).

No larger Claude model ran on the current version of the task. Claude Opus 5.5 ran only on the first version, which had no separated half. On that version it reproduced no full mix and passed no trial (Method notes N11). A larger model run on the current version would show whether larger models also fail on the full mixes.

## Hypotheses for evaluating coding agents

<p class="takeaway">Hypotheses on where coding agents fail long tasks, and how to test each hypothesis.</p>

Each point is a hypothesis for other tasks of the class.

**A few shared parameters may determine whether an agent recovers many local ones, so a score may need to report the shared parameters separately.** An exact whole-file check does not identify which parameter is wrong. Here the presets arm indicated that the agent fails at the shared parameters, and the shared parameters alone did not suffice. In matching decompilation with an unknown compiler configuration [Bi et al., 2026], the compiler flags are shared by every function and the function bodies are local. A separate score for the flags would test the dependence beyond one synthesiser.

**A measure of early commitment may need to record the alternatives an agent keeps.** The moment of commitment did not distinguish passing from failing trials here, and the passing trials had the presets given (Table 1). An evaluation would record whether an agent's code keeps more than one candidate, and whether advice to keep candidates changes that structure or only adds a repair after a failure.

**Evidence placed in a task may stay unused until it is named.** An evaluation that places evidence in the environment would then record noticing, use and outcome as separate measures.

**Stopping with budget left may need to be reported beside the reward and the harness.** Elsewhere, a prompt to continue or a larger budget turned a small share of failures into solves [Benkraouda et al., 2026]. Blocking early submission did not remove premature submission [Adamczewski et al., 2026]. A reward with partial credit, or a harness that asks the agent to continue, would test this hypothesis.

**A short rebuild lets one new arm test one prediction.** Here the presets arm ran the day after its motivating replay. An arm isolates an explanation only when it changes one condition. The presets arm also gave the agent the sound of each part, and the clean notes of the not-told arm also made the files longer.

## Limits of the evidence

- Other harnesses, budgets and effort settings were not tested with Claude Sonnet 5.5 on the current version of the task.
- A trial of under three hours cannot show failures that depend on the length of a 20-hour trial, such as those tied to the limits of the context window [Nishizaka et al., 2026].
- The small task is one example of the class, and a result on one example need not hold for the class.
- Each arm has three to six trials, so arms are compared by counts only, with no test between arms.
- The arms ran on four days between 7 and 29 November (Table 4), and each new arm was compared with trials from earlier days. The obstacles to recovering presets were found after the first trials failed, and the later arms tested them on the same files.
- Nearly every duet was exact in every not-told trial, more than in the unaided arm. No tested mechanism explains the rise. In the told arm fewer duets were exact, mostly because of the trial that submitted the starting archive (Method notes N7).
- Clipping, where loud passages reach the largest sample value, may be a further obstacle. Clipping rises with the number of notes sounding at once, and the two were not distinguished (Method notes N12).
- Of the three duet tests (Method notes N5), the stratified test was fixed before the unaided trials and the other two were added afterwards. Several later rules for reading the results were written down close to the launch of their trials, and some log entries were committed after their trials had started (Method notes N13).

## Next: the model's internal state

<p class="takeaway">A model's internal state during a trial could show why evidence went unused and the search stayed unchanged.</p>

A model's internal state during a trial could show whether an agent had noticed the clean notes that it left unused. It could also show why the hint left the structure of the search unchanged. Access to that state is the subject of the work that follows this study.

## Code and data

The task files, the builders, the analysis code, the reference solver and the figure scripts are at [github.com/SSubhnil/kolmo-audio-small](https://github.com/SSubhnil/kolmo-audio-small) under the MIT licence. The audio, the build reports, the analysis files and every trial's trajectory are at [huggingface.co/datasets/ssubhnil/kolmo-audio-small](https://huggingface.co/datasets/ssubhnil/kolmo-audio-small) under CC BY 4.0. The answers to the task are public by construction, so the release is a practice set. A held-out benchmark would need new seeds kept private.

## Citation

Shubham Subhnil. 2026. A long-horizon failure of coding agents, made small enough to study. Blog post, December 2026.

```bibtex
@misc{subhnil2026longhorizon,
  author       = {Subhnil, Shubham},
  title        = {A long-horizon failure of coding agents, made small enough to study},
  year         = {2026},
  month        = dec,
  howpublished = {Blog post},
  url          = {https://ssubhnil.github.io/blog/long-horizon-failure-coding-agents/}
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
- FrontierSWE, 2026. Kondra et al. (Proximal), FrontierSWE v2. Blog post of 2 September 2026, [frontierswe.com/blog/v2](https://www.frontierswe.com/blog/v2), and the task page for Kolmogorov Audio Compression, [frontierswe.com/tasks/audio-compression-csound](https://www.frontierswe.com/tasks/audio-compression-csound) (read 5 December 2026).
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
- Xu et al., 2026. Preventing Premature Commitment in Coding Agents with an Evidence-Conditioned Execution Layer. [arXiv 2607.28815](https://arxiv.org/abs/2607.28815).
- Yang, Jimenez, Wettig, Lieret, Yao, Narasimhan and Press, 2024. SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering. NeurIPS 2024. [arXiv 2405.15793](https://arxiv.org/abs/2405.15793). Harness code: mini-swe-agent, [github.com/SWE-agent/mini-swe-agent](https://github.com/SWE-agent/mini-swe-agent).
- Yang et al., 2026. ProgramBench: Can Language Models Rebuild Programs From Scratch? [arXiv 2605.03546](https://arxiv.org/abs/2605.03546).
- Yoran et al., 2025. The KoLMogorov Test: Compression by Code Generation. ICLR 2025.
- Zeng, Liu and Lin, 2026. Multi-step SWE: Can Coding Agents Keep Building on Their Own Code Over Long Horizons? [arXiv 2611.07166](https://arxiv.org/abs/2611.07166).
- Zhao, Li, Li, Zhao, Barr, Sarro and Ye, 2026. Failure as a Process: An Anatomy of CLI Coding Agent Trajectories. [arXiv 2607.09510](https://arxiv.org/abs/2607.09510).

## Appendix: Method notes

These notes record the settings, counts and procedural history behind the claims of the main text. The code and data release contains the rest.

### N1 Where the task comes from

A general compressor such as flac predicts each audio sample from the samples before it and stores the prediction error [van Beurden and Weaver, 2024]. A compressor can store a file in far fewer bytes than flac only if it has the program that produced the file. The KoLMogorov Test turns this idea into a test for code models [Yoran et al., 2025]. A model receives a short sequence of bytes and writes a program that should print the sequence exactly. The name Kolmogorov follows that test. The small task does not measure Kolmogorov complexity. Table 3 sets the small task beside its two predecessors.

Claude Sonnet 5.5 scores 0.0914 on FrontierSWE's task Kolmogorov Audio Compression, with an average time of 19.1 hours [FrontierSWE, 2026]. These numbers are from the task page as read on 5 December 2026. On the same task, the score of the top model has a large spread across its trials.

| | KoLMogorov Test | FrontierSWE, Kolmogorov Audio Compression | This post |
|---|---|---|---|
| The generator | unknown | hidden | given to the agent |
| Who works on it | a model, one response, no agent loop | an agent, 20 hours | an agent, 175 minutes and 300 steps |
| What is scored | exact output, and program length against gzip | size of the archive, measured against flac | every file exact and the archive under a size limit |
| What a failure can mean | the program was not found | mechanism or parameters not recovered | parameters not recovered |

*Table 3. The small task beside its two predecessors, compared on the generator, on who works on the task, on the score and on the meaning of a failure.*

### N2 Task history

In a pilot I hid my own synthesiser, and no more than a few files were exact in any trial. The first trials in which the agent received the source still failed on most files. The pilot and those first trials ran on the first version of the task and on an earlier harness, which stopped each command after 30 seconds and did not show the budget left. The first version had 40 files (5 solos, 10 duets and 25 full mixes), all plain.

An earlier round of trials on the first version ran in the harness of all later trials (results in N11). In that round I could locate the first wrong sample of seven failed duets, all from one trial, and each lay near a sample where two notes start or end together. I hypothesised that such samples make parameters harder to recover and built the separated half to test the hypothesis.

### N3 Task interface and size limit

The archive contains a program, `decompress.py`, plus whatever data that program needs. The program is executed in a clean container. `check.py` runs the grading procedure on the packed archive. The files and the task code are my own, and the file names `check.py` and `decompress.py` follow FrontierSWE's task. The synthesiser uses integer arithmetic only, so the same parameters produce the same bytes on any machine.

T is three times the size of an archive that contains the synthesiser and every file's true parameters. T is 63,000 bytes for the base files and 65,000 bytes for the clean-note builds. The instruction states T and does not say how T was set. Archives from generic compressors are hundreds of times larger than T. At its highest setting, flac compresses the base files to 22,431,080 bytes, which is about 356 times T.

For each file, a note grammar, a set of rules for drawing music at random, produces the presets and notes from a seed. A full mix contains 129 to 437 notes.

### N4 Agent, harness and budget

The model was called through the API at the xhigh effort setting. The harness is mini-swe-agent 2.4.6 [Yang et al., 2024]. It gives the model a shell in a sandbox with 2 CPUs and 4 GB of memory. Its configuration omitted the reasoning text from the responses. A step may execute several commands, and each command stops after 120 seconds. The instruction states the limits on time, steps and the length of a command. It says that the line after each command shows the budget left, and it tells the agent to run jobs that exceed the command limit in the background. When 20 or fewer steps or under 10 minutes remained, the harness prompted the agent to write a hand-off file. I ran every trial from one desktop PC.

### N5 Unaided arm: duet test and full mixes

Files inside one trial share one agent's code, and for such grouped observations the assumption of independence fails [Miller, 2024]. Each of the three tests below gives a one-sided p-value.

- 3.8e-5, stratified exact test, duets compared inside each trial and treated as independent;
- 0.003, exact permutation test, the file as the unit;
- 0.06, sign test, the trial as the unit, the lowest value a sign test can give with 4 untied trials.

The separated full mixes contain 1,532 notes in total and the plain ones 2,063. This difference in the number of notes does not hold for every pair of a separated and a plain full mix. One trial never ran its code on 10 of the 14 full mixes (Figure 3), and its agent said so in the closing message. The other five trials ran their code on full mixes.

### N6 Offline replay

I rebuilt the code of two unaided trials from their logs and replayed the first on the 14 full mixes (Figure 9). The replays made no model calls.

<figure>
  <img src="/images/blog/long-horizon-failure-coding-agents/fig-wall.svg" alt="One lane per full mix showing the first wrong sample of one unaided trial&#x27;s code, as written and with the true presets supplied." />
  <figcaption><strong>Figure 9.</strong> The code of one unaided trial, rebuilt from its log and replayed offline on the 14 full mixes, first as the agent wrote it and then with each file's true presets supplied. The files run 14 to 32 seconds, and every first wrong sample, with or without presets, falls inside the first half second. As written, the code reproduces 0 of 14 files and is wrong at the first sample of 6, all of them plain. With the true presets it reproduces 2, gets further on 2 and is unchanged on 10. The replay tested the presets on the same files from which the presets were first suspected.</figcaption>
</figure>

The prediction that the presets would raise the number of reproduced full mixes only in the separated half is based on the replay of the first trial's code. With the presets, that code still failed at the first sample of 6 of the 7 plain full mixes.

The replay of the second trial's code shows the effect of its control flow and gives no evidence on the value of the presets. I replayed that code on two separated full mixes in the same two ways. With the true presets, that code produced its first wrong sample earlier on both files. My lab notes attribute the earlier wrong sample to the control flow, which narrowed its own search when given a non-empty preset list.

In the replays, the agents' code also made same-slope choices. One unaided agent's code chose preset two on the bass note of Figure 5 and stopped at the next note, before the two presets diverge. On another separated full mix, the code of both replayed trials chose a same-slope preset that differs from the true one. One of the two codes made that choice in the replay with the true presets supplied. Both codes stopped before the two presets diverge, at a note the code could not identify.

### N7 Arm contents and timing

Every arm used the harness configuration of the unaided arm.

| Arm | What the arm adds to the base task | Trials | Run on |
|---|---|---|---|
| Unaided | nothing | 6 | 7 Nov |
| Hint | one paragraph of advice, which includes "Keep every candidate that still matches" | 3 | 14 Nov |
| Presets | each file's presets; the notes, including which preset each note uses, stay hidden | 3 | 14 Nov |
| Value lists | one paragraph listing the values attack, decay, sustain and release can take for each kind of part and the pulse widths of square-wave presets, and stating that the other preset fields are 0; nothing specific to a file | 3 | 27 Nov |
| Clean notes, not told | one clean note per preset in every duet and full mix, in two builds; longer files; T of 65,000 bytes; instruction changed only in stated sizes and T | 4, 2 per build | 27 Nov |
| Clean notes, told | one sentence saying that every duet and full mix contains one clean note per preset, before or after its music | 4, 2 per build | 29 Nov |

*Table 4. The six arms of Claude Sonnet 5.5 trials. The first four arms use the identical 39 files.*

All three hint-arm agents widened their preset grids. My lab notes say that the agents needed wider grids with or without the hint. The value lists exclude preset two of Figure 5, because 1792 is not a listed decay and 8192 is not a listed sustain.

Each clean-note build places the clean notes before the music in one set of files and after the music in the other set, and the two builds swap the sets. The not-told agent that used the clean notes split each file at the silences and fitted each clean note as one note. The system prompt was identical in the two clean-note arms.

Over all duets, 76 of 80 were exact in the not-told arm and 56 of 80 in the told arm. The told trial that submitted the starting archive accounts for 20 of the 24 told duets that were not exact. The agent of that trial had fitted the clean notes and stopped at step 200 with 35 minutes left.

| Arm and build | Used the clean notes | Files exact (of 39) | Full mixes exact (of 14) | Passed |
|---|---|---|---|---|
| Not told, one build | no | 23 | 0 | no |
| Not told, one build | no | 24 | 1 | no |
| Not told, the other build | yes | 31 | 6 | no |
| Not told, the other build | no | 25 | 0 | no |
| Told, one build | yes | 39 | 14 | yes |
| Told, one build | yes | 35 | 10 | no |
| Told, the other build | yes | 21 | 0 | no |
| Told, the other build | yes | 0 (no program packed) | 0 | no |

*Table 5. The eight clean-note trials by build. For the told trial with 21 exact files, the record does not show whether every preset was recovered.*

### N8 Behaviour coding

Claude sub-agents read the code of each trial, in its commands and outputs, and marked each behaviour. Their input was digests of the transcripts, which truncate long commands. Two readers marked all 19 trials and a third marked six, each without seeing the others' marks. The two who marked all 19 agreed on 19, 19, 18 and 16 trials in the four rows. The three trials without a revision of an earlier preset are one not-told trial and two presets trials.

The trial in the last row had three readers. The third reader and one of the other two readers marked it yes, and two of the three called the case borderline. The two readers who marked all 19 trials, taken alone, therefore give 0 of 19. The code of that borderline trial retained a list of alternative instrument and pitch settings after later onsets and pruned the settings whose render differed from later audio. It searched decay and sustain again each time. One hint-arm agent wrote a candidate-keeping routine and disabled it three steps later.

### N9 Reference solver

The solver uses the exact limits on where a note can start and how loud it can be, and it drops search paths that explain too little audio. The Claude session wrote and debugged the solver in 3 hours 4 minutes from start to finish. The six changes in effect in the timed pass are general rules, and no held-out file tested the solver. The timed pass ran one file at a time on 2 CPUs, with a chord search switched off, and took 22.96 minutes. Four of the seven files took well over the harness's limit of 120 seconds for one command, and a fifth took 120.7 seconds. The solver backtracked 35 times, all on one file.

### N10 Budget use

A closing message exists for 4 of the 20 failing trials (3 as the final message, and in a fourth the agent wrote the message and then continued).

Agents launched searches in the background and slept until the searches reported, often for close to 120 seconds at a time. Time asleep was 22% to 58% of the time used over the 23 trials, with a median of 40%. Time asleep is computed from the sleep in the agent's own commands and capped at the length of the step. Waiting without a sleep command is not counted, so these shares are lower bounds. A second sub-agent recomputed the sleep shares and read every sleep step of four trials.

### N11 Other models

The six models of Figure 8 were called through OpenRouter, three of them on free tiers. Muse Spark 1.3 ran on a contributor tier of its provider, under which prompts and outputs may be used to improve the provider's products.

GLM-5.3-Flash ran its unaided trials on one provider, which no longer served the model when the presets trials ran. Two presets trials on that provider and three on a second provider ended in provider errors and are not counted. The three counted trials ran on a third provider.

The earlier round on the first version (N2) ran Claude Sonnet 5.5 and Claude Opus 5.5 at the high and the xhigh effort settings, 3 valid trials each. None of the 25 full mixes was exact from recovered parameters in any trial, and no trial passed.

### N12 Clipping

Clipped samples correlate with the mean number of notes sounding at once. The rank correlation is 0.63 over the 14 full mixes and 0.82 over the 7 separated ones. The one full mix that the value-list agents reproduced is the least clipped file. The three full mixes that GLM-5.3-Flash reproduced with presets are the three least clipped of the 14. These comparisons with clipping were chosen after seeing the results.

### N13 When decision rules and log entries were committed

Commit times are self-reported. The decision rule of the duet test was committed on 26 October 2026, before the unaided trials of 7 November. The lab log was first committed on 10 November, so its entries for the earlier round and the unaided arm were committed 3 to 5 days after those trials. The readout for the hint and presets arms was committed about 14 hours before their first trial and pushed about 3 minutes after it started. Four later launch or readout entries were committed 21 to 42 seconds before their first trial. Three of these four entries were pushed after their first trial had started, two of them 9 to 11 days later. The readout for the other models' unaided trials was committed about three days after those trials started and claims only to precede the scoring of any file. One entry, for the presets trials of GLM-5.3-Flash and the trials of Muse Spark 1.3, was committed about 23 hours after its first trial. The readout for the told arm was committed and pushed before its first trial.
