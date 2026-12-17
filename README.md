# Dead of Night

*Search the scene, break the alibis, catch the killer before dawn. A smart crime-solving game driven by AI reasoning.*

![Dead of Night main menu](docs/screenshots/menu.jpg)

Dead of Night is a first-person 3D detective game where **every case is built, checked and argued over by AI**.
At 02:14 the power fails and, when it returns, the host is dead. Five suspects, one killer, and a new case every time you play.

Behind the game, eleven AI techniques from an introductory AI course work together, all written from scratch in Python:
a constraint solver builds the crime, a genetic algorithm tunes how much evidence is left, a rule engine proves the case can be
solved and explains every deduction, local search reconstructs the night, two machine-learning models help the detective,
five search algorithms plan escape routes, and minimax with alpha-beta pruning plays the killer in the final chase.

No paid APIs, no AI libraries, no audio or image files: the music and sound effects are generated in the browser.

## Screenshots

| | |
|---|---|
| ![Crime scene](docs/screenshots/crime-scene.jpg) | ![Hotel lobby](docs/screenshots/lobby.jpg) |
| *Suite 714, the crime scene* | *First-person exploration* |
| ![Interrogation](docs/screenshots/interrogation.jpg) | ![Corkboard](docs/screenshots/corkboard.jpg) |
| *Interrogation, with free-text questions* | *Corkboard with red string* |
| ![Deductions](docs/screenshots/deductions.jpg) | ![Reconstruct the night](docs/screenshots/reconstruct-the-night.jpg) |
| *Rule engine: the chain of reasoning* | *Local search reconstructs the night* |
| ![Escape route](docs/screenshots/escape-route.jpg) | ![Outcome](docs/screenshots/outcome.jpg) |
| *Five search algorithms compared* | *The inspector scores the whole case* |

## The AI inside

| Lab topic | Technique | Where it is in the code | Where you see it in the game |
|---|---|---|---|
| Uninformed search | Breadth-first and depth-first search | `backend/engine/network.py` | Escape route screen |
| Uninformed search | Uniform-cost search | `backend/engine/network.py` | Escape route screen |
| Informed search | Greedy best-first and A* | `backend/engine/network.py` | Escape route; A* scores the chase |
| Local search | Hill climbing (random restarts), simulated annealing | `backend/engine/local_search.py` | Deductions: "Reconstruct the night" |
| Evolutionary computation | Genetic algorithm | `backend/engine/genetic.py` | Every new case (Standard / Scarce evidence) |
| Adversarial search | Minimax with alpha-beta pruning | `backend/engine/battle.py` | The chase after an arrest |
| Constraint satisfaction | Backtracking, MRV, forward checking, AC-3 (MAC) | `backend/engine/csp.py`, `case_generator.py` | Every new case |
| Machine learning | Linear regression (time of death) | `backend/engine/ml.py` | Case file: pathologist |
| Machine learning | Logistic regression (suspect risk) | `backend/engine/ml.py` | Deductions: analyst model |
| Knowledge representation | Forward-chaining rule engine with explanations | `backend/engine/rules.py`, `detective_rules.py` | Deductions: chain of reasoning |

The **Under the hood** screen in the main menu lists all of this and runs the algorithms live.

![Under the hood](docs/screenshots/under-the-hood.jpg)

### Measured results

| | Baseline | This project |
|---|---|---|
| Case generation (nodes searched) | plain backtracking: 44.9 | forward checking + MRV: 21.0, no backtracks |
| Escape route (30 maps) | UCS: 17.5 nodes, optimal 30/30 | A*: 14.5 nodes, optimal 30/30 |
| Time of death (test MAE) | 0.8 °C/hour rule: 262 min | regression on cooling features: 7.3 min (R² 0.997) |
| Suspect risk (test cases) | chance: 20% top-1 | logistic regression: 83% top-1, accuracy 0.92 |
| Chase (nodes per move) | minimax: 109.8 | alpha-beta: 77.3, same decision 20/20 |

