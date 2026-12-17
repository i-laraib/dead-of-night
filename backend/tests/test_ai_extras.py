"""Tests for the lab topics added in the final round: BFS/DFS, AC-3, local search,
genetic algorithm, and the two machine-learning models."""
import random

from fastapi.testclient import TestClient

from engine.case_generator import ADJ, CRIME_ROOM, CRIME_SLOT, ROOMS, SLOTS, generate_case, validate
from engine.csp import CSP, Constraint
from engine.local_search import Theory, hill_climb, simulated_anneal
from engine import ml
from engine.network import generate_network, search
from main import app

client = TestClient(app)


def test_bfs_finds_fewest_hops_and_dfs_finds_a_path():
    for seed in range(1, 8):
        net = generate_network(seed)
        bfs, dfs, ucs = search(net, "bfs"), search(net, "dfs"), search(net, "ucs")
        assert bfs["found"] and dfs["found"]
        assert bfs["hops"] <= len(ucs["path"]) - 1          # BFS never uses more hops
        assert dfs["path"][0] == net.entry and dfs["path"][-1] == net.target
        for path in (bfs["path"], dfs["path"]):
            assert not set(path) & net.blocked
            for a, b in zip(path, path[1:]):
                assert b in {v for v, _ in net.adj[a]}


def test_ac3_prunes_and_detects_wipeout():
    neq = lambda a, b: Constraint((a, b), lambda s, a=a, b=b: s[a] != s[b])
    csp = CSP({"x": [1], "y": [1, 2], "z": [1, 2, 3]}, [neq("x", "y"), neq("y", "z"), neq("x", "z")])
    d = {v: list(x) for v, x in csp.domains.items()}
    assert csp.ac3(d)
    assert d == {"x": [1], "y": [2], "z": [3]}
    bad = CSP({"x": [1], "y": [1]}, [neq("x", "y")])
    assert bad.solve(ac3=True) is None


def test_mac_solver_gives_valid_cases():
    for seed in range(1, 6):
        assert validate(generate_case(seed))


def test_genetic_algorithm_hits_difficulty_targets():
    std = generate_case(5, difficulty="standard")
    hard = generate_case(5, difficulty="hard")
    assert validate(std) and validate(hard)
    assert len(hard.evidence) < len(std.evidence)
    assert hard.ga_stats["evaluations"] > 0
    h = std.ga_stats["history"]
    assert h == sorted(h)                                  # elitism: best never gets worse


def test_local_search_recovers_culprit_with_full_evidence():
    hits = {"hill": 0, "anneal": 0}
    for seed in range(1, 9):
        c = generate_case(seed, difficulty="standard")
        th = Theory(c.names, ROOMS, ADJ, SLOTS, CRIME_ROOM, CRIME_SLOT, c.facts())
        hits["hill"] += hill_climb(th, random.Random(seed))["culprit"] == c.culprit
        hits["anneal"] += simulated_anneal(th, random.Random(seed))["culprit"] == c.culprit
    assert hits["hill"] >= 7 and hits["anneal"] >= 6


def test_regression_beats_baselines():
    m = ml.tod_model().metrics
    assert m["r2"] > 0.95
    assert m["mae_min"] < m["raw_mae_min"] < m["baseline_mae_min"]


def test_classifier_is_better_than_chance():
    m = ml.risk_model().metrics
    assert m["accuracy"] > 0.85
    assert m["top1"] > 0.5                                 # chance is 1 in 5
    assert m["weights"]["at scene (crime time)"] > 0 > m["weights"]["alibi"]


def test_game_endpoints_for_new_ai():
    g = client.post("/api/game/new", json={"location": "manor", "seed": 3, "difficulty": "hard"}).json()
    gid = g["game_id"]
    a = client.get(f"/api/game/{gid}/autopsy").json()
    assert a["estimate"].startswith("02:") or a["estimate"].startswith("01:")
    th = client.post(f"/api/game/{gid}/theory", json={"algo": "anneal"}).json()
    assert th["culprit"] in [s["name"] for s in g["suspects"]] and "timeline" in th
    d = client.post(f"/api/game/{gid}/deduce", json={}).json()
    assert set(d["risk"]) == {s["name"] for s in g["suspects"]}
    n = client.get("/api/network?seed=2&algo=bfs").json()
    assert n["trace"]["algo"] == "bfs"


def test_game_survives_a_server_restart():
    from main import GAMES
    g = client.post("/api/game/new", json={"location": "hotel", "seed": 77}).json()
    before = client.get(f"/api/game/{g['game_id']}/room/scene").json()
    GAMES.clear()                                          # what a sleeping free host does
    after = client.get(f"/api/game/{g['game_id']}/room/scene").json()
    assert before == after
    assert client.get("/api/game/nonsense/room/scene").status_code == 404
