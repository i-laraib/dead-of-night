# Dead of Night — implementation log

The full plan lives in the Phase 0 report. This file records what each phase changed.

## Phase 1 — identity and menus (done)

**What changed**
- New name: *Dead of Night* (tagline: "Search the scene, break the alibis, catch the killer before dawn. A smart crime-solving game driven by AI reasoning.") (page title, header, menu, backend title, README).
- Main menu rebuilt over a live 3D scene: the detective's office (carved panelling, banker's lamp,
  pendant light, evidence board with red string, archive boxes, wall phone, rain on venetian blinds),
  with a slow camera drift that follows the mouse slightly.
- Menu: Continue (when a case is saved), New case, How to play, Settings. Esc returns to the menu.
- Case select cards for Ravenmoor Manor and The Meridian Hotel.
- Cinematic intro before each new briefing (place, blackout, body, number of suspects). Skippable with
  any key or a click; shown once per case.
- Suspect counts are read from the case, never hard-coded.
- Settings dialog (menu and in-game header): graphics quality Low / Medium / High, master, music,
  ambience and effects volume, mute, HUD toggle, replay tutorial and intros. Saved in the browser.
- Quality presets drive the 3D renderer: pixel ratio, shadows, ambient occlusion, depth of field and
  anti-aliasing.
- The dawn clock (03:00 to 06:00) shows in the in-game header and turns red in the last 30 minutes.
- Heavy screens (3D rooms, escape, chase) and the menu backdrop load lazily behind a loading screen.
- Error boundaries around every screen and the 3D views, with a WebGL-specific message.
- Removed the unused 2D scene file `src/scenes/scenes.tsx`.

**New files**: `src/store/settings.ts`, `src/components/{Settings,ErrorBoundary,Loading,CinematicIntro}.tsx`,
`src/three/{MenuBackdrop.tsx,rooms/office.ts}`, `docs/IMPLEMENTATION.md`.

**Modified**: `index.html`, `README.md`, `backend/main.py`, `backend/engine/story.py`, `src/App.tsx`,
`src/screens/{Title,Briefing}.tsx`, `src/components/GameLayout.tsx`, `src/three/World.tsx`.

**Checks**: `npx tsc -b` clean, `npx eslint src` clean, `pytest` 28 passed. Both cases played to a
correct arrest in a headless browser with no console errors.

**Not in this phase**: first-person movement (Phase 2). Rooms still use the third-person view.

## Phase 2 — first-person exploration (done)

**What changed**
- The rooms are now explored in first person: pointer-lock mouse look (drag-to-look fallback),
  W A S D, Shift to run, head bob, eye height 1.62 m, collisions against walls and furniture.
- Every room has full-height walls and a beamed ceiling at eye level; outdoor rooms stay open to the rain.
- Doors are real: aim at one, press E, the leaf swings open and you walk through. You arrive in the
  next room through the matching door, facing in.
- Interaction is by the centre dot: the nearest searchable thing in your line of sight within reach
  shows an "E" prompt. Left click also uses it.
- Torch (F) is a shadow-casting spotlight that follows your view; right mouse zooms; H hides the HUD.
- New in-game HUD: room and location, current objective, dawn clock, evidence counter, torch state,
  shortcuts to floor plan, suspects, board and accuse. The top navigation bar is hidden inside rooms.
- Searching a spot costs 3 game minutes, walking through a door 2. At 06:00 the game sends you to the
  accusation.
- A first-time controls checklist ticks itself off as you do each action; it can be skipped or replayed
  from Settings.

**New files**: `src/three/FirstPerson.tsx`, `src/components/Tutorial.tsx`.

**Modified**: `src/three/{World,worldStore}.tsx/ts`, `src/screens/Room.tsx`, `src/components/GameLayout.tsx`,
`README.md`. The old third-person controller and click-to-walk were removed.

**Checks**: type check and lint clean; 28 backend tests pass; all 12 rooms render in first person
with no console errors; door test: aiming at the study door and pressing E opens it, moves to the
library and costs 2 minutes.

## Phase 3 — The Meridian Hotel (done)

- Two staff-only rooms join every hotel case: the **Security Office** (off the Lobby) with a live
  3x3 CCTV monitor wall, and the **Service Kitchen** (off the Velvet Bar). They hold no evidence;
  the server adds them as `extra` rooms with their own edges (`story.HOTEL.extra_rooms/extra_edges`).
