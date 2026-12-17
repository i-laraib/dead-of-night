import random
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from engine.rules import InferenceEngine
from engine.detective_rules import RULES
from engine.sample_case import SAMPLE_FACTS
from engine.case_generator import generate_case
from engine.network import generate_network, search
from engine import ml
from engine.local_search import Theory, hill_climb, simulated_anneal

app = FastAPI(title="DEAD OF NIGHT - A Smart Crime-Solving Game")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"status": "online", "game": "DEAD OF NIGHT"}


@app.get("/api/demo/deduce")
def demo_deduce():
    """Run the rule engine on the hand-written sample case."""
    engine = InferenceEngine(RULES)
    for fact in SAMPLE_FACTS:
        engine.tell(fact)
    derived = engine.run()
    suspects = [b["?p"] for b in engine.query(("strong_suspect", "?p"))]
    return {
        "given_facts": len(SAMPLE_FACTS),
        "derived_facts": derived,
        "strong_suspects": suspects,
        "cleared": sorted(b["?p"] for b in engine.query(("cleared", "?p"))),
        "explanation": engine.explain(("strong_suspect", suspects[0])) if suspects else [],
    }


@app.get("/api/case/new")
def new_case(seed: int | None = None, suspects: int = 5):
    """Generate a fresh case with the CSP. (debug=True exposes the solution;
    we will hide it from players once the game screens exist.)"""
    case = generate_case(seed, n_suspects=max(3, min(suspects, 8)))
    return case.debug_dict()


@app.get("/api/network")
def network(seed: int = 1, algo: str = "astar"):
    """The Grid: network graph plus the traced intrusion route."""
    if algo not in ("astar", "ucs", "greedy", "bfs", "dfs"):
        algo = "astar"
    net = generate_network(seed)
    trace = search(net, algo)
    return {
        "seed": seed, "entry": net.entry, "target": net.target,
        "nodes": [{"id": i, "x": round(net.pos[i][0], 1), "y": round(net.pos[i][1], 1),
                   "type": net.kind[i], "blocked": i in net.blocked} for i in net.pos],
        "edges": [{"a": a, "b": b, "cost": round(c, 2)} for a, b, c in net.edges()],
        "trace": {**trace, "cost": round(trace["cost"], 2)},
    }
# ---------------------------------------------------------------------------
# The Chase: player (detective, closing doors) vs the fleeing killer AI
# (minimax + alpha-beta). Engine names keep the original hacker/vault terms.
# ---------------------------------------------------------------------------
import uuid
from typing import Literal, Optional

from fastapi import HTTPException
from pydantic import BaseModel

from engine.battle import Battle

BATTLES: dict = {}          # battle_id -> session dict (in memory)


class DefendBody(BaseModel):
    action: Literal["block", "pass"]
    node: Optional[str] = None


def _battle_view(bid: str, ai: dict | None = None) -> dict:
    sess = BATTLES[bid]
    b, s = sess["battle"], sess["state"]
    return {
        "battle_id": bid,
        "status": sess["status"],                   # ongoing | hacker_wins | player_wins
        "hacker": s.pos,
        "trail": sess["trail"],
        "blocked": sorted(s.blocked),
        "firewalls_left": s.firewalls_left,
        "spent": round(s.spent, 1),
        "time_limit": round(b.time_limit, 1),
        "target": b.net.target,
        "ai": ai,
    }


@app.post("/api/battle/start")
def battle_start(seed: int = 1):
    net = generate_network(seed)
    b = Battle(net)
    bid = uuid.uuid4().hex[:8]
    BATTLES[bid] = {"battle": b, "state": b.start, "trail": [net.entry], "status": "ongoing"}
    return _battle_view(bid)


@app.get("/api/battle/{bid}")
def battle_get(bid: str):
    if bid not in BATTLES:
        raise HTTPException(404, "unknown battle")
    return _battle_view(bid)


