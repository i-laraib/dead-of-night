"""Rule base for the murder investigation."""
from .rules import Rule

RULES = [
    # ---- stratum 0: normalise evidence and find contradictions ----
    Rule("trace_is_sighting", [("trace", "?p", "?r", "?s")],
         ("seen_at", "?p", "?r", "?s"),
         description="A physical trace (prints, mud, a dropped item) places a person in a room at a time."),
    Rule("witness_is_sighting", [("witness", "?p", "?r", "?s")],
         ("seen_at", "?p", "?r", "?s"),
         description="A witness statement places a person in a room at a time."),
    Rule("alibi_verified",
         [("claims_at", "?p", "?r", "?s"), ("seen_at", "?p", "?r", "?s")],
         ("verified_alibi", "?p", "?r", "?s"),
         description="Claim matches independent evidence."),
    Rule("alibi_contradicted",
         [("claims_at", "?p", "?r1", "?s"), ("seen_at", "?p", "?r2", "?s")],
         ("lied_about", "?p", "?s"),
         guards=[lambda b: b["?r1"] != b["?r2"]],
         description="Claim contradicts evidence for the same slot."),
    Rule("present_at_scene",
         [("crime", "?room", "?slot"), ("seen_at", "?p", "?room", "?slot")],
         ("present_at_scene", "?p"),
         description="Person was placed in the room of the murder at the time of the murder."),

    # ---- stratum 1: rules that use negation on stratum-0 facts ----
    Rule("unauthorized_entry",
         [("present_at_scene", "?p"), ("crime", "?room", "?slot")],
         ("unauthorized_entry", "?p"),
         if_not=[("has_access", "?p", "?room")], stratum=1,
         description="At the scene without a key to the room."),
    Rule("cleared_by_alibi",
         [("crime", "?room", "?slot"), ("verified_alibi", "?p", "?r", "?slot")],
         ("cleared", "?p"),
         guards=[lambda b: b["?r"] != b["?room"]], stratum=1,
         description="Verified to be elsewhere during the crime."),

    # ---- stratum 2: final accusations ----
    Rule("prime_suspect",
         [("present_at_scene", "?p"), ("lied_about", "?p", "?s")],
         ("prime_suspect", "?p"),
         if_not=[("cleared", "?p")], stratum=2,
         description="At the scene AND caught lying."),
    Rule("strong_suspect",
         [("prime_suspect", "?p"), ("has_motive", "?p")],
         ("strong_suspect", "?p"), stratum=2,
         description="Prime suspect with a motive."),
]