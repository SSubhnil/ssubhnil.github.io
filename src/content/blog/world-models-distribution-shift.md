---
title: "World models for acting from video under distribution shift"
description: "TrajD is a world-model agent that learns from images and rewards. It acts without further training while several hidden factors of its environment switch at different times and change the dynamics or the task."
date: 2026-12-16
updated: 2026-12-31
tags: [world models, reinforcement learning, distribution shift, zero-shot generalization]
image: /images/blog/world-models-distribution-shift/card.png
links:
  - { label: Paper, url: 'https://doi.org/10.24963/ijcai.2026/949', kind: paper }
draft: false
---

TrajD is an agent that learns from images and rewards and acts with no further training while several hidden conditions of its environment change, each at its own time. On five benchmarks with simulated robots, it achieves the highest overall return of the agents that are not given these conditions.

## The problem

<p class="takeaway">The right action can depend on several hidden factors that switch at different times while the agent acts.</p>

In a video game, the scoring rule can change, and the player then has to collect different objects. Later the opponents can become faster, and the player has to keep a larger distance (Figure 1). In a financial market, the price swings can become larger [Ang and Timmermann, 2012], and at some other time the prices can start to fall on average. An investor may hold less of an asset at first and none later. On a road, the grip of the tyres can drop, and a side wind can start some time after. In each case, several hidden conditions change, each at its own time, and the right action changes with them.

<figure>
  <img src="/images/blog/world-models-distribution-shift/fig-domains.svg" data-live="/images/blog/world-models-distribution-shift/fig-domains-live.svg" alt="Four rows on one time axis: a walking robot, a vehicle, a video game and a financial market. Each row has two coloured lines marked as hidden, one per factor. Each line turns from pale to strong at its own time, where the factor switches. Below the lines, a drawing shows the right action before, between and after the two switches. Walking robot: the weight of the robot increases, and later the rewarded direction changes from forward to backward. The robot walks forward, then walks forward with more effort, then walks backward. Vehicle: the grip of the tyres drops, and later the side wind becomes stronger. The car brakes late, then brakes early, then brakes early and steers against the wind. Video game: the rewarded shape changes from the circle to the square, and later the opponent becomes faster. The player goes to the circle, then to the square, then to the square on a wide path around the opponent. Financial market: the price swings become larger, and later the prices fall on average. The investor holds four units of the asset, then two, then none." />
  <figcaption><strong>Figure 1.</strong> The same problem in four domains. The two coloured lines of each domain are two hidden factors, and a line turns from pale to strong when its factor switches: weight of the robot and rewarded direction (walking robot), side wind and grip of the tyres (vehicle), rewarded shape and speed of the opponent (video game), size of the price swings and trend of the prices (financial market). The drawing below the lines shows the right action, which changes after each switch. In the market, the filled circles are the units of the asset that the investor holds. The agent is not given the factors. In the animated version, the domains play one after another. After a switch, the previous action fails first (red cross), and the right action follows (green tick). The scenes are drawn examples. We evaluate TrajD on simulated walking robots.</figcaption>
</figure>

In reinforcement learning, an agent chooses an action at each step and learns from rewards, the numbers that score its actions. A **hidden factor** is a property of the environment whose value the agent is not given. The **context** is the set of the current values of the hidden factors [Hallak et al., 2015]. Unlike in the work of Hallak et al., the context changes while the agent interacts with the environment. A factor switches when its value changes, and the factors switch asynchronously, each at its own steps. The agent receives no signal of a switch.

Dynamics factors, such as the grip of a vehicle's tyres, change the **dynamics**, the way the environment moves from one step to the next. Other factors, such as the scoring rule, change the **task**, the rule that computes the rewards. A switch, or a factor value outside the range of training, is a distribution shift, since the same action then leads to the next image or reward with different probabilities. Our aim is an agent that acts **zero-shot**, with no further training at deployment [Kirk et al., 2023].