@app.get("/api/battle/{bid}/hint")
def battle_hint(bid: str):
    """Minimax advice for the defender (what a perfect defender would do)."""
    if bid not in BATTLES:
        raise HTTPException(404, "unknown battle")
    sess = BATTLES[bid]
    r = sess["battle"].choose_defender_action(sess["state"], depth=4)
    kind, node = r["action"] or ("pass", None)
    return {"action": kind, "node": node, "value": round(r["value"], 1), "nodes": r["nodes"]}


@app.post("/api/battle/{bid}/defend")
def battle_defend(bid: str, body: DefendBody):
    if bid not in BATTLES:
        raise HTTPException(404, "unknown battle")
    sess = BATTLES[bid]
    if sess["status"] != "ongoing":
        raise HTTPException(400, "battle is over")
    b, s = sess["battle"], sess["state"]

    if body.action == "block":
        if s.firewalls_left <= 0:
            raise HTTPException(400, "no firewalls left")
        if not body.node or body.node not in b.net.pos or not b.legal_block(s, body.node):
            raise HTTPException(400, "you cannot seal that one: the exit may not be cut off completely")
        s = b.apply_defender(s, ("block", body.node))
    else:
        s = b.apply_defender(s, ("pass", None))

    out = b.outcome(s)
    ai = None
    if out is None:
        ai = b.choose_hacker_move(s, depth=4)
        s = b.apply_hacker(s, ai["move"])
        sess["trail"].append(s.pos)
        out = b.outcome(s)
        ai = {"move": ai["move"], "value": round(ai["value"], 1), "nodes": ai["nodes"],
              "cutoffs": ai["cutoffs"], "depth": ai["depth"]}
    sess["state"] = s
    if out:
        sess["status"] = "hacker_wins" if out == "hacker" else "player_wins"
    return _battle_view(bid, ai)

# ---------------------------------------------------------------------------
# Player-facing game session (never exposes the culprit until the accusation)
# ---------------------------------------------------------------------------
from engine.case_generator import TIMES, CRIME_SLOT, CRIME_ROOM, ROOMS, EDGES, ADJ, SLOTS
from engine import story

GAMES: dict = {}            # game_id -> {"case": Case, "loc": str, "story": dict, "accused": str|None}


class NewGameBody(BaseModel):
    location: str = "manor"
    seed: Optional[int] = None
    difficulty: Literal["standard", "hard"] = "standard"   # evidence tuned by the genetic algorithm


class TheoryBody(BaseModel):
    clues: list[str] = []
    observed: list[str] = []
    heard: list[str] = []
    algo: Literal["hill", "anneal"] = "hill"


class DeduceBody(BaseModel):
    clues: list[str] = []          # clue ids the player has found
    observed: list[str] = []       # "Name:category" traits the player has observed
    heard: list[str] = []          # "Name" or "Name@slot" answers the player has heard


class AccuseBody(BaseModel):
    name: str
    # Phase 9 final assessment (all optional, so the old one-field accusation still works)
    motive: Optional[str] = None        # clue id the player says shows the motive, or "none"
    method: Optional[str] = None        # "key" (let themselves in) or "no_key" (got in another way)
    evidence: list[str] = []            # up to three clue ids that prove it
    timeline: dict[str, str] = {}       # the player's reconstruction, "Name@slot" -> room


def _build_game(loc: str, difficulty: str, seed: int | None) -> tuple[str, dict]:
    case = generate_case(seed, difficulty=difficulty)
    # the id encodes everything needed to rebuild the case, so a free host that
    # sleeps (and forgets its memory) can recreate an ongoing game on demand
    gid = f"{loc}-{difficulty}-{case.seed}"
    GAMES[gid] = {"case": case, "loc": loc, "story": story.build_story(case, loc), "accused": None}
    return gid, GAMES[gid]


