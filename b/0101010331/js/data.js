// Every number and name of the game. The simulation reads this, the UI shows it, the balance
// lab tunes it. Upgrade functions change a stats object `s` and must stay pure arithmetic.

// ------------------------------------------------------------------ pacing and money
export const RULES = {
  startBirds: 750, startWorms: 560,
  trickleBirds: 5.5, trickleWorms: 5.8,          // $ per second at the start
  grow: 11,                                      // and (1 + grow) times as much at the end
  rainEvery: 60, rainFor: 6,                     // seconds
  rainPay: [320, 3100],                           // worm money per rain, first .. last
  seedPay: [320, 2900],                           // bird money per delivery
  bounty: 0.52,                                  // share of a worm's price paid to the bird that pops it
  bitePay: 0.75,                                 // $ per HP bitten off a bird, before hunger
  nestPay: 0.55,
  crawlPay: 0.22,                                // share of the price earned back by crawling the whole path
  hunger: 1.7,                                   // bites pay (1 + hunger) times as much at the end
  insurance: 0.3,                                // share of a bird's value paid back when it is eaten
  sell: 0.65,
  nestHp: 1900, landPer: [8, 10, 14, 19, 27, 40, 60],   // land % for an eaten bird by tier (mega last)
  brokeFor: 7, loan: 420,
  tough: 8.1,                                      // worms hatch tougher and tougher: health x (0.85 + 0.75 p + tough p p), p = share of the match played
  wormPace: [0.72, 1.45],                         // how much of the faster (or slower) pay of short (or long) games reaches the worms: [long games, short games]
  crew: { birds: 0, worms: 0.12 },               // the side with more players splits its money more often: this much extra per surplus teammate
  solo: { birds: 0.35, worms: 0.85 },             // the side with fewer players gets this share of the extra team budget
  gang: 1.3,                                       // worm health grows with the birds' budget F: 1 + gang x (F x sqrt(F) - 1). Every shot of a bigger flock hits more worms, so worms must be tougher
  mapSpeed: { backyard: 0.75, dunes: 0.96, plaza: 1.24, valley: 1.24 },   // evens out the maps: faster worms spend less time under fire
  mix: 0.35,                                     // many birds on one yard make combos all the time, so each one does less: damage / (1 + mix x extra bird players)
  teamScale: 0.55,                                // extra budget per side for every extra player
  handicap: [0.75, 0.9, 1, 1],                 // money factor for bots by level
  gentle: { worms: [0.27, 0.6, 0.9, 1.05], birds: [0.4, 0.68, 0.92, 1.05] },   // the same when there are people on the other side
  softWorms: [0.75, 0.85, 1, 1],                 // and computer worms are thinner
  slowStart: [0.4, 0.5, 0.9, 1],                 // and then their first wave is smaller too
  rainMin: 0.1, rainNeed: 0.8,                   // rain pays worms for what they sent since the last rain: nothing sent = only this share
  nestFull: 0.25,                                // the nest holds out longer the harder it is being hit
  digest: 45, landFull: 9, tum: [350, 7000],    // full tummies: eating a lot within so many seconds pays less and less land and money
  rampage: 30,                                   // seconds until she is full and digs herself home
  wake: 0.6,                                    // the sandworm sleeps for this share of the match
  dawnFor: 120, dawn: 0.88, mama: 5,             // seconds in which the nest wakes up: at first bites do 88% less and Mama Robin pecks 6 times as hard
};
export const LENGTHS = [{ min: 5, name: 'Quick' }, { min: 8, name: 'Classic' }, { min: 12, name: 'Feast' }];
export const LEVELS = ['Chick', 'Normal', 'Tough', 'Dino'];
export const COLORS = ['#ffcf33', '#4fb7ff', '#ff6b81', '#69d36e', '#b887ff', '#ff9a3d', '#3fd6c6', '#f5f1e6'];

