# Gravity Playground

An original physics sandbox game in vanilla JavaScript and canvas.
Spawn balls, crates, planks, balloon balls and bombs. Drag parts to
move them and flick to throw them. Stack a tower tall enough to earn
the tower star, build the spring bridge and the spring car, flip
gravity, then plant a bomb, blow the whole build apart and build it
better.

## Run it

```sh
node serve.ts
```

Open http://localhost:8080 in a desktop browser. Pick a tool from the
Spawn row, click the yard to drop parts, and use the Build row for
ready-made towers, pyramids, the spring bridge, the spring car, ball
rain and flipped gravity. Keys: Space pauses, C clears, G flips
gravity, R rains balls, T builds a tower, 1 to 4 switch tools.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to `out/` and writes
`out/dossier.json` with the vendored library in `vendor/`.

The physics is all hand written in `game/src/physics.js`: rigid
circles and rotated boxes, two-point face contacts, friction,
restitution, spring constraints and radial blasts. World presets live
in `game/src/world.js`, drawing in `game/src/render.js`, pointer and
keyboard input in `game/src/input.js`, and the deterministic
screenshot scenes in `game/src/shots.js`.