def _game(gid: str) -> dict:
    if gid not in GAMES:
        parts = gid.split("-")
        if len(parts) == 3 and parts[0] in story.LOCATIONS and parts[1] in ("standard", "hard") and parts[2].isdigit():
            _build_game(parts[0], parts[1], int(parts[2]))      # same seed -> the same case, rebuilt
        else:
            raise HTTPException(404, "unknown game")
    return GAMES[gid]


@app.get("/api/locations")
def locations():
    return [story.location_summary(l) for l in story.LOCATIONS.values()]


@app.post("/api/game/new")
def game_new(body: NewGameBody):
    if body.location not in story.LOCATIONS:
        raise HTTPException(400, "unknown location")
    gid, g = _build_game(body.location, body.difficulty, body.seed)
    case, st = g["case"], g["story"]
    loc = story.LOCATIONS[body.location]
    return {
        "game_id": gid,
        "seed": case.seed,
        "location": {**story.location_summary(loc), "intro": loc["intro"], "victim": loc["victim"],
                     "keyword": loc["keyword"], "escape": loc["escape"]},
        "rooms": [{"id": r, **loc["rooms"][r],
                   "clue_count": sum(c["room"] == r for c in st["clues"])} for r in ROOMS]
                 + [{"id": r, **info, "clue_count": 0, "extra": True}
                    for r, info in loc.get("extra_rooms", {}).items()],
        "edges": [list(e) for e in EDGES] + [list(e) for e in loc.get("extra_edges", [])],
        "crime_room": CRIME_ROOM,
        "suspects": [{"name": n, **{k: v for k, v in story.person(body.location, n).items() if k != "motive"}}
                     for n in case.names],
        "times": {str(k): v for k, v in TIMES.items()},
        "crime_time": TIMES[CRIME_SLOT],
        "difficulty": body.difficulty,
    }


def _public(c: dict) -> dict:
    """What the player may see: trait clues never reveal whose trait it is."""
    if c["kind"] in ("trace", "witness"):
        return {k: v for k, v in c.items() if k != "facts"} | {"facts": []}
    return c


@app.get("/api/game/{gid}/room/{room}")
def game_room(gid: str, room: str):
    """Every clue hidden in a room (the frontend hides them until found)."""
    g = _game(gid)
    if room in story.LOCATIONS[g["loc"]].get("extra_rooms", {}):
        return []
    if room not in ROOMS:
        raise HTTPException(404, "unknown room")
    return [_public(c) for c in g["story"]["clues"] if c["room"] == room]


@app.get("/api/game/{gid}/observe/{name}/{category}")
def game_observe(gid: str, name: str, category: str):
    """Observe one trait of a suspect (shoe size, scent, coat, handwriting)."""
    g = _game(gid)
    if name not in g["case"].names or category not in story.TRAIT_LABEL:
        raise HTTPException(404, "unknown")
    return {"name": name, "category": category, "value": g["story"]["traits"][name][category]}


@app.get("/api/game/{gid}/interrogate/{name}")
def game_interrogate(gid: str, name: str):
    g = _game(gid)
    if name not in g["case"].names:
        raise HTTPException(404, "unknown suspect")
    p = story.person(g["loc"], name)
    return {"name": name, "full": p["full"], "denial": p["denial"],
            "statements": g["story"]["statements"][name]}


def _known_facts(g: dict, clue_ids: set | None, heard: set | None, observed: set | None = None) -> list:
    """The facts the player knows (or everything, if None).
    A trait clue only counts once the player has observed that suspect's trait
    (initials are visible to anyone)."""
    out = []
    for c in g["story"]["clues"]:
        if clue_ids is None or c["id"] in clue_ids:
            tr = c.get("trait")
            if tr and observed is not None and tr["category"] != "initials":
                who = c["facts"][0][1]
                if f"{who}:{tr['category']}" not in observed:
                    continue
            out += [tuple(f) for f in c["facts"]]
    for p, lines in g["story"]["statements"].items():
        for ln in lines:            # heard holds "Name" (all answers) or "Name@slot"
            if heard is None or p in heard or f"{p}@{ln['slot']}" in heard:
                out.append(("claims_at", p, ln["room"], ln["slot"]))
    return out


