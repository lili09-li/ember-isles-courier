# Ember Isles Courier

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/lili09-li/ember-isles-courier/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/lili09-li/ember-isles-courier/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

An original sunset flight game built for the
[make.fun](https://make.fun/bounty/best-flight-game-20261219-1200)
"Make the best flight game" bounty. Fly one little cream-and-ember seaplane
over a lagoon of green islands: thread the golden sky rings, drop a parcel
on the glowing island, then bring her home slow and centred on the Ember
Strip before the fuel — or the light — runs out.

## How to play

- **Three missions, one sortie** — thread 3 of 5 sky rings (dead-centre hits
  pay most), drop the parcel so its fall lands on the target island, then
  land on runway 09. Touchdown is graded S/A/B on centreline and speed.
- **Real trade-offs** — pitch trades speed for altitude, boost and throttle
  burn fuel, slow flight stalls, overspeed shakes the airframe apart, wind
  gusts push you off line, and survey balloons are soft but not that soft.
- **Two cameras** — chase view behind the aircraft, or a lit cockpit with
  airspeed, altimeter, artificial horizon, heading and fuel gauges.
- **HUD** — heading tape, speed and altitude tapes, vertical speed, throttle
  quadrant, fuel/hull bars, target marker with range, stall and terrain
  warnings.
- **Controls** — ↑↓ pitch, ←→ roll and turn, Shift/Ctrl throttle, Space
  boost, C camera, F drop parcel, P pause, M mute, R restart. The mouse
  steers, the wheel is the throttle, and a click drops the parcel.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8096 in desktop Chrome. The game itself is static
files under `game/` with no network requests, no build step and no assets —
every island, ring and instrument is drawn in code, and the engine hum is
synthesised with WebAudio.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
