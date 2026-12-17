"""
Story layer for DEAD OF NIGHT.

Turns the abstract facts of a generated Case (CSP + rule engine) into
player-facing material for a chosen LOCATION: clue cards hidden in rooms,
suspect statements and the culprit's confession. Nothing here decides WHO
did it; that is the CSP's job. This module only dresses the facts in words.

Rooms in the case are abstract roles (hub, service, outside, passage,
scene, private). Each location maps those roles to its own rooms.
To add a new location, add an entry to LOCATIONS (and art in the frontend).
"""
import random

from .case_generator import Case, TIMES, CRIME_ROOM, CRIME_SLOT, SLOTS

# --------------------------------------------------------------------------
# Suspects (shared across locations, with per-location overrides)
# --------------------------------------------------------------------------
PEOPLE = {
    "Ayesha": {"full": "Ayesha Qureshi", "age": 41, "role": "The Wife",
               "bio": "Sir Haroon's second wife. Poised, sharp, and rarely seen without a glass of wine.",
               "motive": "A draft of a new will, dated last week, cuts Ayesha out of the estate entirely.",
               "denial": "Haroon and I had our quarrels. Every marriage does."},
    "Bilal": {"full": "Bilal Ahmed", "age": 58, "role": "The Butler",
              "bio": "Thirty years of service and a key to every door in the house.",
              "motive": "A letter of dismissal, signed by Sir Haroon, ending thirty years of service without a pension.",
              "denial": "I served that man for thirty years. I would never raise a hand to him."},
    "Hamza": {"full": "Hamza Qureshi", "age": 26, "role": "The Nephew",
              "bio": "The heir. Charming, broke, and very interested in his inheritance.",
              "motive": "Final notices from three lenders. Hamza owes more than he could earn in ten years.",
              "denial": "Uncle was the only family I had left. Why would I hurt him?"},
    "Sana": {"full": "Sana Mirza", "age": 45, "role": "The Business Partner",
             "bio": "Here to sign the merger papers in the morning. Never off the phone.",
             "motive": "Unsigned merger papers, and a note in Sir Haroon's hand: 'Pulling out. Tell Sana Monday.'",
             "denial": "The merger made us both rich. A dead partner is bad for business."},
    "Omar": {"full": "Dr. Omar Siddiqui", "age": 52, "role": "The Family Doctor",
             "bio": "An old friend of the family. His hands shake more than a doctor's should.",
             "motive": "A complaint to the medical council, written by Sir Haroon, accusing Dr. Siddiqui of malpractice.",
             "denial": "I am a doctor. I have spent my life keeping people alive."},
    "Zara": {"full": "Zara Khan", "age": 31, "role": "The Private Secretary",
             "bio": "Knows every secret in Sir Haroon's life, and keeps most of them.",
             "motive": "Bank slips showing Zara has been moving small sums out of Sir Haroon's accounts for two years.",
             "denial": "I kept his diary, his letters and his secrets. He trusted me."},
    "Kamran": {"full": "Kamran Baig", "age": 37, "role": "The Groundskeeper",
               "bio": "Quiet, strong, and always somewhere near the garden.",
               "motive": "An eviction notice for the gatehouse where Kamran and his mother have lived for twenty years.",
               "denial": "I tend the roses. I don't know anything about what happens in the big house."},
    "Nadia": {"full": "Nadia Hussain", "age": 39, "role": "The Novelist",
              "bio": "A crime writer invited along for the weekend. She asks a great many questions.",
              "motive": "A letter from Sir Haroon's lawyers: her next book is about his family, and he will sue.",
              "denial": "I write murders. I don't commit them. It would be terribly bad for sales."},
}

HOTEL_PEOPLE = {
    "Bilal": {"role": "The Night Manager",
              "bio": "Runs the Meridian after midnight. Holds a master keycard to every room.",
              "motive": "An email from Sir Haroon to the hotel owners demanding Bilal be fired for 'insolence'.",
              "denial": "Guests complain every night. I don't murder them for it."},
    "Kamran": {"role": "The Bellhop",
               "bio": "Carried Sir Haroon's bags up to the suite. Knows the service stairs better than anyone.",
               "motive": "A police report: Sir Haroon accused Kamran of stealing a watch from the suite this afternoon.",
               "denial": "I never touched his watch. Or him."},
}

