"""
Generates a fresh, SOLVABLE murder case using the CSP solver, then
validates it with the rule engine (Subsystem A).

CSP variables : culprit, and the true location of every suspect at every time slot.
CSP constraints:
  * movement   - between slots a person stays or moves to an ADJACENT room
  * scene      - the culprit is in the server room at the crime slot
  * access     - only people with access (or the culprit) enter the server room
  * capacity   - at most 2 people in the server room at the crime slot
After solving we add claims (the culprit lies), noisy evidence (physical traces / witness sightings),
motives and red herrings, then REJECT the case unless the rule engine
identifies exactly the culprit.
"""
import random
from dataclasses import dataclass, field

from .csp import CSP, Constraint
from .rules import InferenceEngine
from .detective_rules import RULES
from .genetic import DIFFICULTY_TARGET, evolve

# Rooms are abstract ROLES; each location (manor, hotel, ...) in story.py gives
# them names, art and clues. hub = main hall/lobby, passage = the only way to
# the scene, scene = where the murder happens.
ROOMS = ["hub", "service", "outside", "passage", "scene", "private"]
EDGES = [("hub", "service"), ("hub", "outside"), ("hub", "passage"),
         ("passage", "scene"), ("passage", "private"),
         ("service", "private")]
ADJ = {r: {r} for r in ROOMS}            # a person may also stay put
for _a, _b in EDGES:
    ADJ[_a].add(_b)
    ADJ[_b].add(_a)

SLOTS = [1, 2, 3, 4]
TIMES = {1: "01:30", 2: "01:50", 3: "02:14", 4: "02:40"}
CRIME_SLOT, CRIME_ROOM = 3, "scene"          # 02:14, the moment the power died

POOL = [("Ayesha", "Wife"), ("Bilal", "Butler"), ("Hamza", "Nephew"),
        ("Sana", "Business Partner"), ("Omar", "Family Doctor"), ("Zara", "Private Secretary"),
        ("Kamran", "Groundskeeper"), ("Nadia", "Novelist")]


@dataclass
class Case:
    seed: int
    attempts: int
    names: list
    roles: dict
    access: set
    culprit: str
    locations: dict          # (person, slot) -> true room
    claims: dict             # (person, slot) -> claimed room
    evidence: list           # (kind, person, room, slot)  kind = trace | witness
    motives: set
    csp_stats: dict = field(default_factory=dict)
    ga_stats: dict = field(default_factory=dict)

    def facts(self) -> list:
        f = [("crime", CRIME_ROOM, CRIME_SLOT)]
        f += [("has_access", p, CRIME_ROOM) for p in sorted(self.access)]
        f += [("has_motive", p) for p in sorted(self.motives)]
        f += [("claims_at", p, r, s) for (p, s), r in sorted(self.claims.items())]
        f += [(k, p, r, s) for (k, p, r, s) in self.evidence]
        return f

    def debug_dict(self) -> dict:
        """Everything, INCLUDING the solution. Never send this to players."""
        return {
            "seed": self.seed, "attempts": self.attempts,
            "suspects": [{"name": n, "role": self.roles[n]} for n in self.names],
            "culprit": self.culprit,
            "csp_stats": self.csp_stats,
            "facts": [list(x) for x in self.facts()],
        }


