"""Compare plain backtracking vs backtracking + forward checking + MRV."""
import random
from engine.case_generator import _build, validate

print(f"{'seed':>5} | {'plain nodes':>11} {'plain bt':>9} | {'FC nodes':>9} {'FC bt':>7} {'prunes':>7}")
tot = {"plain": 0, "fc": 0}
for seed in range(1, 6):
    row = {}
    for mode, fc in (("plain", False), ("fc", True)):
        case = None
        k = 0
        while case is None or not validate(case):
            k += 1
            case = _build(random.Random(f"{seed}-{k}"), 5, fc)
        row[mode] = case.csp_stats
        tot[mode] += case.csp_stats["nodes"]
    p, f = row["plain"], row["fc"]
    print(f"{seed:>5} | {p['nodes']:>11} {p['backtracks']:>9} | {f['nodes']:>9} {f['backtracks']:>7} {f['prunes']:>7}")
print("total nodes  plain:", tot["plain"], " forward-checking:", tot["fc"])