# --------------------------------------------------------------------------
# Locations
# --------------------------------------------------------------------------
MANOR = {
    "id": "manor",
    "name": "Ravenmoor Manor",
    "tagline": "A country house. A storm. A locked study.",
    "intro": ("Ravenmoor Manor, on the moors north of the city. Sir Haroon Qureshi has gathered his family "
              "and closest associates for the weekend.\n\nAt 02:14 the storm cut the power. When the lights "
              "came back, Sir Haroon was dead at his desk, a letter opener in his chest.\n\nThe roads are flooded. "
              "Nobody has left. One of the people in this house is a killer."),
    "victim": {"name": "Sir Haroon Qureshi", "title": "Shipping magnate, 64",
               "found": "Found dead at his study desk, a letter opener in his chest."},
    "witnesses": ["Mrs. Dar, the cook", "Gul, the maid", "Rafi, the chauffeur"],
    "keyword": "key",
    "rooms": {
        "hub": {"name": "Grand Hall", "blurb": "Marble floors, a dead chandelier and a staircase that swallows the light."},
        "service": {"name": "Kitchen", "blurb": "Copper pans, a cold stove, and the servants' stair up to the bedrooms."},
        "outside": {"name": "Garden", "blurb": "Rain, mud and a stone fountain. The gravel path leads to the iron gate."},
        "passage": {"name": "Library", "blurb": "Floor-to-ceiling shelves. The only way into the study is through here."},
        "scene": {"name": "Study", "in": "in the study", "blurb": "The scene of the crime. The fire is still dying in the grate."},
        "private": {"name": "Master Bedroom", "blurb": "Sir Haroon's private rooms. Someone has been through the drawers."},
    },
    "access_clue": ("The key register", "passage",
                    "The butler's leather register lists who holds a key to the study: {names}. The study door "
                    "was locked all night. Nobody else could get in without one of those keys."),
    "body": ("The body of Sir Haroon",
             "Sir Haroon is slumped over his desk, a letter opener in his chest. His wristwatch cracked against "
             "the desk as he fell and stopped at {t}, the moment the power died. This is the time of the murder."),
    "trace": {
        "hub": [("Wet footprints on the marble", "Muddy prints cross the hall floor, still drying. The tread matches {who}'s shoes, and the hall clock was striking {t} when the maid last mopped."),
                ("A dropped glove on the stairs", "A leather glove lies on the third step. It belongs to {who}. The butler swears the stairs were clear when he passed at {t}."),
                ("Fingerprints on the telephone", "The hall telephone carries {who}'s prints. The exchange logged a call from this line at {t}.")],
        "passage": [("A half-finished brandy", "A glass with {who}'s prints sits by the reading lamp. The decanter was poured at {t}, per the service book."),
                    ("A book left open", "A book lies open on the armchair with {who}'s reading glasses folded on top. The bookmark is a note dated {t}."),
                    ("Ash on the rug", "Cigarette ash and a crushed stub of {who}'s brand. The ashtrays were emptied at {t}, so it was dropped after.")],
        "scene": [("Prints on the decanter", "Fresh fingerprints on the study decanter belong to {who}. It was refilled at {t}, so the prints are newer than that."),
                  ("A torn cufflink", "A cufflink is wedged in the floorboards by the desk. Engraved with {who}'s initials, it was dropped around {t}."),
                  ("Mud by the hearth", "Clods of garden mud by the fireplace match {who}'s shoes. The fire was banked at {t} and the mud lies on fresh ash.")],
        "service": [("A cup still warm", "A teacup with {who}'s prints sits by the stove. The kettle's whistle was heard at {t}."),
                    ("A sleeve print in flour", "A smudge of flour on the counter edge, with the imprint of {who}'s sleeve. The bread was set to rise at {t}."),
                    ("Wet boots by the door", "A pair of wet boots by the back door belong to {who}. The cook locked up at {t} and they weren't there then.")],
        "outside": [("Footprints in the mud", "Deep prints by the fountain match {who}'s shoes. The rain started at {t}, and these were made in it."),
                    ("A cigarette under the arbour", "A rain-soaked cigarette of {who}'s brand. The gardener swept the arbour at {t}."),
                    ("A snagged thread on the roses", "A thread from {who}'s coat is caught on a thorn by the path. The storm broke at {t}, and it is still dry beneath the leaves.")],
        "private": [("Perfume on the pillow", "The pillows carry {who}'s scent. The maid turned down the bed at {t}."),
                    ("A forced drawer", "A drawer has been forced and {who}'s fingerprints are on the brass pull. The maid saw it closed at {t}."),
                    ("A note on the dresser", "A scribbled note in {who}'s handwriting: 'Meet me. {t}.' The ink is barely dry.")],
    },
    "herrings": {
        "hub": ("A smashed vase", "A vase lies in pieces by the door. The maid admits she knocked it over when the lights went out."),
        "passage": ("A missing book", "A gap on the top shelf. The volume, a history of poisons, turns up on the kitchen windowsill. It was the cook's."),
        "scene": ("The dead telephone", "The study phone line has been cut, but the frayed ends are old. Rats, says the butler. Not tonight's work."),
        "service": ("A missing carving knife", "The block is missing a knife. It is found in the sink, clean. Sir Haroon was not stabbed with a carving knife."),
        "outside": ("A broken window latch", "The conservatory latch is broken, but rust has eaten through it. It has been broken for months."),
        "private": ("A torn photograph", "A photograph of Sir Haroon and an unknown woman, torn in half. It is twenty years old."),
    },
    "statements": {
        "hub": ["I was in the grand hall, waiting for the storm to pass.", "In the hall. I'd come down the stairs for some air."],
        "passage": ["I was in the library with a book. I couldn't sleep.", "In the library. I wanted a drink from the decanter there."],
        "scene": ["I was in the study. Haroon wanted a word.", "I went into the study, briefly. I had business with him."],
        "service": ["I was in the kitchen making tea.", "Down in the kitchen. I was hungry, if you must know."],
        "outside": ["I was out in the garden. I needed a cigarette.", "In the garden, by the fountain. I like the rain."],
        "private": ["I was upstairs in the bedroom wing.", "In the bedroom wing. I'd gone up to fetch something."],
    },
    "escape": {"from": "Study window", "to": "Iron gate", "noun": "gate"},
}

