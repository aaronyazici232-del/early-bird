// One place that gathers all the art.
import { hen } from './hen.js'; import { pigeon } from './pigeon.js'; import { woodpecker } from './woodpecker.js'; import { hummingbird } from './hummingbird.js';
import { owl } from './owl.js'; import { goose } from './goose.js'; import { dove } from './dove.js'; import { penguin } from './penguin.js';
import { firehawk } from './firehawk.js'; import { pelican } from './pelican.js'; import { magpie } from './magpie.js'; import { parrot } from './parrot.js';
import { wiggler } from './wiggler.js'; import * as wa from './worms_a.js'; import * as wb from './worms_b.js';
import * as sa from './scenery_a.js'; import * as sb from './scenery_b.js';
export { nest, robinPortrait, eggIcon, nestIcon } from './nest.js';
export { FX, drawShot, drawZone, drawStatus, drawBeam } from './fx.js';
export const ART = { hen, pigeon, woodpecker, hummingbird, owl, goose, dove, penguin, firehawk, pelican, magpie, parrot };
export const WORM_ART = { wiggler, inchworm: wa.inchworm, gummy: wa.gummy, gummini: wa.gummini, earworm: wa.earworm, doc: wa.doc, hookworm: wa.hookworm, nightcrawler: wa.nightcrawler, silkworm: wb.silkworm, tapeworm: wb.tapeworm, boomworm: wb.boomworm, giga: wb.giga, sandworm: wb.sandworm };
export const SCENERY = { backyard: sa.backyard, dunes: sa.dunes, plaza: sb.plaza, valley: sb.valley };
