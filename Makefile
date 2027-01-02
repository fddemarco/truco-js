.DEFAULT_GOAL := help
.PHONY: help install dev dev-api dev-web test test-api test-web coverage lint fmt gen-api build clean migrate migration golden shop-prices net-simd marketing fuzz

API_PORT ?= 8000
# 0.0.0.0 lets other machines on the network play (online multiplayer)
HOST ?= 127.0.0.1
WEB_PORT ?= 5173
export API_PORT
# The backend's tests on every core (pytest-xdist)
PARALLEL = -n auto --dist worksteal

help: ## Show available targets
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'

install: ## Install backend (uv) and frontend (pnpm) dependencies
	cd backend && uv sync
	cd frontend && pnpm install
	@$(MAKE) --no-print-directory gen-api

dev: ## Run API and UI together (Ctrl+C stops both)
	@$(MAKE) -j2 --no-print-directory dev-api dev-web

dev-api: ## Run the FastAPI server with reload (each run starts a fresh log file)
	cd backend && uv run python -m app.observability rotate
	cd backend && uv run uvicorn app.main:app --reload --host $(HOST) --port $(API_PORT)

dev-web: ## Run the Vite dev server (proxies /api to the API)
	cd frontend && pnpm dev --host $(HOST) --port $(WEB_PORT)

test: test-api test-web ## Run all tests

test-api:
	cd backend && uv run pytest $(PARALLEL)

test-web:
	cd frontend && pnpm test

coverage: ## Tests with coverage, failing below the floors (as CI runs them)
	cd backend && uv run pytest --cov $(PARALLEL)
	cd frontend && pnpm test:coverage

lint: gen-api ## Lint + typecheck everything (the frontend's types come from the API)
	cd backend && uv run ruff check . ../tools ../experiments && uv run ruff format --check . ../tools ../experiments
	cd backend && uv run pyright
	cd frontend && pnpm lint

fmt: ## Format everything
	cd backend && uv run ruff check --fix . ../tools ../experiments && uv run ruff format . ../tools ../experiments
	cd frontend && pnpm format

gen-api: ## Regenerate the typed frontend API client from FastAPI's OpenAPI schema
	cd backend && uv run python -m scripts.export_openapi
	cd frontend && pnpm gen-api

golden: ## Record seeded Python games for the TS ports' parity tests (the bots' sims, and the tables)
	cd backend && uv run python ../experiments/golden_games.py $(ARGS)
	cd backend && uv run python ../experiments/golden_card_games.py
	cd backend && PYTHONPATH=.. uv run python -m experiments.golden_truco_tables
	cd backend && PYTHONPATH=.. uv run python -m experiments.golden_escoba_tables
	cd backend && PYTHONPATH=.. uv run python -m experiments.golden_chinchon_tables
	cd backend && PYTHONPATH=.. uv run python -m experiments.golden_conga_tables

shop-prices: ## Write what the shop's things cost and what gifts pay for the server (backend/app/accounts/prices.json)
	cd frontend && pnpm exec vitest run src/lib/shop/prices.test.ts -u

net-simd: ## Compile the lab's net passes, frontend/src/lib/bots/lab/netSimd.c (needs clang and lld)
	cd frontend/src/lib/bots/lab && clang --target=wasm32 -O3 -msimd128 -mbulk-memory -ffp-contract=off -nostdlib \
		-Wl,--no-entry -Wl,--export=__heap_base -Wl,--strip-all -o netSimd.wasm netSimd.c && chmod 644 netSimd.wasm

marketing: ## Make Google Play's images, the social posts and the videos into data/marketing/ (needs ffmpeg)
	cd tools/marketing && pnpm install --frozen-lockfile && pnpm exec playwright install chromium
	cd frontend && pnpm pyodide
	node tools/marketing/shots.mjs
	node tools/marketing/images.mjs
	node tools/marketing/cards.mjs
	node tools/marketing/film.mjs
	node tools/marketing/backdrops.mjs
	uv run tools/marketing/video.py
	uv run tools/marketing/pack.py

TABLES ?= 15
FROM ?= 0
SECONDS ?= 40
fuzz: ## Let Bombadil play truco at random and say what breaks (TABLES=15 FROM=0 SECONDS=40)
	cd tools/bombadil && pnpm install --frozen-lockfile
	cd frontend && pnpm build
	node tools/bombadil/fuzz.mjs --tables $(TABLES) --from $(FROM) --seconds $(SECONDS)

build: ## Production build of the frontend
	cd frontend && pnpm build

clean: ## Delete local data (the SQLite database, logs)
	rm -rf data

migrate: ## Upgrade the database to the latest migration (the local SQLite, or DATABASE_URL=...)
	cd backend && uv run python -m app.db migrate

migration: ## New migration from the models' changes: make migration m="add bot elo" (review it)
	cd backend && uv run alembic revision --autogenerate -m "$(m)"
