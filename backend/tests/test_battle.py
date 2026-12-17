from engine.network import generate_network, search
from engine.battle import Battle


def after_pass(b):
    return b.apply_defender(b.start, ("pass", None))


def test_alpha_beta_matches_plain_minimax_and_prunes():
    na = npl = 0
    for seed in range(1, 7):
        b = Battle(generate_network(seed))
        s = after_pass(b)
        a = b.choose_hacker_move(s, 4, prune=True)
        p = b.choose_hacker_move(s, 4, prune=False)
        assert a["value"] == p["value"] and a["move"] == p["move"]
        na += a["nodes"]
        npl += p["nodes"]
    assert na < npl


def test_hacker_beats_a_passive_defender():
    for seed in range(1, 13):
        b = Battle(generate_network(seed))
        s = b.start
        outcome = None
        for _ in range(60):
            s = b.apply_defender(s, ("pass", None))
            mv = b.choose_hacker_move(s, 4)["move"]
            s = b.apply_hacker(s, mv)
            outcome = b.outcome(s)
            if outcome:
                break
        assert outcome == "hacker", f"seed {seed}"


def test_legal_blocks_never_cut_off_the_vault():
    for seed in range(1, 8):
        b = Battle(generate_network(seed))
        for kind, node in b.defender_actions(b.start):
            if kind == "block":
                assert b.legal_block(b.start, node)
                s2 = b.apply_defender(b.start, (kind, node))
                assert search(b.net, "astar", start=s2.pos, blocked=set(s2.blocked))["found"]


def test_hacker_moves_are_adjacent_and_unblocked():
    b = Battle(generate_network(4))
    s = after_pass(b)
    for _ in range(5):
        mv = b.choose_hacker_move(s, 4)["move"]
        assert mv in [v for v, _ in b.net.adj[s.pos]] and mv not in s.blocked
        s = b.apply_defender(b.apply_hacker(s, mv), ("pass", None))


def test_battle_api_full_game():
    from fastapi.testclient import TestClient
    from main import app
    c = TestClient(app)
    v = c.post("/api/battle/start?seed=5").json()
    bid = v["battle_id"]
    assert v["status"] == "ongoing" and v["firewalls_left"] == 3
    for _ in range(40):
        hint = c.get(f"/api/battle/{bid}/hint").json()
        body = {"action": hint["action"], "node": hint["node"]}
        v = c.post(f"/api/battle/{bid}/defend", json=body).json()
        if v["status"] != "ongoing":
            break
    assert v["status"] in ("hacker_wins", "player_wins")
    assert c.post(f"/api/battle/{bid}/defend", json={"action": "pass"}).status_code == 400


def test_api_rejects_illegal_firewall():
    from fastapi.testclient import TestClient
    from main import app
    c = TestClient(app)
    bid = c.post("/api/battle/start?seed=5").json()["battle_id"]
    r = c.post(f"/api/battle/{bid}/defend", json={"action": "block", "node": "n999"})
    assert r.status_code == 400

def test_game_new_hides_the_culprit():
    from fastapi.testclient import TestClient
    from main import app, GAMES
    r = TestClient(app).post("/api/game/new", json={"location": "manor", "seed": 3})
    assert r.status_code == 200
    d = r.json()
    assert "culprit" not in str(d).lower()
    assert len(d["suspects"]) == 5 and d["game_id"] in GAMES