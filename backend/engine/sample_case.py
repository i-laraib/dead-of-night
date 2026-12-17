"""A hand-written demo case (the CSP generator creates real ones)."""

SAMPLE_FACTS = [
    ("crime", "scene", 3),                  # 02:14 AM = slot 3
    ("has_access", "Bilal", "scene"),       # the butler keeps a key
    ("has_access", "Ayesha", "scene"),
    ("has_motive", "Hamza"),
    # Ayesha: says service wing, a footprint agrees
    ("claims_at", "Ayesha", "service", 3), ("trace", "Ayesha", "service", 3),
    # Bilal: honestly admits he was at the scene (he has a key)
    ("claims_at", "Bilal", "scene", 3), ("trace", "Bilal", "scene", 3),
    # Hamza: says the hall, but a witness saw him at the scene
    ("claims_at", "Hamza", "hub", 3), ("witness", "Hamza", "scene", 3),
    # Sana: says the passage, a trace agrees
    ("claims_at", "Sana", "passage", 3), ("trace", "Sana", "passage", 3),
]
