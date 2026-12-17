"""
Machine learning (Labs 13 and 14), written from scratch in pure Python.

1. REGRESSION - the pathologist's time-of-death estimate (Lab 13/14 regression)
   A body cools towards room temperature (Newton's law of cooling); how fast
   depends on body mass and clothing. We simulate 600 labelled bodies, engineer
   the feature x = -ln((T_body - T_room) / (37.2 - T_room)), which is linear in
   time for a fixed cooling rate, add interaction terms for mass and clothing,
   and fit ordinary least squares (ridge-regularised normal equations).
   Baselines for comparison: the same regression on the raw readings (no
   feature engineering), and the textbook rule of thumb "0.8 C per hour".

2. CLASSIFICATION - the analyst's suspect-risk model (Lab 13/14 classification)
   Logistic regression trained by batch gradient descent on suspects from 300
   generated cases. Each training example only sees a random fraction of the
   facts, imitating a half-finished investigation, so the model learns how much
   each kind of evidence is worth. Features per suspect:
     motive, access, seen at the scene at the crime time, seen in the passage at
     the crime time, lies caught (claim contradicted by evidence), alibi
     (seen somewhere else at the crime time).
   Evaluation on held-out cases: accuracy, precision, recall, F1, and top-1
   (the suspect with the highest risk is the killer).
Both models train in well under a second and are cached for the server's life.
"""
import math
import random
from functools import lru_cache

T_NORMAL = 37.2


# ---------------------------------------------------------------- linear algebra
def _solve(a: list, b: list) -> list:
    """Gaussian elimination with partial pivoting: solve A x = b."""
    n = len(a)
    m = [row[:] + [b[i]] for i, row in enumerate(a)]
    for c in range(n):
        piv = max(range(c, n), key=lambda r: abs(m[r][c]))
        m[c], m[piv] = m[piv], m[c]
        for r in range(n):
            if r != c and m[c][c] != 0:
                f = m[r][c] / m[c][c]
                m[r] = [x - f * y for x, y in zip(m[r], m[c])]
    return [m[i][n] / m[i][i] for i in range(n)]


# ---------------------------------------------------------------- regression
def simulate_body(rng: random.Random, hours: float | None = None) -> dict:
    hours = rng.uniform(0.25, 10.0) if hours is None else hours
    room = rng.uniform(8.0, 24.0)
    mass = rng.uniform(50.0, 110.0)
    cloth = rng.choice([0, 1, 2])                     # light, normal, heavy
    k = 0.11 * (75.0 / mass) ** 0.6 * (1 - 0.15 * cloth)
    temp = room + (T_NORMAL - room) * math.exp(-k * hours) + rng.gauss(0, 0.08)
    rigor = 0 if hours < 2 else (1 if hours < 6 else 2)
    return {"body_temp": round(temp, 2), "room_temp": round(room, 1), "mass": round(mass), "clothing": cloth,
            "rigor": rigor, "hours": hours}


def _tod_features(b: dict) -> list:
    ratio = max(1e-3, min(0.999, (b["body_temp"] - b["room_temp"]) / (T_NORMAL - b["room_temp"])))
    x = -math.log(ratio)
    return [1.0, x, x * b["mass"] / 75.0, x * b["clothing"], b["rigor"]]


def _raw_features(b: dict) -> list:
    return [1.0, b["body_temp"], b["room_temp"], b["mass"], b["clothing"], b["rigor"]]


class TimeOfDeathModel:
    FEATURES = ["bias", "cooling x", "x * mass", "x * clothing", "rigor"]

    def __init__(self, n=600, seed=7, ridge=1e-3):
        rng = random.Random(seed)
        data = [simulate_body(rng) for _ in range(n)]
        cut = int(n * 0.8)
        self.train_rows, self.test_rows = data[:cut], data[cut:]
        X = [_tod_features(b) for b in self.train_rows]
        y = [b["hours"] for b in self.train_rows]
        d = len(X[0])
        xtx = [[sum(r[i] * r[j] for r in X) + (ridge if i == j and i else 0) for j in range(d)] for i in range(d)]
        xty = [sum(r[i] * t for r, t in zip(X, y)) for i in range(d)]
        self.w = _solve(xtx, xty)
        # comparison model: the same least squares on the RAW readings, no feature engineering
        R = [_raw_features(b) for b in self.train_rows]
        dr = len(R[0])
        rtr = [[sum(r[i] * r[j] for r in R) + (ridge if i == j and i else 0) for j in range(dr)] for i in range(dr)]
        self.w_raw = _solve(rtr, [sum(r[i] * t for r, t in zip(R, y)) for i in range(dr)])
        self.metrics = self._evaluate()

    def predict(self, b: dict) -> float:
        return max(0.0, sum(w * x for w, x in zip(self.w, _tod_features(b))))

    @staticmethod
    def rule_of_thumb(b: dict) -> float:
        return max(0.0, (T_NORMAL - b["body_temp"]) / 0.8)

    def _evaluate(self) -> dict:
        ys = [b["hours"] for b in self.test_rows]
        ps = [self.predict(b) for b in self.test_rows]
        base = [self.rule_of_thumb(b) for b in self.test_rows]
        mean = sum(ys) / len(ys)
        ss_tot = sum((y - mean) ** 2 for y in ys)
        r2 = 1 - sum((y - p) ** 2 for y, p in zip(ys, ps)) / ss_tot
        mae = sum(abs(y - p) for y, p in zip(ys, ps)) / len(ys)
        mae_b = sum(abs(y - p) for y, p in zip(ys, base)) / len(ys)
        raw = [sum(w * x for w, x in zip(self.w_raw, _raw_features(b))) for b in self.test_rows]
        mae_r = sum(abs(y - p) for y, p in zip(ys, raw)) / len(ys)
        r2_r = 1 - sum((y - p) ** 2 for y, p in zip(ys, raw)) / ss_tot
        return {"train": len(self.train_rows), "test": len(self.test_rows), "r2": round(r2, 3),
                "mae_min": round(mae * 60, 1), "baseline_mae_min": round(mae_b * 60, 1),
                "raw_r2": round(r2_r, 3), "raw_mae_min": round(mae_r * 60, 1),
                "weights": {n: round(w, 3) for n, w in zip(self.FEATURES, self.w)}}


