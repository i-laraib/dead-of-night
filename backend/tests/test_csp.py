import random
from engine.csp import CSP, Constraint
from engine.case_generator import (generate_case, validate, ADJ, SLOTS,
                                   CRIME_ROOM, CRIME_SLOT)


def test_tiny_csp_map_colouring():
    doms = {v: ["R", "G", "B"] for v in "ABC"}
    cons = [Constraint((a, b), lambda x, a=a, b=b: x[a] != x[b])
            for a, b in [("A", "B"), ("B", "C"), ("A", "C")]]
    sol = CSP(doms, cons).solve(rng=random.Random(1))
    assert len({sol["A"], sol["B"], sol["C"]}) == 3


def test_unsolvable_csp_returns_none():
    doms = {"A": ["R"], "B": ["R"]}
    cons = [Constraint(("A", "B"), lambda x: x["A"] != x["B"])]
    assert CSP(doms, cons).solve() is None


def test_generated_cases_satisfy_all_constraints():
    for seed in range(1, 16):
        c = generate_case(seed)
        assert validate(c)
        assert c.locations[(c.culprit, CRIME_SLOT)] == CRIME_ROOM
        for p in c.names:
            for s in SLOTS[:-1]:                       # movement rule
                assert c.locations[(p, s + 1)] in ADJ[c.locations[(p, s)]]
            if p != c.culprit and p not in c.access:   # access rule
                assert all(c.locations[(p, s)] != CRIME_ROOM for s in SLOTS)


def test_same_seed_same_case():
    a, b = generate_case(42), generate_case(42)
    assert a.culprit == b.culprit and a.facts() == b.facts()


def test_different_seeds_vary():
    assert len({generate_case(s).culprit for s in range(1, 15)}) > 1


def test_api_new_case():
    from fastapi.testclient import TestClient
    from main import app
    r = TestClient(app).get("/api/case/new?seed=7")
    assert r.status_code == 200
    d = r.json()
    assert d["culprit"] in [s["name"] for s in d["suspects"]]
    assert d["csp_stats"]["nodes"] > 0