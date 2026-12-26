# Chaos City (working title): version 1 spec

A small open-world driving game for iPhone. It runs in the browser from a link.
The player is 8 years old and knows GTA 5 very well.

**Main test:** he opens the link and is driving within 10 seconds, with nobody explaining anything.

---

## 1. Scope

### In version 1
- Single player
- One dense city district, 500 x 500 m
- Driving, walking, getting in and out of cars
- Paint blaster with auto-aim
- Police with 1 to 5 stars
- Coins, one garage (repaint the car), one mission
- Three cheat codes, three hidden secrets
- Three languages: Armenian, Russian, English (section 12)

### Not in version 1
- Multiplayer
- Game controller support
- More map, radio stations, voice messages, more missions
- Accounts, chat, ads, analytics

Do not add anything from the second list, and do not write network code "for later".

### Content rules
- No blood and no killing. Enemies are robots and drones. When hit enough, they get covered in paint and shut down.
- People on the street cannot be hurt. They jump away from cars. If hit by paint, they dance.
- No names, logos, music, maps or characters from GTA or real car brands.
- The repo is public. No real names, photos, school names or addresses in code, assets or commits.

---

## 2. Technology

- Three.js with plain ES modules. No framework and no bundler.
- Pin one Three.js version and keep its files in `vendor/`. Load it through an import map, not a CDN.
- Minimum device: iPhone 11, Safari, iOS 16.4 or newer (needed for import maps).
- No physics engine. Write simple arcade physics.
- Hosting: GitHub Pages, deployed by GitHub Actions.

### File structure
```
index.html
manifest.webmanifest
version.json            written by the deploy workflow
vendor/                 three.js and GLTFLoader
assets/                 models, sounds, icons, LICENSES.md
src/
  main.js               start, game loop, pause
  config.js             ALL tuning numbers
  state.js              game state, plain data only
  sim/                  rules: car, walker, blaster, police, mission, cheats, collision
  render/               scene, camera, lights, effects, models
  ui/                   touch controls, HUD, minimap, phone, debug panel
  data/                 city.js, cheats.js, missions.js
  i18n/                 index.js, hy.js, ru.js, en.js
tests/
.github/workflows/deploy.yml
```

### Architecture rules
1. `sim/` never imports from `render/` or `ui/`, and never imports Three.js.
2. The UI writes to one `input` object. `sim/` reads `input` and changes `state`. `render/` only reads `state`.
3. Simulation runs at a fixed 60 steps per second. Rendering interpolates between steps. Run at most 5 steps per frame, then drop the remaining time.
4. Players are stored in a list (`state.players`), even though version 1 has only one.
5. Every tuning number lives in `config.js`.
6. Every text the player sees comes from `src/i18n/`. `sim/` and `data/` use text keys, never the text itself.

Rules 1 to 4 keep the code testable, and make co-op possible later without a rewrite.

---

## 3. iPhone requirements

- Landscape only. Safari cannot lock rotation, so in portrait show a "rotate your phone" picture and pause.
- Start screen: one big play button and a small language switch. The play tap also unlocks sound.
- Use `viewport-fit=cover`, `100dvh` and safe-area insets. Nothing important under the notch or the home bar.
- Turn off page scroll, pinch zoom, double-tap zoom, text selection and the long-press menu.
- Keep touch controls at least 24 px from the left and right edges, because Safari uses edge swipes for "back".
- Use Pointer Events and track each finger by `pointerId`. Handle `pointercancel`, so no button gets stuck.
- Pause when the page is hidden. Never simulate the time that passed in the background.
- If the WebGL context is lost, reload the game and restore the save.
- Support "Add to Home Screen": manifest, icon and full-screen display.
- Save to `localStorage` inside try/catch. The game must also work when saving fails. The Home Screen version may not share its save with Safari.

---

## 4. Controls

Never show more than three big buttons at once. Control buttons use icons, not words, in every language.

| Mode | Left thumb | Right thumb |
|---|---|---|
| Driving | Steering | Gas, brake/reverse, exit car |
| Walking | Joystick (push further to run) | Shoot, jump, action |

- The left control appears where the thumb touches down.
- **Action** is one button that changes its icon: enter car, start mission, open garage. It is hidden when there is nothing to do.
- Dragging on an empty area of the right half turns the camera. It moves back behind the player after 2 seconds.
- Small icons at the top: minimap, phone, pause.
- Big buttons are at least 64 x 64 px.

---

## 5. World

- 500 x 500 m: 4 x 4 blocks of 100 m, with 20 m roads between and around them.
- Every block has its own character: neon center, homes, park, parking lot with ramps, market, construction site, beach side and so on. No two neighboring blocks look the same.
- The city is defined as data in `data/city.js`: blocks, buildings, ramps, props, spawn points, secrets. A drawing from the player will replace this data later, so do not hard-code places anywhere else.
- Around the edge: sea and hills. No invisible walls in the middle of a road.
- Smashable objects: cones, boxes, bins, fences, market stands. They fly away and return after 60 seconds when out of view.
- Traffic: up to 8 simple cars that follow the roads and stop for obstacles.
- Pedestrians: up to 12, near the player only.