def _build(rng: random.Random, n: int, forward_checking: bool, difficulty: str | None = None):
    people = rng.sample(POOL, n)
    names = [p for p, _ in people]
    roles = dict(people)
    access = set(rng.sample(names, 2))

    domains = {"culprit": list(names)}
    for p in names:
        for s in SLOTS:
            domains[f"{p}@{s}"] = list(ROOMS)

    cons = []
    for p in names:
        for s in SLOTS[:-1]:                                     # movement
            cons.append(Constraint(
                (f"{p}@{s}", f"{p}@{s+1}"),
                lambda a, p=p, s=s: a[f"{p}@{s+1}"] in ADJ[a[f"{p}@{s}"]],
                f"move_{p}_{s}"))
        for s in SLOTS:                                          # scene + access
            if s == CRIME_SLOT:
                chk = lambda a, p=p, s=s: (
                    a[f"{p}@{s}"] == CRIME_ROOM if a["culprit"] == p
                    else (a[f"{p}@{s}"] != CRIME_ROOM or p in access))
            else:
                chk = lambda a, p=p, s=s: (
                    a[f"{p}@{s}"] != CRIME_ROOM or a["culprit"] == p or p in access)
            cons.append(Constraint(("culprit", f"{p}@{s}"), chk, f"scene_{p}_{s}"))
    cons.append(Constraint(                                      # capacity
        tuple(f"{p}@{CRIME_SLOT}" for p in names),
        lambda a: sum(a[f"{p}@{CRIME_SLOT}"] == CRIME_ROOM for p in names) <= 2,
        "capacity"))

    csp = CSP(domains, cons)
    sol = csp.solve(forward_checking=forward_checking, mrv=forward_checking, rng=rng,
                    mac=forward_checking)          # AC-3 after every assignment
    if sol is None:
        return None
    culprit = sol["culprit"]
    locations = {(p, s): sol[f"{p}@{s}"] for p in names for s in SLOTS}

    # claims: everyone tells the truth except the culprit (crime slot)
    # and one nervous innocent who lies about an earlier slot (red herring)
    claims = dict(locations)
    other = lambda true: rng.choice([r for r in ROOMS if r != true])
    claims[(culprit, CRIME_SLOT)] = other(CRIME_ROOM)
    nervous = rng.choice([p for p in names if p != culprit])
    ns = rng.choice([s for s in SLOTS if s != CRIME_SLOT])
    claims[(nervous, ns)] = other(locations[(nervous, ns)])

    motives = set(rng.sample([p for p in names if p != culprit], 2))
    if rng.random() < 0.7:
        motives.add(culprit)

    ga_stats = {}
    if difficulty is None:
        # evidence: noisy, but the culprit is always recorded at the scene
        evidence = []
        for p in names:
            for s in SLOTS:
                prob = 1.0 if (p == culprit and s == CRIME_SLOT) else (0.95 if s == CRIME_SLOT else 0.6)
                if rng.random() < prob:
                    evidence.append((rng.choice(["trace", "witness"]), p, locations[(p, s)], s))
    else:
        # evidence chosen by the genetic algorithm (engine/genetic.py)
        cands = [(rng.choice(["trace", "witness"]), p, locations[(p, s)], s) for p in names for s in SLOTS]
        locked = cands.index(next(c for c in cands if c[1] == culprit and c[3] == CRIME_SLOT))

        def valid(mask):
            ev = [cands[i] for i in range(len(cands)) if mask[i]]
            return validate(Case(0, 0, names, roles, access, culprit, locations, claims, ev, motives))

        res = evolve(cands, locked, valid, DIFFICULTY_TARGET.get(difficulty, 13), CRIME_SLOT, rng)
        evidence = [cands[i] for i in range(len(cands)) if res.mask[i]]
        ga_stats = {"difficulty": difficulty, "fitness": res.fitness, "generations": res.generations,
                    "evaluations": res.evaluations, "records": len(evidence), "history": res.history}

    return Case(0, 0, names, roles, access, culprit, locations, claims,
                evidence, motives, dict(csp.stats), ga_stats)


def validate(case: Case) -> bool:
    """The rule engine must single out exactly the culprit."""
    e = InferenceEngine(RULES)
    for f in case.facts():
        e.tell(f)
    e.run()
    prime = {b["?p"] for b in e.query(("prime_suspect", "?p"))}
    return prime == {case.culprit}


def generate_case(seed=None, n_suspects=5, forward_checking=True, max_attempts=50,
                  difficulty: str | None = None) -> Case:
    """difficulty None = random evidence (the original generator);
    "standard" / "hard" = evidence tuned by the genetic algorithm."""
    seed = random.randrange(10**6) if seed is None else seed
    for attempt in range(1, max_attempts + 1):
        rng = random.Random(f"{seed}-{attempt}")
        case = _build(rng, n_suspects, forward_checking, difficulty)
        if case is not None and validate(case):
            case.seed, case.attempts = seed, attempt
            return case
    raise RuntimeError("could not generate a valid case")