# EARLY BIRD: shared spec

A mobile, multiplayer, top-down 2D tower defense where people play BOTH sides.
**Birds** defend a nest. **Worms** crawl in to take back their land. Families play it on
iPhones and Samsungs in the browser, held upright, 1 to 8 players, bots fill in.
Tone: a loud, funny, warm Saturday-morning cartoon. Kids play it, so toilet humour yes, gore no.
Everything is original: no names, characters or designs from any existing game, film or brand.

Plain ES modules, no build step, no dependencies, no network requests except the game relay.
Board world is 640 x 800 units, portrait. On a phone one unit is about 0.6 CSS px (x3 device
pixels), so a bird is ~40 px long and a worm ~11 px thick. Judge art at that size first.

## Rules of the match
- Worms crawl along lanes from holes to the nest. When a bird is close they leave the path,
  gather round it and chew. **Every bite pays the worm player.** Eaten birds are gone for good.
- Birds are placed off the path, attack by themselves, and **earn money per worm popped**.
- Birds win: the countdown runs out (then "last call": no more sends, clear the field), or the
  worms go broke (empty field and nobody can afford the cheapest worm; the first time the Worm
  Bank gives one emergency loan, the second time it is over).
- Worms win: the nest reaches 0 HP, or the LAND meter reaches 100% (every eaten bird reclaims land).
- Every 60 s it rains: worm players get rain money, birds get a seed delivery, worms get wet.
- Worm players build their own waves: tap to send, hold to spam, or load a barrage and release it.
- Own wallet each, cash can be sent to teammates.

## The 12 birds (id: look; gear by tier; tier 5 dinosaur; mega)
Tiers 1-2 are shared (spec -1). At tier 3 the player picks spec A (0) or B (1). Tier 5 of
either spec IS a dinosaur (same species for A and B, different palette and gear). Owning both
tier 5s of one bird lets you fuse them into the MEGA dinosaur.
- hen: brown hen, red comb. DONE, reference in js/art/hen.js.
- pigeon: blue-grey, iridescent green/purple neck, orange eyes, dopey face. Drops acid-green poop
  piles. T1 Extra Fiber (bran-flake crumbs/little sack), T2 Bad Burrito (green cheeks, stink lines).
  A Poop Factory: T3 Poop Factory (factory chimney + pipe on back), T4 Industrial Waste (two hazard
  barrels, hard hat). B Air Mail: T3 Air Mail (postal cap, satchel), T4 Toxic Cloud (gas mask, tank).
  Dino: long-necked sauropod, A "Dumplodocus" (slate blue + acid green), B "Stinkosaurus" (purple +
  toxic yellow). Mega "The Poopocalypse".
- woodpecker: black and white, big red crest, long steel-grey beak. T1 Harder Beak (metal tip),
  T2 Espresso (coffee cup strapped on, wide awake eyes). A Jackhammer: T3 Jackhammer Beak, T4 Drill
  Sergeant (sergeant hat, drill beak). B Splinter Shot: T3 Splinter Shot (quiver of splinters),
  T4 Wood Chipper (buzz-saw blades on wings). Dino: pachycephalosaurus, dome-headed head-banger,
  A "Peckycephalosaurus" (red/steel), B "Packychippersaurus" (forest green/wood). Mega "The Headbanger".
- hummingbird: tiny emerald body, ruby throat, very long thin beak, blurred wings (it always flies;
  the renderer draws its ground shadow). T1 Sugar Rush (candy-stripe scarf), T2 Two Straws (double beak).
  A Ace Pilot: T3 Ace Pilot (goggles, aviator scarf), T4 Needle Storm (needle pods under wings).
  B Stormwing: T3 Stormwing (yellow lightning on wings, sparks), T4 Thunder Buzz (little storm cloud,
  tesla coils). Dino: pterodactyl seen from above, wings spread, A "Zoomerdactyl" (teal/ruby + racing
  stripes), B "Thunderdactyl" (navy/electric yellow). Mega "Hurricane Hum".
- owl: big brown/cream owl, huge yellow eyes, ear tufts. T1 Night Vision (green goggles pushed up),
  T2 Sharp Talons. A Big Game: T3 Headhunter (safari hat, scope), T4 Deadeye (long feather-dart rifle).
  B Wise Owl: T3 Spotlight (reading glasses, lamp), T4 Professor Hoot (graduation cap, chalkboard).
  Dino: velociraptor with big owl eyes, A "Owlociraptor" (brown/tiger stripes), B "Hootoraptor"
  (midnight blue/gold). Mega "Hoo's Next".
- goose: clean white, long neck reaching forward, orange beak and feet, permanently furious.
  T1 Thick Down (puffier), T2 Angry Honk (red face, steam). A Bouncer: T3 Bouncer (black vest,
  earpiece), T4 Iron Goose (knight armour plates). B Honk Cannon: T3 Megaphone, T4 Air Horn (huge twin
  horns). Dino: ankylosaurus, armoured, club tail, A "Ankylogoose" (white/iron), B "Honkasaurus"
  (white/orange with horn trumpets). Mega "Honkmageddon".