## What TrajD does

<p class="takeaway">TrajD chooses its actions with a context inferred from recent images, actions and rewards.</p>

TrajD learns a **world model** [Ha and Schmidhuber, 2018], a neural network that predicts the reward and a representation of the next image. We add a **context model** (Figure 2), which at every step computes an **inferred context** from the recent images, actions and rewards. After one factor has switched, the recent steps are outdated for this factor and can still be evidence about the other factors. For this reason, the inferred context consists of several vectors, each computed over its own span of the recent steps. The world model and the **policy**, which chooses the action, are conditioned on these vectors. The vectors are not estimates of the factor values. The predictions and the actions can therefore change after the recent images or rewards show the effect of a switch.

<figure>
  <img src="/images/blog/world-models-distribution-shift/fig-trajd.svg" data-live="/images/blog/world-models-distribution-shift/fig-trajd-live.svg" alt="Diagram of TrajD in two parts. Acting: two hidden factors of the environment switch at different times. The environment returns images and rewards. The context model, labelled cross-attention, computes the inferred context, drawn as several vectors, from the recent images, actions and rewards. The world model, labelled Mamba-2, and the policy are conditioned on the inferred context, and the policy chooses the action, which goes to the environment. In the example, two rewards are low after each switch, and the rewards are high again after the action has changed. Training: the context model and the world model are trained together, and the policy is learnt from imagined rollouts." />
  <figcaption><strong>Figure 2.</strong> TrajD while it acts (top) and while it is trained (bottom). The rows of recent images, actions and rewards are a schematic example, in which a green tick is a high reward and a red cross is a low reward. The two coloured lines are hidden factors that switch at different times. After each switch, two rewards are low, and the rewards are high again once the policy chooses another action. In the animated version, the arrows show the order in which the data move in each step. The context model uses cross-attention with several slots, and the sequence model of the world model is Mamba-2. The world model takes the images and the actions, and the context model takes the rewards as well. No training takes place while the agent acts.</figcaption>
</figure>

The context model and the world model are trained together. The policy is learnt from imagined rollouts [Hafner et al., 2020], sequences of steps predicted by the world model.

## Inside TrajD

<p class="takeaway">The inferred context changes how fast Mamba-2 replaces what it retains, and what it passes on to the predictions.</p>

### Cross-attention with several slots

The context model computes the inferred context by cross-attention over the recent steps. It has several slots, and each slot has its own query and computes one vector of the inferred context. In a simplified form, the vector of slot $n$ at step $t$ is

$$
\begin{aligned}
c^{n}_t &= \sum_{i \in \mathcal{W}^{n}_t} \alpha^{n}_{i}\, v_i, \\[0.4em]
\alpha^{n}_{i} &= \frac{\exp\!\big(q_n^{\top} k_i / \sqrt{d}\big)}{\sum_{j \in \mathcal{W}^{n}_t} \exp\!\big(q_n^{\top} k_j / \sqrt{d}\big)},
\end{aligned}
$$

where $q_n$ is the query of the slot, and $k_i$ and $v_i$ are the key and the value of step $i$. The number $d$ is the size of a key, and $\mathcal{W}^{n}_t$ is the look-back of the slot, the recent steps that it uses.

The weights $\alpha^{n}_{i}$ depend on the content of a step. A step in which a car brakes hard is evidence about the grip of its tyres, and a step of steady driving is much less so. Each slot has its own adaptive look-back. With a short look-back, a vector is computed mostly from the steps after a recent switch. With a longer one, it still depends on earlier steps, which can be the only evidence about the factors that did not switch.

### Mamba-2 as the sequence model

Our world model extends DRAMA [Wang et al., 2025], whose sequence model is Mamba-2 [Dao and Gu, 2024]. A layer of Mamba-2 computes many recurrences side by side. At each step, a recurrence keeps a fraction of its internal state $m_{t-1}$ and adds a new term,

