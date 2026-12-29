# Journey of Worlds

**A free multiplayer 3D sandbox that runs in your browser.** One big shared world for everyone: build, drive, sail, fly, tame animals, fight bosses and repair the Heart of Worlds.

[**Play now**](https://journeyofworlds.com) · [Играть (Россия)](https://ru.journeyofworlds.com) · [About the game](https://journeyofworlds.com/en/about) · [How to play](https://journeyofworlds.com/en/guide) · [Community on Sibrel](https://sibrel.net/@jow) · [На русском](README.ru.md)

![Heroes in the mushroom forest](world/public/img/land-mushroom.webp)

## What is inside

- **15 lands**, from meadows and deserts to a candy land and a crystal valley, each with its own weather, mood and guardian
- **Block building** with doors, furniture, lights and electricity; anything without support falls down
- **Vehicles**: cars, a monster truck, an amphibian, boats, sailing ships, planes, balloons
- **A story** with trials, bosses and several endings, playable alone or together
- **Mini-games**: football, hide-and-seek, sky races, an arena, a daily obstacle course
- Keyboard and mouse, touch screens and gamepads; Russian and English

| | |
|---|---|
| ![A kraken attacking a ship](world/public/img/play-kraken.webp) | ![A biplane over the lake](world/public/img/play-plane.webp) |
| ![A race car and a monster truck](world/public/img/play-cars.webp) | ![A village in the evening](world/public/img/play-town.webp) |

## Run it yourself

You need Node.js 20 or newer.

```bash
git clone https://github.com/bettabender/journey-of-worlds.git
cd journey-of-worlds/world
npm ci
npm start
```

Open `http://localhost:3000` (set `PORT` to change it). Worlds, accounts and progress are saved in `world/data/`, which is never committed.

`DEBUG=1` turns on developer commands. Never set it on a public server.

### Music in the disco car (optional)

It needs Python 3 and the `yt-dlp` wheel, which is not included here. Put the wheel of version 2026.12.12 at `world/car-audio/yt-dlp.whl`; its checksum is verified by `world/car-audio/read.py`. Everything else works without it.

### Your own server

`deploy/setup-server.sh` sets up Ubuntu with Node.js, Caddy (automatic HTTPS), a firewall, a systemd service and nightly backups:

```bash
sudo bash deploy/setup-server.sh yourgame.example
```

The addresses in `world/site.js` (canonical links, sitemap) belong to the official game, so change them to yours.

## How it is built

No build step and no game engine: plain JavaScript, [three.js](https://threejs.org) for graphics and [ws](https://github.com/websockets/ws) for the network.

| Path | What it does |
|---|---|
| `world/server.js` | The world server: players, blocks, animals, weather, saving |
| `world/atelier.js`, `world/public/looks.js`, `craft.js`, `studio.js` | Player-made skins and clothes: shop, recipes, model builder, editor |
| `world/lands.js`, `world/public/lands.js` | Land resources, alloys, tool tiers, forge, imported goods |
| `world/armor.js`, `world/public/armor.js` | Land armor sets, loom, set bonuses, heat, cold, poison and darkness |
| `world/skills.js`, `world/public/skills.js` | Skills: eight branches that grow by doing, points, dash, ground slam, pet call |
| `world/pets.js`, `world/public/pets.js` | Pets: mood, upbringing, character and a job for every kind of animal |
| `world/places.js`, `world/public/places.js` | Big caves, ancient cities with traps, sunken ships and sky islands |
| `world/trade.js`, `world/public/trade.js` | Vehicle cargo, town-to-town crates, breakdowns and player trades |
| `world/lore.js`, `world/public/lore.js` | Laboratory, potions, runes, item upgrades, recipe books, greenhouse, night and weather finds |
| `world/story.js`, `play.js`, `foes.js`, `town.js`, `ways.js` and others | Story, mini-games, bosses, town, pathfinding |
| `world/public/game.js` | The client: rendering, controls, interface |
| `world/public/shared.js` | Terrain and rules shared by the client and the server |
| `world/public/i18n.js`, `i18n-en.js` | Translation code and the English dictionary (loaded only in English) |
| `world/public/pace.js` | FPS limit, floating sharpness, speed test |
| `world/public/figs.js` | Draws each nearby animal, player and vehicle in one call |
| `world/wire.js`, `world/assets.js` | What the server sends about movement; compressed and cached game files |
| `world/site.js` | Pages and metadata for search engines |

Code comments are in Russian.

## Licence

[GNU AGPL-3.0](LICENSE). You may use, study, change and share the game. If you run a changed version as an online service, you must offer its source code to the players under the same licence.