// ------------------------------------------------------------------ birds
// weapon kinds: proj lob melee snipe cone pile chain gulp honk pulse heal roll
// el: yolk poop fire water ice zap. cd in seconds, ranges in world units.
const w = (s, i = 0) => s.w[i];
export const BIRDS = {
  hen: {
    name: 'Hen', cost: 200, hp: 210, range: 120, trait: 'yolk', role: 'Egg lobber', blurb: 'Lobs eggs that splash. Yolk slows worms down.',
    w: [{ k: 'lob', shot: 'egg', dmg: 10, cd: 1.0, range: 120, splash: 27, speed: 330, el: 'yolk', ep: 2.2 }],
    up: [
      { n: 'Bigger Eggs', d: 'Eggs hit harder and splash wider.', c: 140, f: (s) => { w(s).dmg += 5; w(s).splash += 7; } },
      { n: 'Free Range', d: 'Throws farther and faster.', c: 190, f: (s) => { s.range += 20; w(s).cd *= 0.8; } },
    ],
    A: [
      { n: 'Boom Eggs', d: 'Exploding eggs with a big blast.', c: 410, f: (s) => { w(s).dmg += 17; w(s).splash += 12; w(s).shot = 'bombegg'; w(s).ap = 1; s.hp += 60; } },
      { n: 'Egg Mortar', d: 'Lobs across half the map. Stuns.', c: 1000, f: (s) => { w(s).dmg += 18; w(s).splash += 5; w(s).stun = 0.35; s.range += 50; s.hp += 110; } },
      { n: 'Tyrannosaurus Eggs', d: 'A T. rex that lays dynamite.', c: 2750, f: (s) => { w(s).dmg *= 1.8; w(s).splash += 14; w(s).n = 3; w(s).spread = 46; w(s).cd *= 0.9; s.hp += 700; s.w.push({ k: 'melee', dmg: 110, cd: 0.7, range: 74, n: 3, ap: 1 }); } },
    ],
    B: [
      { n: 'Egg Gatling', d: 'Fires eggs nonstop.', c: 400, f: (s) => { w(s).k = 'proj'; w(s).speed = 430; w(s).cd = 0.24; w(s).dmg = 10; w(s).splash = 18; s.hp += 60; } },
      { n: 'Double Dozen', d: 'Two barrels, twice the breakfast.', c: 950, f: (s) => { w(s).n = 2; w(s).spread = 12; w(s).dmg += 5; w(s).pierce = 2; s.range += 20; s.hp += 100; } },
      { n: 'Henosaurus Rex', d: 'A T. rex with egg cannons.', c: 2650, f: (s) => { w(s).n = 4; w(s).dmg += 12; w(s).cd = 0.17; w(s).pierce = 3; s.range += 30; s.hp += 700; } },
    ],
    mega: { n: 'The Eggstinction', d: 'Breakfast is cancelled. Forever.', c: 5600, f: (s) => { for (const q of s.w) { q.dmg *= 2.2; q.splash = (q.splash || 0) + 12; } s.range += 60; s.hp += 2200; } },
  },
  pigeon: {
    name: 'Pigeon', cost: 240, hp: 190, range: 115, trait: 'poop', role: 'Poop factory', blurb: 'Drops acid poop on the path. Worms crawl into it.',
    w: [{ k: 'pile', dmg: 15, cd: 2.6, range: 115, uses: 5, life: 26, el: 'poop', ep: 3, max: 8 }],
    up: [
      { n: 'Extra Fiber', d: 'Poops more often.', c: 150, f: (s) => { w(s).cd *= 0.72; } },
      { n: 'Bad Burrito', d: 'Stronger acid that melts armor.', c: 210, f: (s) => { w(s).dmg += 9; w(s).uses += 2; w(s).strip = 2.5; } },
    ],
    A: [
      { n: 'Poop Factory', d: 'Mass production. Piles last longer.', c: 450, f: (s) => { w(s).cd *= 0.55; w(s).uses += 4; w(s).life = 45; w(s).max = 16; s.range += 15; s.hp += 60; } },
      { n: 'Industrial Waste', d: 'Used-up piles explode.', c: 1100, f: (s) => { w(s).dmg += 15; w(s).boom = 50; w(s).max = 22; s.range += 20; s.hp += 110; } },
      { n: 'Dumplodocus', d: 'A dinosaur-sized digestive problem.', c: 2850, f: (s) => { w(s).dmg *= 2.4; w(s).uses += 10; w(s).cd *= 0.6; w(s).boom = 170; w(s).max = 34; w(s).pr = 20; s.range += 45; s.hp += 900; } },
    ],
    B: [
      { n: 'Air Mail', d: 'Throws poop straight at worms.', c: 410, f: (s) => { s.w.push({ k: 'lob', shot: 'poopball', dmg: 22, cd: 0.95, range: 150, splash: 32, speed: 340, el: 'poop', ep: 4 }); s.hp += 60; s.range += 25; } },
      { n: 'Toxic Cloud', d: 'Every splat leaves a stink cloud.', c: 1050, f: (s) => { const q = w(s, 1); q.dmg += 22; q.cloud = 3.2; q.cd *= 0.85; s.hp += 100; s.range += 15; } },
      { n: 'Stinkosaurus', d: 'Smelled from two maps away.', c: 2750, f: (s) => { const q = w(s, 1); q.dmg *= 1.9; q.splash += 22; q.n = 3; q.spread = 60; q.cloud = 4.5; s.range += 45; s.hp += 850; } },
    ],
    mega: { n: 'The Poopocalypse', d: 'It was foretold. Bring an umbrella.', c: 5600, f: (s) => { w(s).dmg *= 2.2; w(s).cd *= 0.5; w(s).uses += 15; w(s).boom = (w(s).boom || 100) * 2; w(s).max = 48; s.w.push({ k: 'lob', shot: 'poopball', dmg: 150, cd: 0.6, range: 260, splash: 64, speed: 420, el: 'poop', ep: 5, cloud: 4, n: 3, spread: 80 }); s.range += 60; s.hp += 2400; } },
  },
  woodpecker: {
    name: 'Woodpecker', cost: 180, hp: 260, range: 80, trait: 'pierce', role: 'Armor cracker', blurb: 'Pecks like crazy at short range. Ignores armor.',
    w: [{ k: 'melee', dmg: 13, cd: 0.3, range: 80, n: 1, ap: 1 }],
    up: [
      { n: 'Harder Beak', d: 'More damage per peck.', c: 130, f: (s) => { w(s).dmg += 4; } },
      { n: 'Espresso', d: 'Pecks 35% faster. Cannot sleep.', c: 200, f: (s) => { w(s).cd *= 0.74; s.range += 8; } },
    ],
    A: [
      { n: 'Jackhammer', d: 'Huge damage to one worm.', c: 450, f: (s) => { w(s).dmg += 20; w(s).big = 1.5; s.hp += 90; } },
      { n: 'Drill Sergeant', d: 'Drills through anything. Hits two.', c: 1100, f: (s) => { w(s).dmg += 40; w(s).n = 2; w(s).cd *= 0.85; s.range += 10; s.hp += 150; } },
      { n: 'Peckycephalosaurus', d: 'Headbutts worms into next week.', c: 2750, f: (s) => { w(s).dmg *= 3.6; w(s).n = 4; w(s).kb = 14; s.range += 22; s.hp += 1000; } },
    ],
    B: [
      { n: 'Splinter Shot', d: 'Sprays sharp splinters at range.', c: 400, f: (s) => { s.w.push({ k: 'proj', shot: 'splinter', dmg: 14, cd: 0.62, range: 135, n: 5, spread: 14, speed: 420, pierce: 2, ap: 1 }); s.range = 135; s.hp += 60; } },
      { n: 'Wood Chipper', d: 'Throws saw blades that slice through.', c: 1000, f: (s) => { s.w.push({ k: 'proj', shot: 'saw', dmg: 52, cd: 1.15, range: 160, n: 1, speed: 300, pierce: 9, ap: 1, sr: 12 }); s.range = 160; s.hp += 100; } },
      { n: 'Packychippersaurus', d: 'A forest in, sawdust out.', c: 2700, f: (s) => { w(s, 1).dmg += 32; w(s, 1).n = 9; w(s, 1).pierce = 4; w(s, 2).dmg *= 3; w(s, 2).n = 3; w(s, 2).spread = 26; s.range = 185; s.w[1].range = s.w[2].range = 185; s.hp += 850; } },
    ],
    mega: { n: 'The Headbanger', d: 'Loudest thing since the asteroid.', c: 5600, f: (s) => { for (const q of s.w) { q.dmg *= 2; q.n = (q.n || 1) + 2; } w(s).stun = 0.5; s.range += 40; w(s).range = 120; s.hp += 2800; } },
  },
  hummingbird: {
    name: 'Hummingbird', cost: 260, hp: 110, range: 105, trait: 'zap', role: 'Little airship', blurb: 'Flies circles and fires needles. You pick where it flies.', fly: 34,
    w: [{ k: 'proj', shot: 'needle', dmg: 6.5, cd: 0.34, range: 105, speed: 480, pierce: 1 }],
    up: [
      { n: 'Sugar Rush', d: 'Shoots 30% faster.', c: 160, f: (s) => { w(s).cd *= 0.72; } },
      { n: 'Two Straws', d: 'Double shots that pierce.', c: 220, f: (s) => { w(s).n = 2; w(s).spread = 9; w(s).pierce = 2; } },
    ],
    A: [
      { n: 'Ace Pilot', d: 'Wider patrol, longer range, sees sneaky worms.', c: 430, f: (s) => { s.fly = 58; s.range += 30; w(s).dmg += 7; s.detect = 1; s.hp += 50; } },
      { n: 'Needle Storm', d: 'Also fires needles in 8 directions.', c: 1050, f: (s) => { s.w.push({ k: 'proj', shot: 'needle', dmg: 20, cd: 0.8, range: 130, speed: 420, pierce: 3, n: 8, ring: 1 }); s.hp += 60; } },
      { n: 'Zoomerdactyl', d: 'Fastest thing with wings and teeth.', c: 2750, f: (s) => { s.fly = 80; s.range += 35; w(s).dmg += 30; w(s).n = 3; w(s).cd *= 0.8; w(s, 1).dmg *= 2.2; w(s, 1).n = 12; w(s, 1).cd = 0.6; s.hp += 550; } },
    ],
    B: [
      { n: 'Stormwing', d: 'Lightning that jumps between worms.', c: 450, f: (s) => { s.w.push({ k: 'chain', dmg: 19, cd: 1.15, range: 120, jumps: 3, el: 'zap', ep: 1.6 }); s.hp += 50; s.range += 15; } },
      { n: 'Thunder Buzz', d: 'Jumps to 6 worms and stuns them.', c: 1100, f: (s) => { const q = w(s, 1); q.dmg += 23; q.jumps = 6; q.stun = 0.35; s.hp += 60; s.range += 15; } },
      { n: 'Thunderdactyl', d: 'Weather with an attitude.', c: 2850, f: (s) => { const q = w(s, 1); q.dmg *= 2.5; q.jumps = 11; q.cd = 0.75; s.range += 40; s.fly = 60; s.hp += 550; } },
    ],
    mega: { n: 'Hurricane Hum', d: 'A storm that drinks nectar.', c: 5600, f: (s) => { for (const q of s.w) q.dmg *= 2; s.w.push({ k: 'chain', dmg: 160, cd: 0.7, range: 260, jumps: 14, el: 'zap', ep: 2, stun: 0.3 }); s.range += 80; s.fly = 90; s.hp += 1900; } },
  },
  owl: {
    name: 'Owl', cost: 280, hp: 160, range: 215, trait: 'crit', role: 'Sniper', blurb: 'Hits hard from very far. Spots sneaky worms.', detect: 1, tg: 1,
    w: [{ k: 'snipe', shot: 'talon', dmg: 32, cd: 1.9, range: 215 }],
    up: [
      { n: 'Night Vision', d: 'Sees farther, hits harder.', c: 180, f: (s) => { s.range += 45; w(s).dmg += 18; } },
      { n: 'Sharp Talons', d: 'Cuts through armor.', c: 240, f: (s) => { w(s).ap = 1; w(s).cd *= 0.82; } },
    ],
    A: [
      { n: 'Headhunter', d: 'Double damage to big worms.', c: 480, f: (s) => { w(s).big = 2; w(s).dmg += 30; s.hp += 40; } },
      { n: 'Deadeye', d: 'Whole-map range. Stuns.', c: 1200, f: (s) => { s.range = 1200; w(s).dmg += 80; w(s).stun = 0.5; s.hp += 70; } },
      { n: 'Owlociraptor', d: 'You never hear it coming.', c: 3050, f: (s) => { w(s).dmg *= 1.6; w(s).cd *= 0.72; w(s).hops = 2; s.hp += 650; } },
    ],
    B: [
      { n: 'Spotlight', d: 'Marks worms: everyone hits them 25% harder.', c: 410, f: (s) => { w(s).mark = 5; w(s).cd *= 0.7; s.range += 20; s.hp += 40; } },
      { n: 'Professor Hoot', d: 'Marks groups. Teaches nearby birds to aim farther.', c: 1000, f: (s) => { w(s).hops = 4; w(s).dmg += 24; s.buffRange = 0.15; s.aura = 150; s.hp += 70; } },
      { n: 'Hootoraptor', d: 'Wisdom of an owl, teeth of a raptor.', c: 2750, f: (s) => { w(s).hops = 6; w(s).dmg += 50; w(s).cd *= 0.7; s.buffRange = 0.25; s.buffDmg = 0.15; s.aura = 210; s.range += 60; s.hp += 650; } },
    ],
    mega: { n: "Hoo's Next", d: 'The answer is: everyone.', c: 5600, f: (s) => { w(s).dmg *= 2.4; w(s).hops = 12; w(s).cd = 0.55; w(s).mark = 6; s.range = 1200; s.buffDmg = 0.2; s.aura = 260; s.hp += 1900; } },
  },
  goose: {
    name: 'Goose', cost: 220, hp: 650, range: 84, trait: 'honk', role: 'Tank', blurb: 'Worms nearby have to bite the goose first. Honks them back.', taunt: 118, armor: 0.1, regen: 1.5,
    w: [{ k: 'honk', dmg: 6, cd: 3.4, range: 84, kb: 34, stun: 0.3 }, { k: 'melee', dmg: 8, cd: 0.8, range: 62, n: 1 }],
    up: [
      { n: 'Thick Down', d: 'Much more health.', c: 140, f: (s) => { s.hp += 320; } },
      { n: 'Angry Honk', d: 'Honks harder and more often.', c: 200, f: (s) => { w(s).kb += 18; w(s).cd *= 0.75; w(s).dmg += 8; } },
    ],
    A: [
      { n: 'Bouncer', d: 'Takes a third less damage. Bigger lure.', c: 430, f: (s) => { s.armor = 0.35; s.taunt += 45; s.hp += 450; } },
      { n: 'Iron Goose', d: 'Armor plates bite back.', c: 1050, f: (s) => { s.armor = 0.5; s.thorns = 14; s.hp += 1100; w(s, 1).dmg += 25; } },
      { n: 'Ankylogoose', d: 'Clubs worms flat with its tail.', c: 2700, f: (s) => { s.armor = 0.62; s.thorns = 45; s.hp += 4200; s.taunt += 40; s.regen = 25; w(s, 1).dmg = 130; w(s, 1).n = 6; w(s, 1).range = 90; w(s, 1).kb = 16; } },
    ],
    B: [
      { n: 'Megaphone', d: 'Honk hits a wide area and hurts.', c: 410, f: (s) => { w(s).range = 125; w(s).dmg += 24; w(s).stun = 0.6; s.range = 125; s.hp += 200; } },
      { n: 'Air Horn', d: 'Honk so loud it stops worms cold.', c: 1000, f: (s) => { w(s).range = 160; w(s).dmg += 45; w(s).stun = 1.1; w(s).kb += 24; w(s).cd *= 0.8; s.range = 160; s.hp += 400; } },
      { n: 'Honkasaurus', d: 'The honk heard around the world.', c: 2700, f: (s) => { w(s).range = 215; w(s).dmg *= 2.6; w(s).kb += 34; w(s).cd = 1.5; s.range = 215; s.hp += 2200; } },
    ],
    mega: { n: 'Honkmageddon', d: 'HONK.', c: 5600, f: (s) => { w(s).range = 300; w(s).dmg = 320; w(s).kb = 110; w(s).stun = 1.3; w(s).cd = 1.6; s.range = 300; s.armor = 0.7; s.hp += 7000; s.regen = 60; s.taunt = 210; s.thorns = 90; } },
  },
  dove: {
    name: 'Dove', cost: 230, hp: 170, range: 105, trait: 'love', role: 'Healer', blurb: 'Heals birds around her. Two doves do not stack.',
    w: [{ k: 'heal', amt: 5, pct: 0.01, cd: 1, range: 105 }],
    up: [
      { n: 'Warm Hugs', d: 'Heals more.', c: 150, f: (s) => { w(s).amt += 4; } },
      { n: 'Chicken Soup', d: 'Reaches farther.', c: 200, f: (s) => { s.range += 30; w(s).amt += 2; } },
    ],
    A: [
      { n: 'Field Medic', d: 'Big heal for the most hurt bird.', c: 400, f: (s) => { w(s).burst = 60; w(s).bcd = 6; s.hp += 60; } },
      { n: 'Guardian Angel', d: 'Her big heal also gives a shield.', c: 950, f: (s) => { w(s).burst = 170; w(s).shield = 140; w(s).amt += 6; w(s).pct = 0.015; s.range += 15; s.hp += 120; } },
      { n: 'Mamasaurus', d: 'Nobody hurts her babies.', c: 2650, f: (s) => { w(s).burst = 520; w(s).shield = 420; w(s).bcd = 4.5; w(s).amt += 14; w(s).pct = 0.022; s.range += 40; s.hp += 1100; } },
    ],
    B: [
      { n: 'Pep Talk', d: 'Nearby birds attack 15% faster.', c: 410, f: (s) => { s.buffRate = 0.15; s.aura = 135; s.hp += 50; } },
      { n: 'Love Bomb', d: 'Shoots hearts. Worms in love turn around.', c: 1000, f: (s) => { s.w.push({ k: 'proj', shot: 'heart', dmg: 34, cd: 1.3, range: 140, speed: 260, home: 1, charm: 1.8, pierce: 1, splash: 24 }); s.buffRate = 0.2; s.hp += 80; } },
      { n: 'Cuddlesaurus', d: 'Free hugs. Resistance is useless.', c: 2650, f: (s) => { const q = w(s, 1); q.dmg *= 2.6; q.n = 3; q.spread = 24; q.cd = 0.8; q.charm = 2.4; s.buffRate = 0.32; s.aura = 185; s.range += 35; s.hp += 900; } },
    ],
    mega: { n: 'World Peace', d: 'Peace through overwhelming cuddles.', c: 5600, f: (s) => { w(s).amt += 30; w(s).pct = 0.035; w(s).burst = 1200; w(s).shield = 900; w(s).bcd = 4; s.buffRate = 0.4; s.aura = 260; s.range = 240; s.w.push({ k: 'proj', shot: 'heart', dmg: 170, cd: 0.7, range: 240, speed: 280, home: 1, charm: 2.5, n: 4, spread: 26, splash: 34 }); s.hp += 2600; } },
  },
  penguin: {
    name: 'Penguin', cost: 210, hp: 230, range: 108, trait: 'ice', role: 'Freezer', blurb: 'Snowballs chill worms. Wet worms freeze solid.',
    w: [{ k: 'proj', shot: 'snowball', dmg: 15, cd: 0.85, range: 108, speed: 330, splash: 22, el: 'ice', ep: 2.6 }],
    up: [
      { n: 'Packed Snow', d: 'Harder, bigger snowballs.', c: 130, f: (s) => { w(s).dmg += 6; w(s).splash += 8; } },
      { n: 'Cold Feet', d: 'Chill lasts longer. Throws faster.', c: 200, f: (s) => { w(s).ep += 1.4; w(s).cd *= 0.8; s.range += 12; } },
    ],
    A: [
      { n: 'Blizzard', d: 'Everything around it moves slower.', c: 410, f: (s) => { s.w.push({ k: 'pulse', dmg: 9, cd: 0.8, range: 100, el: 'ice', ep: 1.6 }); s.hp += 90; } },
      { n: 'Deep Freeze', d: 'Freezes everything nearby every 6 seconds.', c: 1050, f: (s) => { w(s, 1).range = 115; w(s, 1).dmg += 14; s.w.push({ k: 'pulse', dmg: 30, cd: 6, range: 115, freeze: 1.5, big: 1 }); s.hp += 160; s.range += 10; } },
      { n: 'Frostosaurus', d: 'Brings its own winter.', c: 2750, f: (s) => { w(s).dmg += 60; w(s).n = 3; w(s).spread = 18; w(s, 1).range = 165; w(s, 1).dmg += 26; w(s, 2).range = 165; w(s, 2).cd = 4.5; w(s, 2).dmg = 130; w(s, 2).freeze = 2; s.range += 35; s.hp += 1100; } },
    ],
    B: [
      { n: 'Icicles', d: 'Sharp icicles fly through whole groups.', c: 400, f: (s) => { w(s).shot = 'icicle'; w(s).dmg += 18; w(s).pierce = 5; w(s).splash = 0; w(s).speed = 460; s.range += 25; s.hp += 60; } },
      { n: 'Avalanche', d: 'Rolls a giant snowball up the path.', c: 1050, f: (s) => { s.w.push({ k: 'roll', shot: 'snowroll', dmg: 110, cd: 5.5, range: 150, speed: 150, sr: 20, life: 3.2, kb: 26, el: 'ice', ep: 3 }); w(s).dmg += 16; s.hp += 110; } },
      { n: 'Avalanchosaurus', d: 'Snow day. Every day.', c: 2750, f: (s) => { w(s).dmg += 60; w(s).n = 3; w(s).spread = 12; const q = w(s, 1); q.dmg = 360; q.sr = 30; q.cd = 3.6; q.kb = 48; q.life = 4.5; s.range += 30; s.hp += 1000; } },
    ],
    mega: { n: 'The Next Ice Age', d: 'Second one is always colder.', c: 5600, f: (s) => { w(s).dmg *= 2.2; w(s).n = 5; w(s).spread = 16; s.w.push({ k: 'pulse', dmg: 260, cd: 5, range: 260, freeze: 2.4, big: 1 }, { k: 'roll', shot: 'snowroll', dmg: 420, cd: 4, range: 260, speed: 170, sr: 34, life: 6, kb: 60, el: 'ice', ep: 4 }); s.range = Math.max(s.range, 230); s.hp += 3000; } },
  },
  firehawk: {
    name: 'Firehawk', cost: 270, hp: 200, range: 86, trait: 'fire', role: 'Flamethrower', blurb: 'Breathes fire on whole crowds. Poop and fire: boom.',
    w: [{ k: 'cone', dmg: 3.4, cd: 0.28, range: 86, arc: 0.72, el: 'fire', ep: 2.2, dot: 4 }],
    up: [
      { n: 'Hotter Coals', d: 'More damage, longer burn.', c: 170, f: (s) => { w(s).dmg += 1.8; w(s).dot += 3; w(s).ep += 0.8; } },
      { n: 'Long Flame', d: 'Flames reach farther.', c: 220, f: (s) => { s.range += 24; } },
    ],
    A: [
      { n: 'Flamethrower', d: 'A wall of fire.', c: 460, f: (s) => { w(s).dmg += 3.4; w(s).arc = 0.6; w(s).cd = 0.2; w(s).dot += 5; s.hp += 60; } },
      { n: 'Blue Flame', d: 'Melts armor right off.', c: 1100, f: (s) => { w(s).dmg += 7.5; w(s).dot += 13; w(s).strip = 2; s.range += 16; s.hp += 110; } },
      { n: 'Pyroraptor', d: 'Its name really means fire thief.', c: 2900, f: (s) => { w(s).dmg *= 3; w(s).dot *= 2.6; w(s).arc = 0.4; s.range += 34; s.hp += 850; } },
    ],
    B: [
      { n: 'Fireballs', d: 'Lobs fire that keeps burning on the ground.', c: 450, f: (s) => { s.w.push({ k: 'lob', shot: 'fireball', dmg: 24, cd: 1.7, range: 160, speed: 300, splash: 36, el: 'fire', ep: 3, dot: 7, fire: 2.6 }); s.range += 50; s.hp += 60; } },
      { n: 'Chili Rain', d: 'Three spicy fireballs at once.', c: 1100, f: (s) => { const q = w(s, 1); q.n = 3; q.spread = 55; q.dmg += 15; q.dot += 9; s.range += 20; s.hp += 90; } },
      { n: 'Meteoraptor', d: 'Dropped a rock on the dinosaurs. Is one now.', c: 2950, f: (s) => { const q = w(s, 1); q.dmg *= 3; q.splash += 24; q.n = 4; q.cd = 1.4; q.dot *= 2; q.fire = 4; s.range += 55; s.hp += 800; } },
    ],
    mega: { n: 'Not The Meteor Again', d: 'History repeats itself. Loudly.', c: 5900, f: (s) => { w(s).dmg *= 2; w(s).dot *= 2; s.w.push({ k: 'lob', shot: 'fireball', dmg: 380, cd: 1.5, range: 1200, speed: 380, splash: 82, el: 'fire', ep: 4, dot: 60, fire: 4, n: 2, spread: 120, far: 1 }); s.range += 40; s.hp += 2300; } },
  },
  pelican: {
    name: 'Pelican', cost: 230, hp: 240, range: 118, trait: 'water', role: 'Water cannon', blurb: 'Soaks worms and pushes them back. Wet worms conduct.',
    w: [{ k: 'proj', shot: 'water', dmg: 12, cd: 1.05, range: 118, speed: 360, splash: 24, el: 'water', ep: 3.5, kb: 9 }],
    up: [
      { n: 'Full Pouch', d: 'Bigger splashes.', c: 140, f: (s) => { w(s).dmg += 7; w(s).splash += 10; } },
      { n: 'Pressure Washer', d: 'Pushes much harder.', c: 200, f: (s) => { w(s).kb += 12; w(s).cd *= 0.84; s.range += 14; } },
    ],
    A: [
      { n: 'Gulper', d: 'Swallows a small worm whole.', c: 430, f: (s) => { s.w.push({ k: 'gulp', lim: 130, dmg: 90, cd: 4.2, range: 92 }); s.hp += 100; } },
      { n: 'Bottomless Beak', d: 'Swallows bigger worms, more often.', c: 1100, f: (s) => { const q = w(s, 1); q.lim = 420; q.dmg = 260; q.cd = 2.6; q.range = 105; s.hp += 180; } },
      { n: 'Gulposaurus', d: 'Two bites. One is for you.', c: 2850, f: (s) => { const q = w(s, 1); q.lim = 1500; q.dmg = 900; q.cd = 1.5; q.n = 2; q.range = 130; w(s).dmg += 45; w(s).splash += 14; s.range += 25; s.hp += 1200; } },
    ],
    B: [
      { n: 'Fire Hose', d: 'A jet that hits everyone in line.', c: 410, f: (s) => { w(s).pierce = 8; w(s).splash = 0; w(s).sr = 9; w(s).cd = 0.36; w(s).dmg += 2; w(s).kb = 8; w(s).speed = 480; s.range += 26; s.hp += 80; } },
      { n: 'Tidal Wave', d: 'Sends a wave up the path.', c: 1050, f: (s) => { s.w.push({ k: 'roll', shot: 'water', dmg: 55, cd: 6, range: 160, speed: 190, sr: 24, life: 3.6, kb: 70, el: 'water', ep: 5, wave: 1 }); w(s).dmg += 9; s.hp += 120; } },
      { n: 'Splashosaurus', d: 'Every day is bath day.', c: 2750, f: (s) => { w(s).dmg += 34; w(s).kb = 13; w(s).n = 3; w(s).spread = 14; const q = w(s, 1); q.dmg = 190; q.cd = 4; q.kb = 120; q.sr = 30; q.life = 5; s.range += 35; s.hp += 1100; } },
    ],
    mega: { n: 'Tsunamisaurus', d: 'Surf is up. So are the worms.', c: 5600, f: (s) => { w(s).dmg *= 2.2; w(s).n = 5; w(s).spread = 16; s.w.push({ k: 'roll', shot: 'water', dmg: 380, cd: 3.4, range: 300, speed: 210, sr: 36, life: 8, kb: 170, el: 'water', ep: 6, wave: 1 }, { k: 'gulp', lim: 3000, dmg: 1500, cd: 1.6, range: 170 }); s.range = Math.max(s.range, 230); s.hp += 3000; } },
  },
  magpie: {
    name: 'Magpie', cost: 300, hp: 150, range: 110, trait: 'cash', role: 'Money bird', blurb: 'Finds shiny things. Worms popped near it pay extra.',
    w: [{ k: 'proj', shot: 'coin', dmg: 7, cd: 1.1, range: 110, speed: 380, pierce: 1 }], income: 12, bonus: 0.15,
    up: [
      { n: 'Shiny Things', d: 'Finds more money.', c: 220, f: (s) => { s.income += 8; } },
      { n: 'Sticky Claws', d: 'Bigger bonus for pops nearby.', c: 260, f: (s) => { s.bonus += 0.15; s.range += 15; } },
    ],
    A: [
      { n: 'Piggy Bank', d: 'Steady money, every few seconds.', c: 560, f: (s) => { s.income += 26; s.hp += 40; } },
      { n: 'Golden Nest', d: 'Even more. Everyone near it gets a cut.', c: 1350, f: (s) => { s.income += 60; s.bonus += 0.15; s.hp += 60; } },
      { n: 'Lootiraptor', d: 'Owns everything the light touches.', c: 3150, f: (s) => { s.income += 170; s.bonus += 0.3; s.range += 40; w(s).dmg = 90; w(s).n = 5; w(s).spread = 16; w(s).cd = 0.6; w(s).pierce = 3; s.hp += 700; } },
    ],
    B: [
      { n: 'Pickpocket', d: 'Steals from the worm bank with every hit.', c: 450, f: (s) => { w(s).steal = 3; w(s).dmg += 9; w(s).cd = 0.8; s.hp += 40; } },
      { n: 'Master Thief', d: 'Steals more. Slippery enough to dodge bites.', c: 1100, f: (s) => { w(s).steal = 8; w(s).dmg += 20; w(s).n = 2; w(s).spread = 12; s.armor = 0.35; s.hp += 90; s.range += 15; } },
      { n: 'Kleptoraptor', d: 'Your wallet is already gone.', c: 2900, f: (s) => { w(s).steal = 14; w(s).dmg += 55; w(s).n = 5; w(s).spread = 14; w(s).cd = 0.55; s.range += 35; s.armor = 0.5; s.hp += 750; } },
    ],
    mega: { n: 'Treasuresaurus Rex', d: 'Rich. Extinct. Unbothered.', c: 5600, f: (s) => { s.income += 320; s.bonus += 0.5; w(s).dmg = 260; w(s).steal = 22; w(s).n = 7; w(s).spread = 14; w(s).pierce = 4; w(s).cd = 0.5; s.range = 230; s.hp += 2200; } },
  },
  parrot: {
    name: 'Parrot', cost: 250, hp: 170, range: 110, trait: 'echo', role: 'Copycat', blurb: 'Copies the attack of the closest bird.', copy: 0.08, reach: 130,
    w: [{ k: 'proj', shot: 'word', dmg: 11, cd: 0.9, range: 110, speed: 260, pierce: 1 }],
    up: [
      { n: 'Good Listener', d: 'Copies better.', c: 170, f: (s) => { s.copy += 0.05; } },
      { n: 'Loud Mouth', d: 'Its own insults hurt too.', c: 200, f: (s) => { w(s).dmg += 10; w(s).splash = 18; s.range += 10; } },
    ],
    A: [
      { n: 'Echo', d: 'Copied attacks come 30% faster.', c: 460, f: (s) => { s.echo = 0.7; s.hp += 60; } },
      { n: 'Hype Bird', d: 'The bird it copies hits 25% harder.', c: 1050, f: (s) => { s.copy += 0.08; s.hype = 0.2; s.hp += 90; } },
      { n: 'Parrotsaurolophus', d: 'Says it louder. And louder.', c: 2750, f: (s) => { s.copy += 0.25; s.echo = 0.5; s.hype = 0.3; s.reach = 190; s.hp += 850; } },
    ],
    B: [
      { n: 'Trash Talk', d: 'Insults so bad that worms stop and cry.', c: 410, f: (s) => { w(s).dmg += 6; w(s).stun = 0.7; w(s).cd *= 0.85; s.hp += 60; } },
      { n: 'Bad Words', d: 'Hits a whole group. Cover your ears.', c: 1000, f: (s) => { w(s).dmg += 13; w(s).splash = 34; w(s).n = 2; w(s).spread = 24; s.range += 20; s.hp += 90; } },
      { n: 'Sassysaurolophus', d: 'Has an opinion about your face.', c: 2700, f: (s) => { w(s).dmg *= 2.4; w(s).n = 4; w(s).stun = 1; w(s).cd = 0.6; w(s).conf = 1; s.copy += 0.08; s.range += 35; s.hp += 850; } },
    ],
    mega: { n: 'The Echo Chamber', d: 'Says it louder. And louder. And louder.', c: 5600, f: (s) => { s.copy += 0.8; s.echo = 0.35; s.hype = 0.6; s.reach = 260; w(s).dmg *= 2.5; w(s).splash = 60; w(s).n = 6; w(s).spread = 22; s.range = 220; s.hp += 2400; } },
  },
};
export const BIRD_IDS = Object.keys(BIRDS);
export const FUSE_COST = 450, FUSE_REACH = 120, MEGA_REACH = 1200, BESTIE_REACH = 80, BIRD_R = 21;
// hybrids level up with one generic upgrade line
export const HYBRID_UP = [{ n: 'Hybrid Vigor', d: 'Both sides hit 45% harder.', c: 500, k: 1.45, hp: 250 }, { n: 'Mad Science', d: 'Another 60% on everything.', c: 1100, k: 1.6, hp: 600 }, { n: 'Freak of Nature', d: 'Nobody should have done this.', c: 2200, k: 1.8, hp: 1400 }];