HOTEL = {
    "id": "hotel",
    "name": "The Meridian Hotel",
    "tagline": "Seventh floor. Suite 714. Do not disturb.",
    "intro": ("The Meridian, an old grand hotel on the river. Sir Haroon Qureshi has taken the seventh floor "
              "for the night to sign a merger in the morning.\n\nAt 02:14 the storm knocked out the city grid and "
              "the hotel went dark. The cameras died with it. When the generators kicked in, Sir Haroon was found "
              "dead in Suite 714.\n\nThe night manager sealed the doors. One of the guests is a killer."),
    "victim": {"name": "Sir Haroon Qureshi", "title": "Shipping magnate, 64",
               "found": "Found dead in Suite 714, strangled with his own silk tie."},
    "witnesses": ["Leila, the night receptionist", "Javed, the bartender", "Mona, the housekeeper"],
    "keyword": "keycard",
    "rooms": {
        "hub": {"name": "Lobby", "blurb": "Brass, marble and a revolving door that hasn't turned since midnight."},
        "service": {"name": "Velvet Bar", "blurb": "Low lights, red leather and a private lift to the upper floors."},
        "outside": {"name": "Rooftop Terrace", "blurb": "Rain hammering the pool. The city below is completely dark."},
        "passage": {"name": "Seventh-Floor Corridor", "blurb": "Long, carpeted and silent. Every door to the suites opens off it."},
        "scene": {"name": "Suite 714", "in": "in Suite 714", "blurb": "The scene of the crime. The TV is still hissing static."},
        "private": {"name": "Penthouse", "blurb": "The merger party's rooms for the night. Papers everywhere, and two glasses."},
    },
    "access_clue": ("The keycard log", "hub",
                    "The front-desk system shows who held a working keycard for Suite 714: {names}. The suite locks "
                    "itself. Nobody else could get in without one of those cards."),
    "body": ("The body of Sir Haroon",
             "Sir Haroon lies by the window, his silk tie pulled tight around his neck. His watch smashed when he fell "
             "and stopped at {t}, the moment the hotel went dark. This is the time of the murder."),
    "trace": {
        "hub": [("Wet footprints by the desk", "Rain-soaked prints lead from the revolving door. They match {who}'s shoes, and the night porter mopped at {t}."),
                ("A signed bar tab", "A bar tab signed by {who} sits on the front desk. The receptionist stamped it at {t}."),
                ("Prints on the house phone", "The lobby house phone carries {who}'s prints. The switchboard logged a call from it at {t}.")],
        "passage": [("A room-service tray", "A tray outside 712 holds a glass with {who}'s prints. Room service delivered it at {t}."),
                    ("A dropped keycard sleeve", "A keycard sleeve with {who}'s name lies on the carpet. Housekeeping vacuumed the corridor at {t}."),
                    ("Cologne in the air by the lift", "The lift attendant's log notes {who} stepping out on seven at {t}. The scent still hangs there.")],
        "scene": [("Prints on the minibar", "The minibar door carries {who}'s fingerprints. It was restocked at {t}, so the prints are newer than that."),
                  ("A torn button", "A button from {who}'s jacket is caught in the carpet by the window, pulled loose around {t}."),
                  ("Lipstick on a glass", "A champagne glass by the bed carries {who}'s prints. The bottle was opened at {t}.")],
        "service": [("A half-finished drink", "A tumbler with {who}'s prints sits at the end of the bar. The bartender poured it at {t}."),
                    ("A matchbook", "A Velvet Bar matchbook with {who}'s room number written inside. The bartender handed it over at {t}."),
                    ("Prints on the private lift", "The private lift button carries {who}'s prints. Its log shows a trip at {t}.")],
        "outside": [("Footprints by the pool", "Wet prints around the pool edge match {who}'s shoes. The roof door alarm chirped at {t}."),
                    ("A cigarette by the railing", "A cigarette of {who}'s brand, barely smoked. The terrace was swept at {t}."),
                    ("An umbrella left behind", "A hotel umbrella with {who}'s room tag hangs on the railing. It was signed out at {t}.")],
        "private": [("Perfume on the sofa", "The sofa cushions carry {who}'s scent. Turndown service finished at {t}."),
                    ("Papers in the wrong order", "The merger papers have been shuffled, with {who}'s prints on top. They were stacked neatly at {t}."),
                    ("A note on hotel paper", "A note in {who}'s handwriting: 'Penthouse. {t}. Come alone.'")],
    },
    "herrings": {
        "hub": ("A shattered lamp", "A lamp lies broken by the lifts. A guest stumbled into it in the dark and has already apologised."),
        "passage": ("A Do Not Disturb sign", "Someone has hung a Do Not Disturb sign on 709. The room has been empty all week."),
        "scene": ("The cut TV cable", "The TV cable behind the cabinet is cut, but the ends are dusty and old."),
        "service": ("A spilled bottle", "A bottle of whisky lies smashed behind the bar. The bartender dropped it when the lights died."),
        "outside": ("A broken deck chair", "A deck chair is snapped in half by the pool. The wind did that, not a person."),
        "private": ("Two wine glasses", "Two glasses on the table, one with lipstick. Housekeeping left them after an afternoon meeting."),
    },
    "statements": {
        "hub": ["I was down in the lobby, trying to get a taxi.", "In the lobby. I couldn't sleep, so I went for a walk."],
        "passage": ["I was in the corridor on seven, going back to my room.", "In the corridor. I thought I heard something."],
        "scene": ["I was in Suite 714. Haroon asked to see me.", "I stopped by his suite. Business, nothing more."],
        "service": ["I was at the bar, having a drink.", "At the Velvet Bar. The bartender will tell you."],
        "outside": ["I was up on the rooftop. I needed air.", "On the terrace, watching the storm."],
        "private": ["I was in the penthouse, going over the papers.", "Up in the penthouse. There was a meeting."],
    },
    "escape": {"from": "Suite 714", "to": "Service exit", "noun": "exit"},
    # Explorable staff areas. They hold no case evidence, so the case engine's
    # six-room graph is untouched; they only add places to walk and look.
    "extra_rooms": {
        "security": {"name": "Security Office", "blurb": "A bank of monitors, a night log and a guard who left his post when the power went."},
        "kitchen": {"name": "Service Kitchen", "blurb": "Steel counters, cold stoves and the service door to the alley."},
    },
    "extra_edges": [["hub", "security"], ["service", "kitchen"]],
}

