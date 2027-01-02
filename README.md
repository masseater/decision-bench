# Decision Bench

![Decision Bench logo](.github/logo.svg)

Decision Bench scores Japanese decision models on the same problems and ranks them, so that you can pick a model for Japanese judgments by numbers, and the leaderboard is published on [masseater.dev](https://masseater.dev/decision-bench/). This repository holds the leaderboard page, the runner that measures the models and the summary file between them.

## Usage

Install [Vite+](https://viteplus.dev), which installs the packages and runs every task, and get an API key of [OpenRouter](https://openrouter.ai) and a token for the [AI Gateway](https://developers.cloudflare.com/ai-gateway/) of Cloudflare, through which the runner asks each model. The page is written in TypeScript with [Effect](https://effect.website) and [plover](https://github.com/masseater/plover) and runs on [Cloudflare Workers](https://developers.cloudflare.com/workers/), deployed with [Alchemy](https://alchemy.run).

```sh
vp install
export OPENROUTER_API_KEY=your-key
export CLOUDFLARE_ACCOUNT_ID=your-account
export CLOUDFLARE_API_TOKEN=your-token
vp run -r bench
```

The runner asks each model the problems of both tasks, which are 2,434 pairs of sentences from [JGLUE](https://github.com/yahoojapan/JGLUE) to judge whether one follows from the other and 500 judgments of business rules, and rewrites the summary file that the leaderboard reads. Answers that are already stored are not asked again, so a run on a fresh checkout costs little.

Every check of the repository runs through `vp run verify`. The README of the app has the details of the page and the runner.