- dove: soft pink-lilac dove with a heart on her chest/back, kind eyes. Healer. T1 Warm Hugs (knitted
  scarf), T2 Chicken Soup (little pot). A Field Medic: T3 Field Medic (nurse cap with a HEART, never a
  red cross), T4 Guardian Angel (halo, glowing wings). B Cheerleader: T3 Pep Talk (pom-poms), T4 Love
  Bomb (heart bow and quiver). Dino: gentle maiasaura mother dinosaur, A "Mamasaurus" (pink/cream, egg
  on back), B "Cuddlesaurus" (magenta/gold hearts). Mega "World Peace".
- penguin: black/white, orange beak, icy-blue scarf, chubby oval. T1 Packed Snow (snowball), T2 Cold
  Feet (woolly hat). A Deep Freeze: T3 Blizzard (ice crown shards), T4 Deep Freeze (cryo tank).
  B Icicle Launcher: T3 Icicles (icicle crossbow), T4 Avalanche (giant snowball pack). Dino: frosty
  cryolophosaurus with crest and ice spikes, A "Frostosaurus" (white/ice blue), B "Avalanchosaurus"
  (deep blue/snow). Mega "The Next Ice Age".
- firehawk: crimson and orange bird of prey, flame-tipped wings and tail. T1 Hotter Coals (glowing
  coal necklace), T2 Long Flame (longer flame crest). A Flamethrower: T3 Flamethrower (fuel tank, nozzle),
  T4 Blue Flame (blue fire). B Fireballer: T3 Fireballs (burning ball in talons), T4 Chili Rain (chili
  garland, bandana). Dino: raptor made of embers, A "Pyroraptor" (red/black + lava cracks), B
  "Meteoraptor" (charcoal + orange meteor rocks). Mega "Not The Meteor Again".
- pelican: pale sky-blue/cream body with an ENORMOUS yellow-orange beak pouch. T1 Full Pouch (water
  sloshing), T2 Pressure Washer (hose nozzle). A Gulper: T3 Gulper (bib, fork and knife), T4 Bottomless
  Beak (even bigger pouch, worm tail sticking out). B Fire Hose: T3 Fire Hose (firefighter helmet, hose),
  T4 Tidal Wave (surfboard, snorkel). Dino: spinosaurus with sail, A "Gulposaurus" (sky blue/orange),
  B "Splashosaurus" (deep teal/coral). Mega "Tsunamisaurus".
- magpie: glossy black/white with a blue-violet sheen, long tail, sly look, gold trinkets. T1 Shiny
  Things (gold chain), T2 Sticky Claws (coins). A Banker: T3 Piggy Bank (top hat, piggy bank), T4 Golden
  Nest (gold bars, monocle). B Pickpocket: T3 Pickpocket (burglar mask, striped shirt), T4 Master Thief
  (loot sack, grappling hook). Dino: oviraptor, A "Lootiraptor" (black/gold), B "Kleptoraptor" (violet/
  silver, mask). Mega "Treasuresaurus Rex".
- parrot: rainbow macaw (red body, yellow/green/blue wings), curved beak. Copies the attack of its
  nearest neighbour. T1 Good Listener (big headset), T2 Loud Mouth (small megaphone). A Echo: T3 Echo
  (sound rings, speaker), T4 Hype Bird (gold chain, cap). B Trash Talker: T3 Trash Talk (speech bubble
  with scribbles), T4 Bad Words (punk mohawk, bubble "#@!"). Dino: parasaurolophus with long crest,
  A "Parrotsaurolophus" (red/blue/yellow), B "Sassysaurolophus" (lime/hot pink). Mega "The Echo Chamber".

## The 12 worms (id: look)
- wiggler: pink earthworm. DONE, reference in js/art/wiggler.js. r 9
- inchworm: lime green, skinny, sweatband and running shoes on its front legs; fast. r 7.5
- gummy: jelly sweet, front half cherry red, back half lemon yellow, see-through and glossy, sugar dots.
  Splits into 3 `gummini` (export that too: tiny one-colour version, segs 3). r 10 / 6
- earworm: purple, big headphones, music notes on its skin; its song slows birds. r 10
- doc: mint green, white coat front, round doctor's head mirror, HEART badge (never a red cross); heals. r 10
- hookworm: teal pirate, eye patch, bandana, a steel hook as tail tip; throws a hook. r 10
- nightcrawler: midnight indigo, ninja mask with only the eyes showing, faint star freckles; sneaky. r 10
- silkworm: cream white, soft and fluffy, elegant silk ribbon, long lashes; wraps others in silk. r 11
- tapeworm: a yellow tape measure, black tick marks, steel tape-end nose; rides bigger worms. r 9
- boomworm: red firework rocket body, white stripes, lit fuse on the tail, manic grin; explodes. r 11
- giga: huge maroon/purple muscle worm, dark armour plates on top, scars, heavy brows. r 26
- sandworm: the ultimate, driven by the player's finger. OUR OWN design: a colossal, slightly goofy
  desert worm in banded sandstone orange and terracotta with rocky plates on its back, aviator goggles
  pushed up on its forehead, two huge buck teeth, a small cactus in bloom riding on one segment. r 40

