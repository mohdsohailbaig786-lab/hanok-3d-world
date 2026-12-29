# Hanok 3D World

A procedural 3D Korean hanok village that you can walk through in the browser. It has a courtyard house with a gate, a market street, a lotus pond with a stone bridge and pavilion, a hamlet of hanoks, a temple at the foot of a hill, a stone path to a mountain shrine, and rice paddies with a farmhouse.

Everything is built in code when the page loads. There are no external images, models, fonts or sound files.

## Features

- Procedural 3D village with hanok houses, trees, bamboo, paths and a misty mountain backdrop
- PBR materials (physically based lighting for wood, paper, stone, tile and water)
- Soft shadows
- Procedural sky used as an environment map for light and reflections
- Planar water reflections in the lotus pond
- Fog, falling petal and firefly particles, optional rain
- Colour grading: Natural, Warm Hanok Film, Cool Moonlight, Drama
- Works on phones and desktops

## How to open

- Online: open the GitHub Pages link for this repository.
- Offline: download `index.html` and open it in a modern browser (Chrome, Edge, Firefox or Safari). It is one file and needs no install.

## Controls

On a phone:
- Touch joystick to walk
- Drag on the screen to look around

On a desktop:
- W, A, S, D to walk
- Mouse drag to look around
- Scroll to zoom in Overview mode

Top menu:
- Walk / Overview: walk through the village, or see it from above
- Places: jump to a part of the village
- Day / Golden hour / Night: change the time of day (Night shows lit paper windows and fireflies)
- Quality: Low, Medium or High. The page starts at Low on phones and Medium on slower computers, and lowers the quality if the frame rate stays low
- Colour grade: changes the mood of the picture
- Sound and Rain: both are off at the start. Sound starts only after you turn it on

## Source

The `source/` folder has the code that builds `index.html`:

- `source/src/` holds the JavaScript modules (`app.js`, `core.js`, `world.js`, `hanok.js`, `market.js`, `districts.js`) and the HTML template (`index.html`)
- `source/build.mjs` bundles the code with esbuild, puts it into the template and writes the single page

The build script was written for the original machine, so its paths (the project folder, the esbuild location and the three.js location) need to be changed before running it. The code uses three.js.