// the nest: any bird player can pay for it
export const NEST_UP = [
  { n: 'Thick Twigs', d: 'Nest gets 30% more health.', c: 380 },
  { n: 'Angry Mama', d: 'Mama Robin hits three times as hard.', c: 750 },
  { n: 'Thorn Ring', d: 'Worms that bite the nest get hurt.', c: 1500 },
  { n: 'Fortress Nest', d: 'Lots of health and egg bombs.', c: 3000 },
];

// ------------------------------------------------------------------ worms
// bite per bcd seconds, stay = seconds it chews one bird before moving on, aggro = how far it
// leaves the path for a bird, mouth = room it takes around a bird (10 per bird)
export const WORMS = {
  wiggler: { name: 'Wiggler', cost: 15, snack: 0.4, late: 1.4, hp: 185, spd: 41, r: 9, bite: 4.6, bcd: 0.7, nest: 3, armor: 0, aggro: 100, stay: 6, mouth: 1, role: 'Cheap and hungry', blurb: 'Your basic worm. Send a lot.' },
  inchworm: { name: 'Inchworm', cost: 28, hp: 120, spd: 86, r: 7.5, bite: 3.6, bcd: 0.55, nest: 7, armor: 0, aggro: 62, stay: 1.6, mouth: 1, role: 'Runner', blurb: 'Very fast. Heads for the nest.' },
  gummy: { name: 'Gummy Worm', cost: 42, hp: 330, spd: 38, r: 10, bite: 7.5, bcd: 0.75, nest: 4, armor: 0, aggro: 100, stay: 6, mouth: 1, split: 3, role: 'Splits in 3', blurb: 'Pop it and three little ones crawl out.' },
  gummini: { name: 'Gummini', cost: 5, hp: 75, spd: 52, r: 6, bite: 3, bcd: 0.6, nest: 1.5, armor: 0, aggro: 90, stay: 4, mouth: 1, hidden: 1 },
  earworm: { name: 'Earworm', cost: 75, hp: 320, spd: 37, r: 10, bite: 2.6, bcd: 0.9, nest: 2.5, armor: 0, aggro: 80, stay: 5, mouth: 1, song: 112, support: 1, role: 'Slows birds', blurb: 'Its song gets stuck in their heads. Birds attack 30% slower.' },
  doc: { name: 'Doc Worm', cost: 85, hp: 310, spd: 38, r: 10, bite: 0, bcd: 1, nest: 1.5, armor: 0, aggro: 0, stay: 0, mouth: 1, heal: 9, healPct: 0.03, healR: 105, support: 1, role: 'Healer', blurb: 'Heals the worms around it.' },
  hookworm: { name: 'Hookworm', cost: 125, hp: 115, spd: 36, r: 10, bite: 3.2, bcd: 1.5, nest: 6, armor: 0, aggro: 150, stay: 6, mouth: 0, ranged: 1, role: 'Long range', blurb: 'Throws its hook at birds that think they are safe.' },
  nightcrawler: { name: 'Nightcrawler', cost: 100, hp: 310, spd: 50, r: 10, bite: 8, bcd: 0.65, nest: 7, armor: 0, aggro: 105, stay: 6, mouth: 1, sneak: 1, role: 'Sneaky', blurb: 'Birds cannot see it until it bites. Owls can.' },
  silkworm: { name: 'Silkworm', cost: 115, hp: 400, spd: 36, r: 11, bite: 2.6, bcd: 0.9, nest: 2.5, armor: 0, aggro: 70, stay: 4, mouth: 1, silk: 40, silkPct: 0.14, silkR: 110, support: 1, role: 'Gives shields', blurb: 'Wraps the worms around it in silk armor.' },
  tapeworm: { name: 'Tapeworm', cost: 140, hp: 540, spd: 44, r: 9, bite: 8, bcd: 0.6, nest: 6, armor: 1, aggro: 110, stay: 8, mouth: 1, tape: 1, drain: 0.6, role: 'Rides big worms', blurb: 'Jumps on a big worm as extra armor. Alone it drains birds.' },
  boomworm: { name: 'Boom Worm', cost: 180, hp: 230, spd: 58, r: 11, bite: 0, bcd: 1, nest: 80, armor: 0, aggro: 120, stay: 1, mouth: 1, boom: 64, boomR: 78, role: 'Explodes', blurb: 'Runs at a bird and goes off like New Year.' },
  giga: { name: 'Giga Worm', cost: 1150, hp: 3700, spd: 27, r: 26, bite: 36, bcd: 0.9, nest: 45, armor: 5, aggro: 125, stay: 9, mouth: 4, big: 1, role: 'Armored boss', blurb: 'Huge, armored and very hungry.' },
  sandworm: { name: 'Sandworm', cost: 3600, hp: 6800, spd: 62, r: 40, bite: 12, bcd: 0.5, nest: 8, armor: 8, aggro: 0, stay: 0, mouth: 0, big: 1, free: 1, role: 'You drive it', blurb: 'Sleeps until late in the match. Then you drive her with your finger, until she is full.' },
};
export const WORM_IDS = Object.keys(WORMS).filter((k) => !WORMS[k].hidden);
export const MUTATIONS = {
  skin: { name: 'Thick Skin', d: '+20% health per level', perk: 'Level 5: worms regrow', c: [140, 320, 720, 1500, 3000] },
  teeth: { name: 'Sharp Teeth', d: '+16% bite and +8% bite money per level', perk: 'Level 5: venom slows bitten birds', c: [140, 320, 720, 1500, 3000] },
  slime: { name: 'Super Slime', d: '+8% speed per level', perk: 'Level 5: cannot be slowed', c: [120, 280, 620, 1300, 2600] },
};
// what a loaded barrage can add up to. test(count by type, total)
export const BARRAGE = [
  { id: 'conga', n: 'Conga Line', d: '8 or more of the same worm: +20% speed', test: (c) => Object.values(c).some((v) => v >= 8) },
  { id: 'house', n: 'Full House', d: '6 different worms: +25% health', test: (c) => Object.keys(c).length >= 6 },
  { id: 'choir', n: 'Choir', d: '3 Earworms: the song reaches 50% farther', test: (c) => c.earworm >= 3 },
  { id: 'silkroad', n: 'Silk Road', d: 'Silkworm and 8 others: everyone starts with silk', test: (c, n) => c.silkworm >= 1 && n >= 9 },
  { id: 'tape', n: 'Tape Armor', d: 'Tapeworm and a Giga: starts taped up, 50% stronger', test: (c) => c.tapeworm >= 1 && c.giga >= 1 },
  { id: 'health', n: 'Health Plan', d: '2 Docs and a Giga: healing is doubled', test: (c) => c.doc >= 2 && c.giga >= 1 },
  { id: 'boombox', n: 'Boom Box', d: '3 Boom Worms: 40% bigger bangs', test: (c) => c.boomworm >= 3 },
  { id: 'trojan', n: 'Trojan Worm', d: 'Giga and 6 Wigglers: they pop out when it does', test: (c) => c.giga >= 1 && c.wiggler >= 6 },
  { id: 'wormageddon', n: 'Wormageddon', d: '35 worms: all of them rage for 8 seconds', test: (c, n) => n >= 35 },
];
export const QUEUE_MAX = 60;

