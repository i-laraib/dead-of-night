"""
Subsystem A - Knowledge-Based Deduction (forward-chaining rule engine).

Facts are tuples, e.g. ("claims_at", "Hamza", "lobby", 3).
Rules use ?variables, optional negated patterns (negation as failure),
and guard functions. Rules run in strata so negation is safe:
all stratum-0 rules reach a fixpoint before stratum-1 rules run, etc.
Every derived fact remembers WHICH rule and WHICH facts produced it,
so the game can explain its reasoning (stored fact vs derived fact).
"""
from dataclasses import dataclass, field
from typing import Callable

Fact = tuple


def is_var(x) -> bool:
    return isinstance(x, str) and x.startswith("?")


def match(pattern: tuple, fact: Fact, binding: dict):
    """Try to unify one pattern with one fact. Return new binding or None."""
    if len(pattern) != len(fact):
        return None
    b = dict(binding)
    for p, f in zip(pattern, fact):
        if is_var(p):
            if p in b:
                if b[p] != f:
                    return None
            else:
                b[p] = f
        elif p != f:
            return None
    return b


def substitute(pattern: tuple, b: dict) -> Fact:
    return tuple(b[x] if is_var(x) else x for x in pattern)


@dataclass
class Rule:
    name: str
    if_all: list                                   # positive patterns
    then: tuple                                    # conclusion pattern
    if_not: list = field(default_factory=list)     # negated patterns
    guards: list[Callable[[dict], bool]] = field(default_factory=list)
    stratum: int = 0
    description: str = ""


class InferenceEngine:
    def __init__(self, rules: list[Rule]):
        self.rules = rules
        self.facts: set[Fact] = set()
        # fact -> (rule name, supporting facts); given facts -> ("given", ())
        self.why: dict[Fact, tuple[str, tuple]] = {}

    def tell(self, fact: Fact) -> None:
        self.facts.add(fact)
        self.why.setdefault(fact, ("given", ()))

    def _bindings(self, patterns, binding, used):
        if not patterns:
            yield binding, used
            return
        first, rest = patterns[0], patterns[1:]
        for f in list(self.facts):
            b = match(first, f, binding)
            if b is not None:
                yield from self._bindings(rest, b, used + [f])

    def _exists(self, pattern: Fact) -> bool:
        return any(match(pattern, f, {}) is not None for f in self.facts)

    def run(self) -> int:
        """Forward chain to a fixpoint, stratum by stratum. Returns #facts derived."""
        derived = 0
        for stratum in sorted({r.stratum for r in self.rules}):
            layer = [r for r in self.rules if r.stratum == stratum]
            changed = True
            while changed:
                changed = False
                for r in layer:
                    for b, used in list(self._bindings(r.if_all, {}, [])):
                        if not all(g(b) for g in r.guards):
                            continue
                        if any(self._exists(substitute(n, b)) for n in r.if_not):
                            continue
                        new = substitute(r.then, b)
                        if new not in self.facts:
                            self.facts.add(new)
                            self.why[new] = (r.name, tuple(used))
                            derived += 1
                            changed = True
        return derived

    def query(self, pattern: tuple) -> list[dict]:
        out = []
        for f in self.facts:
            b = match(pattern, f, {})
            if b is not None:
                out.append(b)
        return out

    def explain(self, fact: Fact, depth: int = 0) -> list[str]:
        rule, support = self.why.get(fact, ("unknown", ()))
        pad = "  " * depth
        if rule == "given":
            return [f"{pad}{fact}  [given]"]
        lines = [f"{pad}{fact}  [derived by {rule}]"]
        for s in support:
            lines += self.explain(s, depth + 1)
        return lines

    def explain_tree(self, fact: Fact) -> dict:
        """Same as explain() but as nested dicts, for the game UI."""
        rule, support = self.why.get(fact, ("unknown", ()))
        desc = next((r.description for r in self.rules if r.name == rule), "")
        return {"fact": list(fact), "rule": rule, "description": desc,
                "because": [self.explain_tree(s) for s in support]}
