"""Alpha-beta vs plain minimax, and win rates by defender skill."""
import random
from engine.network import generate_network
from engine.battle import Battle

print(f"{'seed':>4} | {'plain nodes':>11} | {'alpha-beta nodes':>16} {'cutoffs':>8} | same move?")
tp = ta = 0
for seed in range(1, 6):
    b = Battle(generate_network(seed))
    s = b.apply_defender(b.start, ("pass", None))
    a = b.choose_hacker_move(s, 4, True)
    p = b.choose_hacker_move(s, 4, False)
    tp += p["nodes"]; ta += a["nodes"]
    print(f"{seed:>4} | {p['nodes']:>11} | {a['nodes']:>16} {a['cutoffs']:>8} | {a['move'] == p['move']}")
print("total nodes  plain:", tp, " alpha-beta:", ta, f" ({100 * (1 - ta / tp):.0f}% fewer)")


def play(seed, kind, depth=4):
    b = Battle(generate_network(seed))
    s = b.start
    rng = random.Random(seed)
    for _ in range(60):
        if kind == "passive":
            act = ("pass", None)
        elif kind == "smart":
            act = b.choose_defender_action(s, depth)["action"] or ("pass", None)
        else:   # novice: half the time block a random node on the route
            acts = b.defender_actions(s)
            act = rng.choice(acts[1:]) if len(acts) > 1 and rng.random() < 0.5 else ("pass", None)
        s = b.apply_defender(s, act)
        o = b.outcome(s)
        if not o:
            s = b.apply_hacker(s, b.choose_hacker_move(s, depth)["move"])
            o = b.outcome(s)
        if o:
            return o
    return "timeout"


print("\nHacker wins out of 20 games (clock = 1.15 x optimal route, 3 firewalls):")
for kind in ("passive", "novice", "smart"):
    wins = sum(play(sd, kind) == "hacker" for sd in range(1, 21))
    print(f"  vs {kind:8}: {wins}/20")