LOCATIONS = {"manor": MANOR, "hotel": HOTEL}

# --------------------------------------------------------------------------
# Traits: clues describe a TRAIT, not a name. The player has to learn each
# suspect's traits (by observing them in interrogation) to know whose it is.
# --------------------------------------------------------------------------
TRAIT_VALUES = {
    "shoe": ["6", "7", "8", "9", "10", "11", "12"],
    "scent": ["sandalwood", "rosewater", "pipe tobacco", "jasmine", "vetiver", "oud", "bergamot", "lavender"],
    "fabric": ["grey tweed", "camel wool", "black silk", "navy serge", "burgundy velvet", "green loden", "white linen", "brown corduroy"],
    "hand": ["slanting hard to the left", "tiny and cramped", "big looping capitals", "all in block capitals", "neat copperplate", "a heavy, angry scrawl", "written in green ink"],
}
TRAIT_LABEL = {"shoe": "shoe size", "scent": "scent", "fabric": "coat", "hand": "handwriting", "initials": "initials"}


def initials(full: str) -> str:
    parts = [w for w in full.replace("Dr. ", "").split() if w[0].isalpha()]
    return ".".join(w[0] for w in parts) + "."


def assign_traits(case, loc_id: str) -> dict:
    rng = random.Random(f"traits-{case.seed}")
    out = {p: {} for p in case.names}
    for cat, vals in TRAIT_VALUES.items():
        picks = rng.sample(vals, len(case.names))
        for p, v in zip(case.names, picks):
            out[p][cat] = v
    for p in case.names:
        out[p]["initials"] = initials(person(loc_id, p)["full"])
    return out