- **Lifts**: Lobby ↔ Corridor and Bar ↔ Penthouse are brass lifts with sliding doors and a floor dial.
- **Readable notes** (`Room3D.notes`): night porter's ledger, card reader, night log, order docket.
  `{guests}` is replaced by the suspects' names. Shown on a paper card.
- Lobby revolving door, key-card rack with one card missing, blinking card readers on the suites.
- Floor plan shows the staff rooms as STAFF ONLY.
- Files: `backend/engine/story.py`, `backend/main.py`, `src/three/props3.tsx` (new), `src/three/rooms/hotel.ts`,
  `src/three/FirstPerson.tsx` (`FPLiftDoor`), `src/three/World.tsx`, `src/screens/{Room,FloorPlan}.tsx`.

## Phase 4 — Ravenmoor's storm and power failure (done)

- `src/three/Power.tsx` (new): `Storm` fires lightning every 9–23 s (sometimes a double stroke), flashes
  every window and the moonlight, dips the house lights, then emits a `thunder` event after a delay.
- `PowerGrid` scales every electric light and lamp glow in the room. At **04:00** the generator fails:
  only candles, the fire and the torch are left. The HUD says so; the notebook logs it.

## Phase 5 — forensics, safes, inventory (done)

- Physical traces hide their telling detail (`maskedText`) until examined on the **forensic bench**
  (`src/components/Forensics.tsx`): drag to turn the exhibit, scroll to zoom, switch on the UV lamp (U)
  and click the mark. Costs 2 minutes. (Before this, physical traces could never be read: fixed.)
- **Safes** (`src/three/safes.ts`): each safe keeps the room's best clue (motive > access > trace) locked;
  its four-digit code is pencilled on a scrap hidden in a different room. Brass keypad (`Keypad.tsx`),
  one minute per try. All derived from the case seed.
- **Case file** (`/evidence`, `src/screens/CaseFile.tsx`): every exhibit with ID, name, room, type, status
  and analysis; filters; safe codes found; observed traits.

## Phase 6 — free-text interrogation (done, no paid AI)

- `src/lib/interrogate.ts`: keyword and pattern intent parser (times in many forms, traits, keys, motive,
  other suspects, the victim, presenting evidence, accusations). Same moves and costs as the buttons.
- Contradictions panel per suspect. Patience raised to 8 because there are more ways to spend it.
- Fixed: the transcript could stay "typing" forever after an observation.

## Phase 7 — corkboard and notebook (done)

- `/corkboard` (`src/screens/Corkboard.tsx`, `src/store/board.ts`): drag suspects, exhibits and sticky notes;
  red string between any two; double-click to pin a note; saved per case in localStorage.
- Notebook (`src/components/Journal.tsx`): Tab anywhere in a case. Logs finds, questions, observations,
  confrontations, safes, codes, UV exams, footage, the phone and the power cut, with the game time;
  add your own notes.

## Phase 8 — timeline, CCTV, phone (done)

- `POST /api/game/{gid}/timeline` checks a reconstruction and returns only how many placements are right
  and whether the time-of-death row is complete. `/timeline` screen; each check costs 8 minutes.
- `GET /api/game/{gid}/digital`: hotel CCTV for four cameras (coats, never names; recording dies at 02:14)
  and the victim's phone (messages by initials from people with a motive, call log).
- CCTV player in the Security Office (`src/components/CCTV.tsx`), 2 minutes per new clip.
  Phone (`src/components/Phone.tsx`) in the Case file once the body has been examined.

**Checks after Phase 8**: type check and lint clean; **31 backend tests pass** (new: timeline check, CCTV);
both cases solved end to end in a headless browser (`reg.mjs`); all 14 rooms render in first person with
no console errors; lift, note, safe-free paths, forensic bench, corkboard (string survives reload),
notebook, CCTV, timeline and phone exercised in the browser with no errors. Production build OK.


## Phase 9 — final assessment, endings, ranks, achievements (done)

- The accusation is now five steps: **who**, **why** (pick the motive evidence, or "none came to light"),
  **how** (had a key or not), **proof** (up to three exhibits), then the charge sheet and the arrest.
  Your timeline supplies the killer's movements. "Close the file without an arrest" is always available.