// ------------------------------------------------------------------ powers (free, cooldown in seconds)
export const POWERS = {
  worms: {
    sic: { name: "Sic 'em", cd: 14, need: 'bird', d: 'Tap a bird. Every worm near it attacks it.', t: 8 },
    rage: { name: 'Rage', cd: 45, d: 'All your worms go 50% faster and bite harder.', t: 6 },
    burrow: { name: 'Burrow', cd: 50, d: 'All your worms dive. Nothing can hit them.', t: 3 },
    mud: { name: 'Mud Bath', cd: 38, need: 'point', d: 'A puddle that heals worms.', t: 7, r: 74 },
    tunnel: { name: 'Surprise Tunnel', cd: 55, need: 'path', d: 'Tap the path. A new hole opens there and your worms pop out of it.', t: 8 },
  },
  birds: {
    rooster: { name: 'Rooster Call', cd: 48, d: 'All your birds attack 50% faster.', t: 7 },
    flyby: { name: 'Poop Storm', cd: 50, need: 'point', d: 'A flock bombs the spot you tap.', r: 112 },
    hug: { name: 'Group Hug', cd: 60, d: 'Heals all your birds by 30%.', pct: 0.3 },
  },
};

// ------------------------------------------------------------------ element combos
export const ELS = ['yolk', 'poop', 'fire', 'water', 'ice', 'zap'];
// dmg grows with the tier of the bird that set it off. r = area. The rest are seconds.
export const REACTIONS = {
  'fire+poop': { id: 'methane', n: 'METHANE BLAST!', dmg: 42, r: 72, d: 'Poop gas plus fire. Big boom.' },
  'poop+water': { id: 'sewer', n: 'SEWER SPLASH!', dmg: 14, r: 78, spread: 'poop', d: 'Acid splashes on everyone near.' },
  'ice+poop': { id: 'popsicle', n: 'POOPSICLE!', dmg: 22, r: 0, freeze: 1.5, d: 'Frozen. Do not lick.' },
  'poop+zap': { id: 'gasspark', n: 'GAS SPARK!', dmg: 26, r: 56, stun: 0.4, d: 'Sparks jump through the stink.' },
  'poop+yolk': { id: 'rotten', n: 'ROTTEN EGG!', dmg: 10, r: 66, weak: 4, d: 'Smells so bad that everything hurts more.' },
  'fire+yolk': { id: 'fried', n: 'FRIED EGG!', dmg: 34, r: 34, dot: 16, d: 'Sizzling. Burns much hotter.' },
  'fire+water': { id: 'steam', n: 'STEAM BATH!', dmg: 26, r: 62, reveal: 4, d: 'Scalds a group and reveals sneaks.' },
  'fire+ice': { id: 'meltdown', n: 'MELTDOWN!', dmg: 30, r: 0, pct: 0.1, strip: 5, d: 'Cracks armor and takes 10% health.' },
  'fire+zap': { id: 'plasma', n: 'PLASMA!', dmg: 46, r: 48, d: 'Too hot to look at.' },
  'ice+water': { id: 'frozen', n: 'FROZEN SOLID!', dmg: 8, r: 0, freeze: 2.2, d: 'A worm ice cube.' },
  'water+zap': { id: 'conduct', n: 'ZAPPED!', dmg: 30, r: 0, chain: 7, d: 'Lightning loves wet worms.' },
  'water+yolk': { id: 'poached', n: 'POACHED!', dmg: 10, r: 52, slow: 3.5, d: 'A sticky, soggy mess. Super slow.' },
  'ice+zap': { id: 'superconduct', n: 'SHORT CIRCUIT!', dmg: 18, r: 58, strip: 5, d: 'Armor stops working.' },
  'ice+yolk': { id: 'froyolk', n: 'FROYOLK!', dmg: 12, r: 44, freeze: 1.2, d: 'Frozen treat. Stuck to the ground.' },
  'yolk+zap': { id: 'scrambled', n: 'SCRAMBLED!', dmg: 16, r: 50, conf: 1.8, d: 'Confused worms walk backwards.' },
};
export const reactionOf = (a, b) => REACTIONS[a < b ? a + '+' + b : b + '+' + a];

