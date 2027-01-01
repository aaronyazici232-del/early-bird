# Early Bird

Birds against worms. A multiplayer tower defense for phones where people play **both** sides.
Play it: https://aaronyazici232-del.github.io/early-bird/

No app, no account, no server. It is plain JavaScript on a static page. Rooms work over public relays, encrypted with the room code.

| Where | What |
|---|---|
| `SPEC.md` `NET.md` `UI.md` | The plan: rules, networking, controls |
| `js/data.js` | Every bird, worm, price and joke. Change numbers here |
| `js/sim.js` | The game itself. Must give the same result on every phone |
| `js/net.js` `js/ai.js` `js/audio.js` | Online play, computer players, sound and music |
| `js/render.js` `js/art/` `js/ui/` | Drawing, characters, controls and menus |
| `tools/` `test/` | Balance lab, test phones, checks |

Useful commands (Node 22):

```sh
npm install                                   # once
(cd test && npm install --no-save aedes ws)   # once, for the online checks
node test/net.test.mjs                        # online play under terrible conditions
node tools/lab.mjs --n 4                      # thousands of bot fights: is it fair?
tools/deploy.sh "what changed"                # publish to the web page (branch gh-pages)
```
