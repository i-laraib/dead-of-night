from engine.rules import InferenceEngine
from engine.detective_rules import RULES
from engine.sample_case import SAMPLE_FACTS


def solved():
    e = InferenceEngine(RULES)
    for f in SAMPLE_FACTS:
        e.tell(f)
    e.run()
    return e


def test_hamza_is_strong_suspect():
    assert ("strong_suspect", "Hamza") in solved().facts


def test_honest_sysadmin_not_accused():
    e = solved()
    assert ("present_at_scene", "Bilal") in e.facts
    assert ("prime_suspect", "Bilal") not in e.facts
    assert ("unauthorized_entry", "Bilal") not in e.facts


def test_alibis_clear_others():
    e = solved()
    assert ("cleared", "Ayesha") in e.facts and ("cleared", "Sana") in e.facts


def test_explanation_traces_back_to_given_facts():
    text = "\n".join(solved().explain(("strong_suspect", "Hamza")))
    assert "[given]" in text and "alibi_contradicted" in text


def test_api_demo():
    from fastapi.testclient import TestClient
    from main import app
    r = TestClient(app).get("/api/demo/deduce")
    assert r.status_code == 200 and r.json()["strong_suspects"] == ["Hamza"]