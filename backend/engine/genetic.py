"""
Genetic algorithm (Lab 9): tune how much evidence a case leaves behind.

After the CSP has fixed where everybody really was, every (suspect, time slot)
pair COULD leave a trace or a witness sighting. Which ones actually do decides
how hard the case is: too many and it is trivial, too few and it cannot be
solved. A chromosome is a bit string over those candidate records
(1 = the record exists in this case). The GA evolves it toward a target.

Fitness (higher is better):
  * solvable        - the rule engine must single out exactly the culprit
                      (otherwise a large penalty, so such cases die out)
  * size            - number of records close to the difficulty's target
  * coverage        - every time slot keeps at least one record
  * misdirection    - innocents placed near the scene (the passage) around the
                      crime make the player work for the answer
Operators: tournament selection (k=3), uniform crossover, bit-flip mutation,
elitism (best 2 survive unchanged). The culprit-at-the-scene record is
locked on in every chromosome.
"""
import random
from dataclasses import dataclass

DIFFICULTY_TARGET = {"standard": 13, "hard": 9}


@dataclass
class GAResult:
    mask: list
    fitness: float
    generations: int
    evaluations: int
    history: list          # best fitness per generation


def evolve(candidates: list, locked: int, valid, target: int, crime_slot: int,
           rng: random.Random, pop_size=24, generations=30, p_mut=None) -> GAResult:
    """candidates: list of (kind, person, room, slot); locked: index always on;
    valid(mask) -> bool asks the rule engine whether the case is solvable."""
    n = len(candidates)
    p_mut = p_mut if p_mut is not None else 1.0 / n
    cache: dict = {}
    evals = 0

    def fitness(mask: tuple) -> float:
        nonlocal evals
        if mask in cache:
            return cache[mask]
        evals += 1
        on = [candidates[i] for i in range(n) if mask[i]]
        f = 0.0 if valid(mask) else -100.0
        f -= 2.0 * abs(len(on) - target)
        slots = {s for (_, _, _, s) in on}
        f -= 3.0 * len({1, 2, 3, 4} - slots)
        f += 1.0 * sum(1 for (_, p, r, s) in on if r == "passage" and abs(s - crime_slot) <= 1)
        cache[mask] = f
        return f

    def fix(bits: list) -> tuple:
        bits[locked] = 1
        return tuple(bits)

    pop = [fix([1 if rng.random() < target / n else 0 for _ in range(n)]) for _ in range(pop_size)]
    history = []
    for gen in range(generations):
        scored = sorted(pop, key=fitness, reverse=True)
        history.append(fitness(scored[0]))
        nxt = scored[:2]                                    # elitism
        while len(nxt) < pop_size:
            a = max(rng.sample(scored, 3), key=fitness)     # tournament
            b = max(rng.sample(scored, 3), key=fitness)
            child = [a[i] if rng.random() < 0.5 else b[i] for i in range(n)]   # uniform crossover
            child = [1 - x if rng.random() < p_mut else x for x in child]      # mutation
            nxt.append(fix(child))
        pop = nxt
    best = max(pop, key=fitness)
    return GAResult(list(best), fitness(best), generations, evals, history)
