---
title: "World models for acting from video under distribution shift"
description: "TrajD is a world-model agent that computes an inferred context from its recent transitions and acts zero-shot when the task or the dynamics of its environment change."
date: 2026-12-16
tags: [world models, reinforcement learning, distribution shift, zero-shot generalization]
image: /images/blog/world-models-distribution-shift/card.png
links:
  - { label: Paper, url: 'https://doi.org/10.24963/ijcai.2026/949', kind: paper }
draft: false
---

## The problem

<p class="takeaway">A change of the dynamics or the task need not show in any single image.</p>

An agent that learns from images has to act under distribution shift. The shift in this post is a change of the dynamics or of the reward function of the environment. This change can occur between training and deployment or while the agent acts. For example, a vehicle that learns to drive from camera images needs a longer distance to stop when the grip of its tyres drops. A camera image need not show the lower grip. The vehicle then has to brake earlier than before the drop, although the image is the same. The reward function and the task change when the vehicle is rewarded for a different speed. A change of task shows in the rewards and need not show in the images.

The grip and the rewarded speed are hidden environment factors, parameters whose values the agent is not given. Hidden environment factors of other systems include the payload of a legged robot [Kumar et al., 2021] and the wind on a drone [O'Connell et al., 2022]. The context [Hallak et al., 2015] is the tuple of the values of the hidden environment factors. This context is hidden from the agent, whereas a language model is given its context as text.

In the contextual Markov decision process [Hallak et al., 2015; Kirk et al., 2023], the context stays fixed until the environment is reset. In our setting, the context can instead change while the agent acts [Khetarpal et al., 2022]. A factor switches when its value changes from one step to the next, and the factors can switch at different steps. The grip, for example, can drop while the rewarded speed keeps its value. At deployment, a factor can also take a value that is not among its values in training. Acting at this value requires out-of-distribution generalization. The agent acts zero-shot [Kirk et al., 2023], with no further training at deployment, and is given no signal of a switch.

## The first design

<p class="takeaway">The effect of a switch can appear with a delay of several steps.</p>

Our first design for factors that switch [Subhnil, 2026] computed an inferred context made of several vectors from the recent steps of the agent. A Mamba world model [Gu and Dao, 2024; Dao and Gu, 2024] was conditioned on these vectors. The policy was learnt from imagined rollouts [Ha and Schmidhuber, 2018; Hafner et al., 2020] of this world model and was also conditioned on the vectors.

The first design also inferred the step of each switch, although the transitions that the agent receives need not determine this step. For example, a lower grip reduces the largest force that the tyres can transmit to the road. The drop of the grip therefore shows first when the vehicle brakes or turns hard. The first transition that shows the drop can then come several steps after the switch.

## TrajD

<p class="takeaway">TrajD can respond to a switch without inferring the step of the switch.</p>

TrajD, our current design, has a context model that computes an inferred context anew at every step from the recent transitions. Each recent transition consists of an image, an action, the reward for that action and the next image. The world model and the policy are conditioned on the inferred context (Figure 1). The predictions and the actions can therefore change once the recent transitions show the effect of a switch, even when these transitions do not determine the step of the switch.

<figure>
  <img src="/images/blog/world-models-distribution-shift/fig-trajd.svg" data-live="/images/blog/world-models-distribution-shift/fig-trajd-live.svg" alt="Block diagram of TrajD and its environment. The context model computes the inferred context from the recent transitions, and the inferred context conditions the world model and the policy. The policy is learnt from imagined rollouts of the world model and sends its actions to the environment." />
  <figcaption><strong>Figure 1.</strong> TrajD and its environment. The speed limit, the grip of the tyres and the wind are the hidden environment factors of the example, and each can switch while the vehicle drives. The agent receives images and rewards and is not given the context.</figcaption>
</figure>

The inferred context is designed to contain information about the targets that the world model predicts, such as the reward and a representation of the next image. The inferred context is not an estimate of the context. The context model and the world model are trained together on experience in which factors switch. The context model computes the inferred context as several vectors, each over its own span of the recent transitions. A vector over a short span can change sooner than a vector over a long span once the recent transitions show the effect of a switch.

TrajD extends the Mamba world model of DRAMA [Wang et al., 2025] with this context model. The inferred context directly modulates the internal computation of each Mamba-2 layer [Dao and Gu, 2024] through feature-wise scales and shifts (FiLM) [Perez et al., 2018]. The scales and shifts act on the step size of the state update and on the output gate of the layer. A tanh bounds each scale to a fixed interval around one, so the scales stay in this interval at factor values outside the training range.

## The benchmarks

<p class="takeaway">The benchmarks evaluate an agent at factor values and on tasks that are absent from its training.</p>

We built five benchmarks of zero-shot generalization under distribution shift, on the simulated Walker and Quadruped robots of the DeepMind Control Suite [Tassa et al., 2018]. In each benchmark, factors switch at random steps, and the evaluation includes factor values outside the training range (Figure 2). The agent receives 64 × 64 images, and an episode lasts 500 decisions.

- **W2F**, the Walker with the actuator strength and gravity.
- **W3F**, W2F with a horizontal wind.
- **Q2F**, the Quadruped with joint damping and gravity.
- **WMix**, the Walker with gravity and the rewarded motion.
- **QMix**, the Quadruped with gravity and the rewarded motion.

The actuator strength, the joint damping, gravity and the wind are dynamics factors, on which the dynamics depend. A switch of the rewarded motion is a change of task. W2F, W3F and Q2F therefore test generalization over dynamics, and WMix and QMix test generalization over both dynamics and tasks.

<figure>
  <img src="/images/blog/world-models-distribution-shift/fig-factors.svg" alt="Top: a table of the five benchmarks, W2F, W3F, Q2F, WMix and QMix, with the factors and tasks that each one varies. Bottom: a number line for each factor with its training range, mild and hard zones, training values and evaluation values, and a number line for the redraw probability." />
  <figcaption><strong>Figure 2.</strong> Top: the factors and tasks that each benchmark varies. Bottom: the values of each factor. Filled circles mark the training values and the blue band marks the training range. Ticks mark the values used only in evaluation, grouped into in-range, mild and hard values. The redraw probability sets how often the factors switch and is drawn from its blue band in training.</figcaption>
</figure>

An evaluation setting specifies the values of the factors, the tasks and how often the factors switch. The in-range values lie inside the training range and are not training values. The mild values lie outside the training range, and the hard values lie further from the range. The training tasks are walking on WMix and moving north or south on QMix. The tasks outside the training set are running on WMix and moving east or west on QMix. The factors can switch more often or less often than in training.

## The agents compared

<p class="takeaway">The oracle is the only agent that is given the context.</p>

We compare TrajD with five agents.

- **The oracle** (cRSSM-D) [Prasanna et al., 2024] is given the context.
- **The two DALI agents** (DALI-D-χ and DALI-S) [Röder et al., 2025] compute an inferred context from images and actions.
- **The two DRAMA agents** (DRAMA and the larger DRAMA-HC) compute no inferred context.

Each agent is trained for 10⁶ decisions with the hyperparameters of its code base. We retrained the two DALI agents and the oracle on our benchmarks. Each agent is evaluated zero-shot over five seeds, with 100 episodes for each seed and each evaluation setting.

## Results

<p class="takeaway">TrajD achieves the highest overall return of the agents that are not given the context.</p>

TrajD achieves 546 return points over all five benchmarks, against about 480 for each DALI agent (Figure 3). The oracle, which is given the context, achieves 645 return points.

<figure>
  <img src="/images/blog/world-models-distribution-shift/fig-returns.svg" alt="Return of each agent with its 95% interval, over all five benchmarks and on each benchmark. The intervals of TrajD and the two DALI agents overlap on W2F, W3F, Q2F and QMix, and the return of TrajD is 221 return points higher than the return of DALI-S on WMix." />
  <figcaption><strong>Figure 3.</strong> Return of the agents as the interquartile mean (IQM) [<a class="cite-ref" href="#ref-agarwal-2021">Agarwal et al., 2021</a>] over five seeds and nine groups of evaluation settings for each benchmark, listed in the <a href="/data/blog/world-models-distribution-shift/notes.txt">data notes</a>. Lines are 95% bootstrap intervals over seeds, and the shaded band is the lead of TrajD over DALI-S on WMix.</figcaption>
</figure>

When only the dynamics shift (W2F, W3F and Q2F), TrajD matches the two DALI agents. When the task also changes (WMix and QMix), TrajD achieves a higher return than both DALI agents. The lead is more than 200 return points on the Walker (WMix in Figure 3). The two DRAMA agents, which compute no inferred context, achieve a lower return than TrajD on every benchmark.

<figure>
  <img src="/images/blog/world-models-distribution-shift/fig-severity.svg" alt="Line charts of the return of each agent as the factor values move away from the training range, one panel per benchmark. The return of every agent is lower at the hard values than at the training values." />
  <figcaption><strong>Figure 4.</strong> Return of each agent on each benchmark (IQM over five seeds, with 95% bootstrap intervals) as the factor values move away from the training range. The evaluation settings are grouped by how far their factor values lie outside the training range. WMix and QMix have one dynamics factor and therefore no group with every factor hard.</figcaption>
</figure>

Every agent achieves a lower return at the hard values than at the training values (Figure 4). TrajD achieves a higher return than both DALI agents on WMix, from the training values to the hard values. When only the dynamics shift, the return of TrajD is near the returns of the two DALI agents from the training values to the hard values. TrajD and the two DALI agents achieve a higher return than the oracle when every factor is at a hard value (W2F, W3F and Q2F), although the oracle is given the context.

## What comes next

<p class="takeaway">A causal world model should limit the effect of a switch to one part of the model.</p>

Our next aim is a causal world model, which represents the objects of a scene and their causal relations. A hidden environment factor that changes one object or one relation should then change only the part of the model that represents this object or relation.

## Acknowledgements

We thank our supervisors, Ivana Dusparic and Vinny Cahill. This work was supported by Taighde Éireann – Research Ireland under Frontiers for the Future grant number 21/FFP-A/8957.

The returns of Figures 3 and 4 can be downloaded with [notes on how they were computed](/data/blog/world-models-distribution-shift/notes.txt). The files contain the [values of Figure 3](/data/blog/world-models-distribution-shift/figure3_values.csv) with the [returns of each seed](/data/blog/world-models-distribution-shift/per_seed_figure3.csv), and the [values of Figure 4](/data/blog/world-models-distribution-shift/figure4_values.csv) with the [returns of each seed](/data/blog/world-models-distribution-shift/per_seed_severity.csv). Full details will follow in a later publication.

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
- Dao and Gu, 2024. Transformers are SSMs: Generalized Models and Efficient Algorithms Through Structured State Space Duality. Proceedings of the 41st International Conference on Machine Learning, PMLR 235, 10041–10071. [proceedings.mlr.press/v235/dao24a.html](https://proceedings.mlr.press/v235/dao24a.html).
- Gu and Dao, 2024. Mamba: Linear-Time Sequence Modeling with Selective State Spaces. First Conference on Language Modeling. [openreview.net/forum?id=tEYskw1VY2](https://openreview.net/forum?id=tEYskw1VY2).
- Ha and Schmidhuber, 2018. World Models. arXiv:1803.10122. [doi.org/10.5281/zenodo.1207631](https://doi.org/10.5281/zenodo.1207631).
- Hafner, Lillicrap, Ba and Norouzi, 2020. Dream to Control: Learning Behaviors by Latent Imagination. International Conference on Learning Representations. [openreview.net/forum?id=S1lOTC4tDS](https://openreview.net/forum?id=S1lOTC4tDS).
- Hallak, Di Castro and Mannor, 2015. Contextual Markov Decision Processes. arXiv:1502.02259. [arxiv.org/abs/1502.02259](https://arxiv.org/abs/1502.02259).
- Khetarpal, Riemer, Rish and Precup, 2022. Towards Continual Reinforcement Learning: A Review and Perspectives. Journal of Artificial Intelligence Research, 75, 1401–1476. [doi.org/10.1613/jair.1.13673](https://doi.org/10.1613/jair.1.13673).
- Kirk, Zhang, Grefenstette and Rocktäschel, 2023. A Survey of Zero-shot Generalisation in Deep Reinforcement Learning. Journal of Artificial Intelligence Research, 76, 201–264. [doi.org/10.1613/jair.1.14174](https://doi.org/10.1613/jair.1.14174).
- Kumar, Fu, Pathak and Malik, 2021. RMA: Rapid Motor Adaptation for Legged Robots. Proceedings of Robotics: Science and Systems XVII. [doi.org/10.15607/RSS.2021.XVII.011](https://doi.org/10.15607/RSS.2021.XVII.011).
- O'Connell, Shi, Shi, Azizzadenesheli, Anandkumar, Yue and Chung, 2022. Neural-Fly Enables Rapid Learning for Agile Flight in Strong Winds. Science Robotics, 7(66), eabm6597. [doi.org/10.1126/scirobotics.abm6597](https://doi.org/10.1126/scirobotics.abm6597).
- Perez, Strub, de Vries, Dumoulin and Courville, 2018. FiLM: Visual Reasoning with a General Conditioning Layer. Proceedings of the AAAI Conference on Artificial Intelligence, 32(1). [arxiv.org/abs/1709.07871](https://arxiv.org/abs/1709.07871).
- Prasanna, Farid, Rajan and Biedenkapp, 2024. Dreaming of Many Worlds: Learning Contextual World Models Aids Zero-Shot Generalization. Reinforcement Learning Journal, 3, 1317–1350.
- Röder, Benad, Eppe and Banerjee, 2025. Dynamics-Aligned Latent Imagination in Contextual World Models for Zero-Shot Generalization. Advances in Neural Information Processing Systems, 38, 72736–72771. [doi.org/10.52202/085713-2438](https://doi.org/10.52202/085713-2438).
- Subhnil, 2026. Context-Adaptive World Models for Visual Out-of-Distribution Generalization. Proceedings of IJCAI-ECAI 2026 (Doctoral Consortium), 8341–8342. [doi.org/10.24963/ijcai.2026/949](https://doi.org/10.24963/ijcai.2026/949).
- Tassa, Doron, Muldal, Erez, Li, de Las Casas, Budden, Abdolmaleki, Merel, Lefrancq, Lillicrap and Riedmiller, 2018. DeepMind Control Suite. arXiv:1801.00690. [doi.org/10.48550/arXiv.1801.00690](https://doi.org/10.48550/arXiv.1801.00690).
- Wang, Dusparic, Shi, Zhang and Cahill, 2025. Drama: Mamba-Enabled Model-Based Reinforcement Learning Is Sample and Parameter Efficient. International Conference on Learning Representations. [openreview.net/forum?id=7XIkRgYjK3](https://openreview.net/forum?id=7XIkRgYjK3).
