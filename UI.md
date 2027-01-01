# Early Bird: UI contract

Phone first, held upright, thumbs only, families with small kids and grandparents. Sizes that must
work: 360x560 (small Samsung with browser bars), 375x553 (iPhone SE), 393x660 and 393x740 (iPhone),
412x780 (big Samsung), plus tablets and desktop (centre a column, max width 560 px, board as large as fits).
A phone turned sideways shows a friendly "turn me upright" card. Safe areas: use --top --bot --lft --rgt.
Read css/base.css (tokens, buttons), js/ui/dom.js (el, face, press, money, mmss), js/main.js (App, Match),
js/data.js (all names, prices, texts), js/sim.js `command()` (every command and its rules).

Look: birds own the sky (sunrise coral, peach, gold, sky blue), worms own the soil (rich browns, pink).
Chunky toy-like controls with dark ink outlines and a lip that sinks. Lilita One for titles, numbers and
buttons, Nunito 800 for text. Big character faces everywhere (face('bird','goose',56,{tier,spec,mega})).
No emoji, no icon fonts: draw small icons as inline SVG or canvas in the same outlined style.
Touch targets at least 44 px. Text at least 13 px. Never rely on colour alone. Text is plain, short,
funny where it can be, never in the way. No em dashes. Player names are untrusted: textContent only.

## app (js/main.js), used by both modules
app.settings {name,color,music,sfx,quality,seen}, app.saveSettings(patch), app.toast(text, kind), app.audio.ui(name)
app.go(screen, params), app.startLocal({map,len,side,level,mates,foes}), app.rematch(swap), app.leave()
app.host() -> code, app.join(code) (rejects {reason:'offline'|'notfound'|'full'}), app.net (see NET.md), app.pause(bool)
app.match {sim, me, players, paused, online, map, len}, app.sim, app.me, app.view (what the renderer shows), app.board
(Renderer: resize(cssW, cssH, dpr), toWorld(clientX, clientY), toScreen(x, y)), app.cmd(command)

## js/ui/menus.js -> export class Menus { constructor(app, root); show(name, params); hide(); lobby(l); status(s) }
Screens: title, solo, online, join{code}, lobby{code}, how, almanac, settings, results{...}. Styles in css/menus.css.

## js/ui/hud.js -> export class Hud { constructor(app, { root, top, stage, bottom, over, canvas }); start(match); stop();
frame(dt); event(ev); layout(); paused(); status(s) }   Styles in css/hud.css.