$$
m_t = \underbrace{e^{-\lambda \Delta_t}}_{\text{fraction kept}} m_{t-1} + \Delta_t\, B_t u_t^{\top},
$$

where $\lambda > 0$ is a learnt decay rate. The step size $\Delta_t > 0$ and the vectors $B_t$ and $u_t$ are computed from the inputs of the recurrence. Starting from $m_0 = 0$, the output of the recurrence is a weighted sum over all steps so far,

$$
\begin{aligned}
y_t &= m_t^{\top} C_t \\
&= \sum_{s=1}^{t} \underbrace{\big(C_t^{\top} B_s\big)}_{\text{query} \,\cdot\, \text{key}}\; \underbrace{e^{-\lambda (\Delta_{s+1} + \cdots + \Delta_t)}}_{\text{share left of step } s}\; \Delta_s u_s .
\end{aligned}
$$

This is attention without the softmax, with $C_t$ as the query, $B_s$ as the key and a decay that depends on the data [Dao and Gu, 2024]. The step sizes therefore set how much each past step still counts. For example, with $\lambda \Delta = 0.05$ at every step, half of the share of a step is left after 14 steps. With $\lambda \Delta = 1$, 5% is left after three steps. A second value, the output gate, multiplies the output $y_t$ and leaves the internal state unchanged.

### Conditioning Mamba-2 on the inferred context

After a switch, part of what the recurrences retain is outdated. Mamba-2 computes the step size and the output gate from its current input, and this input need not show the switch. A drop in the grip of a road, for example, shows in the motion of a car over several images, and the newest image alone need not show it.

A common solution is to add the context to the inputs of the world model [Prasanna et al., 2024; Röder et al., 2025]. We introduce a different conditioning of the sequence model, first described in our doctoral consortium paper [Subhnil, 2026]. The inferred context scales and shifts [Perez et al., 2018] the values from which Mamba-2 computes the step size and the output gate. The policy takes the inferred context as an additional input. The conditioning of Mamba-2 has the following consequences.

- **Predictions can change at once.** The output gate changes the output at the same internal state, so the predictions can change as soon as the inferred context does.
- **Outdated information can be replaced faster.** With a larger step size, a recurrence keeps less of its internal state, and the new term has a larger weight.
- **The world model is split into parts.** The recurrences update their internal states separately, so we divide them into parts and condition each part on its own vector. When one vector changes, the modulation of the other parts stays the same, and these parts can retain what is still accurate. The parts are not assigned to particular hidden factors.
- **The internal state stays bounded.** The modulation is limited, so that the internal state has a bound for every inferred context, also for one that did not occur in training. The fraction kept, $e^{-\lambda \Delta_t}$, lies between 0 and 1 for every positive step size, so no inferred context can make a recurrence amplify its own internal state.
- **The context model learns from the predictions.** The conditioning is also a path for the gradient. The errors of the predictions train the context model through it, with no labels of the hidden factors, and the gradient through the modulation of a part reaches only the vector of this part.

## The benchmarks

<p class="takeaway">Several hidden factors switch asynchronously while the agent acts, and some of their values are absent from training.</p>

We built five benchmarks with simulated robots, where we control the value of each hidden factor and the steps at which it switches. The robots are the two-legged Walker and the four-legged Quadruped of the DeepMind Control Suite [Tassa et al., 2018]. We measure the **return**, the sum of the rewards over an episode. An episode is one run of 500 steps, and its return lies between 0 and 1000.

**Changing dynamics**, as with the grip in Figure 1.

- Walker: weight and motor strength (**W2F**).
- Walker: weight, motor strength and wind (**W3F**).
- Quadruped: weight and joint damping (**Q2F**).

**Change of task**, as with the scoring rule in Figure 1. The weight of the robot switches too.

- Walker: rewarded for walking forward or backward (**WMix**).
- Quadruped: rewarded for moving north or south (**QMix**).