TRACE_TEMPLATES = {
    "manor": {
        "hub": [("shoe", "Wet footprints on the marble", "Muddy prints cross the hall floor, still drying. Size {v} shoes. The hall clock was striking {t} when the maid last mopped."),
                ("scent", "A dropped glove on the stairs", "A leather glove lies on the third step. It smells strongly of {v}. The butler swears the stairs were clear when he passed at {t}."),
                ("fabric", "A thread on the banister", "A thread of {v} is caught on a splinter of the banister. The maid polished it at {t}.")],
        "passage": [("hand", "A note in a book", "A note is tucked into a book on the armchair: 'Tonight. After the others are asleep.' The handwriting is {v}. The page is marked with a ticket stamped {t}."),
                    ("scent", "A half-finished brandy", "A glass by the reading lamp. The rim smells of {v}. The decanter was poured at {t}, per the service book."),
                    ("initials", "A dropped cufflink", "A gold cufflink under the reading chair, engraved {v}. The rug was brushed at {t}, so it fell after that.")],
        "scene": [("shoe", "Mud by the hearth", "Clods of garden mud by the fireplace, with the clear print of a size {v} shoe. The fire was banked at {t} and the mud lies on fresh ash."),
                  ("initials", "A torn cufflink", "A cufflink wedged in the floorboards by the desk, engraved {v}. Dropped around {t}, when the floor was last swept."),
                  ("fabric", "Fibres on the desk corner", "Fibres of {v} snagged on the sharp corner of the desk. The desk was dusted at {t}.")],
        "service": [("scent", "A cup still warm", "A teacup by the stove. The rim smells of {v}. The kettle's whistle was heard at {t}."),
                    ("shoe", "Prints in spilled flour", "Someone stepped in spilled flour by the larder. Size {v} shoes. The bread was set to rise at {t}."),
                    ("fabric", "A thread on the door latch", "A thread of {v} caught on the back-door latch. The cook locked up at {t}.")],
        "outside": [("shoe", "Footprints in the mud", "Deep prints by the fountain. Size {v} shoes. The rain started at {t}, and these were made in it."),
                    ("fabric", "A snagged thread on the roses", "A thread of {v} is caught on a rose thorn by the path, still dry beneath the leaves. The storm broke at {t}."),
                    ("hand", "A soaked note by the arbour", "A rain-soaked note, still legible: 'Garden. Now.' The handwriting is {v}. It was dropped after the gardener swept at {t}.")],
        "private": [("scent", "Perfume on the pillow", "The pillows carry the scent of {v}. The maid turned down the bed at {t}."),
                    ("hand", "A note on the dresser", "A scribbled note: 'Meet me. {t}.' The handwriting is {v}. The ink is barely dry."),
                    ("initials", "A monogrammed handkerchief", "A silk handkerchief embroidered {v}, tucked behind the dresser. The maid saw the room empty at {t}.")],
    },
    "hotel": {
        "hub": [("shoe", "Wet footprints by the desk", "Rain-soaked prints lead from the revolving door. Size {v} shoes. The night porter mopped at {t}."),
                ("hand", "A signature on the bar tab", "A bar tab on the front desk, signed in a hand {v}. The receptionist stamped it at {t}."),
                ("scent", "A scent at the house phone", "The lobby house phone smells of {v}. The switchboard logged a call from it at {t}.")],
        "passage": [("scent", "A room-service tray", "A glass outside 712. The rim smells of {v}. Room service delivered it at {t}."),
                    ("initials", "A dropped keycard sleeve", "A keycard sleeve with the initials {v} lies on the carpet. Housekeeping vacuumed the corridor at {t}."),
                    ("shoe", "Prints on the wet carpet", "Damp prints lead from the lift. Size {v} shoes. The corridor was vacuumed at {t}.")],
        "scene": [("fabric", "Fibres on the minibar", "Fibres of {v} snagged on the minibar hinge. It was restocked at {t}."),
                  ("initials", "A torn button", "A jacket button engraved {v} is caught in the carpet by the window, pulled loose around {t}."),
                  ("scent", "A champagne glass", "A glass by the bed. The rim smells of {v}. The bottle was opened at {t}.")],
        "service": [("scent", "A half-finished drink", "A tumbler at the end of the bar. The rim smells of {v}. The bartender poured it at {t}."),
                    ("hand", "A matchbook note", "A Velvet Bar matchbook with a room number written inside, in a hand {v}. The bartender handed it over at {t}."),
                    ("fabric", "A thread on the lift button", "A thread of {v} caught on the private lift's brass gate. Its log shows a trip at {t}.")],
        "outside": [("shoe", "Footprints by the pool", "Wet prints around the pool edge. Size {v} shoes. The roof door alarm chirped at {t}."),
                    ("scent", "An umbrella left behind", "A hotel umbrella hangs on the railing. The handle smells of {v}. It was signed out at {t}."),
                    ("fabric", "A thread on the railing", "A thread of {v} snagged on the railing. The terrace was swept at {t}.")],
        "private": [("scent", "Perfume on the sofa", "The sofa cushions carry the scent of {v}. Turndown service finished at {t}."),
                    ("initials", "A monogrammed pen", "A fountain pen engraved {v} lies among the merger papers. They were stacked neatly at {t}."),
                    ("hand", "A note on hotel paper", "A note: 'Penthouse. {t}. Come alone.' The handwriting is {v}.")],
    },
}

