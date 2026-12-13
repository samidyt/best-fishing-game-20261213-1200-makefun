# Stillwater Days — a quiet day of fishing

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/samidyt/best-fishing-game-20261213-1200-makefun/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/samidyt/best-fishing-game-20261213-1200-makefun/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

An entry for the [make.fun "Make the best fishing game" bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).

## The game

A whole day on Stillwater Lake, from dawn to dusk. Pick a spot — the Reed
Bank, the Old Pier, or the Deep Hollow — and fish it. The time of day moves
with every catch, and different fish come out at different hours.

- **Cast with feel.** Hold to charge the cast; further out means deeper fish.
- **Read the bite.** Watch the bobber. When it dips and the water rings, click
  to set the hook — too slow and it takes the bait and goes.
- **Fight, don't mash.** Hold mouse or Space to reel, ease off when the fish
  runs. Too much tension snaps the line; too much slack and it gets away.
- **Six original species**, from the Glass Minnow to Old Muddy, the whiskered
  king of the hollow. Each fights its own way and is worth its own price.
- **Gear that matters.** Three rods and three baits in the tackle shop, bought
  with coins earned from selling the day's catch.
- **The day's log.** Every catch is counted, and the shop and the log show what
  the day was worth — in coins, not in promises.

## Play it

No build step, no network. Serve `game/` with any static server and open
`game/index.html` in desktop Chrome:

```sh
node serve.ts
# then open http://localhost:8080
```

Mouse to cast and reel, Space also reels, `S` opens the tackle shop,
`L` opens today's log, `M` mutes. All art is drawn in code and all sound is
synthesised live with WebAudio — there are no asset files to download.

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` — the page; everything it loads lives under `game/`.
- `game/src/config.js` — species, spots, gear, and fight tuning.
- `game/src/random.js` — a small seeded RNG.
- `game/src/audio.js` — synthesised sounds (splash, reel, catch chime, coins).
- `game/src/fish.js` — the hooked fish: runs, dives, tires.
- `game/src/world.js` — the day clock, the spot, and the catch log.
- `game/src/shop.js` — the tackle shop: rods, bait, selling the creel.
- `game/src/render.js` — everything the eye sees, drawn on one canvas.
- `game/src/input.js` — mouse and keyboard.
- `game/src/main.js` — the game loop and the state machine.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see [LICENSE](LICENSE).