## Play online

**[Play Dead of Night](https://YOUR-APP.onrender.com)**: replace this with your Render address after deploying. In Chrome or Edge, use **Install app** to add it to your computer.

The repository is ready to deploy: `Dockerfile` builds the game and the AI server into one container, and `render.yaml` sets up a free Render web service (New + → Blueprint → pick this repository). The free plan sleeps after 15 minutes without visitors, so the first visit after that takes about a minute.

## How to play

1. **Explore** each room in first person. Click the scene to take the mouse (Esc gives it back).
2. **Search**: aim the dot at a drawer, rug, painting, coat or cushion and press **E**. Most places hide nothing, and each search costs game time. Physical traces must be examined on the forensic bench under UV before you can read them. Locked safes need a code that someone wrote down in another room.
3. **Question** each suspect (buttons, or type your own questions): where were they at 01:30, 01:50, 02:14 and 02:40? Observe them to learn their shoe size, scent, coat and handwriting.
4. **Connect** traces to people on the corkboard, rebuild the timeline, watch the hotel's CCTV, read the victim's phone, and ask the deduction engine what your evidence proves.
5. **Accuse** the killer before dawn (07:00): name them, their motive, how they got in and your three best pieces of evidence. The inspector scores the whole case (S to F), and there are five endings and twelve achievements.

### Controls

| Key | Action |
| --- | --- |
| Mouse | Look around (click the scene first) |
| W A S D | Move |
| Shift | Run |
| E or left click | Search / open the door you are looking at |
| F | Torch on or off |
| Right mouse (hold) | Look closer |
| Tab | Notebook |
| U | UV lamp on the forensic bench |
| H | Hide or show the HUD |
| Esc | Free the mouse, close a card |

## Settings

Open **Settings** from the main menu or the in-game header to pick graphics quality
(Low for older laptops, High for a good graphics card) and the music, ambience and effects volumes.
All music and sound is generated live in the browser; browsers only allow it to start after your first click
(the button bottom-left says so). The **Full screen** button bottom-right maximises the game; press Esc to leave.

## Run it

Backend (Python 3.11+):

```bash
cd backend
python -m venv venv
venv\Scripts\activate            # Windows  (macOS/Linux: source venv/bin/activate)
pip install -r requirements.txt
python -m uvicorn main:app --reload
```

Frontend (Node 20+), in a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Tip: add `?lit` to a room URL (e.g. `/room/scene?lit`) to see the room with the lights on.

Tests: `cd backend && python -m pytest`

## Project structure

The story layer (`engine/story.py`) turns the abstract facts into clue cards,
statements and confessions for each location. Rooms in the engine are abstract
roles (`hub`, `service`, `outside`, `passage`, `scene`, `private`), so a new
location (a train, a yacht…) only needs an entry in `LOCATIONS` plus its 3D rooms
in `frontend/src/three/rooms/`.

* `backend/engine/` — all AI (see the table above); `backend/main.py` — the FastAPI server; `backend/tests/` — 40 tests
* `frontend/src/screens/` — Title, Briefing, FloorPlan, Room, Suspects, Interrogation, CaseFile, Corkboard, Timeline, Board (deductions), Accuse, Escape, Chase, Lab (under the hood)
* `frontend/src/three/` — the first-person 3D rooms, props, lighting and the storm (Three.js)
* `frontend/src/lib/audio.ts` — generated music and sound effects (Web Audio API)
* `frontend/src/components/` — atmosphere (rain, lightning, grain), procedural portraits, evidence cards

## Built with

Python · FastAPI · pytest · React 19 · TypeScript · Vite · Tailwind CSS · Three.js (React Three Fiber) · Web Audio API

## Author

[Your name] · [GitHub profile link] · [LinkedIn profile link]

## License

[Choose a license before publishing, for example MIT.]
