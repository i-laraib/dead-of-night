"""
Subsystem D - The Chase: adversarial search (Lab 10).

The fleeing KILLER (MAX, called "hacker" in the code) runs for the exit
("vault") across the grounds; the PLAYER (MIN, the detective) races the
police-cordon clock by posting officers ("firewalls") on the route.

  * Players alternate: defender (raise a firewall or pass), then hacker (move).
  * The hacker wins by reaching the vault before the trace clock expires
    (total link cost spent <= time_limit). The defender wins if the clock
    runs out or the hacker is trapped with no legal move.
  * The hacker picks its move with minimax + alpha-beta pruning.
  * Depth-limited leaves are scored with an A* call (Subsystem C):
        eval = time_limit - (spent + A*_remaining_cost) - W * firewalls_left
    i.e. "how much slack does the hacker still have, assuming no more
    firewalls, minus a penalty for the firewalls the defender can still play".
  * Assumption (action pruning): a smart defender only raises firewalls on
    the hacker's CURRENT cheapest route. Moves are ordered best-first so
    alpha-beta cuts more.
"""
import math
from dataclasses import dataclass

from .network import Network, search

WIN = 1000.0
FIREWALL_WEIGHT = 8.0
OPTIMISM = 2.0


@dataclass(frozen=True)
class State:
    pos: str
    visited: frozenset
    blocked: frozenset
    firewalls_left: int
    spent: float
    turn: str                    # "D" defender to move, "H" hacker to move
    prev: str = ""               # node the hacker just left (no U-turns)


class Battle:
    def __init__(self, net: Network, slack: float = 1.15, firewalls: int = 3):
        self.net = net
        self.cost = {(a, b): c for a, nbrs in net.adj.items() for b, c in nbrs}
        base = search(net, "astar")["cost"]
        self.time_limit = base * slack
        self.start = State(net.entry, frozenset([net.entry]), frozenset(net.blocked),
                           firewalls, 0.0, "D")
        self.nodes = 0
        self.cutoffs = 0

    # ---------- rules ----------
    def _barred(self, s: State) -> set:
        return set(s.blocked)

    def hacker_moves(self, s: State) -> list:
        """Legal hacker moves. Stealth rule: prefer nodes not yet visited; the
        hacker only retraces its steps when cornered (and then never U-turns
        if it has another choice). This stops minimax 'horizon stalling'."""
        open_nodes = [v for v, _ in self.net.adj[s.pos] if v not in s.blocked]
        fresh = [v for v in open_nodes if v not in s.visited]
        moves = fresh if fresh else open_nodes
        if not fresh and len(moves) > 1 and s.prev in moves:
            moves = [v for v in moves if v != s.prev]
        moves = list(moves)
        moves.sort(key=lambda v: self.cost[(s.pos, v)] + self.net.dist(v, self.net.target))
        return moves

    def defender_actions(self, s: State) -> list:
        acts = [("pass", None)]
        if s.firewalls_left > 0:
            r = search(self.net, "astar", start=s.pos, blocked=self._barred(s))
            if r["found"]:
                for n in r["path"][1:-1]:              # cheapest route, best-first
                    if self.legal_block(s, n):
                        acts.append(("block", n))
        return acts

    def legal_block(self, s: State, node: str) -> bool:
        """Rule: a firewall may not sever the vault completely (the company
        cannot shut itself down) - it must leave the hacker SOME route."""
        if node in (self.net.target, s.pos) or node in s.blocked:
            return False
        r = search(self.net, "astar", start=s.pos, blocked=set(s.blocked) | {node})
        return r["found"]

    def apply_defender(self, s: State, act) -> State:
        kind, node = act
        if kind == "block":
            return State(s.pos, s.visited, s.blocked | {node}, s.firewalls_left - 1,
                         s.spent, "H", s.prev)
        return State(s.pos, s.visited, s.blocked, s.firewalls_left, s.spent, "H", s.prev)

    def apply_hacker(self, s: State, v: str) -> State:
        return State(v, s.visited | {v}, s.blocked, s.firewalls_left,
                     s.spent + self.cost[(s.pos, v)], "D", s.pos)

    def outcome(self, s: State):
        """None while the game is on; else 'hacker' or 'player'."""
        if s.spent > self.time_limit + 1e-9:
            return "player"                            # trace completed
        if s.pos == self.net.target:
            return "hacker"
        if s.turn == "H" and not self.hacker_moves(s):
            return "player"                            # hacker trapped
        return None

    # ---------- evaluation ----------
    def evaluate(self, s: State) -> float:
        r = search(self.net, "astar", start=s.pos, blocked=self._barred(s))
        if not r["found"]:
            return -WIN                                # permanently cut off
        slack = self.time_limit - (s.spent + r["cost"])
        return slack - FIREWALL_WEIGHT * s.firewalls_left

    # ---------- minimax / alpha-beta ----------
    def _value(self, s, depth, alpha, beta, prune):
        self.nodes += 1
        out = self.outcome(s)
        if out == "hacker":
            return WIN - s.spent, None
        if out == "player":
            return -WIN, None
        if depth == 0:
            return self.evaluate(s), None

        if s.turn == "H":                              # MAX
            best, best_move = -math.inf, None
            for v in self.hacker_moves(s):
                val, _ = self._value(self.apply_hacker(s, v), depth - 1, alpha, beta, prune)
                if val > best:
                    best, best_move = val, v
                if prune:
                    alpha = max(alpha, best)
                    if beta <= alpha:
                        self.cutoffs += 1
                        break
            return best, best_move

        best, best_move = math.inf, None               # MIN (defender)
        for act in self.defender_actions(s):
            val, _ = self._value(self.apply_defender(s, act), depth - 1, alpha, beta, prune)
            if val < best:
                best, best_move = val, act
            if prune:
                beta = min(beta, best)
                if beta <= alpha:
                    self.cutoffs += 1
                    break
        return best, best_move

    def choose_hacker_move(self, s: State, depth: int = 4, prune: bool = True) -> dict:
        """Minimax / alpha-beta over every root move (exact values), then a
        hedge: score = minimax value + OPTIMISM * (slack if the defender does
        nothing more). Against a perfect defender it plays the best minimax
        line; when lines are close or all 'lost' it keeps running the
        cheapest route, so it never wastes the clock."""
        self.nodes = self.cutoffs = 0
        scored = []
        for v in self.hacker_moves(s):
            ns = self.apply_hacker(s, v)
            val, _ = self._value(ns, depth - 1, -math.inf, math.inf, prune)
            r = search(self.net, "astar", start=ns.pos, blocked=self._barred(ns))
            opt = (self.time_limit - (ns.spent + r["cost"])) if r["found"] else -WIN
            scored.append((val + OPTIMISM * opt, val, v))
        if not scored:
            return {"move": None, "value": -WIN, "nodes": self.nodes,
                    "cutoffs": self.cutoffs, "depth": depth, "pruning": prune}
        score, val, move = max(scored, key=lambda t: t[0])
        return {"move": move, "value": max(t[1] for t in scored), "nodes": self.nodes,
                "cutoffs": self.cutoffs, "depth": depth, "pruning": prune}

    def choose_defender_action(self, s: State, depth: int = 4) -> dict:
        """The best defender action (used for hints and self-play testing)."""
        self.nodes = self.cutoffs = 0
        val, act = self._value(s, depth, -math.inf, math.inf, True)
        return {"action": act, "value": val, "nodes": self.nodes}