"""
Subsystem B - Constraint Satisfaction (Lab 11).

Generic CSP solver: backtracking search with optional
  * forward checking (prune neighbours' domains after each assignment)
  * MRV heuristic (pick the variable with the fewest legal values)
  * AC-3 arc consistency, used two ways:
      - as preprocessing before the search starts, and
      - as MAC ("maintaining arc consistency") after every assignment,
    which propagates a choice through whole chains of binary constraints
    instead of only to direct neighbours (forward checking).
Constraints are checked as soon as all their variables are assigned;
forward checking also uses them when exactly ONE variable is still free.
The solver counts nodes / backtracks / prunes so the report can compare
plain backtracking against forward checking.
"""
import random
from dataclasses import dataclass
from typing import Callable


@dataclass
class Constraint:
    scope: tuple
    check: Callable[[dict], bool]
    name: str = ""


class CSP:
    def __init__(self, domains: dict, constraints: list[Constraint]):
        self.domains = {v: list(d) for v, d in domains.items()}
        self.constraints = constraints
        self.by_var = {v: [] for v in domains}
        for c in constraints:
            for v in c.scope:
                self.by_var[v].append(c)
        self.stats = {"nodes": 0, "backtracks": 0, "prunes": 0, "revisions": 0}
        # binary constraints give the arcs AC-3 works on (both directions)
        self.arcs_of = {v: [] for v in domains}
        for c in constraints:
            if len(c.scope) == 2:
                a, b = c.scope
                self.arcs_of[b].append((a, b, c))   # revise a against b
                self.arcs_of[a].append((b, a, c))   # revise b against a

    # ---------- public ----------
    def solve(self, forward_checking=True, mrv=True, rng=None, ac3=False, mac=False):
        """ac3=True runs AC-3 once before searching; mac=True re-runs it after
        every assignment (and implies forward checking for n-ary constraints)."""
        rng = rng or random.Random()
        self.stats = {"nodes": 0, "backtracks": 0, "prunes": 0, "revisions": 0}
        domains = {v: list(d) for v, d in self.domains.items()}
        if ac3 or mac:
            if not self.ac3(domains):
                return None
        self._mac = mac
        return self._backtrack({}, domains, forward_checking or mac, mrv, rng)

    def ac3(self, domains: dict, queue: list | None = None) -> bool:
        """AC-3 (Mackworth 1977). Make every arc (Xi -> Xj) consistent: each value
        of Xi must have a supporting value in Xj. Returns False on a wipe-out."""
        if queue is None:
            queue = [arc for v in self.domains for arc in self.arcs_of[v]]
        queue = list(queue)
        while queue:
            xi, xj, c = queue.pop(0)
            if self._revise(xi, xj, c, domains):
                if not domains[xi]:
                    return False
                for (xk, xl, c2) in self.arcs_of[xi]:   # neighbours of xi, against xi
                    if xk != xj:
                        queue.append((xk, xl, c2))
        return True

    def _revise(self, xi, xj, c, domains) -> bool:
        self.stats["revisions"] += 1
        keep = []
        for vi in domains[xi]:
            if any(c.check({xi: vi, xj: vj}) for vj in domains[xj]):
                keep.append(vi)
        removed = len(domains[xi]) - len(keep)
        if removed:
            self.stats["prunes"] += removed
            domains[xi] = keep
        return removed > 0

    # ---------- internals ----------
    @staticmethod
    def _satisfied(c: Constraint, assign: dict) -> bool:
        if all(v in assign for v in c.scope):
            return c.check(assign)
        return True  # not decidable yet

    def _forward_check(self, var, assign, domains) -> bool:
        for c in self.by_var[var]:
            free = [v for v in c.scope if v not in assign]
            if len(free) == 1:
                u = free[0]
                keep = []
                for val in domains[u]:
                    assign[u] = val
                    if c.check(assign):
                        keep.append(val)
                    del assign[u]
                self.stats["prunes"] += len(domains[u]) - len(keep)
                domains[u] = keep
                if not keep:
                    return False          # domain wipe-out -> dead end
        return True

    def _backtrack(self, assign, domains, fc, mrv, rng):
        if len(assign) == len(self.domains):
            return dict(assign)
        free = [v for v in self.domains if v not in assign]
        var = min(free, key=lambda v: len(domains[v])) if mrv else free[0]
        values = list(domains[var])
        rng.shuffle(values)               # random order -> varied cases
        for val in values:
            self.stats["nodes"] += 1
            assign[var] = val
            if all(self._satisfied(c, assign) for c in self.by_var[var]):
                nd = domains
                ok = True
                if fc:
                    nd = {v: list(d) for v, d in domains.items()}
                    nd[var] = [val]
                    ok = self._forward_check(var, assign, nd)
                    if ok and getattr(self, "_mac", False):
                        # MAC: propagate through every binary arc pointing at var
                        for u in assign:
                            nd[u] = [assign[u]]
                        ok = self.ac3(nd, list(self.arcs_of[var]))
                if ok:
                    result = self._backtrack(assign, nd, fc, mrv, rng)
                    if result is not None:
                        return result
            del assign[var]
            self.stats["backtracks"] += 1
        return None