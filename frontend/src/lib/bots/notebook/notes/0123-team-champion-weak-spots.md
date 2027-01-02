# 0123 team-champion-weak-spots

2026-12-28

## Hypothesis

Franco beat the 2 v 2 champion playing both seats of a team, without signals, and found it weak. His guess: it relies too much on the rivals' signals. Others: the table gives it less than the lab does, it never met a team that knows both of its hands, or it learned mistakes from its training rivals.

## Command

```
one-off scripts over lab/team.ts and the engine's GameSession: team-deep-pairs with signals hidden from it, against rivals changed in one thing, and every legal move of its decisions played out
```

## Results

2 v 2, duplicate match pairs, seed 777. `-table` is the same core counting its team's card on the table when it answers a truco; `@oracle` sees its partner's cards.

**The rivals' signals** (1,600 pairs per opponent): hiding them moves its wins by -0.0 +/- 0.5 (local-sheriff@live), -0.7 +/- 0.6 (local-tuned@live) and +0.3 +/- 0.6 (local-tuned@liar), and by nothing against teams that make none. With every signal leaking (1,200 pairs), -0.7 +/- 0.9, -2.8 +/- 1.2 and +2.7 +/- 1.2.

**The table:** over 100 matches per mode against the server's tidy, no decision fell back to the server's bot, in strict or interactive. When the person sings out of turn in interactive mode (5% of turns), 977 of 11,688 decisions did: the sim can't replay that hand.

**One thing changed in the rival** (800 pairs):

| Rival              | alone | alone, -table | live  | live, -table | oracle | oracle, -table |
| ------------------ | ----- | ------------- | ----- | ------------ | ------ | -------------- |
| local-sheriff      | 96.2% | 87.4%         | 91.7% | 81.7%        | 76.1%  | 67.8%          |
| local-tuned        | 93.7% | 85.2%         | 87.7% | 78.3%        | 69.6%  | 65.2%          |
| local-tidy         | 99.7% | 98.9%         | 98.6% | 92.2%        | 91.7%  | 77.4%          |
| local-bluff-caller | 93.8% | 82.9%         | 87.3% | 75.5%        | 71.0%  | 65.9%          |

With local-sheriff@live in the champion's place, `-table` changes nothing (39.1% to 39.2% against local-sheriff@oracle, and the same for tuned and bluff caller).

**Trucos already lost:** last to play the round that decides the hand, with no card that reaches the table's, it sings truco 7.7 times per 100 hands against local-sheriff@live, which folds 6.1 of them; 6.3 against local-sheriff-table@oracle, which folds none. The 3 v 3 champion: 8.7 and, against local-sheriff-table@live, 8.9. Playing its lowest card there instead loses 5.6 +/- 0.9 against local-sheriff@live and gains 3.8 +/- 0.9 against local-sheriff-table@live, 4.4 +/- 0.8 against local-sheriff-table@oracle and 0.7 to 2.2 against the other three `-table@oracle` (1,600 pairs).

**Three minutes of training from the champion**, one run each, seed 77, over the same pool, the pool with `-table`, and that with five `@oracle` rivals more. Difference with the champion:

| Rival (1,600 pairs)              | same pool     | -table       | -table and oracle |
| -------------------------------- | ------------- | ------------ | ----------------- |
| local-tuned-table@oracle         | +0.7 +/- 1.4  | +0.4 +/- 1.4 | -0.6 +/- 1.4      |
| local-bluff-caller-table@oracle  | -0.6 +/- 1.3  | +2.8 +/- 1.3 | +7.2 +/- 1.5      |
| local-tidy-table@oracle          | +2.4 +/- 1.1  | +7.3 +/- 1.1 | +10.1 +/- 1.2     |
| local-caller-table@oracle        | -0.4 +/- 1.1  | +3.0 +/- 1.1 | +6.0 +/- 1.1      |
| local-tuned@live (800)           | -1.5 +/- 1.8  | -5.3 +/- 1.9 | -9.1 +/- 2.0      |
| planner, 32 samples, solo (200)  | -0.8 +/- 4.7  | -6.8 +/- 4.4 | -9.5 +/- 5.1      |
| planner, 32 samples, joint (200) | +4.0 +/- 4.5  | -0.8 +/- 5.0 | -0.8 +/- 4.6      |
| Lost trucos per 100 hands        | 2.3 (was 2.7) | 0.2          | 0.4               |

## Verdict

Verdict: keep

Not the signals. The threshold cores answer a truco by the best card in their hand, so they fold hands their card on the table is winning, and the net learned to sing trucos it has already lost. Correcting only that in the rival costs the champion 1 to 14 points. Seeing both hands gives those rivals another 10 to 15 over live signals, and the net never trained against one. Three minutes against corrected rivals removes most of those trucos; what it lost to the solo planner needs a longer run and a pool that keeps the current champion.
