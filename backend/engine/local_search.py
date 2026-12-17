"""
Local search (Lab 7): reconstruct the night from the player's evidence.

A STATE is a complete theory: who the killer is, and where every suspect was
at each of the four time slots. Its COST counts what the theory gets wrong
against the facts the player has actually gathered (lower is better):

  evidence  3  a trace or sighting puts p in room r at slot s, theory disagrees
  claim     1  p said they were in r at s, theory disagrees (free for the killer
               at the crime slot: the killer is expected to lie about that)
  movement  2  someone jumps between two rooms that are not connected
  scene     5  the killer is not in the crime room at the crime time
  access    5  an innocent without access is inside the crime room at the crime time
  capacity  2  more than two people in the crime room at the crime time
  motive    1  the killer has no known motive

The NEIGHBOURS of a state change one suspect's room at one slot, or change
the killer. Two algorithms search this space:

  * hill_climb       - steepest descent: move to the best neighbour while it
                       improves; random restarts escape local minima
  * simulated_anneal - pick a random neighbour, always accept improvements and
                       accept a worse one with probability exp(-delta / T);
                       the temperature T cools geometrically
"""
import math
import random


class Theory:
    def __init__(self, names, rooms, adj, slots, crime_room, crime_slot, facts):
        self.names, self.rooms, self.adj, self.slots = names, rooms, adj, slots
        self.crime_room, self.crime_slot = crime_room, crime_slot
        self.evidence = [(p, r, s) for (k, p, r, s) in (f for f in facts if f[0] in ("trace", "witness"))]
        self.claims = [(p, r, s) for (_, p, r, s) in (f for f in facts if f[0] == "claims_at")]
        self.access = {f[1] for f in facts if f[0] == "has_access"}
        self.motive = {f[1] for f in facts if f[0] == "has_motive"}

    # ----- state helpers -----
    def random_state(self, rng):
        return (rng.choice(self.names), {(p, s): rng.choice(self.rooms) for p in self.names for s in self.slots})

    def violations(self, state) -> list:
        k, loc = state
        out = []
        for (p, r, s) in self.evidence:
            if loc[(p, s)] != r:
                out.append((3, "evidence", p, s))
        for (p, r, s) in self.claims:
            if loc[(p, s)] != r and not (p == k and s == self.crime_slot):
                out.append((1, "claim", p, s))
        for p in self.names:
            for s in self.slots[:-1]:
                if loc[(p, s + 1)] not in self.adj[loc[(p, s)]]:
                    out.append((2, "movement", p, s))
        if loc[(k, self.crime_slot)] != self.crime_room:
            out.append((5, "scene", k, self.crime_slot))
        inside = [p for p in self.names if loc[(p, self.crime_slot)] == self.crime_room]
        for p in inside:
            if p != k and p not in self.access:
                out.append((5, "access", p, self.crime_slot))
        if len(inside) > 2:
            out.append((2, "capacity", None, self.crime_slot))
        if self.motive and k not in self.motive:
            out.append((1, "motive", k, None))
        return out

    def cost(self, state) -> int:
        return sum(w for (w, *_) in self.violations(state))

    def neighbours(self, state):
        k, loc = state
        for p in self.names:
            if p != k:
                yield (p, loc)
        for key in loc:
            for r in self.rooms:
                if r != loc[key]:
                    nl = dict(loc)
                    nl[key] = r
                    yield (k, nl)

    def random_neighbour(self, state, rng):
        k, loc = state
        if rng.random() < 0.1:
            return (rng.choice([p for p in self.names if p != k] or [k]), loc)
        key = rng.choice(list(loc))
        nl = dict(loc)
        nl[key] = rng.choice([r for r in self.rooms if r != loc[key]])
        return (k, nl)


def hill_climb(th: Theory, rng: random.Random, restarts=8, max_steps=200) -> dict:
    best, best_c, steps, history = None, math.inf, 0, []
    for _ in range(restarts):
        cur = th.random_state(rng)
        cur_c = th.cost(cur)
        for _ in range(max_steps):
            nb = min(th.neighbours(cur), key=th.cost)
            nb_c = th.cost(nb)
            steps += 1
            if nb_c >= cur_c:
                break                       # local minimum (or plateau)
            cur, cur_c = nb, nb_c
            history.append(min(cur_c, best_c))
        if cur_c < best_c:
            best, best_c = cur, cur_c
        if best_c == 0:
            break
    return _report(th, "hill", best, steps, history)


def simulated_anneal(th: Theory, rng: random.Random, t0=4.0, alpha=0.999, steps=10000) -> dict:
    cur = th.random_state(rng)
    cur_c = th.cost(cur)
    best, best_c, history, t = cur, cur_c, [], t0
    for i in range(steps):
        nb = th.random_neighbour(cur, rng)
        nb_c = th.cost(nb)
        d = nb_c - cur_c
        if d <= 0 or rng.random() < math.exp(-d / t):
            cur, cur_c = nb, nb_c
            if cur_c < best_c:
                best, best_c = cur, cur_c
        t = max(0.05, t * alpha)
        if i % 50 == 0:
            history.append(best_c)
        if best_c == 0:
            break
    return _report(th, "anneal", best, i + 1, history)


def _report(th: Theory, algo, state, steps, history) -> dict:
    k, loc = state
    return {
        "algo": algo,
        "culprit": k,
        "cost": th.cost(state),
        "steps": steps,
        "history": history[-60:],
        "violations": [{"weight": w, "kind": kind, "who": p, "slot": s} for (w, kind, p, s) in th.violations(state)],
        "timeline": {p: {str(s): loc[(p, s)] for s in th.slots} for p in th.names},
    }
