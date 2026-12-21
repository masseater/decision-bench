# decision-bench

This workspace is the `masseater.dev/decision-bench` page. It shows how each Japanese decision model performed on the benchmark, and it holds the runner that measures the models.

`src/bench-summary` holds the summary of the benchmark. The runner writes it and the leaderboard page reads it.

`src/run-bench` runs the benchmark, and `bin/` starts it. Commit results to `results/<model>.json`. When you change a question's wording or how answers are read, delete that model's file and measure again.
