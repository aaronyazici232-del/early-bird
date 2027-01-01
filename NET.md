# Early Bird: online play spec (js/net.js)

Phones on a static web page (GitHub Pages) must play live together with NO accounts and NO
server of ours. Transport = free public MQTT brokers over secure WebSocket, used redundantly.
The game is deterministic lockstep: every phone runs the same simulation and only commands
travel. The room host is the sequencer: it stamps commands into numbered turns.

## Transport
- Own minimal MQTT 3.1.1 client (CONNECT, SUBSCRIBE, PUBLISH QoS 0, PINGREQ; binary frames,
  subprotocol "mqtt", clean session, random client id). No library.
- Brokers, all tried at the same time, all used at the same time:
  wss://broker.emqx.io:8084/mqtt, wss://broker.hivemq.com:8884/mqtt, wss://test.mosquitto.org:8081/mqtt
  Overridable with globalThis.EB_BROKERS (array of urls) for tests. Every message goes out on
  every connected broker; receivers drop duplicates by (sender id, sequence number).
- One broker dying must never be noticed by players. Reconnect with backoff; reconnect at once on
  visibilitychange->visible, online and pageshow (iPhones kill sockets when the screen locks).
- Privacy: brokers are public. Topic = "eb1/" + first 24 hex of SHA-256("topic:" + CODE).
  Payload = AES-GCM (WebCrypto) with a key derived from the code (PBKDF2-SHA256, 20000 rounds,
  salt "early-bird"). Undecryptable or malformed messages are ignored. Everything received is
  untrusted: validate types, sizes, ranges; names are cut to 14 characters and are never markup.
- Room code: 5 characters from ABCDEFGHJKMNPQRSTUVWXYZ23456789.

## Room
- Client id: random 10 hex characters kept in sessionStorage, so a reloaded page is the same player.
  Must also work where sessionStorage throws.
- Host owns the lobby object and rebroadcasts it on change and every 2 s:
  { v:1, code, host: cid, epoch, phase:'lobby'|'match', cfg:{ map, len, level },
    players:[{ id, name, side:'birds'|'worms'|null, color:0..7, ready, bot:false|true, level, on:true }] }
  Up to 8 players. Bots have ids "bot1".. New joiners get the side with fewer people and a free colour.
- Everyone sends a heartbeat every 2 s. Silent for 6 s = on:false. In the lobby, gone after 20 s.
- Late joiners during a match: if their id is in the match they catch up from the turn log and play
  on; if not, they get in as spectators (event 'start' with me = -1) and are players in the next match.
- Host migration: host silent for 5 s -> the connected player who comes first in lobby.players takes
  over with epoch+1. Before sequencing, it asks everyone for turns it is missing (0.6 s window), then
  continues from the highest turn anyone has. Lower epochs are ignored. A returning old host is a guest.

## Match
- TURN = 100 ms of game time (2 simulation ticks). Host broadcasts every 100 ms:
  { m: matchId, e: epoch, n: newest turn number, t: [cmds of turn n, n-1, n-2, n-3, n-4, n-5] }
  (the overlap hides lost packets). Longer gaps: client asks { need: from }, any holder (host first)
  answers with a batch, max 200 turns or 12 kB per message.
- cmds of a turn = [[playerIndex, cmdObject], ...]. Client commands carry a local counter and are
  resent every 300 ms until seen in a turn. Max 12 commands per player per turn, 200 bytes each.
- Everyone keeps the whole turn log (needed for takeover and rejoin). Empty turns are cheap: encode them as 0.
- pause: any player may pause or resume; host stops/starts sequencing and broadcasts who did it.
- Hashes: clients report hash every 5 s of game time; host compares with its own; on mismatch it
  sends that client a full snapshot (JSON string from the getSnapshot callback, split into 8 kB chunks).

## API
```js
import { Net } from './net.js';
const net = new Net({ getSnapshot: () => ({ turn, json }), log });
net.on(name, fn) -> off()      // 'lobby'(lobby) 'start'(match) 'turns'() 'status'({ online, brokers, ping })
                               // 'toast'({ kind:'join'|'leave'|'away'|'back'|'host'|'pause'|'resume', name }) 'snapshot'({ turn, json })
                               // 'end'() room closed or kicked
await net.create({ name });    // -> code
await net.join(code, { name });// rejects with { reason: 'offline'|'notfound'|'full' } (8 s limit)
net.leave();
net.me; net.isHost; net.lobby;
net.setMe({ name, side, color, ready });
net.setCfg({ map, len, level }); net.addBot(side, level); net.setBot(id, patch); net.remove(id);   // host only
net.start({ seed });           // host only; needs at least one player per side (bots count)
net.backToLobby();             // host only, after a match (keeps the room together for a rematch)
net.match = { id, seed, cfg, players:[{ id, name, side, color, bot, level, on }], me: index or -1,
              turns: [], have: highest contiguous turn or -1, newest, paused: null|name };
net.cmd(cmd);                  // my command
net.botCmd(playerIndex, cmd);  // host only: goes straight into the next turn
net.pause(bool);
net.reportHash(turn, hash);
net.pump(now);                 // called from the page's frame loop; net also runs its own timer
```
Works in Node 22 too (global WebSocket, crypto.subtle), which is how it is tested: test/net.test.mjs
starts a local broker (npm i --no-save aedes ws) and runs several clients in one process.
