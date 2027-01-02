# 0203 team-shared-full-table-6

2026-12-30

## Hypothesis

With the search bot back among its rivals, the net recovers at least 6 of the 7.8 points it had lost against it (team-shared-full-table-5 against team-shared-full-table-2) and still beats team-shared-full-table-2 at least 58% head to head.

## Command

```
pnpm lab team deep --players 6 --init team-shared-full-table-5 --matches 400000 --checks 3 --check-units 60 --price-every 15 --falta-gap 0.1 --lr 0.0004 --pool 'local-sheriff-table@oracle;local-thrifty-table@oracle;local-caller-table@oracle;local-bluffer-table@oracle;local-envido-lover-table@oracle;local-tidy-table@oracle;local-maniac-table@oracle;local-falta-lover-table@oracle;local-shover-table@oracle;local-quiet-table@oracle;local-sheriff-table@live;local-shover-table@partner;reads-falta/90/local-sheriff-table@oracle;reads-falta/90/local-thrifty-table@oracle;reads-falta/90/local-caller-table@oracle;reads-falta/90/local-bluffer-table@oracle;reads-falta/90/local-envido-lover-table@oracle;reads-falta/90/local-tidy-table@oracle;reads-falta/90/local-maniac-table@oracle;reads-falta/90/local-falta-lover-table@oracle;reads-falta/90/local-shover-table@oracle;reads-falta/90/local-quiet-table@oracle;reads-falta/90/local-sheriff-table@live;reads-falta/90/local-shover-table@partner;team-shared-full-table-2;team-shared-full-table-3;team-shared-full-table-4;team-shared-full-table-5;planner:samples=4,share=1;planner:samples=6,share=1;planner:samples=8,share=1;reads-falta/90/planner:samples=4,share=1' --seed 131 --state /mnt/project-files/bots-training/plan/team-shared-full-table-6.state.json --slug team-shared-full-table-6 --hypothesis 'With the search bot back among its rivals, the net recovers at least 6 of the 7.8 points it had lost against it (team-shared-full-table-5 against team-shared-full-table-2) and still beats team-shared-full-table-2 at least 58% head to head.'
```

## Results

Gate: local-sheriff-table@oracle; checks: 60 duplicate match pairs per opponent, seed 7, over the training pool.

| Minutes | Matches trained | Won in training | Entropy | Won over the pool | vs gate (paired) |
| ------- | --------------- | --------------- | ------- | ----------------- | ---------------- |
| 0       | 0               | 0.0%            | 0.00    | 89.1%             | +37.3% +/- 2.6   |
| 9       | 133,600         | 88.1%           | 0.37    | 89.0%             | +37.1% +/- 2.7   |
| 17      | 266,800         | 88.3%           | 0.37    | 89.8%             | +38.0% +/- 2.6   |
| 26      | 400,000         | 88.5%           | 0.38    | 89.7%             | +37.8% +/- 2.7   |

1627 s.

## Verdict

Verdict: keep

Recovers all of it: +0.1% +/- 1.5 against the search bot over the champion on fresh deals, where the net it started from had -7.8% +/- 2.2, and 60.2% +/- 1.0 head to head. Promoted.
