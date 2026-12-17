from fastapi.testclient import TestClient

from main import app
from engine import story


def test_every_location_has_text_for_every_room():
    from engine.case_generator import ROOMS
    for loc in story.LOCATIONS.values():
        for r in ROOMS:
            assert r in loc["rooms"] and r in loc["trace"] and r in loc["herrings"] and r in loc["statements"]


def test_full_evidence_lets_the_engine_name_the_killer():
    c = TestClient(app)
    for loc in story.LOCATIONS:
        for seed in range(1, 6):
            g = c.post("/api/game/new", json={"location": loc, "seed": seed}).json()
            gid = g["game_id"]
            clues = [x["id"] for r in g["rooms"] for x in c.get(f"/api/game/{gid}/room/{r['id']}").json()]
            d = c.post(f"/api/game/{gid}/deduce",
                       json={"clues": clues, "heard": [s["name"] for s in g["suspects"]],
                             "observed": [f"{s['name']}:{k}" for s in g["suspects"] for k in ("shoe", "scent", "fabric", "hand")]}).json()
            assert len(d["prime_suspects"]) == 1
            a = c.post(f"/api/game/{gid}/accuse", json={"name": d["prime_suspects"][0]}).json()
            assert a["correct"]


def test_no_evidence_means_no_suspect():
    c = TestClient(app)
    g = c.post("/api/game/new", json={"location": "hotel", "seed": 2}).json()
    d = c.post(f"/api/game/{g['game_id']}/deduce", json={"clues": [], "heard": []}).json()
    assert d["prime_suspects"] == []


def test_trait_clues_hide_the_name_until_observed():
    c = TestClient(app)
    g = c.post("/api/game/new", json={"location": "manor", "seed": 4}).json()
    gid = g["game_id"]
    clues = [x for r in g["rooms"] for x in c.get(f"/api/game/{gid}/room/{r['id']}").json()]
    names = [s["full"] for s in g["suspects"]]
    for x in clues:
        if x["kind"] in ("trace", "witness"):
            assert x["facts"] == [] and "trait" in x
            assert not any(n in x["text"] for n in names)
    heard = [s["name"] for s in g["suspects"]]
    ids = [x["id"] for x in clues]
    blind = c.post(f"/api/game/{gid}/deduce", json={"clues": ids, "heard": heard, "observed": []}).json()
    obs = [f"{s['name']}:{k}" for s in g["suspects"] for k in ("shoe", "scent", "fabric", "hand")]
    full = c.post(f"/api/game/{gid}/deduce", json={"clues": ids, "heard": heard, "observed": obs}).json()
    assert len(full["prime_suspects"]) == 1
    assert blind["facts_known"] < full["facts_known"]
    v = c.get(f"/api/game/{gid}/observe/{heard[0]}/shoe").json()["value"]
    assert v.isdigit()


def test_hotel_extra_rooms_hold_no_evidence():
    from fastapi.testclient import TestClient
    from main import app
    c = TestClient(app)
    g = c.post("/api/game/new", json={"location": "hotel", "seed": 7}).json()
    ids = [r["id"] for r in g["rooms"]]
    assert "security" in ids and "kitchen" in ids
    assert ["hub", "security"] in g["edges"]
    assert c.get(f"/api/game/{g['game_id']}/room/security").json() == []
    m = c.post("/api/game/new", json={"location": "manor", "seed": 7}).json()
    assert len(m["rooms"]) == 6


def test_timeline_check_counts_only():
    from main import GAMES
    c = TestClient(app)
    g = c.post("/api/game/new", json={"location": "manor", "seed": 3}).json()
    case = GAMES[g["game_id"]]["case"]
    truth = {f"{p}@{s}": case.locations[(p, s)] for p in case.names for s in range(1, 5)}
    r = c.post(f"/api/game/{g['game_id']}/timeline", json={"entries": truth}).json()
    assert r == {"correct": 20, "placed": 20, "total": 20, "crime_row": True}
    wrong = dict(truth)
    k = next(iter(wrong))
    wrong[k] = "nowhere"
    r = c.post(f"/api/game/{g['game_id']}/timeline", json={"entries": wrong}).json()
    assert r["correct"] == 19 and "entries" not in r


def test_cctv_dies_at_the_blackout_and_shows_coats_not_names():
    c = TestClient(app)
    g = c.post("/api/game/new", json={"location": "hotel", "seed": 5}).json()
    d = c.get(f"/api/game/{g['game_id']}/digital").json()
    assert d["cctv"] and all(not x["signal"] and not x["coats"] for x in d["cctv"] if x["slot"] >= 3)
    names = {s["name"] for s in g["suspects"]}
    assert not any(n in str(d["cctv"]) for n in names)
    m = c.get(f"/api/game/{c.post('/api/game/new', json={'location': 'manor', 'seed': 5}).json()['game_id']}/digital").json()
    assert m["cctv"] == [] and m["phone"]["messages"]


def test_full_assessment_rewards_a_complete_case():
    from main import GAMES
    c = TestClient(app)
    for seed in range(1, 6):
        g = c.post("/api/game/new", json={"location": "manor", "seed": seed}).json()
        G = GAMES[g["game_id"]]
        case, clues = G["case"], G["story"]["clues"]
        k = case.culprit
        mot = next((x["id"] for x in clues if ["has_motive", k] in x["facts"]), "none")
        ev = [x["id"] for x in clues if any(len(f) > 1 and f[1] == k for f in x["facts"])][:3]
        tl = {f"{k}@{s}": case.locations[(k, s)] for s in range(1, 5)}
        a = c.post(f"/api/game/{g['game_id']}/accuse", json={"name": k, "motive": mot, "method": "key" if k in case.access else "no_key",
                                                              "evidence": ev, "timeline": tl}).json()["assessment"]
        assert a["culprit"] and a["motive"] and a["method"] and a["timeline_culprit"] == 4
        assert a["score"] >= 85
        wrong = next(n for n in case.names if n != k)
        b = c.post(f"/api/game/{g['game_id']}/accuse", json={"name": wrong, "motive": mot, "method": "key", "evidence": ev, "timeline": tl}).json()["assessment"]
        assert not b["culprit"] and b["score"] == 0
