# Decision Bench page

The leaderboard is published at [masseater.dev/decision-bench](https://masseater.dev/decision-bench).

It opens with an overview that ranks the models, and every task has a page of its own with the score of each model and its 95% interval, how well the confidence of the model matches its accuracy, its response time and its cost. The page also sets the Japanese scores against the published scores of the English benchmark [DecideBench](https://github.com/choyiny/decidebench).

The page reads the summary file that the runner writes. Run `vp dev` in this directory to preview it against the stored summary.

## Runner

The runner measures each model and writes the results the leaderboard shows. The [README of the repository](../../README.md) has the command that runs it; this section explains the tasks and the commands that build them.

There are two tasks. The first asks whether the second of two Japanese sentences follows from the first, contradicts it or neither. It uses the validation set of [JGLUE](https://github.com/yahoojapan/JGLUE) JNLI v1.3 (CC BY-SA 4.0) with its human labels and is scored by macro F1. The second asks, with yes or no, whether what an employee or a department did follows a company regulation. It uses fictional regulations and pairs of cases that Claude wrote, takes as the label the answer Claude gave in all three of three tries, and is scored by balanced accuracy. A few items of each task are marked hard and left out of the scores.

Every model is asked through OpenRouter behind the [AI Gateway](https://developers.cloudflare.com/ai-gateway/) of Cloudflare, so the runner needs these variables.

| Variable                   | Value                                                        |
| -------------------------- | ------------------------------------------------------------ |
| `OPENROUTER_API_KEY`       | The API key of OpenRouter, which pays for the answers        |
| `CLOUDFLARE_ACCOUNT_ID`    | The account that holds the gateway                           |
| `CLOUDFLARE_API_TOKEN`     | A token of that account with the permission `AI Gateway Run` |
| `CLOUDFLARE_AI_GATEWAY_ID` | The name of the gateway, `default` when it is not set        |

The spend limit of the gateway can stop a large measurement midway. The questions left then count as failed, so run it again once the limit has room, before you commit the results. The stored times were measured without the gateway.

The answers of each model are stored in `results/`, and a run asks again only for the items without an answer. When you change the wording of a question or how answers are read, delete the file of the model and measure it again.

`vp run -r build:jnli` downloads JNLI and has Claude answer 200 of its items three times each, to measure how closely Claude agrees with the human labels. `vp run -r build:rules` generates the regulations and the cases and has Claude answer each case three times. Both go through the [Claude Agent SDK](https://www.npmjs.com/package/@anthropic-ai/claude-agent-sdk) and write the problems and their statistics to `data/`. The stored runs cost about 7 dollars for JNLI and about 31 dollars for the rules.