<figure>
  <img src="/images/blog/world-models-distribution-shift/fig-factors.svg" alt="Top: the hidden factors of each benchmark. The factors of the Walker are weight and motor strength (W2F), weight, motor strength and wind (W3F), and weight and the task (WMix). The factors of the Quadruped are weight and joint damping (Q2F), and weight and the task (QMix). Bottom: one strip of values for each dynamics factor, with five training values inside a training range, mild values on each side and hard values at each end. The weight has training values from 0.4 to 2 times its normal value and evaluation values from 0.15 to 4 times. A further strip shows the average gap between redraws of a factor, from 1000 to 10 steps, with the training range from 333 to 125 steps. The tasks in training are walking forward or backward for the Walker and moving north or south for the Quadruped. The tasks outside training are running forward or backward and moving east or west." />
  <figcaption><strong>Figure 3.</strong> The hidden factors of the five benchmarks and their values. Dots are the training values, blue is the training range, and orange marks the mild and hard values of the evaluation. The weight of the robot is changed through the gravity of the simulator, so its mass stays the same. Motor strength is the torque that a motor produces for a given command, and joint damping is the resistance of a joint to movement. The value of a factor is drawn again at random steps, and the average gap is the average number of steps between two draws.</figcaption>
</figure>

In training, the value of each factor is drawn again at its own random steps, so the factors switch asynchronously (Figure 3). The evaluation adds values that are absent from training. These are in-range values between the training values, mild values outside the training range and hard values further outside. The evaluation also includes tasks outside training, and factors that switch less often or more often than in training.

TrajD is compared with these agents.

- **The oracle** (cRSSM-D) [Prasanna et al., 2024] is given the context and serves as a reference.
- **The DALI agents** (DALI-D-χ and DALI-S) [Röder et al., 2025] compute an inferred context from images and actions.
- **The DRAMA agents** (DRAMA [Wang et al., 2025] and the larger DRAMA-HC) compute no inferred context.

Each agent is trained with five random **seeds**, for 10⁶ steps and with the hyperparameters of its own code base, and is evaluated zero-shot over 100 episodes per setting.

## Results

<p class="takeaway">TrajD achieves the highest overall return of the agents that are not given the context.</p>

### Return over all five benchmarks

Over all five benchmarks, TrajD achieves a return of 546 (Figure 4). Each DALI agent has about 480, the larger DRAMA agent 395, and the oracle, which is given the context, 645.

<figure>
  <img src="/images/blog/world-models-distribution-shift/fig-returns.svg" alt="Top: the return of each agent over all five benchmarks. TrajD has 546, DALI-D-χ 478, DALI-S 480, DRAMA-HC 395, DRAMA 278 and the oracle 645. Bottom: the return of each agent on each benchmark. On the Walker with a change of task, TrajD lies to the right of the DALI and DRAMA agents, with separate intervals. On the other four benchmarks, the intervals of TrajD and the DALI agents overlap." />
  <figcaption><strong>Figure 4.</strong> Return of each agent over all five benchmarks (top) and on each benchmark (bottom). Marks are interquartile means (IQM), the mean of the middle half of the values [<a class="cite-ref" href="#ref-agarwal-2021">Agarwal et al., 2021</a>]. Lines are 95% bootstrap intervals over seeds, which show the uncertainty of the IQM that comes from the small number of seeds. Each value pools nine groups of evaluation settings per benchmark, and six of these groups lie outside the training conditions. The <a href="/data/blog/world-models-distribution-shift/notes.txt">data notes</a> list the settings and how each agent selects its actions.</figcaption>
</figure>

The difference between TrajD and the DALI agents comes mainly from the Walker with a change of task (WMix), with 549 against 321 and 328. On the other four benchmarks, their intervals overlap. TrajD has a higher return than both DRAMA agents on every benchmark.

### Walking in the rewarded direction

