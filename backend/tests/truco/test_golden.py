"""The engine still plays the golden games as they were recorded. The bots' TypeScript sim replays
the same file, so this fails when the engine changed and `make golden` wasn't run."""

import json
from pathlib import Path

from app.truco.codes import card_of, legal_by_code
from app.truco.config import Format, GameConfig, RuleMode
from app.truco.match import Match
from app.truco.scoring import Scoring

GOLDEN = Path(__file__).resolve().parents[3] / "frontend/src/lib/bots/sim/golden/pica_pica.jsonl"


def test_every_golden_game_replays_to_its_score():
    games = [json.loads(line) for line in GOLDEN.read_text().splitlines() if line]
    assert games
    for game in games:
        config = GameConfig(
            mode=RuleMode.STRICT,
            format=Format.PICA_PICA,
            scoring=Scoring(target=game["target"]),
        )
        match = Match(first_dealer=game["hands"][0]["dealer"], config=config)
        for record in game["hands"]:
            assert match.dealer == record["dealer"]  # 5.7
            hand = match.deal({s: [card_of(c) for c in record["cards"][s]] for s in (0, 1)})
            for seat, code, *_ in record["steps"]:
                assert hand.to_act == seat
                action = legal_by_code(hand.legal_actions(seat), code)
                assert action is not None, f"move {code} isn't legal for seat {seat}"
                match.play(action, seat)
            assert match.hand is None  # the hand ended
            assert list(match.score) == record["score"]
        assert match.result is not None
        assert match.score[match.result.winner] == game["target"]  # 1.3: the first to the target