def _engine_for(g: dict, clue_ids: set | None, heard: set | None, observed: set | None = None) -> InferenceEngine:
    """Rule engine loaded with what the player knows (or everything, if None)."""
    e = InferenceEngine(RULES)
    for f in _known_facts(g, clue_ids, heard, observed):
        e.tell(f)
    e.run()
    return e


def _risk(g: dict, facts: list) -> dict:
    """Logistic-regression risk per suspect, from the player's facts only (engine/ml.py)."""
    m = ml.risk_model()
    return {p: round(m.prob(ml.suspect_features(p, facts, CRIME_ROOM, CRIME_SLOT)), 3) for p in g["case"].names}


@app.post("/api/game/{gid}/theory")
def game_theory(gid: str, body: TheoryBody):
    """Local search (hill climbing or simulated annealing) for the theory of the
    night that best fits the player's evidence (engine/local_search.py)."""
    g = _game(gid)
    facts = _known_facts(g, set(body.clues), set(body.heard), set(body.observed))
    th = Theory(g["case"].names, ROOMS, ADJ, SLOTS, CRIME_ROOM, CRIME_SLOT, facts)
    rng = random.Random(f"{gid}-{len(facts)}-{body.algo}")
    return (hill_climb if body.algo == "hill" else simulated_anneal)(th, rng)


@app.get("/api/game/{gid}/autopsy")
def game_autopsy(gid: str):
    """The pathologist's readings and the regression model's time-of-death estimate."""
    g = _game(gid)
    exam_min = 3 * 60                                   # the body is examined at 03:00
    death_min = 2 * 60 + 14
    body = ml.simulate_body(random.Random(f"body-{g['case'].seed}"), (exam_min - death_min) / 60)
    m = ml.tod_model()
    est = m.predict(body)
    t = round(exam_min - est * 60)
    return {
        "readings": {k: body[k] for k in ("body_temp", "room_temp", "mass", "clothing", "rigor")},
        "exam_time": "03:00",
        "hours_since_death": round(est, 2),
        "estimate": f"{t // 60:02d}:{t % 60:02d}",
        "error_min": m.metrics["mae_min"],
        "metrics": m.metrics,
    }


@app.get("/api/ai/report")
def ai_report():
    """Live numbers for the 'Under the hood' screen: every algorithm on fresh data."""
    import statistics as st
    out = {}
    nodes = {"plain": [], "fc": [], "mac": []}
    for seed in range(1, 11):
        for label, kw in (("plain", {"forward_checking": False}), ("fc", {}), ("mac", {})):
            c = generate_case(seed, **kw)
            nodes[label].append(c.csp_stats["nodes"])
    out["csp"] = {k: round(st.mean(v), 1) for k, v in nodes.items()}
    srch = {a: [] for a in ("bfs", "dfs", "ucs", "greedy", "astar")}
    for seed in range(1, 11):
        net = generate_network(seed)
        best = search(net, "ucs")["cost"]
        for a in srch:
            t = search(net, a)
            srch[a].append((t["n_expanded"], abs(t["cost"] - best) < 1e-6))
    out["search"] = {a: {"expanded": round(st.mean(x for x, _ in v), 1), "optimal": sum(o for _, o in v), "of": len(v)}
                     for a, v in srch.items()}
    out["ml"] = {"time_of_death": ml.tod_model().metrics, "suspect_risk": ml.risk_model().metrics}
    return out