### Look
- Low-poly models with strong light: sunset sky, long shadows, neon signs, light fog.
- One time of day in version 1: sunset. It must look good in a screenshot.
- One shadow light that follows the player. No other real-time shadows.
- Models: CC0 packs only, such as Kenney. Record the source and license of every pack in `assets/LICENSES.md`.

---

## 6. Game rules

All numbers are starting values. Put them in `config.js` and tune them on a real iPhone.

### Driving
- Top speed 30 m/s, reverse 10 m/s. From 0 to top speed in about 3 seconds.
- Steering is sharper at low speed and softer at high speed. Light drift in fast turns.
- Cars never flip over. After a jump they always land on their wheels.
- Collision: 2 or 3 circles per car against boxes and circles, using a spatial grid. The car slides along walls instead of stopping dead.
- If the car is stuck for 3 seconds while gas is pressed, move it back to the nearest road.
- Three car types: normal, fast, truck. The player can take any car.
- Feedback: engine sound that follows speed, tire marks, dust, small camera shake on hits.

### Walking
- Walk 2 m/s, run 6 m/s, jump about 1.2 m.
- Third-person camera that does not go inside buildings.
- Animations: idle, walk, run, jump.
- When leaving a car, place the player on a free side. If both sides are blocked, use the nearest free spot.

### Paint blaster
- Hold to fire, 5 shots per second, unlimited paint.
- Auto-aim: nearest enemy within 25 m, within 60 degrees of where the player faces, and not behind a wall. Mark the target with a circle.
- With no target, fire straight ahead.
- Paint leaves splats on walls and cars. Reuse a fixed pool of 100 splats.
- Drone: 4 hits. Police robot car: 12 hits.

### Police
- Smashing objects, hitting cars and painting police adds "chaos" points. Points give stars.

| Stars | Chaos points | Police cars | Drones |
|---|---|---|---|
| 1 | 10 | 1 | 0 |
| 2 | 25 | 2 | 0 |
| 3 | 50 | 2 | 1 |
| 4 | 90 | 3 | 2 |
| 5 | 150 | 4 | 3 |

- Police appear out of view, at least 60 m away.
- **Escape:** no police within 60 m for 10 seconds clears all stars and points. The stars blink during this time.
- **Caught:** a police car within 3 m while the player moves slower than 2 m/s, for 3 seconds. The player loses 10% of coins and is back at the garage within 2 seconds.
- There is no "game over" screen.
- Police cars must not get stuck forever. If one has not moved for 5 seconds, respawn it out of view.

### Coins and garage
- Coins come from smashing objects, escaping the police, the mission and secrets.
- Garage: pick one of 8 colors for 50 coins. The first repaint is free.

### Mission: hot pizza
- Start at the pizza shop. Follow the arrow and deliver before the pizza gets cold, 90 seconds.
- During the mission, show only icons: pizza, arrow, timer bar. A short text appears at the start and at the end.
- Failing costs nothing. It can be started again immediately.

### Cheat codes
- Open the phone, type 4 digits, press the green button. A right code plays a sound and a big effect.
- Stored in `data/cheats.js`, so a new code for an existing effect is one new line.
- Codes can be used without limit and switched off by typing them again.

| Code | Effect |
|---|---|
| 1111 | Super jump, for the player and the car |
| 2222 | Giant car |
| 3333 | Remove all stars |

The player will choose the final codes.

### Secrets
Three secrets: a golden car, a ramp that leads to a roof, and a hidden tunnel. Each gives 100 coins and fills one of three star shapes in the pause menu.

---

## 7. Performance

Targets on iPhone 11:

| Item | Limit |
|---|---|
| Frame rate | 60 FPS target, never below 30 |
| Draw calls | 150 |
| Visible triangles | 200,000 |
| First download | 10 MB |
| Pixel ratio | 2 at most |
| Shadow map | 1024 x 1024 |

- Use instancing for buildings, trees and props. Merge static meshes per block.
- Create no objects inside the game loop. Reuse vectors, bullets, splats and particles.
- Automatic quality: if the average is below 45 FPS for 3 seconds, lower the pixel ratio first, then shadow distance, then effects.
- The game must still run well after 15 minutes of play, when the phone is warm.

---

## 8. Updates and problem reports

The player is far away, so both must work without help.

- **Updates:** the deploy workflow copies `src/` to a folder named after the commit, points `index.html` to it, and writes `version.json`. On start and on return to the game, fetch `version.json` with `cache: "no-store"`. If there is a new version, show an update icon that saves and reloads. Never reload during play.
- **Changed assets** get a new file name.
- **Debug panel:** hold the version number in the pause menu for 3 seconds. It shows version, iOS version, screen size, FPS, draw calls, quality level and the last 5 errors, all readable in one screenshot.
- Nothing is sent to any server.

---

## 9. Build steps

Finish, deploy and check each step on a real iPhone before starting the next one.

### Step 1: driving
Project setup, deploy workflow, language system, start screen, touch controls, four finished blocks with the final look, one car, smashable objects, debug panel.