On the Walker with a change of task, TrajD walks forward or backward, whichever is rewarded. With the direction fixed, its return lies between 712 and 871 in both tasks, in every seed (Figure 5, left).

<figure>
  <img src="/images/blog/world-models-distribution-shift/fig-tasks.svg" alt="Two panels for the Walker with a change of task, each with thin lines above as examples of the courses of the rewarded direction and of the weight. Left: the rewarded direction stays the same and the weight varies. One line per seed for each agent joins the returns for the two directions. The five lines of TrajD lie between 712 and 871, and the five lines of the oracle lie between 819 and 931. The lines of the DALI and DRAMA agents start below 200, near a dashed line for a Walker that stands still, and end between 440 and 813. One seed of DALI-S is different, at 387 and 433. Right: the rewarded direction and the weight switch while the agent acts. One mark per seed for each agent shows the return, with a dashed line at 583. The five marks of TrajD lie between 635 and 756 and the five marks of the oracle between 762 and 834, above the line. The marks of the DALI and DRAMA agents lie between 272 and 487, below the line." />
  <figcaption><strong>Figure 5.</strong> Return of each seed of each agent on the Walker with a change of task (WMix). Left: the rewarded direction stays fixed and the weight varies inside the training range. A line joins the returns of a seed for the two directions, and the dashed line marks a Walker that stands still (about 167). Right: the rewarded direction and the weight switch while the agent acts, at the training values. The dashed line at 583 is the highest expected return of a policy that ignores the direction. At each step, the rewards for the two directions sum to at most 7/6, and each direction is rewarded half of the time, which gives 1000 × 1/2 × 7/6.</figcaption>
</figure>

In every seed but one, the DALI and DRAMA agents have a high return in one task and less than 200 in the other, close to the 167 of a Walker that stands still.

In the main test, the rewarded direction and the weight switch while the agent acts (Figure 5, right). A policy that ignores the rewarded direction has an expected return of at most 583. Every seed of TrajD is above 583, between 635 and 756, and every seed of the DALI and DRAMA agents is below this value. The actions of TrajD therefore depend on the rewarded direction after it has switched. The images do not show this direction, and the context model of TrajD takes the rewards as inputs, so the dependence passes through the inferred context.

The Quadruped with a change of task (QMix) is a harder case. A Quadruped that stands still has a return of about 500, and the overall returns in Figure 4 lie below this value (467 for TrajD, 448 and 452 for the DALI agents). TrajD exceeds it when each episode has one task and the weight stays inside the training range, with 565 to 584 against 457 to 466 for the DALI agents (Figure 8).

In all these results, the task changes between the two tasks of training. No agent, the oracle included, succeeds at the tasks outside training. When the Walker is rewarded for running, for example, every return is below 300.

### Far outside the training range

TrajD and the DALI agents achieve higher returns than the oracle when all dynamics factors are at hard values (Figure 6). The intervals of TrajD and the oracle are separate on the Walker and overlap on the Quadruped. The oracle is given the factor values, which then lie outside the range of its training.

<figure>
  <img src="/images/blog/world-models-distribution-shift/fig-severity.svg" alt="Line charts of the return of each agent at training, in-range, mild and hard values of the dynamics factors, with one panel per benchmark. Every agent has a lower return at the hard values than at the training values. On the Walker with a change of task, TrajD lies above the DALI agents in every group, and the difference is small at the hard values. On the Quadruped with a change of task, TrajD lies above the DALI agents inside the training range and below them outside this range. On the benchmarks with changing dynamics, TrajD and the DALI agents lie close together, and the oracle lies below them when all factors are at hard values." />
  <figcaption><strong>Figure 6.</strong> Return of each agent inside the training range (blue) and outside this range (orange). Under mild and hard, one dynamics factor takes such a value and the others stay inside the training range. Under all hard, every dynamics factor takes a hard value. WMix and QMix have one dynamics factor and therefore no such group. Marks are IQMs over five seeds, with 95% bootstrap intervals for TrajD, the DALI agents and the oracle.</figcaption>