WITNESS_TEMPLATES = [
    ("fabric", "\"I didn't see a face. Just someone in a {v} coat, in the {room}, at {t}. I'd just checked the time.\""),
    ("scent", "\"I passed the {room} at {t}. Nobody there by then, but the air smelled of {v}. Fresh, like they'd just left.\""),
    ("shoe", "\"Someone was in the {room} at {t}. I only saw their shoes under the door. Size {v}, I'd say. I polish shoes for a living.\""),
]




def person(loc_id: str, name: str) -> dict:
    p = dict(PEOPLE[name])
    if loc_id == "hotel":
        p.update(HOTEL_PEOPLE.get(name, {}))
    return p


def location_summary(loc: dict) -> dict:
    return {"id": loc["id"], "name": loc["name"], "tagline": loc["tagline"]}


def build_story(case: Case, loc_id: str) -> dict:
    """Return {"clues": [...], "statements": {name: [...]}} for a case at a location."""
    loc = LOCATIONS[loc_id]
    rooms = loc["rooms"]
    rng = random.Random(f"story-{loc_id}-{case.seed}")
    clues = []

    def add(room, kind, title, text, facts):
        clues.append({"room": room, "kind": kind, "title": title, "text": text,
                      "facts": [list(f) for f in facts]})

    title, text = loc["body"]
    add(CRIME_ROOM, "crime", title, text.format(t=TIMES[CRIME_SLOT]), [("crime", CRIME_ROOM, CRIME_SLOT)])

    title, room, text = loc["access_clue"]
    keyholders = sorted(case.access)
    add(room, "access", title,
        text.format(names=" and ".join(person(loc_id, p)["full"] for p in keyholders)),
        [("has_access", p, CRIME_ROOM) for p in keyholders])

    motive_rooms = ["private", "scene", "passage", "service", "hub"]
    for p in sorted(case.motives):
        add(rng.choice(motive_rooms), "motive", f"Something about {person(loc_id, p)['full']}",
            person(loc_id, p)["motive"], [("has_motive", p)])

    traits = assign_traits(case, loc_id)
    for (kind, p, room, slot) in case.evidence:
        t, rname = TIMES[slot], rooms[room]["name"]
        if kind == "trace":
            cat, title, text = rng.choice(TRACE_TEMPLATES[loc_id][room])
        else:
            w = rng.choice(loc["witnesses"])
            cat, text = rng.choice(WITNESS_TEMPLATES)
            title = f"Statement from {w}"
        v = traits[p][cat]
        add(room, kind, title,
            text.format(v=v, t=t, room=rname) +
            f"\n\nWhoever {'has these' if cat == 'initials' else 'has this'} {TRAIT_LABEL[cat]} was in the {rname} at {t}.",
            [(kind, p, room, slot)])
        clues[-1]["trait"] = {"category": cat, "value": v, "room": room, "slot": slot, "kind": kind}

    for room, (title, text) in loc["herrings"].items():
        add(room, "herring", title, text, [])

    rng.shuffle(clues)
    for i, c in enumerate(clues):
        c["id"] = f"c{i + 1}"

    statements = {}
    for p in case.names:
        statements[p] = [{"slot": s, "time": TIMES[s], "room": case.claims[(p, s)],
                          "text": rng.choice(loc["statements"][case.claims[(p, s)]])}
                         for s in SLOTS]
    return {"clues": clues, "statements": statements, "traits": traits}


def confession(case: Case, loc_id: str) -> str:
    loc = LOCATIONS[loc_id]
    p = person(loc_id, case.culprit)
    scene = loc["rooms"][CRIME_ROOM]["in"]
    why = p["motive"] if case.culprit in case.motives else "Some reasons never make it onto paper."
    return (f"{p['full']} stares at the floor for a long time. \"When the lights went out at "
            f"{TIMES[CRIME_SLOT]} I was already {scene}. I only meant to talk to him. "
            f"Then he laughed at me.\"\n\n{why}")
