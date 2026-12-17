// Research content shown on the home and research pages.

export type Link = { label: string; url: string; kind?: 'code' | 'data' | 'paper' | 'post' | 'demo' | 'link' };

export type Item = {
  id: string;
  title: string;
  meta?: string; // venue, year or status
  authors?: string; // full author list; your name is bolded automatically
  summary: string;
  links?: Link[];
  featured?: boolean; // shown on the home page
};

export type Section = { id: string; title: string; intro: string; items: Item[] };

export const sections: Section[] = [
  {
    id: 'llm',
    title: 'LLM reasoning and interpretability',
    intro:
      'With IBM Research in Dublin since June 2025: Research Scientist Intern, then Research Collaborator with the same team.',
    items: [
      {
        id: 'probes',
        title: 'Effectiveness of Hidden-State Probes for Localizing Reasoning Failures',
        meta: 'NeurIPS 2026 Workshop: Interpretability as a Science',
        authors:
          'Shubham Subhnil, Yannis Belkhiter, Erik Miehling, Adam Dahlgren Lindström, Elizabeth M. Daly',
        summary:
          "When a reasoning model gets a long problem wrong, which step broke it? We tested whether the model's internal activations can tell. A small classifier on the activations flags wrong answers without any extra LLM calls (AUROC 0.81, against 0.78 for a text-only classifier), but none of the individual probes we tested located the failing step better than a simple rule based on trace length.",
        links: [
          { label: 'Paper', url: 'https://arxiv.org/abs/2610.22046' },
          { label: 'OpenReview', url: 'https://openreview.net/forum?id=X1D0ZeEeZ4' },
          { label: 'Code', url: 'https://github.com/SSubhnil/Reasoning-Failures' },
          { label: 'Dataset', url: 'https://huggingface.co/datasets/ssubhnil/Reasoning-Failures' },
        ],
        featured: true,
      },
      {
        id: 'kolmo-audio-small',
        title: 'A long-horizon failure of coding agents, made small enough to study',
        meta: 'Blog post and open-source release, December 2026',
        summary:
          "Finding why a coding agent fails a long task needs the same task repeated with one thing changed. I rebuilt one failure from FrontierSWE's 20-hour audio compression task as a task of under three hours. The agent gets a synthesiser's source code and its audio files, and must recover each file's parameters exactly. Unaided, Claude Sonnet 5.5 reproduced nearly every file in which each note sounds alone and no full mix, where many parts play together. Given each file's few presets, the settings shared by every note of one part, it reproduced most full mixes. Advice on how to search changed almost nothing.",
        links: [
          { label: 'Blog post', url: '/blog/long-horizon-failure-coding-agents/' },
          { label: 'Code', url: 'https://github.com/SSubhnil/kolmo-audio-small' },
          { label: 'Dataset', url: 'https://huggingface.co/datasets/ssubhnil/kolmo-audio-small' },
        ],
        featured: true,
      },
      {
        id: 'dataset',
        title: 'Reasoning-failures dataset and evaluation pipeline',
        meta: 'Open source',
        summary:
          '288k reasoning traces from Qwen3-4B and Qwen3-8B, with step-level rollout labels for a subset, probe scores and hidden-state features, plus the vLLM evaluation pipeline that produced them. Over 1,000 downloads on Hugging Face.',
        links: [
          { label: 'Dataset', url: 'https://huggingface.co/datasets/ssubhnil/Reasoning-Failures' },
          { label: 'Code', url: 'https://github.com/SSubhnil/Reasoning-Failures' },
        ],
      },
      {
        id: 'pipeline',
        title: 'Learning from wrong answers',
        summary:
          "A pipeline that turns an open LLM's wrong answers into new training data and fine-tunes the model on it, using teacher LLMs, LLM judges and models served on self-hosted vLLM.",
      },
      {
        id: 'structured',
        title: 'Structured-output tool',
        meta: 'Internal tool',
        summary:
          'The tool my IBM Research team uses for LLM calls. It checks every response against a JSON schema and retries failures, replacing a fragile LangChain generator.',
      },
      {
        id: 'ongoing-llm',
        title: 'In progress',
        summary:
          'I lead a newer interpretability research direction for LLM agents with the team. It starts from why coding agents fail on long tasks, the question behind the study above. More here when it is out.',
      },
    ],
  },
  {
    id: 'world-models',
    title: 'World models',
    intro:
      'My PhD at Trinity College Dublin, supervised by Vinny Cahill and Ivana Dusparic and funded by Taighde Éireann – Research Ireland. A world model predicts how an environment will change, so an agent can plan ahead.',
    items: [
      {
        id: 'adaptive-wm',
        title: 'A world model that adapts at deployment time',
        meta: 'PhD thesis and blog post, December 2026',
        summary:
          'TrajD is a world model, trained on simulation video, that generalises zero-shot to out-of-distribution (OOD) conditions when the dynamics or the task of its environment change. On five benchmarks I built, TrajD gets the highest overall return of the agents that aren\'t told what changed, and on the Walker with a task change TrajD scores more than 200 points above DALI (NeurIPS 2025), on a 0 to 1000 scale.',
        links: [{ label: 'Blog post', url: '/blog/world-models-distribution-shift/' }],
        featured: true,
      },
      {
        id: 'ijcai-dc',
        title: 'Context-Adaptive World Models for Visual Out-of-Distribution Generalization',
        meta: 'IJCAI 2026 Doctoral Consortium',
        authors: 'Shubham Subhnil',
        summary:
          "An extended abstract of my thesis, published in the IJCAI 2026 proceedings. It describes a Mamba-based world model that infers a few context vectors from short windows of pixels, each steering its own slice of the network, so the model's predictions can follow a change in the dynamics at deployment time. Evaluation covers DeepMind Control and Atari, against an inferred-context baseline and an oracle that is given the true context.",
        links: [
          { label: 'Paper', url: 'https://www.ijcai.org/proceedings/2026/949' },
          { label: 'PDF', url: 'https://www.ijcai.org/proceedings/2026/0949.pdf' },
        ],
        featured: true,
      },
      {
        id: 'efficiency',
        title: 'Cheaper training and faster prediction',
        summary:
          'CUDA graphs made RL training 1.8x faster with training curves unchanged, so the same compute budget runs 1.8 times as many experiments. Running my Mamba-3 world model in recurrent mode made full rollouts about 4x faster.',
        featured: false,
      },
    ],
  },
  {
    id: 'earlier',
    title: 'Earlier open source',
    intro: 'From my MSc in Applied Mathematics at Manchester and Formula Student racing before that.',
    items: [
      {
        id: 'racing-carla',
        title: 'RacingCARLA',
        meta: 'Python, CARLA simulator',
        summary:
          'A self-driving car that learns to drive faster around a racetrack in the CARLA simulator. It estimates its state from camera, radar, lidar and IMU data and drives with a learning model predictive controller that improves lap by lap.',
        links: [{ label: 'Code', url: 'https://github.com/SSubhnil/RacingCARLA' }],
      },
      {
        id: 'bac',
        title: 'BAC-DAC',
        meta: 'Python',
        summary: 'Bayesian actor-critic reinforcement learning for continuous control on OpenAI Gym.',
        links: [{ label: 'Code', url: 'https://github.com/SSubhnil/BAC-DAC-gym' }],
      },
      {
        id: 'vdt',
        title: 'Vehicle Dynamics Toolkit',
        meta: 'MATLAB',
        summary: 'Steady-state and transient vehicle simulations and tyre-data fitting for race car design.',
        links: [{ label: 'Code', url: 'https://github.com/SSubhnil/Vehicle-Dynamics-Toolkit' }],
      },
    ],
  },
];

export const featured = sections.flatMap((s) => s.items.filter((i) => i.featured));

// The two research lines shown side by side (home "Selected work" and the research page).
export const threadIds = ['world-models', 'llm'];
export const threads = threadIds.map((id) => sections.find((s) => s.id === id)!);
export const otherSections = sections.filter((s) => !threadIds.includes(s.id));
export const featuredThreads = threads
  .map((s) => ({ ...s, items: s.items.filter((i) => i.featured) }))
  .filter((s) => s.items.length > 0);

// "Currently working on" lines on the home page. Aim only for unpublished work.
export const now: string[] = [
  'Finishing my PhD thesis on world models that generalise zero-shot to out-of-distribution (OOD) conditions (submitting December 2026).',
  "Leading a new interpretability method at IBM Research for tracing what drives an AI agent's behaviour on long tasks.",
];