## Art contract (js/art/*.js)
Read js/art/kit.js, js/art/hen.js, js/art/wiggler.js first and match their finish exactly.
```js
export const pigeon = {
  parts: { under(g,o){}, body(g,o){}, head(g,o){}, over(g,o){} },  // tiers 0-4, top-down, facing +x
  dino(g, o) {},       // tier 5, top-down, facing +x; o.mega draws the mega version
  portrait(g, o) {},   // front view bust in a 100x100 box centred on 0,0, all tiers + dinos + mega
};
// o = { tier 0..5, spec -1|0|1, mega bool, t 0|0.5 idle frame, atk 0..1 attack pose }
export const inchworm = { r, segs, gap, taper, seg(g,i,n,o){}, head(g,o){}, portrait(g,o){} };
// o = { t, bite 0..1 }
```
- Bird body radius about 17-20, whole bird inside +-46 (tier 5 +-62, mega +-86). Origin = body centre.
  The neck joint is near x = +14, so that heads can be swapped between birds (hybrids): keep
  everything belonging to the head inside parts.head and gear worn on the body inside parts.body.
- Same silhouette rule for all: body colour, head shape and beak must tell the 12 birds apart at 40 px.
- Tier gear must be visible at 40 px: a few bold shapes, not many small ones.
- Portrait: head fills the box, big expressive face, gear per tier/spec, readable at 40 px.
- Pure functions of (g, o). No Math.random, Date, DOM, globals, filters, shadows (shadowBlur) or text
  drawn with fonts. Sprites are cached to bitmaps, so gradients are fine but keep each draw < 200 ops.
- Check with: `node tools/sheet.mjs bird js/art/pigeon.js out/pigeon.png` and LOOK at the PNG.

## Events the simulation emits (for FX and sound). One array per tick, plain objects
place{b,x,y,type} up{b,x,y,tier,spec,dino} sell{x,y,cash} fuse{x,y,a,b} mega{x,y,type}
shot{k,x,y,a,b} hit{x,y,d,k,w,crit} splash{x,y,r,k} pop{x,y,type,cash,by,r} gulp{x,y,b}
bite{x,y,b,d,cash,by} eaten{x,y,type,tier} nestHit{x,y,d,cash,by} spawn{x,y,type,lane,by}
barrage{n,lane,by,x,y} react{k,x,y,r} duo{x,y,x2,y2,tx,ty,a,b} zap{pts:[[x,y]..]} honk{x,y,r,a}
heal{x,y,amt,side} shield{x,y} power{k,x,y,by} rain{on} loan{by} overtime{} steal{x,y,cash,by}
gift{from,to,amt} emote{by,k} quake{x,y} mutate{by,k,lvl} nestUp{lvl} jump{x,y} end{winner,why}
Shot kinds (state.shots[].k): egg bombegg needle dart talon snowball icicle snowroll fireball water
splinter saw heart coin poopball word hook. Elements (k of splash/hit/react): yolk poop fire water ice
zap plain. Zones (state.zones[]: {k,x,y,r,t,t1}): pile (poop pile on the path) fire mud cloud slime.
Reactions: methane sewer popsicle gasspark rotten fried steam meltdown plasma frozen conduct poached
superconduct froyolk scrambled.

## Rules added after the first big test (1 January)

They all exist so that no single trick wins the game.

- **The sandworm sleeps** for the first 60% of the match (`RULES.wake`). Everybody sees when she wakes up. She hunts for 30 seconds (`rampage`), then she is full and digs herself home.
- **Rain pays worms for what they sent** since the last rain (`rainMin`, `rainNeed`). Hoarders get only 10%.
- **Full tummies** (`digest`, `landFull`, `tum`, `nestFull`): eating a lot in a short time pays less and less land and money, and the nest holds out longer the harder it is hit. One monster wave is worth a lot, but it takes several to win.
- **Wigglers grow up** (`late`): small at dawn, twice as strong at the end, and birds get little money for them (`snack`).
- **The nest wakes up** (`dawn`, `dawnFor`, `mama`): nobody loses in the first two minutes while still looking for the buttons.
- **Computer players hold back against people** on the easy levels (`gentle`, `slowStart`, `softWorms`).
- **Teams**: worm health follows the birds' budget (`gang`), combos are calmer in big flocks (`mix`).

Check it with `node tools/lab.mjs` (fair fights) and with trick players (`--ban`, `--favw`, `--favb`).
