# Emerald Circuit

Multi-file Three.js arcade racing game through a lush pine landscape. No build step and no package dependencies. Three.js loads from jsDelivr, so an internet connection is required.

## Run locally

Serve this directory over HTTP, for example:

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080` in a WebGL-capable browser.

## Controls

- `W` or up arrow: accelerate
- `S` or down arrow: brake and reverse
- `A`, `D` or left and right arrows: steer
- `Space`: handbrake drift
- `C`: chase or hood camera
- `M`: toggle sound
- `R`: restart race
- `Esc`: pause or resume

Choose 1, 3, 5, or 7 laps before starting. The HUD includes lap time, best and last lap, gear, speed, drift score, and a live minimap. Best lap is stored in localStorage.

## Structure

- `index.html` and `styles.css`: page shell, HUD, and overlays
- `src/main.js`: renderer setup and application loop
- `src/config.js`: shared tuning constants
- `src/utils/math.js`: math, noise, gear, and time helpers
- `src/world/`: terrain, track, scenery, and sky systems
- `src/entities/car.js`: procedural sports car
- `src/systems/`: input, physics, camera, audio, and race flow
- `src/ui/`: HUD and overlay controllers
