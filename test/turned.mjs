// Every screen and a match with the phone sideways, on a tablet and on a laptop.  tools/pw.sh test/turned.mjs
import { phone, done } from '../tools/browser.mjs';
for (const [w, h, ua] of [[844, 340, 'ios'], [740, 320, 'samsung'], [820, 1060, 'ios'], [1280, 720, 'ios']]) {
  const p = await phone({ w, h, ua }), tag = `/tmp/t_${w}`; await p.goto('/'); await p.wait(900); await p.shot(tag + '_title.png');
  await p.eval(() => EB.go('solo')); await p.wait(300); await p.shot(tag + '_solo.png');
  await p.eval(() => { EB.settings.seen = { all: 1 }; EB.startLocal({ map: 'backyard', side: 'birds', level: 1, foes: 1, seed: 7 }); }); await p.wait(600);
  await p.eval(() => { EB.sim.st.P[0].cash = 30000; }); for (const [t, x, y] of [['goose', 200, 470], ['owl', 320, 600], ['hen', 250, 300]]) await p.eval(([t, x, y]) => EB.cmd({ k: 'place', t, x, y }), [t, x, y]); await p.wait(500); await p.shot(tag + '_play.png');
  const c = await p.eval(() => EB.board.toScreen(320, 600)); await p.page.touchscreen.tap(c[0], c[1]); await p.wait(400); await p.shot(tag + '_panel.png');
  console.log(w, 'x', h, await p.eval(() => { const r = document.querySelector('#board').getBoundingClientRect(), d = document.querySelector('#hudbottom').getBoundingClientRect(); return 'board ' + [r.left, r.top, r.width, r.height].map(Math.round).join(' ') + ' | bottom bar ' + [d.left, d.top, d.width, d.height].map(Math.round).join(' ') + ' | sideways scroll ' + (document.documentElement.scrollWidth > innerWidth); }), p.errors.filter((e) => !e.includes('404'))); await p.close();
}
await done(); process.exit(0);