// duo attacks: any two different birds that sit side by side become besties
const D = {
  'hen+pigeon': 'Breakfast Disaster', 'hen+woodpecker': 'Egg Cracker', 'hummingbird+hen': 'Egg Beater', 'hen+owl': 'Midnight Snack', 'goose+hen': 'Mother of All Honks', 'dove+hen': 'Mothers Club', 'hen+penguin': 'Egg Nog', 'firehawk+hen': 'Sunny Side Up', 'hen+pelican': 'Poached Special', 'hen+magpie': 'Golden Egg', 'hen+parrot': 'Double Yolk',
  'pigeon+woodpecker': 'Splatter Drill', 'hummingbird+pigeon': 'Dirty Lightning', 'owl+pigeon': 'Bullseye Bombing', 'goose+pigeon': 'Honk and Splat', 'dove+pigeon': 'Toilet Paper', 'penguin+pigeon': 'Brown Snow', 'firehawk+pigeon': 'Hot Mess', 'pelican+pigeon': 'Super Flush', 'magpie+pigeon': 'Dirty Money', 'parrot+pigeon': 'Potty Mouth',
  'hummingbird+woodpecker': 'Needlework', 'owl+woodpecker': 'Knock Knock, Hoo', 'goose+woodpecker': 'Heavy Metal', 'dove+woodpecker': 'Knock on Wood', 'penguin+woodpecker': 'Ice Pick', 'firehawk+woodpecker': 'Match Stick', 'pelican+woodpecker': 'Leaky Roof', 'magpie+woodpecker': 'Vault Cracker', 'parrot+woodpecker': 'Knock Knock Joke',
  'hummingbird+owl': 'Night Flight', 'goose+hummingbird': 'Buzz Kill', 'dove+hummingbird': 'Spark of Love', 'hummingbird+penguin': 'Freezer Burnout', 'firehawk+hummingbird': 'Heat Lightning', 'hummingbird+pelican': 'Shock Wave', 'hummingbird+magpie': 'Electric Bill', 'hummingbird+parrot': 'Static Noise',
  'goose+owl': 'Rude Awakening', 'dove+owl': 'Tough Love', 'owl+penguin': 'Cold Case', 'firehawk+owl': 'Campfire Story', 'owl+pelican': 'Dead in the Water', 'magpie+owl': 'Bounty Hunter', 'owl+parrot': 'Smart Mouth',
  'dove+goose': 'Peace and Noise', 'goose+penguin': 'Cold Shoulder', 'firehawk+goose': 'Hot Temper', 'goose+pelican': 'Bathroom Singer', 'goose+magpie': 'Protection Money', 'goose+parrot': 'Shouting Match',
  'dove+penguin': 'Cold Hands, Warm Heart', 'dove+firehawk': 'Burning Love', 'dove+pelican': 'Bubble Bath', 'dove+magpie': 'Charity Work', 'dove+parrot': 'Sweet Talk',
  'firehawk+penguin': 'Baked Alaska', 'pelican+penguin': 'Ice Bucket Challenge', 'magpie+penguin': 'Frozen Assets', 'parrot+penguin': 'Cold Call',
  'firehawk+pelican': 'Hot Tub', 'firehawk+magpie': 'Money to Burn', 'firehawk+parrot': 'Roasted', 'magpie+pelican': 'Money Laundering', 'parrot+pelican': 'Spit Take', 'magpie+parrot': 'Cash Me Outside',
};
const duoNames = {}; for (const k in D) duoNames[k.split('+').sort().join('+')] = D[k];
export const duoName = (a, b) => duoNames[[a, b].sort().join('+')] || 'Besties';

