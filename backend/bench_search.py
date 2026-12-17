"""Compare UCS, Greedy Best-First and A* on generated networks."""
from engine.network import generate_network, search

print(f"{'seed':>4} | {'UCS exp':>7} {'cost':>7} | {'Greedy exp':>10} {'cost':>7} | {'A* exp':>6} {'cost':>7}")
tot = {"ucs": 0, "greedy": 0, "astar": 0}
for seed in range(1, 6):
    net = generate_network(seed)
    r = {a: search(net, a) for a in ("ucs", "greedy", "astar")}
    for a in r:
        tot[a] += r[a]["n_expanded"]
    print(f"{seed:>4} | {r['ucs']['n_expanded']:>7} {r['ucs']['cost']:>7.1f} | "
          f"{r['greedy']['n_expanded']:>10} {r['greedy']['cost']:>7.1f} | "
          f"{r['astar']['n_expanded']:>6} {r['astar']['cost']:>7.1f}")
print("total nodes expanded:", tot)