</figure>

On the Quadruped with a change of task, the DALI agents have higher returns than TrajD outside the training range (386 for DALI-S against 332 at the hard values, with overlapping intervals). Every agent has a lower return at the hard values than at the training values.

All dynamics factors can also leave the training range and return within one episode (Figure 7). The DALI agents then have higher returns than TrajD on the Quadruped with joint damping, and TrajD achieves the highest return on the Walker benchmarks with changing dynamics. With wind, for example, TrajD has 646 and the oracle 468.

<figure>
  <img src="/images/blog/world-models-distribution-shift/fig-out-and-back.svg" alt="Top: the weight of the robot over the 500 steps of one run. The weight starts at its normal value, rises smoothly to about five times this value, beyond the hard values, and returns to its start. Bottom: the return of each agent in these runs on each benchmark. TrajD has the highest return on W2F and W3F. On WMix, TrajD and the oracle have similar returns, and the other agents have less than half of these returns. On Q2F, the DALI agents have the highest returns. On QMix, the oracle has the highest return and TrajD the second highest." />
  <figcaption><strong>Figure 7.</strong> Top: the weight of the robot over one run of 500 steps. Its peak of about 5 times the normal value lies beyond the hard values of Figure 6, which reach 4 times. The other dynamics factors rise and return at the same steps, motor strength and joint damping to ten times their normal values and wind to 95 N. Bottom: return of each agent in these runs (IQM over five seeds, 95% bootstrap intervals), averaged over this course and a version in steps. On WMix and QMix, the task is fixed during a run.</figcaption>
</figure>

### Sudden, gradual, rare or frequent changes

On the Walker with a change of task, TrajD achieves a higher return than the DALI agents in every setting of Figure 8. The difference is about 400 when each episode has one task and the weight changes once, and 60 to 80 when each factor is redrawn every 10 steps on average.

<figure>
  <img src="/images/blog/world-models-distribution-shift/fig-change.svg" alt="Line charts in three rows and three columns. The rows are the three benchmarks with changing dynamics together, the Walker with a change of task and the Quadruped with a change of task. The columns are one change over 1 to 256 steps, a fixed course, and switches at random steps with an average gap from 1000 to 10 steps. On the Walker with a change of task, TrajD lies above the DALI agents at every point. On the Quadruped with a change of task, TrajD lies above them for one change and for the fixed course, and close to them for random switches. On the benchmarks with changing dynamics, TrajD and the DALI agents lie close together." />
  <figcaption><strong>Figure 8.</strong> Return of each agent for different ways in which the factors change (IQM over seeds, 95% bootstrap intervals for TrajD and the DALI agents). Left: each dynamics factor changes once, over 1 to 256 steps. Middle: each dynamics factor follows a fixed course inside the training range. Right: each factor is redrawn at random steps, with the average gap of Figure 3, and the blue band marks training. In the left and middle columns, the task of WMix and QMix is fixed during a run.</figcaption>
</figure>

On the Quadruped with a change of task, TrajD has the higher return when the weight changes once, and the returns are similar when the factors switch at random steps. On the benchmarks with changing dynamics, TrajD and the DALI agents have similar returns in every setting. The difference between the agents therefore lies in the changes of task, and it decreases as the factors switch more often.

## Where TrajD can be applied

<p class="takeaway">The same setting covers games, markets, and robots and vehicles outside a simulator.</p>

The setting places no condition on the kind of observation, such as images or prices, or on whether the actions are continuous or discrete. TrajD needs training experience in which the factors switch, rewards at deployment, and observations or rewards that show the effects of a switch. The applications below are untested.

**Video games.** The hidden factors can be the mode and the difficulty of a game [Machado et al., 2018], for example faster opponents or a different scoring rule. TrajD would need a policy over discrete actions. Atari games are a possible first test, since the evaluations of DRAMA [Wang et al., 2025] and of an earlier design of ours [Subhnil, 2026] include these games.