// hybrid names: front of one bird, back of the other
const PRE = { hen: 'Hen', pigeon: 'Pidge', woodpecker: 'Wood', hummingbird: 'Hummer', owl: 'Owl', goose: 'Goos', dove: 'Dov', penguin: 'Peng', firehawk: 'Fire', pelican: 'Peli', magpie: 'Mag', parrot: 'Par' };
const SUF = { hen: 'hen', pigeon: 'pigeon', woodpecker: 'pecker', hummingbird: 'hummer', owl: 'owl', goose: 'goose', dove: 'dove', penguin: 'guin', firehawk: 'hawk', pelican: 'lican', magpie: 'pie', parrot: 'rot' };
export const hybridName = (a, b) => (PRE[a] + SUF[b]).replace('Pengguin', 'Pengpenguin').replace('Dovowl', 'Dowl').replace('Goosowl', 'Gowl');

// ------------------------------------------------------------------ stats of one bird
const clone = (o) => { const r = {}; for (const k in o) r[k] = o[k]; return r; };
export function upgradesOf(type, spec) { const B = BIRDS[type]; return spec < 0 ? B.up : B.up.concat(spec ? B.B : B.A); }
function base(type, tier, spec, mega) {
  const B = BIRDS[type];
  const s = { hp: B.hp, range: B.range, w: B.w.map(clone), armor: B.armor || 0, taunt: B.taunt || 0, regen: B.regen || 0, thorns: 0, detect: B.detect || 0, fly: B.fly || 0, income: B.income || 0, bonus: B.bonus || 0, copy: B.copy || 0, reach: B.reach || 0, echo: 1, hype: 0, aura: 0, buffRate: 0, buffRange: 0, buffDmg: 0 };
  const list = upgradesOf(type, spec);
  for (let i = 0; i < tier && i < list.length; i++) list[i].f(s);
  if (mega) B.mega.f(s);
  for (const q of s.w) if (q.range < s.range && (q.k === 'lob' || q.k === 'proj' || q.k === 'snipe' || q.k === 'pile' || q.k === 'heal' || q.k === 'cone' || q.k === 'chain')) q.range = s.range;
  return s;
}
// b = { t, tier, spec, mega, t2, spec2, hy }
export function statsOf(b) {
  const s = base(b.t, b.tier, b.spec, b.mega);
  if (b.t2) {
    const q = base(b.t2, 3, b.spec2, 0);
    s.hp = s.hp * 0.85 + q.hp * 0.85; s.range = Math.max(s.range, q.range);
    for (const x of q.w) s.w.push(x);
    for (const k of ['armor', 'taunt', 'regen', 'detect', 'aura', 'buffRate', 'buffRange', 'buffDmg', 'reach', 'hype']) s[k] = Math.max(s[k], q[k]);
    s.income += q.income; s.bonus = Math.max(s.bonus, q.bonus); s.fly = 0; s.copy = 0;
    if (b.t === 'parrot' || b.t2 === 'parrot') for (const x of s.w) x.cd *= 0.72;
    for (let i = 0; i < (b.hy || 0); i++) { const u = HYBRID_UP[i]; s.hp += u.hp; for (const x of s.w) { if (x.dmg) x.dmg *= u.k; if (x.amt) x.amt *= u.k; if (x.burst) x.burst *= u.k; } }
  }
  return s;
}
// money put into a finished bird of this kind (for selling, insurance and land)
export const nextUpgrade = (b, spec) => {
  if (b.t2) return b.hy < HYBRID_UP.length ? HYBRID_UP[b.hy] : null;
  if (b.mega || b.tier >= 5) return null;
  const sp = b.spec >= 0 ? b.spec : b.tier >= 2 ? spec : -1;
  return upgradesOf(b.t, sp)[b.tier] || null;
};
export const fullName = (b) => b.t2 ? hybridName(b.t, b.t2) : b.mega ? BIRDS[b.t].mega.n : b.tier === 0 ? BIRDS[b.t].name : upgradesOf(b.t, b.spec)[b.tier - 1].n;
