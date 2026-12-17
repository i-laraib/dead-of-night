import math
from engine.network import generate_network, search


def test_astar_is_optimal_like_ucs():
    for seed in range(1, 21):
        net = generate_network(seed)
        a, u = search(net, "astar"), search(net, "ucs")
        assert a["found"] and u["found"]
        assert math.isclose(a["cost"], u["cost"], rel_tol=1e-9)


def test_astar_expands_no_more_than_ucs_overall():
    ta = tu = 0
    for seed in range(1, 21):
        net = generate_network(seed)
        ta += search(net, "astar")["n_expanded"]
        tu += search(net, "ucs")["n_expanded"]
    assert ta < tu


def test_path_avoids_blocked_nodes_and_is_connected():
    for seed in range(1, 11):
        net = generate_network(seed)
        r = search(net, "astar")
        assert r["path"][0] == net.entry and r["path"][-1] == net.target
        assert not (set(r["path"]) & net.blocked)
        for a, b in zip(r["path"], r["path"][1:]):
            assert any(v == b for v, _ in net.adj[a])


def test_blocking_changes_the_route():
    net = generate_network(3)
    free = search(net, "astar", blocked=set())
    assert set(free["path"]) & net.blocked          # closures really matter
    assert search(net, "astar")["cost"] >= free["cost"]


def test_greedy_never_cheaper_than_optimal():
    for seed in range(1, 11):
        net = generate_network(seed)
        assert search(net, "greedy")["cost"] >= search(net, "astar")["cost"] - 1e-9


def test_api_network():
    from fastapi.testclient import TestClient
    from main import app
    d = TestClient(app).get("/api/network?seed=5&algo=astar").json()
    assert d["trace"]["found"] and d["trace"]["path"][0] == d["entry"]
    assert len(d["nodes"]) == 24