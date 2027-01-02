// The key of the scene, for the view of the controls (atwork.js): what is drawn in 3D for the law and the craft he rides now, each with a sample in its own colour and line. A tap takes a thing out of the picture, its words too, and puts it back.
//   partsOf(S, i, set) => [{ id, name, ink, how, now }]     what can be drawn at step i of the log, in the order of the drawing; now: 0 to 1, how much of it is in the picture. The names are those of the scene
//   const key = createLegend({ body, pad, parts(), off: Set, put(off) })     key.button, key.open, key.shut(), key.stand(x, y) puts the button there, key.gone(yes) takes it away
// What is taken out is kept by name. What the laws have in common has one name for all of them; what each draws in its own way ("bite.frame") is taken out for that law alone.
// Which things act changes from moment to moment. Each group is sorted when the key opens and then stands still under his finger: first what has been in the picture in the last RECENT s, then the rest, paler.
import { ACTS, shown } from './acts.js'; import { LAWS } from '../ride/laws.js'; import { viewOf } from './lawview.js'; import { INK } from './scopeview.js'; import { beside, press } from './slowmenu.js'; import { HELP } from './scopescene.js';
import { COURSE, DRIFT, courseView, responseView, enabled, enable } from './watercourse.js';
import { balanceAt, fallView } from './bailview.js';
const PALE = '#f5eddb', RECENT = 6, HZ = 60;
// The marks of a law: [colour, words, line]. ask and got are the same for all
const FRAME = { fan: [['frame', 'Flat, and the most', 'line']], push: [['frame', 'Zero and normal load · 20 ms', 'arrow']], rays: [['frame', 'Compass · down with shore bias', 'dash'], ['ref', 'Drifting reference line', 'dash']], reach: [['frame', 'Leg reference · lateral scale ×3', 'line']], poles: [['frame', 'Square to the wave', 'line'], ['ref', 'His way on the wave', 'line']], circle: [] };
const LINES = { aside: 'line', walks: 'arrow', folds: 'arrow', hips: 'arrow', steps: 'arrow', turns: 'arrow', hand: 'arrow', catch: 'arrow', gives: 'arrow', pumps: 'arrow', beats: 'arrow', pressed: 'arrow', light: 'arrow', feels: 'line', balance: 'ring', helped: 'dash' };
const colour = id => id === 'late' ? INK.goes : id === 'feels' || id === 'slope' ? INK.ref : id === 'nose' ? PALE : HELP.has(id) ? INK.more : INK.less, big = s => s[0].toUpperCase() + s.slice(1);
// A change on the earlier pass can also change the labels we need.
const biteCode = LAWS.find(l=>l.id==='bite').log;
function mixedPair(S, i) {
  const prior=S.previous?.v(i,'law.n'), now=S.v(i,'law.n');
  return Number.isFinite(prior) && Number.isFinite(now) && (prior===biteCode)!==(now===biteCode);
}
// Rebuild an open key only on a change of controls. Crossing a threshold or
// correcting a turn should never replace the row under the second thumb.
export function keyMode(S, i) {
  const has = k => Number.isFinite(S.v(i, k));
  const law = has('law.got') ? S.v(i, 'law.n') || 0 : 0;
  // An option can change the rows without changing the lateral law.
  // A real zero after lifting the thumb is still a live response sample.
  return (S.previous && mixedPair(S,i) ? 536870912 : 0) + (S.previous ? 1048576 : 0) + (has('release.even') ? 2097152 : 0) + law * 1024 + (has('veer.got') ? 1 : 0) + (has('fr.onFeet') ? 2 : 0)
    + (S.v(i, 'law.transfer') > 0 ? 4 : 0) + (has('circle.trial') ? 8 : 0)
    + (has('foil.x') ? 16 : 0) + (has('wing.x') ? 32 : 0) + (S.v(i, 'rope') > 0 ? 64 : 0)
    + (has('lean.got') ? 128 : 0) + (has('press.stride') ? 256 : 0)
    + (has('release.frequency') ? 512 : 0) + (has('mass.active') ? 4194304 : 0)
    + (has('turn.target') ? 8388608 : 0) + (has('thumbTurn.x') ? 16777216 : 0)
    + (S.v(i,'thumbTurn.follow') === 1 ? 33554432 : 0)
    + (has('leg.length') ? 67108864 : 0) + (has('stroke.y') ? 134217728 : 0)
    + (S.v(i,'stroke.separate')===1 ? 268435456 : 0);
}
export function partsOf(S, i, set) {
  const v = id => S.v(i, id), all = [], add = (id, name, ink, how = 'line', now = 1) => all.push({ id, name, ink, how, now }), has = id => Number.isFinite(v(id)), most = id => { let m = 0; for (let j = i; j > Math.max(S.from, i - RECENT * HZ); j--) m = Math.max(m, S.v(j, id) || 0); return m; };
  if (S.previous && responseView(set) && has('release.frequency'))
    add('loop.pass',mixedPair(S,i)
      ? 'Last vs now · Bite lean and dashed aim, pressure on the other pass'
      : v('law.n')===biteCode
      ? 'Last vs now · lean, dashed aim, bank and 100 ms turn'
      : 'Last vs now · bank, pressure and turn over 100 ms',INK.more,'passes');
  const body = fallView(S)?.body();
  if (body && set !== 'chain' && set !== 'fly' &&
      balanceAt(body, i < 0 || i === S.n || i === S.at(body.from) ? body.from : S.time(i)))
    add('fr.balanceLoss','At balance loss · limit, leg and hull contact',INK.less,'limits');
  const acts = law => {
    for (const q of ACTS) {
      // The end stops on the law scale use the same mark as its hold limit.
      const stop = q.id === 'holds' && law && law !== 'bite' && set !== 'board' && (has('law.hi') || has('law.lo'));
      if (!stop && (law ? !shown(q, law, set, v) : !q.foil)) continue;
      if (!has(`act.${q.id}.n`)) continue;
      const strength = q.id === 'late' || q.id === 'nose' ? 1 : Math.min(1, most(`act.${q.id}`) / 0.1);
      add(`act.${q.id}`, big(q.word) + (q.water ? ' (the water)' : ''), colour(q.id), LINES[q.id], strength);
    }
  };
  if (has('veer.got')) {
    const a = v('veer.on');
    if (a > 0) {
      if (v('veer.contact') < 1) add('veer.contact', 'Water contact fading', INK.less, 'dots', a);
      if (v('veer.projection') < 1) add('veer.projection', 'Nose projection fading', INK.less, 'dots', a);
      if (v('veer.contact') * v('veer.projection') > 0) {
        add('veer.way', 'Recent direction on the face', PALE, 'line', a);
        add('veer.rate', 'Turn anticipated from nose rate', INK.goes, 'dots', a);
        add('veer.ask', 'Requested angle ×6', INK.ask, 'line', a);
        add('veer.got', 'Measured angle ×6', INK.got, 'line', a);
        add('veer.raw', 'Steering before limits', INK.ref, 'line', a);
        add('veer.act', 'Steering after limits and transfer', INK.more, 'arrow', a);
        if (v('veer.arm')) add('veer.arm', 'Extra reach of the pulling hand ×6', INK.goes, 'line', a);
      }
    }
    if (!has('lean.got')) return all;
  }
  if (set !== 'fly' && set !== 'chain' && has('stance.x')) {
    const pilot = has('press.stride');
    if (pilot || set === 'feet') add('stance.press', 'Pressure between the feet · reach and lag', INK.got, 'limits');
    if (pilot) {
      add('stance.split', 'Press first · weight and step targets', INK.ask, 'line');
      add('stance.move', 'Foot travel · speed and acceleration limits', INK.more, 'limits');
    }
  }
  const law = LAWS.find(l => l.log === v('law.n'));
  const axes = law && has('law.got') && set !== 'feet' && set !== 'board' && set !== 'fly';
  if (responseView(set) && has('mass.active')) {
    all.push({id:'mass.lean',name:'Lean from fixed point and aim',
      ink:INK.got, how:'lean', now:1, focus:set==='scene'});
    add('mass.rate','Gap change · mass, frame and aim',INK.more,'stages');
    add('mass.roll','Board roll · feet and outside forces',INK.got,'pair');
    add('mass.stops','Pressure · request, stops and result',INK.ask,'stages');
  }
  if (responseView(set) && has('leg.length')) {
    if (has('stroke.y')) add('pump.pad',v('stroke.separate')?'Separate pump · stroke and mean':'Auto pump · weight and mean',INK.ask,'stages');
    add('pump.leg','Leg length · target, speed and reach',INK.got,'limits');
    add('pump.load','Foot pressure · load and release',INK.more,'pair');
  }
  if (responseView(set) && has('turn.target')) {
    if (has('thumbTurn.x'))
      add('twist.pad',v('thumbTurn.follow') ? 'Follow · pad and target' : 'Lead · pad, rate and target',INK.ask,'stages');
    add('twist.solve','Shoulders · target, twist and effort',INK.got,'lean');
    add('twist.couple','Torque at the feet · requested and given',INK.more,'limits');
  }
  if (axes) {
    add('fr.axes', 'Surface frame · s_x projected nose, s_y right, −s_z outward', PALE);
    if(courseView(set) && has('mass.active'))
      add('mass.axes','Board frame · b_x nose, b_y right, −b_z up',INK.got);
    add('fr.P', 'P · hull force, 20 ms', INK.got, 'arrow');
  }
  if (responseView(set) && has('release.frequency')) {
    if (has('release.even')) add('release.return','Thumb lift · edge and time left',INK.ask,'stages');
    add('release.aim','Rail request → aim',INK.goes,'stages');
    add('release.drive','Aim · pull, damping and limit',INK.more,'limits');
  }
  if (responseView(set) && has('release.one')) {
    add('release.feet','Across the deck · pressure and hip',INK.got,'pair');
    add('motion.gap','Rider to aim · gap and loads',INK.got,'pair');
    add('motion.split','Rider from feet + moving aim · right is positive',INK.more,'stages');
  }
  if (law && axes) {
    if (courseView(set) && !has('fr.onFeet')) {
      add(COURSE,'Rider through water · turn in 0.1\u00a0s · deck bank (+\u00a0right)',INK.more,'arrow');
      add(DRIFT,'Velocity triangle · across in m/s (+ right) · through water + flow = ground',INK.goes,'arrow');
    }
    if (has('law.use') && has('law.near'))
      add('fr.demand', 'Edge requested · 80–120% of hold, now and after 150 ms', INK.less, 'pair');
    if (Math.abs(v('fr.railRaw')) > 0 || Math.abs(v('fr.railCue')) > 0)
      add('fr.railCue', 'Rail warning · raw and filtered', INK.less, 'pair');
    if (has('fr.rawx')) {
      add('fr.sample', 'Contact normal and raw force', INK.ref, 'dots');
      add('fr.feel', 'Force felt, 100 ms', INK.goes, 'dots');
    }
    if (has('fr.bend')) {
      add('fr.flow', 'Tail · water, surface now and next', INK.ref, 'stages');
      add('fr.inertia', 'Nose · load, limit, 0.6 s average', INK.goes, 'stages');
    }
    if (law.id === 'curve' && has('circle.trial')) {
      if (has('circle.speed')) add('curve.ref', 'Rider speed and full circle now', INK.ref, 'dash');
      add('curve.frame', has('circle.speed') ? 'Full circle · 0.30 s rider speed' :
        has('circle.mean') ? 'No contact · last circle held' : 'No contact · board speed', PALE, 'line');
    }
    if (has('fr.onFeet')) add('fr.rise', 'Roll error · hands, blend, feet', INK.goes, 'stages');
    if (has('fr.gapRate')) add('fr.gap', v('fr.vertical') < 0.3 ? 'Clearance rate · 0.3 limit active' : 'Clearance rate · raw and felt', INK.goes, 'pair');
    if ((law.id === 'curve' || law.id === 'accel') && has('fr.feltLoad')) add('fr.cap', 'Load before and after limits', INK.less, 'limits');
    if (law.id === 'accel' && has('law.hold') && has('law.holds'))
      add('fr.capacity', 'Full push · now and after 150 ms smoothing', INK.less, 'limits');
    if (law.id === 'curve' && has('fr.rawCurve')) add('fr.rawCurve', 'Rail at contact, before 20 ms smoothing', INK.ref, 'dash');
    if (law.id === 'curve' && v('fr.curveSpeed') < 3) add('fr.floor', 'Speed and 3 m/s gauge floor', INK.less, 'limits');
    if (law.id !== 'bite' && law.id !== 'line') add('fr.edge', 'Edge, from −s_z to P', INK.got, 'two'); add('fr.aim', 'Target lean', INK.goes); add('fr.body', 'Lean from pressure to rider', INK.got); add(`${law.id}.got`, law.id==='press' ? 'Water equivalent · 20 ms ×3' : 'Got', INK.got);
    if (law.id==='line' && has('law.soon'))
      add('line.more','Heading estimate · 0.3 s',INK.more,'dash');
    if (law.id==='press' && has('mass.active')) add('press.more','Body from stance · across the face ×3',INK.more);
    add(`${law.id}.ask`, law.id==='press' ? 'Asked · reach ×3' : 'Asked', INK.ask); for (const m of viewOf(law.id).marks) for (const [k, name, how] of FRAME[m]) add(`${law.id}.${k}`, name, k === 'ref' ? INK.ref : PALE, how); acts(law.id); return all; }
  if (set === 'feet' && law?.id === 'curve' && has('fr.frameDelta')) {
    add('fr.moving', 'Lean error rate · estimate, frame correction, measured, reflex', INK.goes, 'stages');
    add('fr.support', 'Hip ±90 Nm · leg load before and after', INK.got, 'pair');
  }
  if (set === 'feet' && law?.id === 'accel' && has('fr.hipWeight')) {
    add('fr.rates', 'Lean error rate · estimate, measured, reflex', INK.goes, 'stages');
    add('fr.pressRate', 'Rate contribution · pressure and hip', INK.more, 'arrow');
    add('fr.hipRate', 'Hip torque · asked, delivered, rate term', INK.got, 'pair');
  }
  if (law && has('law.got') && set === 'board') acts(law.id); add('lean.got', 'Lean he has', INK.got); add('lean.ask', 'Lean asked', INK.ask); add('lean.goes', 'Lean he goes for', INK.goes); add('lean.frame', 'No turn', PALE); add('lean.ref', 'Square to the water', INK.ref, 'dash'); if (has('used.got')) add('edge', 'Edge used', INK.got, 'arrow'); if (set === 'feet' && has('across.lo')) add('feet', 'Where his feet press', PALE, 'ring'); add('way', 'His way, the next 2\u00a0s', INK.got, 'two'); if (v('rope') === 2 && has('place.x')) add('place', 'The place he makes for', INK.ask, 'dots');
  if (has('foil.x') && set !== 'board') { if (has('depth.got')) add('depth', 'Depth of the foil', INK.got, 'two'); if (Math.hypot(v('wing.x'), v('wing.y'), v('wing.z')) > 0) add('wing', 'Pull of the wing', INK.got, 'arrow'); acts(); } return all;
}
const sample = (c, how) => { const l = (y, c, more = '') => `<path d="M3 ${y}H31" stroke="${c}" ${more}/>`; return `<svg viewBox="0 0 34 16" aria-hidden="true" fill="none" stroke-width="3.4" stroke-linecap="round">${how === 'passes' ? l(5, c, 'stroke-dasharray="4 4"') + l(11, INK.got) : how === 'stages' ? l(2, INK.ref) + l(8, INK.less) + l(14, INK.goes) : how === 'limits' || how === 'lean' ? l(5,INK.ask)+l(11,INK.got) : how === 'pair' ? l(5, INK.ref) + l(11, c) : how === 'ring' ? `<circle cx="17" cy="8" r="5.6" stroke="${c}" stroke-width="2.6"/>` : how === 'arrow' ? `<path d="M3 8H21" stroke="${c}"/><path d="M20 2.4L31 8L20 13.6Z" fill="${c}"/>` : how === 'dash' ? l(8, c, 'stroke-dasharray="4.5 7"') : how === 'two' ? l(5, INK.ask) + l(11, c) : how === 'dots' ? l(8, c) + `<circle cx="28" cy="8" r="5" fill="${c}"/>` : l(8, c)}</svg>`; };
// Group only the marks offered by partsOf. A trailing dot includes a family.
// The law's own references, requests and results stay together in Steering.
const groups = [
  ['balance', 'Balance', ['fr.aim','fr.body','mass.lean','mass.rate','fr.balanceLoss','lean.','act.balance','act.catch','act.hips','act.folds','act.hand']],
  ['roll', 'Roll & axes', ['fr.axes','mass.axes','mass.roll','fr.rise']],
  ['shoulder', 'Shoulders', ['twist.','act.turns']],
  ['pump', 'Pump', ['pump.','act.strokes','act.braces']],
  ['path', 'Path & speed', [COURSE,DRIFT,'way','place','loop.pass']],
  ['steer', 'Steering', []],
  ['response', 'Rail response', ['release.','motion.']],
  ['grip', 'Rail grip', ['fr.demand','fr.railCue','fr.capacity','fr.rawCurve','act.holds','act.cap','act.grip','act.runs','act.slips']],
  ['feet', 'Feet & pressure', ['feet','stance.','mass.stops','fr.moving','fr.support','fr.rates','fr.pressRate','fr.hipRate','act.aside','act.steps','act.walks','act.reach','act.skids']],
  ['water', 'Water & load', ['fr.P','fr.sample','fr.feel','fr.flow','fr.inertia','fr.gap','fr.cap','fr.floor','act.light','act.pressed','act.feels','act.slope','act.nose']],
  ['paddle', 'Paddling', ['veer.']],
  ['foil', 'Foil & wing', ['depth','wing','act.stalls','act.airs','act.pumps','act.beats','act.lets','act.gives']]
];
const groupOf = id => groups.find(([,,keys]) =>
  keys.some(k => k.endsWith('.') ? id.startsWith(k) : id === k))?.[0] ?? 'steer';

