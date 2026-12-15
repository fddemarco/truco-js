"""The interactive API docs: served under /api (the only path that reaches the backend on
Vercel), and every request example in them is a valid body."""

import pytest
from pydantic import BaseModel

from app.games.examples import ACT_EXAMPLES, CREATE_EXAMPLES, JOIN_EXAMPLES, SENA_EXAMPLES
from app.games.schemas import ActRequest, GameCreate, JoinRequest, SenaRequest


@pytest.mark.parametrize("path", ["/api/docs", "/api/redoc", "/api/openapi.json"])
def test_docs_are_under_api(client, path):
    assert client.get(path).status_code == 200


def test_every_route_has_a_summary(client):
    schema = client.get("/api/openapi.json").json()
    for ops in schema["paths"].values():
        for op in ops.values():
            assert op.get("summary"), op["operationId"]


@pytest.mark.parametrize(
    ("model", "examples"),
    [
        (GameCreate, CREATE_EXAMPLES),
        (JoinRequest, JOIN_EXAMPLES),
        (ActRequest, ACT_EXAMPLES),
        (SenaRequest, SENA_EXAMPLES),
    ],
)
def test_examples_validate(model: type[BaseModel], examples):
    for example in examples.values():
        model.model_validate(example["value"])


def test_create_examples_create_games(client):
    for example in CREATE_EXAMPLES.values():
        assert client.post("/api/games", json=example["value"]).status_code == 201