Done when:
- [ ] The link opens on an iPhone, and driving starts within 10 seconds
- [ ] Gas and steering work together, with no stuck buttons after a phone call or app switch
- [ ] Driving into walls at any speed never gets the car stuck or through the wall
- [ ] Frame rate meets section 7
- [ ] A new deploy shows the update icon on a phone that has the old version
- [ ] Start screen, rotate screen and pause menu work in all three languages
- [ ] **Driving is fun with no goal.** If not, fix this before step 2

### Step 2: walking and the full map
All 16 blocks, walking, entering and leaving cars, three car types, traffic, pedestrians, minimap.

Done when:
- [ ] Enter and exit works next to walls, in corners and on ramps
- [ ] The camera never shows the inside of a building
- [ ] Frame rate still meets section 7 with traffic and pedestrians

### Step 3: blaster and police
Paint blaster, auto-aim, chaos points, stars, police cars, drones, escape, caught.

Done when:
- [ ] A player using two thumbs can hit a moving drone
- [ ] 1 star is easy to escape, and 5 stars is hard but possible
- [ ] After being caught, the player is moving again within 2 seconds

### Step 4: reasons to come back
Coins, garage, mission, cheat codes, secrets, saving, sounds.

Done when:
- [ ] Coins, car color and found secrets are still there after closing the game
- [ ] The game can still be understood without reading
- [ ] A native speaker has checked all Armenian and Russian texts on the phone
- [ ] All three cheats work together, also inside a car, without breaking the game

---

## 10. Testing

- Unit tests with `node --test` for `sim/`: collision, stars, escape, caught, mission timer, cheats. No browser needed.
- Playwright with WebKit in iPhone landscape size: the game starts without console errors, touch input moves the car, and screenshots are saved for review.
- Language test: all three language files have the same keys, and no text is empty.
- Playwright takes a screenshot of every screen in each language, to find cut or overlapping text.
- With `?test=1`, expose `window.__game` for reading state and setting positions. Do not expose it otherwise.
- Playwright is not a real iPhone. Frame rate, sound, touch feel and heat must be checked by hand on the phone.

---

## 11. Open points

Use the default and continue. Do not stop the work for these.

| Point | Default |
|---|---|
| Game name | Chaos City |
| City layout | Own design, until the player's drawing arrives |
| Cheat codes | The three in section 6 |
| First language | Chosen as described in section 12 |
| iPhone models | iPhone 11 or newer |

---

## 12. Languages

The game supports Armenian (`hy`), Russian (`ru`) and English (`en`).

### Choosing the language
Use the first one that matches:
1. The language in the link: `?lang=hy`, `?lang=ru` or `?lang=en`. Save it.
2. The saved language.
3. The first supported language in `navigator.languages`.
4. English.

The player can change it on the start screen and in the pause menu. Show the names in their own language: **Հայերեն, Русский, English**. No flags. The change is immediate, with no reload and no lost progress.

### Rules for text
- Icons come first. Text only helps, because the player is 8.
- Keep texts short: 25 characters or fewer where possible.
- Use the friendly form: "ты" in Russian and "դու" in Armenian.
- Show amounts as an icon and a number, such as a coin icon and 100. This avoids plural forms.
- Never build a sentence by joining pieces of text.
- If a key is missing, show the English text and write an error to the debug panel.
- Update the `lang` attribute of the page when the language changes.

### Rules for design
- Use the system font. Use a custom font only if it has Latin, Cyrillic **and** Armenian letters.
- Do not use CSS `text-transform: uppercase`. It can change the Armenian letter "և".
- Leave 40% free space, because Russian and Armenian texts are often longer than English.
- Signs in the 3D city use pictures, not words. Do not put words into textures.
- The game name is the same in all languages.

### First texts
These are drafts. A native speaker must check them.

| Key | English | Русский | Հայերեն |
|---|---|---|---|
| `play` | Play | Играть | Խաղալ |
| `rotate` | Rotate your phone | Поверни телефон | Պտտիր հեռախոսը |
| `pause` | Pause | Пауза | Դադար |
| `continue` | Continue | Продолжить | Շարունակել |
| `language` | Language | Язык | Լեզու |
| `sound` | Sound | Звук | Ձայն |
| `update` | Update | Обновить | Թարմացնել |
| `garage` | Garage | Гараж | Ավտոտնակ |
| `escaped` | You escaped! | Побег удался! | Փախուստը հաջողվեց |
| `caught` | The police got you! | Полиция поймала! | Ոստիկանությունը բռնեց |
| `secretFound` | Secret found! | Секрет найден! | Գաղտնիքը գտնված է |
| `missionStart` | Deliver the pizza! | Доставь пиццу! | Տեղ հասցրու պիցցան |
| `missionDone` | Pizza delivered! | Пицца доставлена! | Պիցցան տեղ հասավ |
| `missionFailed` | The pizza got cold | Пицца остыла | Պիցցան սառեց |
| `wrongCode` | Wrong code | Неверный код | Սխալ կոդ |