@app.post("/api/game/{gid}/deduce")
def game_deduce(gid: str, body: DeduceBody):
    """Run the deduction engine on ONLY the evidence the player has gathered."""
    g = _game(gid)
    e = _engine_for(g, set(body.clues), set(body.heard), set(body.observed))
    q = lambda pat, key="?p": sorted({b[key] for b in e.query(pat)})
    prime = q(("prime_suspect", "?p"))
    facts = _known_facts(g, set(body.clues), set(body.heard), set(body.observed))
    return {
        "risk": _risk(g, facts),
        "present_at_scene": q(("present_at_scene", "?p")),
        "liars": sorted({(b["?p"], b["?s"]) for b in e.query(("lied_about", "?p", "?s"))}),
        "cleared": q(("cleared", "?p")),
        "no_key": q(("unauthorized_entry", "?p")),
        "prime_suspects": prime,
        "strong_suspects": q(("strong_suspect", "?p")),
        "explanations": {p: e.explain_tree(("prime_suspect", p)) for p in prime},
        "facts_known": len(e.facts),
    }


@app.post("/api/game/{gid}/accuse")
def game_accuse(gid: str, body: AccuseBody):
    g = _game(gid)
    case = g["case"]
    if body.name not in case.names:
        raise HTTPException(404, "unknown suspect")
    g["accused"] = body.name
    e = _engine_for(g, None, None)
    return {
        "correct": body.name == case.culprit,
        "culprit": case.culprit,
        "culprit_full": story.person(g["loc"], case.culprit)["full"],
        "confession": story.confession(case, g["loc"]),
        "explanation": e.explain_tree(("prime_suspect", case.culprit)),
        "timeline": [{"time": TIMES[s], "room": case.locations[(case.culprit, s)],
                      "claimed": case.claims[(case.culprit, s)]} for s in range(1, 5)],
        "assessment": _assess(g, body),
        "accused_full": story.person(g["loc"], body.name)["full"],
    }


def _assess(g: dict, body: AccuseBody) -> dict:
    """Score the whole case, not just the name: killer, motive, method, evidence, timeline."""
    case = g["case"]
    by_id = {c["id"]: c for c in g["story"]["clues"]}
    k = case.culprit
    right = body.name == k

    has_motive = k in case.motives
    if body.motive is None:
        motive_ok = None
    elif body.motive == "none":
        motive_ok = right and not has_motive
    else:
        c = by_id.get(body.motive)
        motive_ok = right and bool(c) and ["has_motive", k] in c["facts"]

    method_ok = None if body.method is None else right and body.method == ("key" if k in case.access else "no_key")

    def ties(c: dict) -> bool:
        return any(len(f) > 1 and f[1] == k for f in c["facts"])
    chosen = [by_id[i] for i in body.evidence[:3] if i in by_id]
    strong = sum(1 for c in chosen if ties(c))
    junk = sum(1 for c in chosen if c["kind"] == "herring")

    tl = sum(1 for s in TIMES if body.timeline.get(f"{k}@{s}") == case.locations[(k, s)])
    tl_all = sum(1 for p in case.names for s in TIMES if body.timeline.get(f"{p}@{s}") == case.locations[(p, s)])

    score = 0
    if right:
        score += 40
        score += 15 if motive_ok else 0
        score += 10 if method_ok else 0
        score += round(min(3, strong) * 20 / 3) - 4 * junk
        score += round(tl * 15 / 4)
    score = max(0, min(100, score))
    return {
        "culprit": right, "motive": motive_ok, "method": method_ok,
        "motive_truth": "they had a motive" if has_motive else "no motive ever came to light",
        "method_truth": "had a key and let themselves in" if k in case.access else "had no key and got in another way",
        "evidence_strong": strong, "evidence_junk": junk, "evidence_chosen": len(chosen),
        "timeline_culprit": tl, "timeline_all": tl_all,
        "score": score,
    }


# --------------------------------------------------------------------------
# Phase 8: timeline reconstruction and digital forensics
# --------------------------------------------------------------------------
class TimelineBody(BaseModel):
    entries: dict[str, str] = {}   # "Name@slot" -> room the player thinks they were really in


