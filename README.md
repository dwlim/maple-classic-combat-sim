# Maple Classic Combat Simulator

A small, deterministic, event-based simulator for comparing platform clear speeds in a MapleStory Classic-inspired ruleset.

The first MVP evaluates every target order for up to eight monsters. It models movement to attack range, fixed attack cycles, class skill damage, and monster HP. It intentionally does not attempt to recreate the game client or use MapleStory assets.

The current class profiles use max-rank skill behavior: Warrior / Power Strike (260%, 42 px melee range), Rogue / Lucky Seven (140% per star, two stars, 250 px stationary range), Mage / Magic Claw (two hits, 250 px stationary range), and Bowman / Arrow Blow (240%, 250 px stationary range). First-job animation timing uses the no-Booster Classic data: Power Strike 720 ms with a Fast (4) one-handed weapon, Lucky Seven 750 ms with a Fast (5) claw, Magic Claw 810 ms at fixed Average (6) spell timing, and Arrow Blow 750 ms with a Fast (5) bow. The default scenario uses a 600 px platform with four evenly spaced monsters and a 100 px spawn buffer at each end. The simulator can compare left and middle starting positions and selects the faster valid option. Movement speed follows Classic World’s formula, `125 × (speed + 20) ÷ 100` pixels per second, with a supported range of 100%–140% (150–200 px/s). The base damage input is applied per hit; attack timing is derived from the selected skill’s animation.

## Run locally

Open `index.html` in a browser, or serve the folder with any static HTTP server:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Monster input

Use comma-separated entries in this format:

```text
name:HP:position
```

Example:

```text
Slime:115:45, Slime:115:145, Octopus:191:245
```

## Roadmap

- Data-driven class, skill, weapon, and loadout definitions
- Attack startup, active, recovery, and hit-frame timing
- Multi-target hitboxes
- Platform and vertical movement constraints
- Monster defense, knockback, and contact damage
- A visual event timeline for validating optimal sequences