export function createLegend({ body, pad, parts, off, put }) {
  const make = (cls, says) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.ariaLabel = says; return b; };
  const button = make('btn', 'What is drawn in the scene: show or hide'), list = document.createElement('div'); button.id = 'atworkkey'; button.hidden = true; button.dataset.noRide = list.dataset.noRide = ''; button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke-width="3" stroke-linecap="round"><path d="M4 6H9" stroke="${INK.ask}"/><path d="M4 12H9" stroke="${INK.got}"/><path d="M4 18H9" stroke="#45c79a"/><path d="M14 6H20M14 12H20M14 18H20" stroke="currentColor" stroke-width="2.2"/></svg>`; list.className = 'viewlist keylist'; list.hidden = true; list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'What is drawn in the scene'); list.id = 'atwork-legend'; button.setAttribute('aria-controls', list.id); button.setAttribute('aria-expanded', 'false'); body.append(button, list);
  let bounds = null;
  // Opening a section is local navigation. Only a change of the drawing
  // writes the preferences and the ride log, once even for a whole group.
  const expanded = new Set();
  let open = false, mode = -1, angles = false;
  const shut = () => {
    if (!open) return;
    open = angles = false;
    bounds = null;
    body.classList.remove('showKey');
    list.hidden = true;
    list.classList.remove('on');
    button.setAttribute('aria-expanded','false');
  };
  const fill = () => {
    const P = parts();
    // A solo look leaves the player's full set of switches intact. Record
    // this like any other mark so pausing or filming sees the same choice.
    const focus = P.some(p=>p.focus);
    const balanceOnly = focus && enabled(off,'mass.focus');
    const rollOnly = focus && !balanceOnly && enabled(off,'mass.rollFocus');
    const solo = balanceOnly || rollOnly;
    const pump = P.some(p=>p.id==='pump.leg');
    const stroke = P.find(p=>p.id==='pump.pad');
    const legView = pump && !solo && enabled(off,'pump.only');
    const clearViews=()=> {
      for(const id of ['twist.only','twist.inputOnly','twist.boardOnly',
            'pump.only','pump.inputOnly','pump.loadOnly','mass.focus','mass.rollFocus'])enable(off,id,false);
    };
    const pumpView=what=>{
      if(!open)return;
      clearViews();
      enable(off,'pump.only',!!what);
      enable(off,'pump.inputOnly',what==='pad');
      enable(off,'pump.loadOnly',what==='load');
      put(); fill(); list.scrollTop=0; place();
    };
    const legs=()=>{
      const caption=legView?'Restore layers':'Pump only';
      const b=make('balance-key pump-key',caption);
      b.dataset.focus='pump';
      b.innerHTML='<svg width="36" height="28" viewBox="0 0 36 28" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">'+
        '<path d="M11 4L23 12L15 23" stroke="#ffc064" stroke-width="3"/>'+
        '<path d="M5 24L31 21M11 3L15 22" stroke="#dfeeea" stroke-width="1.5"/>'+
        '<path d="M29 5V15M26 8L29 5L32 8" stroke="#81bdff" stroke-width="2"/></svg>';
      b.append(legView?caption:'Only'); press(b,()=>pumpView(legView?'':'leg'));return b;
    };
    if(legView) {
      const what=stroke && enabled(off,'pump.inputOnly')?'pad':enabled(off,'pump.loadOnly')?'load':'leg';
      const bar=document.createElement('div');bar.className='twist-views';
      for(const [id,label] of [['pad','Pad'],['leg','Leg'],['load','Feet']]) {
        if(!stroke&&id==='pad')continue;
        const b=make('turn-view',label);
        b.textContent=label;b.dataset.pump=id;
        b.setAttribute('aria-pressed',String(what===id));
        press(b,()=>pumpView(id));bar.append(b);
      }
      const key=document.createElement('div');
      key.className='balance-guide twist-guide';
      key.innerHTML=what==='pad' ?
        '<div><b>'+ (stroke?.name.startsWith('Separate')?'Separate':'Auto')+'</b> · pad and mean</div><div>Up stretches, down folds</div>' :
        what==='load'?'<div><b>Gold</b> · pressure on deck</div><div>No load, no pressure dot</div>' :
        '<div>Blue aim · <b>gold length</b></div><div>Coral marks a limit</div>';
      list.replaceChildren(legs(),bar,key);button.classList.add('some');return;
    }
    const shoulder = focus && P.some(p=>p.id==='twist.solve');
    const hand = P.find(p=>p.id==='twist.pad');
    const lead = hand?.name.startsWith('Lead');
    const view = shoulder && !solo && enabled(off,'twist.only');
    const show = what => {
      if(!open) return;
      clearViews();
      enable(off,'twist.only',!!what);
      enable(off,'twist.inputOnly',what==='pad');
      enable(off,'twist.boardOnly',what==='couple');
      put(); fill(); list.scrollTop=0; place();
    };
    const turn = () => {
      const caption = view ? 'Restore layers' : 'Shoulders only';
      const b=make('balance-key twist-key',caption);
      b.dataset.focus='shoulder';
      b.innerHTML='<svg width="36" height="28" viewBox="0 0 36 28" aria-hidden="true" fill="none" stroke-linecap="round">'+
        '<path d="M5 17L31 11" stroke="#ffc064" stroke-width="3"/>'+
        '<path d="M7 8L29 20" stroke="#81bdff" stroke-width="2"/>'+
        '<circle cx="18" cy="14" r="3" fill="#f4ecdc"/>'+
        '<path d="M6 22Q16 29 28 23" stroke="#dfeeea" stroke-width="1.4"/></svg>';
      b.append(view?caption:'Only');
      press(b,()=>show(view?'':'solve'));
      return b;
    };
    if(view) {
      const what=hand && enabled(off,'twist.inputOnly') ? 'pad' :
        enabled(off,'twist.boardOnly') ? 'couple' : 'solve';
      const bar=document.createElement('div');
      bar.className='twist-views';
      const option=(id,label)=>{
        const b=make('turn-view',label);
        b.textContent=label;
        b.dataset.turn=id;
        b.setAttribute('aria-pressed',String(what===id));
        press(b,()=>show(id));
        bar.append(b);
      };
      if(hand)option('pad','Pad');
      option('solve','Twist');
      option('couple','Feet');
      const key=document.createElement('div');
      key.className='balance-guide twist-guide';
      key.innerHTML=what==='pad' ? (lead ?
        '<div><b>Gold</b> aim · green speed</div><div>Coral limits · ±4/s</div>' :
        '<div><b>Gold</b> follows the pad</div><div>Full pad turns 10.5°</div>') :
        what==='couple' ? '<div>Torque about the leg</div><div>+ turns the board left</div>' :
        '<div><b>Twist</b> and <b>target</b></div><div>↓ Spin about world down</div>';
      list.replaceChildren(turn(),bar,key);
      button.classList.add('some');
      return;
    }
    let header;
    const pages = (features, withAngles) => {
      features.className='key-features';
      features.id='key-features';
      if (!withAngles) { list.replaceChildren(features); return; }
      const panel=document.createElement('div');
      panel.className=panel.id='key-angles';
      const choices=document.createElement('div');
      choices.className='key-pages';
      header=choices;
      let featureTop=0;
      const layers=make('key-page','Features panel'), bands=make('key-page','Angle bands panel');
      layers.textContent='Features';
      bands.textContent='Angle bands';
      layers.setAttribute('aria-controls',features.id);
      bands.setAttribute('aria-controls',panel.id);
      const select=()=>{
        features.hidden=angles;
        panel.hidden=!angles;
        layers.setAttribute('aria-expanded',!angles);
        bands.setAttribute('aria-expanded',angles);
      };
      for (const b of [layers,bands]) press(b,()=>{
        if (!open) return;
        if (angles===(b===bands)) return;
        if (!angles) featureTop=list.scrollTop;
        angles=b===bands;
        select(); place();
        list.scrollTop=angles ? 0 : featureTop;
      });
      choices.append(layers,bands);
      // This is a drawing preference. It never selects a measurement.
      const toggle=make('angle-key','Angle bands');
      toggle.dataset.angles='bands';
      toggle.innerHTML='<svg width="32" height="26" viewBox="0 0 28 22" aria-hidden="true">'+
        '<defs><linearGradient id="angle-tints"><stop stop-color="#83c7ff"/><stop offset="1" stop-color="#ffc064"/></linearGradient></defs>'+
        '<path d="M3 5Q14 -1 25 5L14 20Z" fill="url(#angle-tints)" class="angle-fill"/>'+
        '<path d="M3 5Q14 -1 25 5" stroke="url(#angle-tints)" fill="none" stroke-width="2.4"/>'+
        '<path d="M14 20L2 4" stroke="#83c7ff" stroke-width="1.5"/><path d="M14 20L26 4" stroke="#ffc064" stroke-width="1.5"/></svg>';
      const label=document.createElement('span'), hint=document.createElement('p');
      hint.id='key-angle-help';
      hint.textContent='Off shows narrow gradient arcs. On widens them into translucent fills.';
      toggle.setAttribute('aria-describedby',hint.id);
      toggle.append(label);
      const tag='+angle.bands';
      const update=()=>{
        const on=off.has(tag);
        toggle.setAttribute('aria-pressed',on);
        label.textContent='Angle bands · '+(on?'On':'Off');
      };
      press(toggle,()=>{
        if (!open) return;
        if (off.has(tag)) off.delete(tag); else off.add(tag);
        update(); put();
      });
      panel.append(toggle,hint);
      update(); select();
      list.replaceChildren(choices,features,panel);
    };
    const spotlight=roll => {
      const caption=solo ? 'Restore layers' : roll ? 'Roll only' : 'Balance only';
      const b=make('balance-key',caption);
      const emblem=roll ?
        '<path d="M4 16A15 15 0 0 1 29 9" stroke="#ffc064" stroke-width="3"/>' +
        '<path d="M10 16A9 9 0 0 1 22 8" stroke="#b9c4c8" stroke-width="2"/>' +
        '<path d="M3 24L32 17M18 20V3" stroke="#dfeeea" stroke-width="1.5"/>' +
        '<circle cx="18" cy="20" r="2.7" fill="#f4ecdc"/>' +
        '<circle cx="29" cy="9" r="2.7" fill="#ffc064"/>' :
        '<path d="M18 24V3M6 25l23-3" stroke="#dfeeea" stroke-width="1.5"/>' +
        '<path d="M18 24L8 6" stroke="#6caffc" stroke-width="3"/>' +
        '<path d="M18 24L26 5" stroke="#ffc064" stroke-width="3"/>' +
        '<path d="M11 11Q17 7 24 10" stroke="#f4ecdc" stroke-width="1.5"/>' +
        '<circle cx="18" cy="24" r="2.8" fill="#f4ecdc"/>';
      b.innerHTML='<svg width="36" height="28" viewBox="0 0 36 28" aria-hidden="true" fill="none" stroke-linecap="round">'+emblem+'</svg>';
      b.dataset.focus=roll?'roll':'balance';
      b.append(solo?caption:'Only');
      press(b, () => {
        if (!open) return;
        clearViews();
        enable(off,'mass.focus',!solo && !roll);
        enable(off,'mass.rollFocus',!solo && roll);
        put();
        fill();
        list.scrollTop=0;
        place();
      });
      return b;
    };
    const features=document.createElement('div');
    if (solo) {
      const key=document.createElement('div');
      key.className='balance-guide';
      key.innerHTML=rollOnly ?
        '<div><b>Feet</b> and outside forces</div>' +
        '<div>+ lowers the right rail</div>' +
        '<div>Gyro and yaw count too</div>' +
        '<div>Compare arc angles</div>' :
        '<div>● Stance　○ Fixed</div>' +
        '<div><i></i><b>Lean</b> · <b>Aim</b> from face</div>' +
        '<div><span style="color:#6caffc">◇</span> Accepted request</div>' +
        '<div><i class="now"></i>Contact　<i class="rail"></i>Right rail</div>';
      features.append(spotlight(rollOnly),key);
      pages(features,balanceOnly);
      button.classList.add('some');
      return;
    }
    const shortcuts = {};
    if (focus) { shortcuts.balance=spotlight(false); shortcuts.roll=spotlight(true); }
    if (shoulder) shortcuts.shoulder=turn();
    if (pump) shortcuts.pump=legs();

    const marks=[];
    const grouped=new Map();
    const total=document.createElement('span');
    const count=items => items.reduce((n,p)=>n+Number(enabled(off,p.id)),0);
    const mark=()=>{
      for (const update of marks) update();
      total.textContent=grouped.size+(grouped.size===1?' group':' groups')+'\n'+count(P)+' of '+P.length+' on';
      button.classList.toggle('some',P.some(p=>off.has(p.id)));
    };
    const change=(items, on)=>{
      if (!open) return;
      for (const p of items) enable(off,p.id,on);
      mark(); put();
    };
    const every=(name,on)=>{
      const b=make('every',on?'Show all features':'Show none');
      b.textContent=name;
      press(b,()=>change(P,on));
      return b;
    };
    const tools=document.createElement('div');
    tools.className='key-tools';
    tools.append(every('All',true),every('None',false),total);
    features.append(tools);

    const row=p=>{
      const b=make(p.now<.5?'part rest':'part',p.name);
      b.dataset.signal=p.id;
      b.innerHTML=sample(p.ink,p.how);
      const label=document.createElement('span');
      const split=p.name.indexOf(' · ');
      label.textContent=split<0?p.name:p.name.slice(0,split);
      if (split>=0) label.append(Object.assign(document.createElement('small'),{textContent:p.name.slice(split)}));
      b.append(label);
      marks.push(()=>b.setAttribute('aria-pressed',enabled(off,p.id)));
      press(b,()=>change([p],!enabled(off,p.id)));
      return b;
    };
    for (const p of P) {
      const id=groupOf(p.id);
      if (!grouped.has(id)) grouped.set(id,[]);
      grouped.get(id).push(p);
    }
    for (const [id,name] of groups) {
      const items=grouped.get(id);
      if (!items) continue;
      const head=document.createElement('div'), detail=document.createElement('div');
      head.className='key-group';
      detail.className='key-items';
      detail.id='key-items-'+id;
      detail.setAttribute('role','group');
      detail.setAttribute('aria-label',name);
      const reveal=make('key-reveal',name), toggle=make('key-toggle',name+' layers');
      reveal.dataset.group=id;
      reveal.textContent=name;
      reveal.setAttribute('aria-controls',detail.id);
      toggle.dataset.toggle=id;
      marks.push(()=>{
        const n=count(items);
        toggle.setAttribute('aria-pressed',n===0?'false':n===items.length?'true':'mixed');
        toggle.textContent=n+'/'+items.length;
        toggle.ariaLabel=name+' layers, '+n+' of '+items.length+' on';
      });
      press(toggle,()=>change(items,count(items)!==items.length));
      const disclose=()=>{
        detail.hidden=!expanded.has(id);
        reveal.setAttribute('aria-expanded',!detail.hidden);
      };
      press(reveal,()=>{
        if (!open) return;
        if (detail.hidden) expanded.add(id); else expanded.delete(id);
        disclose(); place();
        if (!detail.hidden) {
          // When opening the last visible row, make room for its first item.
          const r=head.getBoundingClientRect(), pane=list.getBoundingClientRect();
          const inset=list.classList.contains('key-roomy') ? header?.offsetHeight||0 : 0;
          const first=detail.firstElementChild?.getBoundingClientRect().height||48;
          list.scrollTop+=Math.max(0,Math.min(r.top-pane.top-inset-5,r.bottom+first+5-pane.bottom));
        }
      });
      disclose();
      head.append(reveal);
      if (shortcuts[id]) head.append(shortcuts[id]);
      head.append(toggle);
      detail.append(...items.filter(p=>p.now>=.5).map(row));
      const rest=items.filter(p=>p.now<.5);
      if (rest.length) detail.append(Object.assign(document.createElement('p'),
        {textContent:'Only while active'}),...rest.map(row));
      features.append(head,detail);
    }
    pages(features,P.some(p=>p.id==='fr.body'||p.id==='mass.lean'));
    mark();
  };
  // On a page that lies in the column at the edge, with the edge of his speed or of Bail, where the plots stand; on one that is upright in the sky, as wide as it goes. So he is in sight, and never over a notch. What does not go in scrolls
  const edge = () => { const W = innerWidth, s = document.getElementById('speed')?.getBoundingClientRect(), b = button.getBoundingClientRect(); return [s?.width && s.left < 0.3 * W ? s.left : b.left, b.right]; };
  const place = () => {
    const B = button.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    const c = getComputedStyle(list), side = s => Math.max(8, parseFloat(s) || 0);
    let l = side(c.scrollMarginLeft), r = W - side(c.scrollMarginRight);
    const foot = H - side(c.scrollMarginBottom), high = B.top - 8 - side(c.scrollMarginTop);
    let top = B.bottom + 8;
    const low = foot - top, down = low >= Math.min(300, high);
    // While paused the pads are gone. Keep an exposed strip for orbiting
    // below the panel instead of reserving the entire steering area.
    const room=down ? low : high;
    const portrait=body.classList.contains('paused')
      ? room-Math.max(96,.19*H)
      : .38*H-top;
    let height=W>H ? room : Math.min(room,Math.max(170,portrait));
    // In portrait the stack above the steering thumb can overlap the key.
    // Leave it reachable on either side, even with the law beside the clock.
    if (W <= H && down && !body.classList.contains('paused')) {
      const tools = document.getElementById('tools')?.getBoundingClientRect();
      if (tools?.width && tools.top < top + height + 8 && tools.bottom > top) {
        const room = tools.top - top - 8;
        if (room >= 148) height = room;
        else {
          if (tools.left + tools.right > W) r = Math.min(r,tools.left - 8);
          else l = Math.max(l,tools.right + 8);
          const law = document.getElementById('law')?.getBoundingClientRect();
          if (law?.width && law.right > l && law.left < r && law.bottom + 8 > top) {
            height = Math.max(148,height - (law.bottom + 8 - top));
            top = law.bottom + 8;
          }
        }
      }
    }
    // Keep the live key above BOTH hands. The usual left column is
    // also where the stroke (or mirrored steering) and Bail now live.
    const split = W > H && down && body.classList.contains('pump-pads') &&
      !body.classList.contains('paused');
    if (split) {
      const pads = parseFloat(body.style.getPropertyValue('--pads')) || 0;
      const bail = document.querySelector('.act.bail')?.getBoundingClientRect();
      const pause = document.querySelector('#pause.by-bail')?.getBoundingClientRect();
      let edge = Math.min(H - pads, bail?.width ? bail.top : H);
      if (pause?.width && pause.top < edge) {
        // Above the pair on a tablet, beside Pause on short phones.
        if (pause.top - top >= 60) edge = pause.top;
        else l = Math.max(l,pause.right + 8);
      }
      height = Math.min(height,Math.max(52,Math.floor(edge - top - 4)));
    }
    list.classList.toggle('compact-pads',split && height<160);
    list.classList.toggle('key-roomy',height>=220);
    list.style.maxWidth = Math.floor(r-l)+'px';
    list.style.maxHeight = Math.round(Math.min(height,down ? foot-top : high))+'px';
    const w = list.offsetWidth, h = list.offsetHeight;
    const x = W <= H ? B.left : B.left + B.width / 2 < W / 2 ? edge()[0] : edge()[1] - w;
    bounds = { x: Math.round(Math.max(l, Math.min(r - w, x))), y: Math.round(down ? top : B.top - 8 - h), w, h };
    list.style.left = bounds.x+'px'; list.style.top = bounds.y+'px';
    body.style.setProperty('--key-y', Math.round(B.top)+'px');
    list.classList.add('on');
  };
  press(button, () => { if (open) return shut(); fill(); open = true; body.classList.add('showKey'); list.hidden = false; list.scrollTop = 0; button.setAttribute('aria-expanded', 'true'); place(); }); beside({ open: () => open, mine: e => {
    if (list.contains(e) || button.contains(e)) return true;
    // The key is a second control surface. A thumb can steer while the other
    // scrolls the key or turns the camera. Other menus still dismiss the key.
    const el = e;
    return !!el.closest?.('#pause, #resume, #gl, #stage, #atwork, .pad');
  }, pad, keepOnPad: true, close: shut });
  return { button, mode(next) {
    if (mode === next) return;
    mode = next;
    if (!open) return;
    const top = list.scrollTop;
    fill();
    list.scrollTop = top;
  }, get bounds() { return bounds; }, get open() { return open; }, shut, stand(x, y) {
    // A short landscape screen wraps the inspection tabs onto a second
    // row. Leave the actual Resume target clear, even at its outer rim.
    if (body.classList.contains('paused') && innerWidth>innerHeight) {
      const r=document.getElementById('resume')?.getBoundingClientRect(), size=button.offsetWidth||44;
      if (r && r.width && x<r.right+6 && x+size>r.left-6 &&
          y<r.bottom+6 && y+size>r.top-6 && r.left>=size+118)
        x=r.left-size-8;
    }
    const l = `${Math.round(x)}px`, t = `${Math.round(y)}px`; if (button.style.left !== l) button.style.left = l; if (button.style.top !== t) button.style.top = t; if (open) place(); }, gone(yes) { if (button.hidden !== yes) button.hidden = yes; if (yes) shut(); } };
}
