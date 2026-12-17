"""
Subsystem C - Escape route: graph + pathfinding (Labs 4, 5, 6).

generate_network() builds the grounds/back corridors around the crime scene
(nodes with x/y positions, weighted paths, some nodes already blocked). search() traces the
cheapest intrusion route from the hacker's entry point to the target with
  * "ucs"    - Uniform Cost Search   (blind, optimal)          Lab 4
  * "greedy" - Greedy Best-First      (heuristic only)          Lab 5
  * "astar"  - A*  f(n) = g(n) + h(n) (heuristic, optimal)      Lab 6
  * "bfs"    - Breadth-First Search (fewest hops, ignores cost) Lab 3
  * "dfs"    - Depth-First Search   (first route found)         Lab 3
Heuristic h(n) = straight-line distance to the target. It is admissible AND
consistent because every link costs at least the straight-line distance
(cost = distance * congestion, congestion >= 1).
"""
import heapq
import itertools
import math
import random
from dataclasses import dataclass, field

TYPES = ["router", "server", "workstation", "router", "server"]


@dataclass
class Network:
    seed: int
    pos: dict                      # node id -> (x, y)
    kind: dict                     # node id -> type string
    adj: dict                      # node id -> list of (neighbour, cost)
    entry: str
    target: str
    blocked: set = field(default_factory=set)

    def dist(self, a: str, b: str) -> float:
        (x1, y1), (x2, y2) = self.pos[a], self.pos[b]
        return math.hypot(x1 - x2, y1 - y2)

    def edges(self):
        seen, out = set(), []
        for a, nbrs in self.adj.items():
            for b, c in nbrs:
                if (b, a) not in seen:
                    seen.add((a, b))
                    out.append((a, b, c))
        return out


def _path_cost(net: Network, path: list) -> float:
    w = {(a, b): c for a, nbrs in net.adj.items() for b, c in nbrs}
    return sum(w[(a, b)] for a, b in zip(path, path[1:]))


def uninformed(net: Network, algo="bfs", start=None, goal=None, blocked=None) -> dict:
    """Lab 3: BFS (FIFO frontier) and DFS (LIFO frontier) on the same graph.
    Both ignore edge cost: BFS returns the route with the FEWEST HOPS,
    DFS returns the first route it stumbles on. Neighbours are visited in
    a fixed (sorted) order so results are reproducible."""
    from collections import deque
    start = start or net.entry
    goal = goal or net.target
    blocked = set(net.blocked) if blocked is None else set(blocked)
    frontier = deque([start])
    parent = {start: None}
    expanded = []
    while frontier:
        u = frontier.popleft() if algo == "bfs" else frontier.pop()
        if u in expanded:
            continue
        expanded.append(u)
        if u == goal:
            path = []
            while u is not None:
                path.append(u)
                u = parent[u]
            path.reverse()
            return {"algo": algo, "found": True, "path": path, "cost": _path_cost(net, path),
                    "expanded": expanded, "n_expanded": len(expanded), "hops": len(path) - 1}
        nbrs = sorted(v for v, _ in net.adj[u] if v not in blocked)
        if algo == "dfs":
            nbrs.reverse()                       # pop() then visits them in sorted order
        for v in nbrs:
            if algo == "bfs" and v not in parent:          # BFS: first discovery wins
                parent[v] = u
                frontier.append(v)
            elif algo == "dfs" and v not in expanded:      # DFS: latest push wins
                parent[v] = u
                frontier.append(v)
    return {"algo": algo, "found": False, "path": [], "cost": math.inf,
            "expanded": expanded, "n_expanded": len(expanded), "hops": 0}


def search(net: Network, algo="astar", start=None, goal=None, blocked=None) -> dict:
    if algo in ("bfs", "dfs"):
        return uninformed(net, algo, start, goal, blocked)
    start = start or net.entry
    goal = goal or net.target
    blocked = set(net.blocked) if blocked is None else set(blocked)

    def h(n):
        return 0.0 if algo == "ucs" else net.dist(n, goal)

    def priority(n, g):
        if algo == "greedy":
            return h(n)
        return g + h(n)                      # ucs: h=0 -> g ; astar: g + h

    tie = itertools.count()
    g = {start: 0.0}
    parent = {start: None}
    closed, expanded = set(), []
    pq = [(priority(start, 0.0), next(tie), start)]
    while pq:
        _, _, u = heapq.heappop(pq)
        if u in closed:
            continue
        closed.add(u)
        expanded.append(u)
        if u == goal:
            path = []
            while u is not None:
                path.append(u)
                u = parent[u]
            path.reverse()
            return {"algo": algo, "found": True, "path": path, "cost": g[goal],
                    "expanded": expanded, "n_expanded": len(expanded)}
        for v, w in net.adj[u]:
            if v in blocked:
                continue
            ng = g[u] + w
            if v not in g or ng < g[v]:
                g[v] = ng
                parent[v] = u
                heapq.heappush(pq, (priority(v, ng), next(tie), v))
    return {"algo": algo, "found": False, "path": [], "cost": math.inf,
            "expanded": expanded, "n_expanded": len(expanded)}


def generate_network(seed: int, n: int = 24, k: int = 3) -> Network:
    for attempt in range(200):
        rng = random.Random(f"net-{seed}-{attempt}")
        ids = [f"n{i}" for i in range(n)]
        entry, target = ids[0], ids[-1]
        pos = {entry: (5.0, rng.uniform(25, 75)), target: (95.0, rng.uniform(25, 75))}
        for i in ids[1:-1]:
            pos[i] = (rng.uniform(10, 90), rng.uniform(5, 95))
        kind = {i: rng.choice(TYPES) for i in ids}
        kind[entry], kind[target] = "gateway", "vault"

        net = Network(seed, pos, kind, {i: [] for i in ids}, entry, target)
        linked = set()
        for a in ids:                                  # connect k nearest neighbours
            near = sorted((b for b in ids if b != a), key=lambda b: net.dist(a, b))[:k]
            for b in near:
                if (a, b) not in linked and (b, a) not in linked:
                    linked.add((a, b))
                    cost = net.dist(a, b) * (1 + rng.uniform(0, 0.8))
                    net.adj[a].append((b, cost))
                    net.adj[b].append((a, cost))

        free = search(net, "astar", blocked=set())
        if not free["found"] or len(free["path"]) < 4:
            continue
        interior = free["path"][1:-1]                  # firewall on the natural route...
        others = [i for i in ids[1:-1] if i not in interior]
        net.blocked = {rng.choice(interior)} | set(rng.sample(others, 2))  # ...plus 2 random
        if search(net, "astar")["found"]:
            return net
    raise RuntimeError("could not generate a network")