# ---------------------------------------------------------------- classification
RISK_FEATURES = ["motive", "access", "at scene (crime time)", "in passage (crime time)", "lies caught", "alibi"]


def suspect_features(name: str, facts: list, crime_room: str, crime_slot: int) -> list:
    ev = [f for f in facts if f[0] in ("trace", "witness") and f[1] == name]
    claims = {(f[3]): f[2] for f in facts if f[0] == "claims_at" and f[1] == name}
    lies = sum(1 for (_, _, r, s) in ev if s in claims and claims[s] != r)
    return [
        1.0 if any(f[0] == "has_motive" and f[1] == name for f in facts) else 0.0,
        1.0 if any(f[0] == "has_access" and f[1] == name for f in facts) else 0.0,
        1.0 if any(r == crime_room and s == crime_slot for (_, _, r, s) in ev) else 0.0,
        1.0 if any(r == "passage" and s == crime_slot for (_, _, r, s) in ev) else 0.0,
        float(lies),
        1.0 if any(r != crime_room and s == crime_slot for (_, _, r, s) in ev) else 0.0,
    ]


def _sigmoid(z: float) -> float:
    return 1 / (1 + math.exp(-max(-30, min(30, z))))


class SuspectRiskModel:
    def __init__(self, n_cases=300, seed=11, epochs=600, lr=0.5, l2=0.01):
        from .case_generator import CRIME_ROOM, CRIME_SLOT, generate_case
        rng = random.Random(seed)
        groups = []
        for i in range(n_cases):
            case = generate_case(seed=90_000 + i)
            q = rng.uniform(0.3, 1.0)                    # how far along the investigation is
            known = [f for f in case.facts() if f[0] == "crime" or rng.random() < q]
            groups.append([(suspect_features(p, known, CRIME_ROOM, CRIME_SLOT), 1 if p == case.culprit else 0)
                           for p in case.names])
        cut = int(n_cases * 0.8)
        self.train_groups, self.test_groups = groups[:cut], groups[cut:]
        rows = [r for g in self.train_groups for r in g]
        d = len(RISK_FEATURES)
        self.w, self.b = [0.0] * d, 0.0
        for _ in range(epochs):                          # batch gradient descent
            gw, gb = [0.0] * d, 0.0
            for x, y in rows:
                err = _sigmoid(self.b + sum(w * v for w, v in zip(self.w, x))) - y
                gw = [g + err * v for g, v in zip(gw, x)]
                gb += err
            self.w = [w - lr * (g / len(rows) + l2 * w) for w, g in zip(self.w, gw)]
            self.b -= lr * gb / len(rows)
        self.metrics = self._evaluate()

    def prob(self, x: list) -> float:
        return _sigmoid(self.b + sum(w * v for w, v in zip(self.w, x)))

    def _evaluate(self) -> dict:
        tp = fp = tn = fn = top1 = 0
        for g in self.test_groups:
            ps = [self.prob(x) for x, _ in g]
            if g[ps.index(max(ps))][1] == 1:
                top1 += 1
            for p, (_, y) in zip(ps, g):
                pred = 1 if p >= 0.5 else 0
                tp += pred and y
                fp += pred and not y
                tn += (not pred) and (not y)
                fn += (not pred) and y
        n = tp + fp + tn + fn
        prec = tp / (tp + fp) if tp + fp else 0.0
        rec = tp / (tp + fn) if tp + fn else 0.0
        f1 = 2 * prec * rec / (prec + rec) if prec + rec else 0.0
        return {"train_cases": len(self.train_groups), "test_cases": len(self.test_groups),
                "accuracy": round((tp + tn) / n, 3), "precision": round(prec, 3), "recall": round(rec, 3),
                "f1": round(f1, 3), "top1": round(top1 / len(self.test_groups), 3),
                "confusion": {"tp": tp, "fp": fp, "tn": tn, "fn": fn},
                "weights": {f: round(w, 3) for f, w in zip(RISK_FEATURES, self.w)} | {"bias": round(self.b, 3)}}


@lru_cache(maxsize=1)
def tod_model() -> TimeOfDeathModel:
    return TimeOfDeathModel()


@lru_cache(maxsize=1)
def risk_model() -> SuspectRiskModel:
    return SuspectRiskModel()


if __name__ == "__main__":
    import json
    print(json.dumps({"time_of_death": tod_model().metrics, "suspect_risk": risk_model().metrics}, indent=2))