**Financial markets.** A hidden factor can be the market regime. The average change of the prices and their volatility, the size of their swings, depend on this regime [Ang and Timmermann, 2012]. The policy would choose how much of an asset to hold, and the reward would be the gains minus the costs. TrajD would need an encoder for price series in place of its image encoder.

**Robots and vehicles outside a simulator.** The hidden factors can be the payload of a legged robot [Kumar et al., 2021], the wind on a drone [O'Connell et al., 2022] or the grip of the tyres of a vehicle. The observations would be camera images, and the training experience could come from a simulator or from the real system.

## What comes next

<p class="takeaway">Our next aim is a causal world model, with a separate part for each object and each causal relation of a scene.</p>

In such a model, a heavier payload of a robot would change the part for this robot and leave the other parts unchanged. Full details of TrajD will follow in a later publication.

## Acknowledgements and data

We thank our supervisors, Ivana Dusparic and Vinny Cahill. This work was supported by Taighde Éireann – Research Ireland under Frontiers for the Future grant number 21/FFP-A/8957.

The returns in Figures 4 to 8 can be downloaded with [notes on how they were computed](/data/blog/world-models-distribution-shift/notes.txt). The files by figure are: Figure 4 ([values](/data/blog/world-models-distribution-shift/values_overall.csv), [returns of each seed](/data/blog/world-models-distribution-shift/per_seed_overall.csv)), Figure 5 ([left](/data/blog/world-models-distribution-shift/per_seed_tasks.csv) and [right](/data/blog/world-models-distribution-shift/per_seed_severity.csv)), Figure 6 ([values](/data/blog/world-models-distribution-shift/values_severity.csv), [returns of each seed](/data/blog/world-models-distribution-shift/per_seed_severity.csv)), Figure 7 ([values](/data/blog/world-models-distribution-shift/values_out_and_back.csv)) and Figure 8 ([values](/data/blog/world-models-distribution-shift/values_switching.csv)). Figures 7 and 8 share one file with the [returns of each seed](/data/blog/world-models-distribution-shift/per_seed_switching.csv).

## How to cite

To cite this post:

```bibtex
@misc{subhnil2026trajdblog,
  author       = {Subhnil, Shubham},
  title        = {World Models for Acting from Video under Distribution Shift},
  howpublished = {Blog post},
  year         = {2026},
  month        = dec,
  url          = {https://ssubhnil.github.io/blog/world-models-distribution-shift/}
}
```

To cite the doctoral consortium paper on this line of work:

```bibtex
@inproceedings{subhnil2026contextadaptive,
  author    = {Subhnil, Shubham},
  title     = {Context-Adaptive World Models for Visual Out-of-Distribution Generalization},
  booktitle = {Proceedings of the Thirty-Fifth International Joint Conference on Artificial Intelligence, {IJCAI-ECAI} 2026, Doctoral Consortium},
  pages     = {8341--8342},
  year      = {2026},
  doi       = {10.24963/ijcai.2026/949}
}
```

## References

- Agarwal, Schwarzer, Castro, Courville and Bellemare, 2021. Deep Reinforcement Learning at the Edge of the Statistical Precipice. Advances in Neural Information Processing Systems, 34. [doi.org/10.48550/arXiv.2108.13264](https://doi.org/10.48550/arXiv.2108.13264).
- Ang and Timmermann, 2012. Regime Changes and Financial Markets. Annual Review of Financial Economics, 4, 313–337. [doi.org/10.1146/annurev-financial-110311-101808](https://doi.org/10.1146/annurev-financial-110311-101808).
- Dao and Gu, 2024. Transformers are SSMs: Generalized Models and Efficient Algorithms Through Structured State Space Duality. Proceedings of the 41st International Conference on Machine Learning, PMLR 235, 10041–10071. [PMLR page](https://proceedings.mlr.press/v235/dao24a.html).
- Ha and Schmidhuber, 2018. World Models. arXiv:1803.10122. [doi.org/10.5281/zenodo.1207631](https://doi.org/10.5281/zenodo.1207631).
- Hafner, Lillicrap, Ba and Norouzi, 2020. Dream to Control: Learning Behaviors by Latent Imagination. International Conference on Learning Representations. [openreview.net/forum?id=S1lOTC4tDS](https://openreview.net/forum?id=S1lOTC4tDS).
- Hallak, Di Castro and Mannor, 2015. Contextual Markov Decision Processes. arXiv:1502.02259. [arxiv.org/abs/1502.02259](https://arxiv.org/abs/1502.02259).
- Kirk, Zhang, Grefenstette and Rocktäschel, 2023. A Survey of Zero-shot Generalisation in Deep Reinforcement Learning. Journal of Artificial Intelligence Research, 76, 201–264. [doi.org/10.1613/jair.1.14174](https://doi.org/10.1613/jair.1.14174).
- Kumar, Fu, Pathak and Malik, 2021. RMA: Rapid Motor Adaptation for Legged Robots. Proceedings of Robotics: Science and Systems XVII. [doi.org/10.15607/RSS.2021.XVII.011](https://doi.org/10.15607/RSS.2021.XVII.011).
- Machado, Bellemare, Talvitie, Veness, Hausknecht and Bowling, 2018. Revisiting the Arcade Learning Environment: Evaluation Protocols and Open Problems for General Agents. Journal of Artificial Intelligence Research, 61, 523–562. [doi.org/10.1613/jair.5699](https://doi.org/10.1613/jair.5699).
- O'Connell, Shi, Shi, Azizzadenesheli, Anandkumar, Yue and Chung, 2022. Neural-Fly Enables Rapid Learning for Agile Flight in Strong Winds. Science Robotics, 7(66), eabm6597. [doi.org/10.1126/scirobotics.abm6597](https://doi.org/10.1126/scirobotics.abm6597).
- Perez, Strub, de Vries, Dumoulin and Courville, 2018. FiLM: Visual Reasoning with a General Conditioning Layer. Proceedings of the AAAI Conference on Artificial Intelligence, 32(1). [arxiv.org/abs/1709.07871](https://arxiv.org/abs/1709.07871).
- Prasanna, Farid, Rajan and Biedenkapp, 2024. Dreaming of Many Worlds: Learning Contextual World Models Aids Zero-Shot Generalization. Reinforcement Learning Journal, 3, 1317–1350.
- Röder, Benad, Eppe and Banerjee, 2025. Dynamics-Aligned Latent Imagination in Contextual World Models for Zero-Shot Generalization. Advances in Neural Information Processing Systems, 38, 72736–72771. [doi.org/10.52202/085713-2438](https://doi.org/10.52202/085713-2438).
- Subhnil, 2026. Context-Adaptive World Models for Visual Out-of-Distribution Generalization. Proceedings of IJCAI-ECAI 2026 (Doctoral Consortium), 8341–8342. [doi.org/10.24963/ijcai.2026/949](https://doi.org/10.24963/ijcai.2026/949).
- Tassa, Doron, Muldal, Erez, Li, de Las Casas, Budden, Abdolmaleki, Merel, Lefrancq, Lillicrap and Riedmiller, 2018. DeepMind Control Suite. arXiv:1801.00690. [doi.org/10.48550/arXiv.1801.00690](https://doi.org/10.48550/arXiv.1801.00690).
- Wang, Dusparic, Shi, Zhang and Cahill, 2025. Drama: Mamba-Enabled Model-Based Reinforcement Learning Is Sample and Parameter Efficient. International Conference on Learning Representations. [openreview.net/forum?id=7XIkRgYjK3](https://openreview.net/forum?id=7XIkRgYjK3).