@app.post("/api/game/{gid}/timeline")
def game_timeline(gid: str, body: TimelineBody):
    """Check the player's reconstruction. Only says HOW MANY placements are right
    (and whether the crime-time row is fully right), never which ones."""
    g = _game(gid)
    case = g["case"]
    right = placed = 0
    crime_right = True
    for p in case.names:
        for s in TIMES:
            got = body.entries.get(f"{p}@{s}")
            if got:
                placed += 1
                right += got == case.locations[(p, s)]
            if s == CRIME_SLOT and got != case.locations[(p, s)]:
                crime_right = False
    return {"correct": right, "placed": placed, "total": len(case.names) * len(TIMES), "crime_row": crime_right}


CAMERAS = {"hub": "CAM 01 · LOBBY", "service": "CAM 02 · VELVET BAR", "outside": "CAM 03 · ROOF", "passage": "CAM 04 · 7F CORRIDOR"}
PHONE_LINES = [
    "We need to talk about what you did. Tonight.",
    "I know what you've been hiding. Don't make me say it in front of everyone.",
    "You've had your warning.",
    "Answer your phone.",
]


@app.get("/api/game/{gid}/digital")
def game_digital(gid: str):
    """CCTV (the hotel only; recording dies with the blackout at 02:14) and the victim's phone.
    Cameras show coats, not faces: the player still has to know who wears what."""
    g = _game(gid)
    case, loc_id = g["case"], g["loc"]
    traits = g["story"]["traits"]
    cctv = []
    if loc_id == "hotel":
        for room, cam in CAMERAS.items():
            for s in TIMES:
                live = s < CRIME_SLOT
                people = sorted(traits[p]["fabric"] for p in case.names if live and case.locations[(p, s)] == room)
                cctv.append({"camera": cam, "room": room, "slot": s, "time": TIMES[s], "signal": live, "coats": people})
    rng = random.Random(f"phone-{case.seed}")
    msgs = []
    for i, p in enumerate(sorted(case.motives)):
        msgs.append({"from": story.initials(story.person(loc_id, p)["full"]), "time": f"0{rng.randint(0, 1)}:{rng.randint(10, 59):02d}",
                     "text": PHONE_LINES[i % len(PHONE_LINES)]})
    msgs.sort(key=lambda m: m["time"])
    calls = [{"time": "01:52", "kind": "missed", "from": "withheld"},
             {"time": "02:11", "kind": "outgoing", "from": "front desk" if loc_id == "hotel" else "the study extension", "length": "0:00, no answer"}]
    victim = story.LOCATIONS[loc_id]["victim"]["name"]
    return {"cctv": cctv, "phone": {"owner": victim, "messages": msgs, "calls": calls, "battery": 9}}


# Train the two small ML models in the background at start-up so the first
# deduction does not wait for them.
import threading
threading.Thread(target=lambda: (ml.tod_model(), ml.risk_model()), daemon=True).start()


# ---------------------------------------------------------------------------
# Production: serve the built game from the same server, so one URL is the
# whole app (no localhost, no CORS). In development Vite serves the front end.
# ---------------------------------------------------------------------------
import os
from pathlib import Path
from fastapi.responses import FileResponse

STATIC = Path(os.environ.get("STATIC_DIR", Path(__file__).resolve().parent.parent / "frontend" / "dist"))

if STATIC.is_dir():
    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        if path.startswith("api/"):
            raise HTTPException(404, "unknown endpoint")
        f = (STATIC / path).resolve()
        if path and f.is_file() and STATIC.resolve() in f.parents:
            headers = {"Cache-Control": "public, max-age=31536000, immutable"} if path.startswith("assets/") else {}
            return FileResponse(f, headers=headers)
        return FileResponse(STATIC / "index.html", headers={"Cache-Control": "no-cache"})