- `POST /api/game/{gid}/accuse` takes the extra fields (all optional, the old call still works) and
  returns an `assessment`: killer 40, motive 15, way in 10, evidence 20 (dead ends cost points),
  the killer's movements 15. Arresting the wrong person scores 0.
- `src/lib/assessment.ts`: rank **S** ≥ 90, **A** ≥ 75, **B** ≥ 60, **C** otherwise, **F** for the wrong
  person or no arrest. **Five endings**: Airtight, Arrest made, Released (right name, weak file),
  An innocent in the cells, Cold case. The chase follows the first two.
- **12 achievements** and best rank per location (`src/store/profile.ts`), shown after a case and in
  the title menu. **Case report** download (text) with the breakdown and the whole notebook.

## Phase 10 — sound, performance, regression (done)

- `src/lib/audio.ts`: everything synthesized with Web Audio, no files, no paid services. Rain (muffled
  indoors, open outdoors), a slow dark drone, a grandfather clock in the manor, thunder that follows
  each lightning flash at a distance, footsteps that change with the floor (marble, wood, carpet, grass),
  creaking doors, the lift bell and rumble, the generator dying, a low chord when you find real evidence,
  keypad beeps. `src/components/AudioDirector.tsx` wires it to the Settings sliders (master, music,
  ambience, effects, mute) and starts it on the first click or key press, as browsers require.
- Performance: Low quality now also drops dust motes and slows the CCTV wall; heavy screens
  (rooms, forensic bench, escape, chase) stay lazy-loaded.

**Final checks**: type check and lint clean; **32 backend tests pass**; production build OK;
both cases played to an arrest through the new five-step accusation in a headless browser with no
console errors; all 14 rooms render in first person with no errors; lifts, notes, forensic bench,
interrogation, corkboard, notebook, CCTV, timeline, phone, storm and power cut re-run with no errors;
audio context runs with rain, drone and clock after the first click.

## Final round: every lab topic, timer, menu, sound (done)

**Lab topics added** (all wired into the game, all tested in `backend/tests/test_ai_extras.py`)
- BFS and DFS (`engine/network.py · uninformed`) beside UCS, Greedy and A* on the Escape route screen.
- AC-3 (`engine/csp.py · ac3`), run before search and after every assignment (MAC) when cases are generated.
- Hill climbing and simulated annealing (`engine/local_search.py`): "Reconstruct the night" on the Deductions screen
  (`POST /api/game/{id}/theory`).
- Genetic algorithm (`engine/genetic.py`): chooses which evidence exists in each case, aiming at Standard (13 records)
  or Scarce (9); picked on the case-select screen.
- Machine learning (`engine/ml.py`): linear regression for the time of death (Case file, pathologist panel,
  `GET /api/game/{id}/autopsy`) and logistic regression for suspect risk (Deductions, analyst model).
- "Under the hood" screen (`/lab`, `GET /api/ai/report`): every lab topic, its file and live results.

**Game fixes**
- Dawn timer: dawn moved to 07:00 (four hours), actions are cheaper, and re-running deductions, theories or timeline
  checks on unchanged evidence no longer costs time. CCTV can no longer be charged twice for one clip.
- Main menu centred; both case cards fit on one screen; Full screen button (Esc leaves full screen).
- Sound: generated background music (A minor noir piece: chords, bass and a wandering piano line; calmer while
  investigating, faster during the accusation and chase), louder defaults (saved volumes are migrated), and a
  "Click anywhere to turn on sound" button that becomes a mute toggle.

## Hosting and installable app (done)

- One server: in production FastAPI also serves the built game (`frontend/dist`), so one address is the whole app.
- `Dockerfile` (Node build stage + Python runtime, listens on `$PORT`) and `render.yaml` (free Render web service).
- Game ids now encode location, difficulty and seed (`hotel-standard-12345`), so a free host that sleeps and loses
  its memory rebuilds an ongoing case on the next request.
- Installable: web app manifest, icons, a service worker (caches game files, never the AI calls) and an
  **Install app** button when the browser offers installation.
- `requirements.txt` trimmed to what the server and tests use.
- Touch controls for phones were left for later, as asked.
