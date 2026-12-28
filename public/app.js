/* ---------- Dates ---------- */
const pad2 = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
const parse = s => { if (!s) return null; const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const TODAY = (() => { const d = new Date(); d.setHours(0,0,0,0); return d; })();
const inDays = n => { const d = new Date(TODAY); d.setDate(d.getDate() + n); return iso(d); };
const daysLeft = s => Math.round((parse(s) - TODAY) / 864e5);
const fmtDate = s => s ? parse(s).toLocaleDateString('fr-FR', {day:'numeric', month:'short'}) : '';
function dueInfo(t){
  if (!t.due) return {txt:'Sans échéance', cls:'none'};
  if (t.status === 'done') return {txt:fmtDate(t.due), cls:'ok'};
  const n = daysLeft(t.due);
  if (n < 0) return {txt:`${fmtDate(t.due)} · ${-n} j de retard`, cls:'late'};
  if (n === 0) return {txt:"Aujourd'hui", cls:'soon'};
  if (n <= 3) return {txt:`${fmtDate(t.due)} · J-${n}`, cls:'soon'};
  return {txt:fmtDate(t.due), cls:'ok'};
}
const isLate = t => t.status !== 'done' && t.due && daysLeft(t.due) < 0;

// Exemple : échéances calculées par rapport à aujourd'hui pour rester parlant
const SAMPLE = {
  name: 'Lancement du site vitrine (exemple)',
  seq: 11,
  day: {order:[3, 4, 0], cap:12},
  tasks: [
    {id:1, title:'Cadrage du besoin', status:'done', deps:[], owner:'Claire', due:inDays(-10), description:'Atelier avec la direction : objectifs du site, cibles, arborescence et budget.'},
    {id:2, title:"Choix de l'hébergeur", status:'done', deps:[1], owner:'Lucas', due:inDays(-5)},
    {id:3, title:'Maquettes des pages', status:'doing', deps:[1], size:'M', owner:'Mehdi', due:inDays(2), description:'Accueil, offre, à propos, contact. Version mobile et ordinateur.'},
    {id:4, title:'Rédaction des contenus', status:'todo', deps:[1], size:'S', owner:'Sophie', due:inDays(-1), description:'Textes des 4 pages, relus par la communication. Prévoir les mentions légales.'},
    {id:5, title:'Charte graphique', status:'todo', deps:[3], size:'L', owner:'Mehdi', due:inDays(6)},
    {id:6, title:'Intégration HTML/CSS', status:'todo', deps:[3,5], owner:'Lucas', due:inDays(5), description:'Gabarits responsive à partir des maquettes validées et de la charte.'},
    {id:7, title:'Configuration du DNS', status:'waiting', waitFor:'Accès au registrar (DSI)', deps:[2], owner:'Lucas', due:inDays(4)},
    {id:8, title:'Intégration des contenus', status:'todo', deps:[4,6], owner:'Sophie', due:inDays(16)},
    {id:9, title:'Recette', status:'todo', deps:[7,8], owner:'Claire', due:inDays(20), description:'Tests sur Chrome, Safari et Firefox, mobile compris. Formulaire de contact à vérifier.'},
    {id:10, title:'Mise en ligne', status:'todo', type:'milestone', deps:[9], owner:'Claire', due:inDays(23), description:'Bascule DNS, vérification du certificat HTTPS, annonce interne.'}
  ]
};
// Exemple volumineux (~130 tâches) pour essayer les outils des grands projets. Généré de façon reproductible.
function bigSample(){
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const people = ['Claire', 'Lucas', 'Mehdi', 'Sophie', 'Inès', 'Paul', 'Nora'];
  const phases = ['Cadrage', 'Conception', 'Maquettes', 'Développement front', 'Développement API', 'Données', 'Recette', 'Formation', 'Déploiement'];
  const verbs = ['Spécifier', 'Valider', 'Rédiger', 'Développer', 'Tester', 'Revoir', 'Intégrer', 'Documenter', 'Préparer', 'Corriger'];
  const objs = ['le module de connexion', 'les écrans de saisie', "l'export CSV", "les droits d'accès", 'le tableau de bord', 'les notifications', 'la recherche', 'le paiement', 'les rapports', 'la migration des données', "l'API clients", 'les gabarits e-mail', "la page d'accueil", 'le parcours mobile'];
  const tasks = []; let id = 1, prevMs = null;
  phases.forEach((ph, pi) => {
    const ids = [], n = 11 + Math.floor(rnd() * 6);
    for (let k = 0; k < n; k++){
      const off = -45 + pi * 14 + Math.floor(rnd() * 20);
      const deps = [];
      if (prevMs) deps.push(prevMs);
      if (ids.length && rnd() < .5) deps.push(pick(ids));
      tasks.push({ id, title: `${pick(verbs)} ${pick(objs)}`, status: 'todo', deps: [...new Set(deps)], owner: pick(people), due: inDays(off), description: `Lot ${ph}.` });
      ids.push(id++);
    }
    tasks.push({ id, title: `Fin ${ph}`, type: 'milestone', status: 'todo', deps: ids.slice(-3), owner: 'Claire', due: inDays(-45 + pi * 14 + 22) });
    prevMs = id++;
  });
  // États cohérents avec les dépendances et la date du jour
  const byI = new Map(tasks.map(t => [t.id, t]));
  for (const t of tasks){
    const ok = t.deps.every(d => byI.get(d).status === 'done');
    const left = daysLeft(t.due);
    if (ok && left < -3) t.status = 'done';
    else if (ok && !t.type && left < 6 && rnd() < .4) t.status = 'doing';
  }
  return { name: 'Refonte du portail clients (exemple volumineux)', seq: id, tasks };
}
let who = '';
const owners = () => [...new Set(T().map(t => (t.owner || '').trim()).filter(Boolean))].sort((a,b) => a.localeCompare(b, 'fr'));
const mine = t => !who || (t.owner || '') === who;
// Prérequis dont l'échéance tombe après celle de la tâche : planning incohérent
const lateDeps = t => t.due ? t.deps.map(byId).filter(d => d && d.due && d.status !== 'done' && d.due > t.due) : [];
const DONE_ICO = '<span class="done-ico" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M2.5 6.2l2.2 2.1 4.8-4.8" fill="none" stroke="#1f2a44" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
const LABEL = {ready:'PRÊTE', doing:'EN COURS', waiting:'EN ATTENTE', blocked:'BLOQUÉE', done:'FAITE'};
// Jalon : point de passage daté (pas de durée, pas d'état « en cours »)
const isMs = t => t.type === 'milestone';
const MS_LABEL = {ready:'ATTEIGNABLE', doing:'ATTEIGNABLE', waiting:'ATTEIGNABLE', blocked:'BLOQUÉ', done:'ATTEINT'};
const lbl = (t, s = state(t)) => isMs(t) ? MS_LABEL[s] : LABEL[s];
const tagTxt = (t, s) => isMs(t) ? '◆ JALON · ' + MS_LABEL[s] : s === 'waiting' ? '‖ ' + LABEL[s] : LABEL[s];
// « En attente » : tâche démarrable mais suspendue par un élément extérieur (réponse, livraison, validation…)
const waitTxt = t => t.status === 'waiting' && (t.waitFor || '').trim() ? `En attente de : ${t.waitFor.trim()}` : '';

const blankProject = (name = 'Nouveau projet') => ({ name, seq: 1, tasks: [] });
let data = blankProject();
let selected = null;

function clone(o){ return JSON.parse(JSON.stringify(o)); }
const newId = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
const summary = (id, d) => ({ id, name: d.name || 'Sans nom', total: d.tasks.length, done: d.tasks.filter(t => t.status === 'done').length });

/* ---------- Stockage ----------
   Mode "server" : si l'API /api/projects répond, les projets sont partagés sur le serveur
   (contrôle de version optimiste : en cas de conflit, la version du serveur gagne).
   Mode "local"  : sinon (ex. GitHub Pages), stockage dans le navigateur. */
const LKEY = 'graphe-taches-projets-v1', CUR_KEY = 'graphe-taches-projet-courant';
const store = { mode: 'local', id: null, version: 0, timer: null, saving: false, again: false, dirty: false, list: [] };
let ldb = { projects: {} };

function lsGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
function lsSet(k, v){ try { localStorage.setItem(k, v); } catch(e){} }
function loadLocalDb(){
  try { const s = lsGet(LKEY); if (s) return JSON.parse(s); } catch(e){}
  // Reprise de l'ancien format (un seul projet) s'il existe
  let old = null; try { old = JSON.parse(lsGet('graphe-taches-v2') || 'null'); } catch(e){}
  return { projects: { [newId()]: old || clone(SAMPLE) } };
}
function setSync(text, warn){
  const el = document.getElementById('syncNote');
  if (el){ el.textContent = text; el.style.color = warn ? 'var(--doing)' : ''; }
}
function save(){
  stampDone();
  if (store.mode !== 'server'){ ldb.projects[store.id] = data; lsSet(LKEY, JSON.stringify(ldb)); renderMenu(); return; }
  store.dirty = true;
  setSync('Enregistrement…');
  clearTimeout(store.timer);
  store.timer = setTimeout(pushServer, 500);
  renderMenu();
}
async function pushServer(){
  if (store.saving){ store.again = true; return; }
  store.saving = true;
  const id = store.id;
  try {
    const r = await fetch('api/projects/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'If-Match': String(store.version) },
      body: JSON.stringify(data)
    });
    const j = await r.json().catch(() => ({}));
    if (store.id !== id) return;                      // on a changé de projet entre-temps
    if (r.status === 404){
      store.dirty = false; store.again = false;
      await projectGone();
    } else if (r.status === 409){
      store.version = j.version; data = j.data; store.dirty = false; store.again = false;
      refreshAll();
      setSync("Quelqu'un a modifié ce projet entre-temps : sa version a été rechargée.", true);
    } else if (!r.ok){
      throw new Error(j.error || 'HTTP ' + r.status);
    } else {
      store.version = j.version;
      if (!store.again) store.dirty = false;
      setSync('Enregistré sur le serveur');
    }
  } catch(e){
    setSync("La modification n'a pas été enregistrée (" + e.message + '). Nouvel essai dans 5 s…', true);
    clearTimeout(store.timer);
    store.timer = setTimeout(pushServer, 5000);
  } finally {
    store.saving = false;
    if (store.again){ store.again = false; pushServer(); }
  }
}
async function flush(){
  if (store.mode === 'server' && store.dirty){ clearTimeout(store.timer); await pushServer(); }
}
async function refreshList(){
  if (store.mode === 'server'){
    try { const r = await fetch('api/projects', { cache: 'no-store' }); if (r.ok) store.list = await r.json(); } catch(e){}
  } else {
    store.list = Object.entries(ldb.projects).map(([id, d]) => summary(id, d));
  }
  renderMenu();
}
async function openProject(id){
  await flush();
  clearTimeout(store.timer);
  store.dirty = false; store.again = false;
  if (store.mode === 'server'){
    const r = await fetch('api/projects/' + id, { cache: 'no-store' });
    if (!r.ok) throw new Error('Projet introuvable');
    const j = await r.json();
    store.version = j.version; data = j.data;
    setSync('Enregistré sur le serveur');
  } else {
    data = ldb.projects[id];
  }
  store.id = id; selected = null; who = ''; undo = null; hideToast();
  pendingScroll = 'today'; query = ''; const qi = document.getElementById('q'); if (qi) qi.value = '';
  lsSet(CUR_KEY, id);
  refreshAll();
}
async function createProject(d){
  let id;
  if (store.mode === 'server'){
    const r = await fetch('api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok){ setSync('Le projet n’a pas été créé : ' + (j.error || 'HTTP ' + r.status), true); return; }
    id = j.id;
  } else {
    id = newId(); ldb.projects[id] = d; lsSet(LKEY, JSON.stringify(ldb));
  }
  await openProject(id);
  await refreshList();
}
async function deleteProject(id){
  if (store.mode === 'server'){
    const r = await fetch('api/projects/' + id, { method: 'DELETE' });
    if (!r.ok && r.status !== 404){ setSync('Le projet n’a pas été supprimé (HTTP ' + r.status + '). Réessaie.', true); return; }
    if (id === store.id){ store.dirty = false; clearTimeout(store.timer); }
  } else {
    delete ldb.projects[id]; lsSet(LKEY, JSON.stringify(ldb));
  }
  await refreshList();
  if (id === store.id){
    if (store.list.length) await openProject(store.list[0].id);
    else await createProject(blankProject());
  }
}
// Le projet courant a été supprimé par quelqu'un d'autre
async function projectGone(){
  await refreshList();
  if (store.list.length) await openProject(store.list[0].id); else await createProject(blankProject());
  setSync("Le projet que tu consultais a été supprimé par quelqu'un d'autre.", true);
}
// Récupère les modifications des autres utilisateurs (sauf pendant une saisie)
async function poll(){
  if (store.mode !== 'server' || store.dirty || store.saving || dayDrag || document.hidden) return;
  refreshList();
  if (document.activeElement && document.activeElement.matches('input, select, textarea')) return;
  const id = store.id;
  try {
    const r = await fetch('api/projects/' + id, { cache: 'no-store' });
    if (store.id !== id || store.dirty || dayDrag) return;
    if (r.status === 404) return projectGone();
    if (!r.ok) return;
    const j = await r.json();
    if (j.version !== store.version && j.data){ store.version = j.version; data = j.data; refreshAll(); }
  } catch(e){}
}
function refreshAll(){
  syncKnownDone();
  if (selected && !byId(selected)) selected = null;
  document.getElementById('projectName').value = data.name || '';
  render();
  renderMenu();
}
async function boot(){
  try {
    const r = await fetch('api/projects', { cache: 'no-store' });
    if (!r.ok) throw new Error();
    store.mode = 'server';
    store.list = await r.json();
    setInterval(poll, 10000);
    document.addEventListener('visibilitychange', poll);
  } catch(e){
    store.mode = 'local';
    ldb = loadLocalDb();
    lsSet(LKEY, JSON.stringify(ldb));
    await refreshList();
    setSync('Enregistré dans ce navigateur uniquement.');
  }
  if (!store.list.length){ await createProject(clone(SAMPLE)); return; }   // serveur vide : projet d'exemple
  const last = lsGet(CUR_KEY);
  await openProject(store.list.some(p => p.id === last) ? last : store.list[0].id);
  if (store.mode === 'local') setSync('Enregistré dans ce navigateur uniquement.');
}
const T = () => data.tasks;
const byId = id => T().find(t => t.id === id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function state(t){
  if (t.status === 'done') return 'done';
  if (t.status === 'doing' && !isMs(t)) return 'doing';
  if (t.status === 'waiting' && !isMs(t)) return 'waiting';
  return t.deps.every(d => byId(d)?.status === 'done') ? 'ready' : 'blocked';
}
function ancestors(id){ const acc = new Set(), st = [id];
  while (st.length){ const t = byId(st.pop()); if (!t) continue; for (const d of t.deps) if (!acc.has(d)){ acc.add(d); st.push(d); } } return acc; }
function descendants(id){ const acc = new Set(), st = [id];
  while (st.length){ const x = st.pop(); for (const t of T()) if (t.deps.includes(x) && !acc.has(t.id)){ acc.add(t.id); st.push(t.id); } } return acc; }
const children = id => T().filter(t => t.deps.includes(id));
// Ajouter "dep" comme prérequis de "id" crée un cycle si dep dépend déjà (transitivement) de id
const wouldCycle = (id, dep) => id === dep || ancestors(dep).has(id);

/* ---------- Mise en page du graphe ----------
   Axe horizontal = temps : le bord droit de chaque activité tombe sur son échéance.
   Les activités qui se chevauchent dans le temps sont empilées ; celles sans échéance vont à droite.
   Trois niveaux de zoom : plus on dézoome, plus les cartes sont compactes (zoom sémantique). */
const ZOOMS = {
  day:   { DAY: 30, NW: 196, NH: 84, label: 'Jour' },
  week:  { DAY: 13, NW: 148, NH: 44, label: 'Semaine' },
  month: { DAY: 6,  NW: 16,  NH: 14, label: 'Mois' }      // vue d'ensemble : une pastille par tâche
};
let zoom = 'day', hideDone = false, query = '', NW = 196, NH = 84, DAY = 30, lastL = null, pendingScroll = 'today';
const GY = 14, PAD = 24, TOP = 28;
// Zoom libre : agrandit ou réduit le dessin, en plus de l'échelle de temps
let scale = 1;
const MIN_SCALE = .2, MAX_SCALE = 2;
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
// Tâches affichées (les tâches faites peuvent être masquées, sauf la tâche sélectionnée)
const visible = () => T().filter(t => !(hideDone && t.status === 'done' && t.id !== selected));
const hiddenCount = () => hideDone ? T().filter(t => t.status === 'done' && t.id !== selected).length : 0;
function matches(t){
  if (!query) return true;
  const q = norm(query).trim();
  if (/^#?\d+$/.test(q)) return String(t.id) === q.replace('#', '');
  return norm(t.title + ' ' + (t.description || '') + ' ' + (t.owner || '') + ' ' + (t.waitFor || '')).includes(q);
}

function layout(tasks){
  ({ NW, NH, DAY } = ZOOMS[zoom]);
  const gy = zoom === 'month' ? 5 : zoom === 'week' ? 10 : GY;
  const ids = new Set(tasks.map(t => t.id));
  const dated = tasks.filter(t => t.due).sort((a, b) => a.due.localeCompare(b.due) || a.id - b.id);
  const undated = tasks.filter(t => !t.due);
  let min = iso(TODAY), max = iso(TODAY);
  dated.forEach(t => { if (t.due < min) min = t.due; if (t.due > max) max = t.due; });
  min = addDays(min, -Math.ceil(NW / DAY) - (zoom === 'month' ? 10 : 3)); max = addDays(max, zoom === 'month' ? 30 : 7);
  const X = s => PAD + (diffDays(min, s) + 1) * DAY;      // fin de la journée s
  const laneEnd = [], laneOf = {}, xy = {};
  for (const t of dated){
    const right = X(t.due) - (isMs(t) ? DAY / 2 : 0), left = right - NW;   // un jalon pointe sur le milieu du jour
    const free = l => laneEnd[l] == null || laneEnd[l] + (zoom === 'month' ? 3 : 8) <= left;
    // on garde si possible la ligne d'un prérequis, pour des flèches plus droites
    let lane = t.deps.filter(d => ids.has(d)).map(d => laneOf[d]).find(l => l != null && free(l));
    if (lane == null){ lane = 0; while (!free(lane)) lane++; }
    laneEnd[lane] = right; laneOf[t.id] = lane;
    xy[t.id] = {x: left, y: TOP + lane * (NH + gy)};
  }
  const axisEnd = X(max) + PAD;
  const ux = undated.length ? axisEnd + 48 : null;
  undated.forEach((t, i) => xy[t.id] = {x: ux, y: TOP + i * (NH + gy)});
  const rows = Math.max(laneEnd.length, undated.length, 1);
  const axisY = TOP + rows * (NH + gy) - gy + 18;
  return {xy, min, max, X, axisY, axisEnd, ux, w: ux != null ? ux + NW + PAD : axisEnd, h: axisY + 50};
}

function drawAxis(L, tasks){
  const {min, max, X, axisY, axisEnd, ux} = L;
  let out = '';
  const days = diffDays(min, max) + 1;
  if (zoom !== 'month') for (let i = 0; i < days; i++){
    const d = addDays(min, i), x0 = X(d) - DAY, wd = parse(d).getDay();
    if (wd === 0 || wd === 6) out += `<rect class="ax-we" x="${x0}" y="${TOP - 10}" width="${DAY}" height="${axisY - TOP + 10}"/>`;
  }
  const tx = X(iso(TODAY)) - DAY / 2;
  out += `<line class="ax-today" x1="${tx}" x2="${tx}" y1="${TOP - 8}" y2="${axisY}"/>
    <text class="ax-todaylbl" x="${tx}" y="${TOP - 13}" text-anchor="middle">Aujourd'hui</text>`;
  for (const t of tasks){
    const p = L.xy[t.id];
    if (isMs(t) && t.due && p) out += `<line class="ax-ms ${state(t)}" x1="${p.x + NW}" x2="${p.x + NW}" y1="${p.y + NH / 2}" y2="${axisY}"/>
      <path class="ax-ms-mark ${state(t)}" d="M${p.x + NW} ${axisY - 6} l6 6 l-6 6 l-6 -6 z"/>`;
  }
  if (selected){
    const t = byId(selected), p = L.xy[selected];
    if (t && t.due && p) out += `<line class="ax-guide" x1="${p.x + NW}" x2="${p.x + NW}" y1="${p.y + NH}" y2="${axisY}"/>`;
  }
  out += `<line class="ax-line" x1="${PAD}" x2="${axisEnd - PAD / 2}" y1="${axisY}" y2="${axisY}"/>`;
  for (let i = 0; i < days; i++){
    const d = addDays(min, i), dt = parse(d), x0 = X(d) - DAY, first = dt.getDate() === 1 || i === 0;
    const monday = dt.getDay() === 1;
    if (zoom === 'day'){
      out += `<line class="ax-tick" x1="${x0}" x2="${x0}" y1="${axisY}" y2="${axisY + (first ? 30 : 5)}"/>`;
      out += `<text class="ax-day ${dt.getDay() % 6 === 0 ? 'we' : ''} ${d === iso(TODAY) ? 'now' : ''}" x="${x0 + DAY / 2}" y="${axisY + 17}" text-anchor="middle">${dt.getDate()}</text>`;
    } else if (zoom === 'week'){
      if (monday || first) out += `<line class="ax-tick" x1="${x0}" x2="${x0}" y1="${axisY}" y2="${axisY + (first ? 30 : 6)}"/>`;
      if (monday) out += `<text class="ax-day" x="${x0 + 3}" y="${axisY + 17}">${dt.getDate()}</text>`;
    } else {
      if (monday) out += `<line class="ax-tick" x1="${x0}" x2="${x0}" y1="${axisY}" y2="${axisY + 4}"/>`;
      if (first) out += `<line class="ax-tick" x1="${x0}" x2="${x0}" y1="${axisY}" y2="${axisY + 30}"/>`;
    }
    if (first){
      const lab = zoom === 'month' ? dt.toLocaleDateString('fr-FR', {month:'short', year: dt.getMonth() === 0 || i === 0 ? 'numeric' : undefined})
                                   : dt.toLocaleDateString('fr-FR', {month:'long', year:'numeric'});
      out += `<text class="ax-month" x="${x0 + 5}" y="${axisY + (zoom === 'month' ? 20 : 40)}">${esc(lab)}</text>`;
    }
  }
  if (ux != null) out += `<line class="ax-sep" x1="${ux - 24}" x2="${ux - 24}" y1="${TOP - 10}" y2="${axisY}"/>
    <text class="ax-todaylbl ax-none" x="${ux}" y="${TOP - 13}">Sans échéance</text>`;
  return out;
}

function wrap(text, max = 25, maxLines = 2){
  const words = text.split(/\s+/), lines = [];
  let cur = '';
  for (const w of words){
    if ((cur + ' ' + w).trim().length > max && cur){ lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines){ lines.length = maxLines; lines[maxLines - 1] = lines[maxLines - 1].slice(0, max - 1) + '…'; }
  return lines.map(l => l.length > max ? l.slice(0, max - 1) + '…' : l);
}

function drawGraph(){
  const svg = document.getElementById('g');
  const tasks = visible();
  if (!tasks.length){ svg.setAttribute('width', 420); svg.setAttribute('height', 120); svg.removeAttribute('viewBox');
    svg.innerHTML = `<text x="28" y="60" class="title" style="fill:var(--muted);font:14px var(--f-ui)">${T().length ? 'Tout est fait. Profite de la balade.' : 'Rien à faire pour l’instant. Ajoute une tâche à gauche.'}</text>`; lastL = null; return; }
  const L = lastL = layout(tasks), {xy, w, h} = L;
  const anc = selected ? ancestors(selected) : new Set(), desc = selected ? descendants(selected) : new Set();
  const chain = selected ? new Set([selected, ...anc, ...desc]) : null;
  svg.setAttribute('width', w * scale); svg.setAttribute('height', h * scale); svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.classList.toggle('focus', !!chain && !query);
  svg.classList.toggle('filter', !!who);
  svg.classList.toggle('searching', !!query);
  svg.dataset.zoom = zoom;
  let out = `<defs>${['ok','wait','hi','bad'].map(k => `<marker id="m-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" class="mk-${k}"/></marker>`).join('')}</defs>` + drawAxis(L, tasks);
  // Liens redondants (A→C alors que A→B→C) : masqués aux zooms Semaine et Mois pour alléger
  const anc0 = new Map(); const ancOf = id => { if (!anc0.has(id)) anc0.set(id, ancestors(id)); return anc0.get(id); };
  const redundant = (t, d) => zoom !== 'day' && t.deps.some(o => o !== d && ancOf(o).has(d));
  for (const t of tasks) for (const d of t.deps){
    const a = xy[d], b = xy[t.id]; if (!a || !b) continue;
    if (redundant(t, d)) continue;
    const x1 = a.x + NW, y1 = a.y + NH/2, x2 = b.x - 2, y2 = b.y + NH/2, c = Math.max(zoom === 'month' ? 16 : 40, Math.abs(x2 - x1) / 2);
    const up = x => x === selected || anc.has(x), down = x => x === selected || desc.has(x);
    const hi = chain && ((up(d) && up(t.id)) || (down(d) && down(t.id)));
    const dd = byId(d), bad = dd.status !== 'done' && dd.due && t.due && dd.due > t.due;
    const k = hi ? 'hi' : bad ? 'bad' : (dd.status === 'done' ? 'ok' : 'wait');
    if (zoom === 'month' && !hi) continue;          // vue d'ensemble : flèches de la sélection uniquement
    out += `<path class="edge ${k}" d="M${x1} ${y1}C${x1 + c} ${y1} ${x2 - c} ${y2} ${x2} ${y2}" marker-end="url(#m-${k})"/>`;
  }
  for (const t of tasks){
    const {x, y} = xy[t.id], s = state(t);
    const ms = isMs(t);
    const di = dueInfo(t);
    const own = (t.owner || '').trim();
    const dueTxt = t.due ? (di.cls === 'late' ? `⚠ ${fmtDate(t.due)}` : fmtDate(t.due)) : '—';
    const cls = ['node', s, ms ? 'ms' : '', t.id === selected ? 'sel' : '', chain && chain.has(t.id) ? 'chain' : '', mine(t) ? '' : 'other', query && matches(t) ? 'match' : ''].join(' ');
    const P = zoom === 'day' ? 26 : NH / 2 - 2;
    const flag = (o) => `M${6 - o} ${-o} H${NW - P + o * .4} L${NW + o * 1.4} ${NH / 2} L${NW - P + o * .4} ${NH + o} H${6 - o} Q${-o} ${NH + o} ${-o} ${NH - 6} V6 Q${-o} ${-o} ${6 - o} ${-o} Z`;
    const R = ms ? NW - P - 4 : NW - (zoom === 'month' ? 6 : 12);   // bord droit utile pour le texte
    const shape = zoom === 'month'
      ? (ms ? `<path class="box" d="M${NW} ${-3} L${NW + 10} ${NH / 2} L${NW} ${NH + 3} L${NW - 10} ${NH / 2} Z"/>` : `<rect class="box" width="${NW}" height="${NH}" rx="${NH / 2}"/>`)
      : ms ? `<path class="halo" d="${flag(5)}"/><path class="box" d="${flag(0)}"/>`
                     : `<rect class="halo" x="-5" y="-5" width="${NW+10}" height="${NH+10}" rx="${zoom === 'month' ? 10 : 18}"/><rect class="box" width="${NW}" height="${NH}" rx="${zoom === 'month' ? 7 : 14}"/>`;
    let body;
    if (zoom === 'day'){
      const lines = wrap(t.title, ms ? 22 : 25);
      const ownTxt = own ? (own.length > 14 ? own.slice(0, 13) + '…' : own) : 'Non assignée';
      const ck = s === 'done' ? `<g class="done-check" transform="translate(${NW - 26} 6)"><circle cx="8" cy="8" r="8"/><path d="M4.5 8.2l2.3 2.2 4.7-4.8" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>` : '';
      body = `${ck}<text class="tag" x="12" y="17">${tagTxt(t, s)}</text>
      ${ms ? '' : `<text class="num" x="${s === 'done' ? NW - 32 : NW - 12}" y="17" text-anchor="end">#${t.id}</text>`}
      ${lines.map((l,i) => `<text class="title" x="12" y="${lines.length === 1 ? 41 : 36 + i*16}">${esc(l)}</text>`).join('')}
      <line class="sep" x1="12" x2="${R}" y1="${NH-22}" y2="${NH-22}"/>
      <text class="meta ${own ? '' : 'none'}" x="12" y="${NH-8}">${esc(ownTxt)}</text>
      <text class="meta due ${di.cls}" x="${R}" y="${NH-8}" text-anchor="end">${esc(dueTxt)}</text>`;
    } else if (zoom === 'week'){
      const [l1] = wrap(t.title, ms ? 18 : 22, 1);
      const ownTxt = own ? (own.length > 10 ? own.slice(0, 9) + '…' : own) : '—';
      body = `<text class="title" x="10" y="20">${ms ? '◆ ' : ''}${esc(l1)}</text>
      <text class="meta ${own ? '' : 'none'}" x="10" y="38">${esc(ownTxt)}</text>
      <text class="meta due ${di.cls}" x="${R}" y="38" text-anchor="end">${esc(dueTxt)}</text>`;
    } else {
      // Mois : pastille sans texte ; seuls les jalons gardent leur nom (à gauche de la pointe)
      body = ms ? `<text class="ms-lbl" x="${-6}" y="${NH / 2 + 4}" text-anchor="end">${esc(wrap(t.title, 22, 1)[0])}</text>` : '';
    }
    out += `<g class="${cls}" data-id="${t.id}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${ms ? 'Jalon ' : ''}${esc(t.title)} : ${lbl(t, s).toLowerCase()}, ${esc(own || 'non assignée')}, ${esc(di.txt)}">
      <title>${ms ? 'Jalon : ' : ''}${esc(t.title)} — ${esc(own || 'non assignée')}, ${esc(di.txt)}${waitTxt(t) ? '\n' + esc(waitTxt(t)) : ''}${t.description ? '\n\n' + esc(t.description) : ''}</title>
      ${shape}${body}
    </g>`;
  }
  svg.innerHTML = out;
  applyPendingScroll();
}

/* Défilement de la vue séquence : centrer sur aujourd'hui, sur une date ou sur une tâche */
function xOfDate(d){ return lastL ? lastL.X(d) - DAY / 2 : 0; }
function setScale(v, ax, ay){
  const c = document.getElementById('canvas'), s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v)), k = s / scale;
  ax ??= c.clientWidth / 2; ay ??= c.clientHeight / 2;       // point qui reste fixe à l'écran
  const x = (c.scrollLeft + ax) * k - ax, y = (c.scrollTop + ay) * k - ay;
  scale = s;
  if (lastL){
    const g = document.getElementById('g');
    g.setAttribute('width', lastL.w * s); g.setAttribute('height', lastL.h * s);
    c.scrollLeft = x; c.scrollTop = y;
  }
  syncScale(); saveUi();
}
function syncScale(){
  document.getElementById('zReset').textContent = Math.round(scale * 100) + ' %';
  document.getElementById('zOut').disabled = scale <= MIN_SCALE;
  document.getElementById('zIn').disabled = scale >= MAX_SCALE;
}
const stepScale = d => setScale((Math.round(scale * 10) + d) / 10);
function fitScale(){
  const c = document.getElementById('canvas');
  if (lastL && c.clientWidth){ setScale(Math.min(1, Math.floor(c.clientWidth / lastL.w * 1000) / 1000)); c.scrollLeft = c.scrollTop = 0; }
}
function dateAtCenter(){
  const c = document.getElementById('canvas');
  if (!lastL) return iso(TODAY);
  return addDays(lastL.min, Math.floor(((c.scrollLeft + c.clientWidth / 2) / scale - PAD) / DAY) - 1);
}
function applyPendingScroll(){
  if (!pendingScroll || !lastL || view !== 'seq') return;
  const c = document.getElementById('canvas');
  if (!c.clientWidth) return;
  const p = pendingScroll; pendingScroll = null;
  if (p === 'today') c.scrollLeft = Math.max(0, xOfDate(iso(TODAY)) * scale - c.clientWidth / 3);
  else if (p.date) c.scrollLeft = Math.max(0, xOfDate(p.date) * scale - c.clientWidth / 2);
  else if (p.id && lastL.xy[p.id]){
    const q = lastL.xy[p.id];
    c.scrollLeft = Math.max(0, (q.x + NW / 2) * scale - c.clientWidth / 2);
    c.scrollTop = Math.max(0, (q.y + NH / 2) * scale - c.clientHeight / 2);
  }
}

/* ---------- Vue Kanban ----------
   Alternative à la vue en séquence. Colonnes par statut (glisser = changer de statut)
   ou par personne (glisser = changer de responsable). */
// Tri de la vue Tableau (déclaré ici car relu avec les préférences)
let tSort = { key: 'due', dir: 1 };
const STATUS_TXT = { todo: 'À faire', doing: 'En cours', waiting: 'En attente', done: 'Faite' };
const MS_STATUS_TXT = { todo: 'À venir', done: 'Atteint' };
const SORTS = {
  id:     t => t.id,
  type:   t => isMs(t) ? 1 : 0,
  title:  t => norm(t.title),
  status: t => ORDER[state(t)],
  owner:  t => norm(t.owner || '~'),
  due:    t => t.due || '9999',
  deps:   t => t.deps.length,
  kids:   t => children(t.id).length,
  area:   t => t.area || '~',
  size:   t => SIZES[t.size] || 99
};
const UI_KEY = 'graphe-taches-vue';
let view = 'seq', group = 'status', dragId = null;
try {
  const v = JSON.parse(lsGet(UI_KEY) || '{}');
  if (['kanban', 'table', 'day'].includes(v.view)) view = v.view;
  if (v.tSort && SORTS[v.tSort.key]) tSort = v.tSort;
  if (v.group === 'owner') group = 'owner';
  if (ZOOMS[v.zoom]) zoom = v.zoom;
  hideDone = !!v.hideDone;
  if (v.scale >= MIN_SCALE && v.scale <= MAX_SCALE) scale = v.scale;
} catch(e){}
const saveUi = () => lsSet(UI_KEY, JSON.stringify({ view, group, zoom, hideDone, tSort, scale }));
const ORDER = { doing: 0, waiting: 1, ready: 2, blocked: 3, done: 4 };
const byDueId = (a, b) => (a.due || '9999').localeCompare(b.due || '9999') || a.id - b.id;
const initials = n => n.split(/[\s-]+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');

function kanbanCols(){
  if (group === 'status') return [
    { key: 'blocked', label: 'Bloquées', dot: 'blocked', hint: 'En attente de prérequis' },
    { key: 'ready',   label: 'Prêtes',   dot: 'ready',   hint: 'Peuvent démarrer' },
    { key: 'doing',   label: 'En cours', dot: 'doing' },
    { key: 'waiting', label: 'En attente', dot: 'waiting', hint: 'Suspendues : on attend quelque chose' },
    { key: 'done',    label: 'Faites',   dot: 'done' }
  ].map(c => ({ ...c, tasks: visible().filter(t => state(t) === c.key).sort(byDueId) }));
  const sortOwner = (a, b) => ORDER[state(a)] - ORDER[state(b)] || byDueId(a, b);
  const V = visible();
  const cols = owners().map(o => ({ key: 'o:' + o, owner: o, label: o, tasks: V.filter(t => (t.owner || '').trim() === o).sort(sortOwner) }));
  cols.push({ key: 'o:', owner: '', label: 'Non assignée', tasks: V.filter(t => !(t.owner || '').trim()).sort(sortOwner) });
  return cols;
}
function kcard(t){
  const s = state(t), di = dueInfo(t);
  const blockers = t.deps.map(byId).filter(d => d && d.status !== 'done');
  const kids = children(t.id).length;
  const cls = ['kcard', s, isMs(t) ? 'ms' : '', t.id === selected ? 'sel' : '', mine(t) ? '' : 'other', isLate(t) ? 'late' : '', query && matches(t) ? 'match' : ''].join(' ');
  return `<article class="${cls}" data-id="${t.id}" draggable="true" tabindex="0" role="button"
      aria-label="${isMs(t) ? 'Jalon ' : ''}${esc(t.title)} : ${lbl(t, s).toLowerCase()}, ${esc(t.owner || 'non assignée')}, ${esc(di.txt)}">
    <div class="khead"><span class="ktag">${tagTxt(t, s)}</span><span class="knum">#${t.id}</span></div>
    <div class="ktitle">${s === 'done' ? DONE_ICO : ''}${esc(t.title)}</div>
    ${waitTxt(t) ? `<div class="kwait">${esc(waitTxt(t))}</div>` : ''}
    ${t.description ? `<p class="kdesc">${esc(t.description)}</p>` : ''}
    ${blockers.length && s !== 'done' ? `<div class="kblock">Attend : ${blockers.map(b => esc(b.title)).join(', ')}</div>` : ''}
    <div class="kmeta">
      ${group === 'owner' ? `<span class="klinks">${t.deps.length ? `${t.deps.length} prérequis` : ''}${t.deps.length && kids ? ' · ' : ''}${kids ? `débloque ${kids}` : ''}</span>`
                          : `<span class="kowner ${t.owner ? '' : 'none'}">${esc(t.owner || 'Non assignée')}</span>`}
      <span class="kdue ${di.cls}" title="${esc(di.txt)}">${t.due ? esc(di.cls === 'late' ? '⚠ ' + fmtDate(t.due) : di.cls === 'soon' ? di.txt : fmtDate(t.due)) : '—'}</span>
    </div>
  </article>`;
}
function drawKanban(){
  const el = document.getElementById('kanban');
  const cols = kanbanCols();
  el.classList.toggle('filter', !!who);
  el.classList.toggle('searching', !!query);
  const nHidden = hiddenCount();
  const empty = c => c.key === 'done' && nHidden
    ? `<p class="kempty">${nHidden} tâche${nHidden > 1 ? 's' : ''} faite${nHidden > 1 ? 's' : ''} masquée${nHidden > 1 ? 's' : ''}.<br><button type="button" class="linkish" data-showdone>Afficher</button></p>`
    : '<p class="kempty">Aucune tâche</p>';
  el.innerHTML = cols.map(c => `
    <section class="kcol ${c.dot ? 'st-' + c.dot : 'by-owner'} ${group === 'owner' && who && c.owner !== who ? 'other' : ''}" data-col="${esc(c.key)}">
      <header>
        ${c.dot ? `<i class="dot ${c.dot}"></i>` : `<span class="avatar ${c.owner ? '' : 'none'}">${c.owner ? esc(initials(c.owner)) : '?'}</span>`}
        <h3>${esc(c.label)}</h3><b>${c.key === 'done' && nHidden ? nHidden + c.tasks.length : c.tasks.length}</b>
      </header>
      ${c.hint ? `<p class="khint">${c.hint}</p>` : ''}
      <div class="klist">${c.tasks.length ? c.tasks.map(kcard).join('') : empty(c)}</div>
    </section>`).join('');
  document.getElementById('kbHelp').textContent = group === 'status'
    ? 'Glisse une carte dans une autre colonne pour changer son statut. Une tâche bloquée ne passe en cours qu’une fois ses prérequis faits.'
    : 'Glisse une carte dans une autre colonne pour changer de responsable. Pour une nouvelle personne, saisis son nom dans la fiche de la tâche.';
}
// Déplacer une carte : renvoie un message d'erreur si le déplacement est impossible
function moveTo(t, key){
  if (group === 'owner'){
    const owner = key.slice(2);
    if ((t.owner || '').trim() === owner) return null;
    t.owner = owner; return null;
  }
  const blockers = t.deps.map(byId).filter(d => d && d.status !== 'done');
  if (key === 'waiting' && isMs(t))
    return `« ${t.title} » est un jalon : il ne peut pas être mis en attente.`;
  if (key === 'waiting' && blockers.length)
    return `« ${t.title} » est déjà bloquée par ses prérequis : ${blockers.map(b => b.title).join(', ')}.`;
  if (key === 'doing' && isMs(t))
    return `« ${t.title} » est un jalon : il n'a pas d'état « en cours ». Glisse-le dans Faites quand il est atteint.`;
  if ((key === 'doing' || key === 'done') && blockers.length)
    return `« ${t.title} » attend encore : ${blockers.map(b => b.title).join(', ')}.`;
  if (key === 'ready' && blockers.length)
    return `« ${t.title} » ne peut pas être prête : ses prérequis ne sont pas faits.`;
  if (key === 'blocked' && !blockers.length)
    return `« ${t.title} » n'a aucun prérequis en attente : elle ne peut pas être bloquée.`;
  t.status = key === 'doing' ? 'doing' : key === 'done' ? 'done' : key === 'waiting' ? 'waiting' : 'todo';
  return null;
}
function drawMain(){ if (view === 'kanban') drawKanban(); else if (view === 'table') drawTable(); else if (view === 'day') drawDay(); else drawGraph(); }
function syncView(){
  const k = view === 'kanban', tb = view === 'table', dy = view === 'day';
  document.getElementById('canvas').hidden = view !== 'seq';
  document.getElementById('kanban').hidden = !k;
  document.getElementById('tableView').hidden = !tb;
  document.getElementById('dayView').hidden = !dy;
  document.getElementById('kbHelp').hidden = !k;
  document.getElementById('kbGroup').hidden = !k;
  document.querySelector('.graph').classList.toggle('is-kanban', k || tb || dy);
  document.querySelector('.graph').classList.toggle('is-table', tb);
  document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view));
  document.querySelectorAll('[data-group]').forEach(b => b.setAttribute('aria-pressed', b.dataset.group === group));
  document.querySelectorAll('[data-zoom]').forEach(b => b.setAttribute('aria-pressed', b.dataset.zoom === zoom));
  document.getElementById('hideDone').checked = hideDone;
  const nd = T().filter(t => t.status === 'done').length;
  document.getElementById('doneCount').textContent = nd ? `(${nd})` : '';
  const qc = document.getElementById('qCount');
  if (query){ const n = visible().filter(matches).length; qc.textContent = n ? `${n} résultat${n > 1 ? 's' : ''}` : 'Aucun résultat'; qc.classList.toggle('none', !n); }
  else qc.textContent = '';
}
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => { view = b.dataset.view; saveUi(); render(); }));
document.querySelectorAll('[data-group]').forEach(b => b.addEventListener('click', () => { group = b.dataset.group; saveUi(); render(); }));

/* ---------- Outils pour les grands projets : zoom, masquer les faites, recherche ---------- */
document.querySelectorAll('[data-zoom]').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.zoom === zoom) return;
  pendingScroll = { date: dateAtCenter() };   // garder la même date au centre
  zoom = b.dataset.zoom; saveUi(); render();
}));
document.getElementById('zOut').addEventListener('click', () => stepScale(-1));
document.getElementById('zIn').addEventListener('click', () => stepScale(1));
document.getElementById('zReset').addEventListener('click', () => setScale(1));
document.getElementById('zFit').addEventListener('click', fitScale);
syncScale();
// Ctrl/Cmd + molette, ou pincement sur un pavé tactile : zoom centré sur le pointeur
document.getElementById('canvas').addEventListener('wheel', e => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  const r = e.currentTarget.getBoundingClientRect(), dy = Math.max(-50, Math.min(50, e.deltaY * (e.deltaMode ? 16 : 1)));
  setScale(scale * Math.exp(-dy * .004), e.clientX - r.left, e.clientY - r.top);
}, { passive: false });
document.getElementById('goToday').addEventListener('click', () => { pendingScroll = 'today'; applyPendingScroll(); });
document.getElementById('hideDone').addEventListener('change', e => { hideDone = e.target.checked; saveUi(); render(); });
document.getElementById('kanban').addEventListener('click', e => {
  if (e.target.closest('[data-showdone]')){ hideDone = false; saveUi(); render(); }
});
const qEl = document.getElementById('q');
let qIndex = -1;
qEl.addEventListener('input', () => { query = qEl.value; qIndex = -1; drawMain(); syncView(); });
qEl.addEventListener('keydown', e => {
  if (e.key === 'Escape'){ e.stopPropagation(); qEl.value = ''; query = ''; drawMain(); syncView(); qEl.blur(); return; }
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const list = visible().filter(matches).sort(byDueId);
  if (!list.length || !query) return;
  qIndex = (qIndex + (e.shiftKey ? -1 : 1) + list.length) % list.length;
  const t = list[qIndex];
  selected = t.id; pendingScroll = { id: t.id };
  render();
  document.getElementById('qCount').textContent = `${qIndex + 1} / ${list.length}`;
  if (view === 'kanban') document.querySelector(`.kcard[data-id="${t.id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
});

const kbEl = document.getElementById('kanban');
kbEl.addEventListener('click', e => {
  const c = e.target.closest('.kcard');
  if (c) select(+c.dataset.id); else if (e.target.closest('.kcol') && selected){ selected = null; render(); }
});
kbEl.addEventListener('keydown', e => {
  const c = e.target.closest('.kcard');
  if (c && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); select(+c.dataset.id); document.querySelector(`.kcard[data-id="${c.dataset.id}"]`)?.focus(); }
});
kbEl.addEventListener('dragstart', e => {
  const c = e.target.closest('.kcard'); if (!c) return;
  dragId = +c.dataset.id;
  e.dataTransfer.effectAllowed = 'move';
  try { e.dataTransfer.setData('text/plain', c.dataset.id); } catch(err){}
  requestAnimationFrame(() => c.classList.add('dragging'));
});
kbEl.addEventListener('dragend', () => { dragId = null; kbEl.querySelectorAll('.dragging, .over').forEach(x => x.classList.remove('dragging', 'over')); });
kbEl.addEventListener('dragover', e => {
  const col = e.target.closest('.kcol'); if (!col || dragId == null) return;
  e.preventDefault(); e.dataTransfer.dropEffect = 'move';
  kbEl.querySelectorAll('.kcol.over').forEach(x => x !== col && x.classList.remove('over'));
  col.classList.add('over');
});
kbEl.addEventListener('dragleave', e => {
  const col = e.target.closest('.kcol');
  if (col && !col.contains(e.relatedTarget)) col.classList.remove('over');
});
kbEl.addEventListener('drop', e => {
  const col = e.target.closest('.kcol'); if (!col || dragId == null) return;
  e.preventDefault();
  const t = byId(dragId); dragId = null;
  if (!t) return;
  const err = moveTo(t, col.dataset.col);
  if (err){ render(); showToast(err, false); return; }
  selected = t.id; commit();
});

/* ---------- Vue Ma journée ----------
   Le backlog dans l'ordre voulu, coupé par une ligne de flottaison : tout ce qui est au-dessus est pour aujourd'hui.
   data.day = { order: [ids…, 0, …ids], cap } ; 0 représente la ligne, cap la capacité du jour en points.
   Les jalons n'y figurent pas (ils n'ont pas de durée). */
const LINE = 0, DEF_CAP = 12, MAX_CAP = 60;
const SIZES = { XS: 1, S: 2, M: 3, L: 5, XL: 8 };   // taille → points d'effort
const DEF_SIZE = 'M';                              // sans taille choisie, une tâche compte comme une M
const AREA = { pro: 'Pro', perso: 'Perso' };
const pts = n => `${n} pt${n > 1 ? 's' : ''}`;
const ptsOf = t => SIZES[t.size] || SIZES[DEF_SIZE];
const sumPts = list => list.reduce((s, t) => s + ptsOf(t), 0);
const dayCap = () => data.day?.cap || DEF_CAP;
const sizeOptions = (t, none) => `<option value="">${none}</option>` + Object.keys(SIZES)
  .map(k => `<option value="${k}" ${t?.size === k ? 'selected' : ''}>${k}</option>`).join('');
const areaOptions = t => `<option value="">—</option>` + Object.entries(AREA).map(([k, l]) => `<option value="${k}" ${t?.area === k ? 'selected' : ''}>${l}</option>`).join('');
function setSize(t, v){ if (SIZES[v]) t.size = v; else delete t.size; }
function setArea(t, v){ if (AREA[v]) t.area = v; else delete t.area; }

// Date de fin : posée quand une tâche passe à « faite », pour compter ce qui a été fait aujourd'hui
let knownDone = new Set();
const nowIso = () => iso(new Date());
const syncKnownDone = () => { knownDone = new Set(T().filter(t => t.status === 'done').map(t => t.id)); };
function stampDone(){
  for (const t of T()){
    if (t.status !== 'done') delete t.doneAt;
    else if (!knownDone.has(t.id) && !t.doneAt) t.doneAt = nowIso();
  }
  syncKnownDone();
}
const doneToday = () => T().filter(t => t.status === 'done' && !isMs(t) && t.doneAt === nowIso());

// Ordre courant : tâches non faites, dans l'ordre enregistré ; les nouvelles arrivent en bas
function dayOrder(){
  const open = T().filter(t => t.status !== 'done' && !isMs(t)), ids = new Set(open.map(t => t.id));
  const saved = [...new Set(data.day?.order || [])].filter(id => id === LINE || ids.has(id));
  if (!saved.includes(LINE)) saved.unshift(LINE);
  const known = new Set(saved);
  const rest = open.filter(t => !known.has(t.id)).sort((a, b) => ORDER[state(a)] - ORDER[state(b)] || byDueId(a, b));
  return saved.concat(rest.map(t => t.id));
}
function saveOrder(order){ data.day = { ...data.day, order, cap: dayCap() }; commit(); }
const aboveLine = order => order.slice(0, order.indexOf(LINE)).map(byId);

// Prérequis non faits qui empêchent une tâche du jour de démarrer à son tour
function dayIssue(t, order){
  const line = order.indexOf(LINE), i = order.indexOf(t.id);
  if (i > line) return '';
  for (const d of t.deps.map(byId)){
    if (!d || d.status === 'done') continue;
    const j = order.indexOf(d.id);
    if (j < 0) return `Attend le jalon « ${d.title} ».`;
    if (j > line) return `Bloquée par « ${d.title} », sous la ligne.`;
    if (j > i) return `À faire après « ${d.title} », placée plus bas.`;
  }
  return '';
}
// Place chaque prérequis non fait juste avant la tâche du jour qui en dépend
function pullDeps(){
  const order = dayOrder(), out = [], seen = new Set();
  const visit = t => {
    if (!t || seen.has(t.id) || t.status === 'done') return;
    seen.add(t.id);
    t.deps.forEach(d => visit(byId(d)));
    if (!isMs(t)) out.push(t.id);
  };
  aboveLine(order).forEach(visit);
  saveOrder([...out, LINE, ...order.filter(id => id !== LINE && !out.includes(id))]);
}
function fitLine(){
  const ids = dayOrder().filter(id => id !== LINE);
  let total = sumPts(doneToday()), n = 0;
  while (n < ids.length && total + ptsOf(byId(ids[n])) <= dayCap()) total += ptsOf(byId(ids[n++]));
  ids.splice(n, 0, LINE); saveOrder(ids);
}
function shiftItem(id, d){
  const o = dayOrder(), i = o.indexOf(id), j = i + d;
  if (i < 0 || j < 0 || j >= o.length) return;
  o.splice(i, 1); o.splice(j, 0, id); saveOrder(o);
}

const chev = up => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="${up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const GRIP = '<span class="grip" aria-hidden="true"><svg viewBox="0 0 12 20" width="12" height="20"><g fill="currentColor"><circle cx="3" cy="4" r="1.6"/><circle cx="9" cy="4" r="1.6"/><circle cx="3" cy="10" r="1.6"/><circle cx="9" cy="10" r="1.6"/><circle cx="3" cy="16" r="1.6"/><circle cx="9" cy="16" r="1.6"/></g></svg></span>';
function drow(id, order){
  if (id === LINE) return `<li class="drow dline" data-id="0" tabindex="0" aria-label="Ligne de flottaison">
    ${GRIP}<span class="dline-name">Ligne de flottaison</span><span class="dline-sum" id="dlineSum"></span>
    <button type="button" data-shift="-1" aria-label="Monter la ligne">${chev(true)}</button><button type="button" data-shift="1" aria-label="Descendre la ligne">${chev(false)}</button></li>`;
  const t = byId(id), s = state(t), di = dueInfo(t), issue = dayIssue(t, order);
  const cls = ['drow', s, t.id === selected ? 'sel' : '', mine(t) ? '' : 'other', query && matches(t) ? 'match' : ''].join(' ');
  return `<li class="${cls}" data-id="${id}" tabindex="0" aria-label="${esc(t.title)}">
    ${GRIP}<button type="button" class="dcheck" data-check="${id}" aria-label="Terminer : ${esc(t.title)}"><i></i></button>
    <div class="dbody"><span class="dtitle">${esc(t.title)}</span>
      <div class="dmeta"><span class="dtoday">Aujourd'hui</span>${s === 'ready' ? '' : `<span class="spill ${s}">${lbl(t, s).toLowerCase()}</span>`}${t.area ? `<span>${AREA[t.area]}</span>` : ''}${t.due ? `<span class="kdue ${di.cls}">${esc(di.cls === 'soon' || di.cls === 'late' ? di.txt : fmtDate(t.due))}</span>` : ''}</div>
      ${issue ? `<span class="dissue">${esc(issue)}</span>` : ''}</div>
    <select data-size="${id}" aria-label="Taille de : ${esc(t.title)}">${sizeOptions(t, 'Taille ?')}</select></li>`;
}
function daySummary(order){
  const done = doneToday(), todo = aboveLine(order), all = done.concat(todo);
  const cap = dayCap(), d = sumPts(done), total = sumPts(all), gap = cap - total, base = Math.max(cap, total);
  const part = k => sumPts(all.filter(t => (t.area || '') === k));
  const noSize = todo.filter(t => !t.size).length, bad = todo.filter(t => dayIssue(t, order)).length;
  const msg = !all.length ? 'Remonte des tâches au-dessus de la ligne.' : gap < 0 ? `Ça déborde de ${pts(-gap)}. Remonte la ligne.` : gap ? `Encore ${pts(gap)} de marge.` : 'Journée pleine, pile à ta capacité.';
  return { total, html: `
    <h2>Ma journée</h2>
    <div><strong class="dtotal">${pts(total)}</strong> <span class="muted">sur ${pts(cap)}</span></div>
    <div class="dbar" aria-hidden="true"><i class="d" style="width:${d / base * 100}%"></i><i class="${gap < 0 ? 'over' : 't'}" style="width:${(total - d) / base * 100}%"></i></div>
    <p class="dmsg ${gap < 0 ? 'over' : ''}">${msg}</p>
    <dl><div><dt>Pro</dt><dd>${pts(part('pro'))}</dd></div><div><dt>Perso</dt><dd>${pts(part('perso'))}</dd></div>
      ${part('') ? `<div><dt>Sans domaine</dt><dd>${pts(part(''))}</dd></div>` : ''}<div><dt>Faites</dt><dd>${done.length} sur ${all.length}</dd></div></dl>
    ${noSize ? `<p class="hint">${noSize} tâche${noSize > 1 ? 's' : ''} sans taille, comptée${noSize > 1 ? 's' : ''} comme ${DEF_SIZE}.</p>` : ''}
    ${bad ? `<p class="hint warn">${bad} tâche${bad > 1 ? 's' : ''} du jour ${bad > 1 ? 'attendent' : 'attend'} un prérequis.</p><button type="button" class="btn" data-dact="pull">Remonter les prérequis</button>` : ''}
    <div class="dcap"><span>Capacité du jour</span><span><button type="button" class="btn" data-cap="-1" aria-label="Réduire la capacité d'un point">−</button><b>${pts(cap)}</b><button type="button" class="btn" data-cap="1" aria-label="Augmenter la capacité d'un point">+</button></span></div>
    <p class="hint">${Object.entries(SIZES).map(([z, n]) => `${z}\u00a0=\u00a0${n}`).join(' · ')}</p>
    <button type="button" class="btn" data-dact="fit">Caler la ligne sur ${pts(cap)}</button>` };
}
function drawDaySide(order){
  const s = daySummary(order);
  document.getElementById('daySide').innerHTML = s.html;
  const l = document.getElementById('dlineSum'); if (l) l.textContent = pts(s.total);
}
const dayEl = document.getElementById('dayView');
function drawDay(){
  // Garder le focus à travers le re-dessin (déplacements au clavier)
  const a = document.activeElement, row = a && dayEl.contains(a) ? a.closest('.drow') : null;
  const attr = a && ['data-shift', 'data-size', 'data-cap', 'data-dact'].find(k => a.hasAttribute?.(k));
  const sel = attr && dayEl.contains(a) ? `[${attr}="${a.getAttribute(attr)}"]` : row ? `.drow[data-id="${row.dataset.id}"]` : '';
  const order = dayOrder(), done = doneToday();
  dayEl.classList.toggle('filter', !!who); dayEl.classList.toggle('searching', !!query);
  dayEl.innerHTML = `<div class="dmain"><ul class="dlist" id="dayList">${order.map(id => drow(id, order)).join('')}</ul>
    ${order.length === 1 ? '<p class="empty">Rien à faire. Profite de la balade.</p>' : ''}
    ${done.length ? `<h3>Faites aujourd'hui</h3><ul class="dlist">${done.map(t => `<li class="drow done"><button type="button" class="dcheck" data-uncheck="${t.id}" aria-label="Remettre à faire : ${esc(t.title)}">${DONE_ICO}</button><span class="dtitle">${esc(t.title)}</span><span class="muted">${pts(ptsOf(t))}</span></li>`).join('')}</ul>` : ''}</div>
    <div class="dside" id="daySide" aria-live="polite"></div>`;
  drawDaySide(order);
  if (sel) dayEl.querySelector(sel)?.focus({ preventScroll: true });
}
let dayDrag = null, dayDragged = false;
dayEl.addEventListener('click', e => {
  if (dayDragged){ dayDragged = false; return; }
  const b = e.target.closest('button');
  if (b){
    const ds = b.dataset;
    if (ds.shift) shiftItem(LINE, +ds.shift);
    else if (ds.cap){ data.day = { order: dayOrder(), cap: Math.min(MAX_CAP, Math.max(1, dayCap() + +ds.cap)) }; commit(); }
    else if (ds.dact === 'fit') fitLine();
    else if (ds.dact === 'pull') pullDeps();
    else if (ds.check){
      const t = byId(+ds.check), wait = t.deps.map(byId).filter(d => d && d.status !== 'done');
      if (wait.length) showToast(`« ${t.title} » attend encore : ${wait.map(d => d.title).join(', ')}.`, false);
      else { t.status = 'done'; commit(); }
    }
    else if (ds.uncheck){ const t = byId(+ds.uncheck); t.status = 'todo'; saveOrder([t.id, ...dayOrder().filter(id => id !== t.id)]); }
    return;
  }
  const r = e.target.closest('.drow[data-id]');
  if (r && +r.dataset.id && !e.target.closest('select')) select(+r.dataset.id);
});
dayEl.addEventListener('change', e => { const id = e.target.dataset.size; if (id){ setSize(byId(+id), e.target.value); commit(); } });
dayEl.addEventListener('keydown', e => {
  if (!e.target.matches('.drow[data-id]')) return;
  const id = +e.target.dataset.id;
  if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')){ e.preventDefault(); shiftItem(id, e.key === 'ArrowUp' ? -1 : 1); }
  else if (id && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); select(id); }
});
// Glisser une tâche ou la ligne. Au doigt, seule la poignée déclenche le glissement (le reste fait défiler la page).
// On déplace les voisines plutôt que l'élément saisi, pour ne pas interrompre le geste.
dayEl.addEventListener('pointerdown', e => {
  dayDragged = false;
  const row = e.target.closest('#dayList .drow');
  if (!row || dayDrag || e.button > 0 || e.target.closest('button, select') || (e.pointerType !== 'mouse' && !e.target.closest('.grip'))) return;
  const list = row.parentElement, y0 = e.clientY, orderOf = () => [...list.children].map(x => +x.dataset.id);
  const d = dayDrag = { y: y0, on: false };
  const mid = x => { const r = x.getBoundingClientRect(); return r.top + r.height / 2; };
  const place = () => {
    let moved = false, n;
    while ((n = row.nextElementSibling) && d.y > mid(n)){ list.insertBefore(n, row); moved = true; }
    while ((n = row.previousElementSibling) && d.y < mid(n)){ list.insertBefore(n, row.nextSibling); moved = true; }
    if (moved) drawDaySide(orderOf());
  };
  const tick = () => {
    if (dayDrag !== d) return;
    const v = d.y < 60 ? -12 : d.y > innerHeight - 60 ? 12 : 0;
    if (v){ scrollBy(0, v); place(); }
    requestAnimationFrame(tick);
  };
  const move = ev => {
    if (ev.pointerId !== e.pointerId) return;
    d.y = ev.clientY;
    if (!d.on){ if (Math.abs(d.y - y0) < 5) return; d.on = true; row.classList.add('dragging'); document.body.classList.add('day-drag'); tick(); }
    place();
  };
  const end = ev => {
    if (ev.pointerId !== e.pointerId) return;
    ['pointermove', 'pointerup', 'pointercancel'].forEach(k => removeEventListener(k, k === 'pointermove' ? move : end));
    document.body.classList.remove('day-drag'); dayDrag = null;
    if (!d.on) return;
    dayDragged = true; setTimeout(() => { dayDragged = false; }, 0);   // le clic qui suit le relâchement ne sélectionne pas
    if (ev.type === 'pointerup' && row.isConnected) saveOrder(orderOf()); else render();
  };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
});

/* ---------- Vue Tableau ----------
   Toutes les tâches et tous leurs attributs ; chaque cellule est modifiable (y compris les dépendances).
   Les modifications sont enregistrées à la validation du champ (Entrée, Tab ou clic ailleurs). */
const COLS = [
  ['id', '#'], ['type', 'Type'], ['title', 'Titre'], [null, 'Description'], ['status', 'Statut'],
  ['owner', 'Responsable'], ['due', 'Échéance'], ['area', 'Domaine'], ['size', 'Taille'], ['deps', 'Dépend de'], ['kids', 'Débloque'], [null, '']
];
function tableRows(){
  const f = SORTS[tSort.key];
  return visible().filter(t => matches(t) && mine(t))
    .sort((a, b) => { const x = f(a), y = f(b); return (x < y ? -1 : x > y ? 1 : 0) * tSort.dir || a.id - b.id; });
}
function trow(t){
  const s = state(t), di = dueInfo(t), ms = isMs(t);
  const blockers = t.deps.map(byId).filter(d => d && d.status !== 'done');
  const canProgress = !blockers.length;
  const opts = T().filter(o => !t.deps.includes(o.id) && !wouldCycle(t.id, o.id));
  const statusOpts = ms
    ? Object.entries(MS_STATUS_TXT).map(([k, l]) => `<option value="${k}" ${t.status === k || (k === 'todo' && t.status !== 'done') ? 'selected' : ''} ${k === 'done' && !canProgress && t.status !== 'done' ? 'disabled' : ''}>${l}</option>`)
    : Object.entries(STATUS_TXT).map(([k, l]) => `<option value="${k}" ${t.status === k ? 'selected' : ''} ${k !== 'todo' && !canProgress && t.status !== k ? 'disabled' : ''}>${l}</option>`);
  const kids = children(t.id);
  return `<tr data-id="${t.id}" class="${s} ${ms ? 'ms' : ''} ${t.id === selected ? 'sel' : ''}">
    <td class="c-id"><span class="rownum" title="Sélectionner la ligne">#${t.id}</span></td>
    <td class="c-type"><select data-f="type" aria-label="Type de la tâche ${t.id}">
      <option value="task" ${ms ? '' : 'selected'}>Tâche</option><option value="milestone" ${ms ? 'selected' : ''}>◆ Jalon</option></select></td>
    <td class="c-title"><input type="text" data-f="title" value="${esc(t.title)}" aria-label="Titre de la tâche ${t.id}"></td>
    <td class="c-desc"><textarea data-f="description" rows="1" aria-label="Description de la tâche ${t.id}" placeholder="—">${esc(t.description || '')}</textarea></td>
    <td class="c-status">
      <select data-f="status" aria-label="Statut de la tâche ${t.id}">${statusOpts.join('')}</select>
      <span class="spill ${s}">${s === 'done' ? DONE_ICO : ''}${esc(lbl(t, s).toLowerCase())}</span>
      ${t.status === 'waiting' && !ms ? `<input type="text" data-f="waitFor" class="wait-in" value="${esc(t.waitFor || '')}" placeholder="En attente de…" aria-label="Motif d'attente de la tâche ${t.id}">` : ''}
    </td>
    <td class="c-owner"><input type="text" data-f="owner" list="ownerList" value="${esc(t.owner || '')}" placeholder="Non assignée" aria-label="Responsable de la tâche ${t.id}"></td>
    <td class="c-due"><input type="date" data-f="due" value="${esc(t.due || '')}" class="${di.cls}" aria-label="Échéance de la tâche ${t.id}">
      ${t.due && (di.cls === 'late' || di.cls === 'soon') ? `<span class="due-note ${di.cls}">${esc(di.txt.split(' · ').pop())}</span>` : ''}</td>
    <td class="c-area"><select data-f="area" aria-label="Domaine de la tâche ${t.id}">${areaOptions(t)}</select></td>
    <td class="c-size"><select data-f="size" aria-label="Taille de la tâche ${t.id}" ${ms ? 'disabled' : ''}>${sizeOptions(t, '—')}</select></td>
    <td class="c-deps"><div class="dep-cell">
      ${t.deps.map(byId).filter(Boolean).map(d => `<span class="tchip ${state(d)}" title="${esc(d.title)}"><span data-goto="${d.id}">#${d.id} ${esc(d.title.length > 18 ? d.title.slice(0, 17) + '…' : d.title)}</span><button type="button" data-undep="${d.id}" aria-label="Retirer la dépendance ${esc(d.title)}">×</button></span>`).join('')}
      <select data-f="adddep" class="adddep" aria-label="Ajouter un prérequis à la tâche ${t.id}" ${opts.length ? '' : 'disabled'}>
        <option value="">＋</option>${opts.map(o => `<option value="${o.id}">#${o.id} ${esc(o.title)}</option>`).join('')}
      </select></div></td>
    <td class="c-kids">${kids.length ? `<span title="${esc(kids.map(k => '#' + k.id + ' ' + k.title).join('\n'))}">${kids.length}</span>` : '<span class="muted">—</span>'}</td>
    <td class="c-act"><div class="row-acts"><button type="button" class="row-dup" data-dup="${t.id}" aria-label="Dupliquer la tâche ${t.id}" title="Dupliquer (Ctrl+D)">
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M10.5 3.5v-.5A1.5 1.5 0 0 0 9 1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg></button><button type="button" class="row-del" data-del="${t.id}" aria-label="Supprimer la tâche ${t.id}" title="Supprimer (touche Suppr)">
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></td>
  </tr>`;
}
function drawTable(){
  tblPending = false;
  const el = document.getElementById('tableView');
  // Conserver le champ actif (et la position du curseur) à travers le re-dessin
  const a = document.activeElement, keep = a && el.contains(a) && a.dataset.f ? { id: a.closest('tr')?.dataset.id, f: a.dataset.f, pos: a.selectionStart } : null;
  const sx = el.querySelector('.tbl-scroll')?.scrollLeft || 0, sy = el.querySelector('.tbl-scroll')?.scrollTop || 0;
  const rows = tableRows(), total = T().length;
  el.innerHTML = `
    <div class="tbl-scroll"><table class="tbl">
      <thead><tr>${COLS.map(([k, l]) => k
        ? `<th class="c-${k}" aria-sort="${tSort.key === k ? (tSort.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-sort="${k}">${l}<span class="sort-ind" aria-hidden="true">${tSort.key === k ? (tSort.dir > 0 ? '▲' : '▼') : ''}</span></button></th>`
        : `<th>${l}</th>`).join('')}</tr></thead>
      <tbody>${rows.length ? rows.map(trow).join('') : `<tr class="empty-row"><td colspan="${COLS.length}">${total ? 'Aucune tâche ne correspond aux filtres.' : 'Aucune tâche pour le moment.'}</td></tr>`}</tbody>
    </table></div>
    <div class="tbl-foot">
      <button type="button" class="btn" data-addrow>+ Ajouter une ligne</button>
      <span class="muted">${rows.length === total ? `${total} tâche${total > 1 ? 's' : ''}` : `${rows.length} affichée${rows.length > 1 ? 's' : ''} sur ${total}`} · clique sur un en-tête pour trier</span>
    </div>`;
  const sc = el.querySelector('.tbl-scroll'); sc.scrollLeft = sx; sc.scrollTop = sy;
  if (keep){
    const f = el.querySelector(`tr[data-id="${keep.id}"] [data-f="${keep.f}"]`);
    if (f){ f.focus({ preventScroll: true }); try { if (keep.pos != null) f.setSelectionRange(keep.pos, keep.pos); } catch(e){} }
  }
}
function applyCell(t, f, v){
  if (f === 'title'){ t.title = v.trim() || 'Sans titre'; return null; }
  if (f === 'description'){ t.description = v; return null; }
  if (f === 'owner'){ t.owner = v.trim(); return null; }
  if (f === 'waitFor'){ t.waitFor = v.trim(); return null; }
  if (f === 'due'){ t.due = v; return null; }
  if (f === 'area'){ setArea(t, v); return null; }
  if (f === 'size'){ setSize(t, v); return null; }
  if (f === 'type'){
    if (v === 'milestone'){ t.type = 'milestone'; if (t.status === 'doing' || t.status === 'waiting') t.status = 'todo'; } else delete t.type;
    return null;
  }
  if (f === 'status'){
    const blockers = t.deps.map(byId).filter(d => d && d.status !== 'done');
    if (v !== 'todo' && blockers.length) return `« ${t.title} » attend encore : ${blockers.map(b => b.title).join(', ')}.`;
    t.status = v; return null;
  }
  if (f === 'adddep' && v){
    const d = +v;
    if (wouldCycle(t.id, d)) return 'Cette dépendance créerait une boucle : elle n’a pas été ajoutée.';
    if (!t.deps.includes(d)) t.deps.push(d);
    if (t.status !== 'todo' && byId(d).status !== 'done') t.status = 'todo';   // un nouveau prérequis non fait bloque la tâche
    return null;
  }
  return null;
}
const tblEl = document.getElementById('tableView');
tblEl.addEventListener('change', e => {
  const f = e.target.dataset.f; if (!f) return;
  const t = byId(+e.target.closest('tr').dataset.id); if (!t) return;
  const err = applyCell(t, f, e.target.value);
  if (err){ showToast(err, false); drawTable(); return; }
  selected = t.id;
  if (f === 'status' || f === 'type' || f === 'adddep'){ commit(); return; }
  // Champ texte : on enregistre tout de suite, mais on redessine après que le focus a atteint la cellule suivante
  save(); scheduleTableRender();
});
let tblPending = false;
function scheduleTableRender(){ tblPending = true; setTimeout(flushTableRender, 0); }
function flushTableRender(){
  if (!tblPending) return;
  const a = document.activeElement;
  if (a && a.tagName === 'SELECT' && tblEl.contains(a)) return;   // ne pas fermer une liste déroulante en cours d'ouverture
  tblPending = false; render();
}
tblEl.addEventListener('focusout', () => setTimeout(flushTableRender, 0));
// Entrée valide le champ texte et passe à la ligne suivante (comme un tableur)
tblEl.addEventListener('keydown', e => {
  const x = e.target;
  if (e.key === 'Enter' && x.matches('input[type=text], input[type=date]')){
    e.preventDefault();
    const tr = x.closest('tr'), next = (e.shiftKey ? tr.previousElementSibling : tr.nextElementSibling);
    const f = x.dataset.f;
    x.blur();
    const tgt = next && tblEl.querySelector(`tr[data-id="${next.dataset.id}"] [data-f="${f}"]`);
    if (tgt) tgt.focus();
  }
  if (e.key === 'Escape' && x.dataset.f){ e.stopPropagation(); drawTable(); x.blur?.(); }
});
tblEl.addEventListener('focusin', e => {
  const tr = e.target.closest('tr[data-id]'); if (!tr) return;
  const id = +tr.dataset.id;
  if (selected === id) return;
  selected = id;
  tblEl.querySelectorAll('tr.sel').forEach(r => r.classList.remove('sel'));
  tr.classList.add('sel');
  renderSide();
});
tblEl.addEventListener('click', e => {
  const s = e.target.closest('[data-sort]');
  if (s){ const k = s.dataset.sort; tSort = { key: k, dir: tSort.key === k ? -tSort.dir : 1 }; saveUi(); drawTable(); return; }
  const u = e.target.closest('[data-undep]');
  if (u){ const t = byId(+u.closest('tr').dataset.id); t.deps = t.deps.filter(d => d !== +u.dataset.undep); selected = t.id; commit(); return; }
  const g = e.target.closest('[data-goto]');
  if (g){ selected = +g.dataset.goto; render(); tblEl.querySelector(`tr[data-id="${g.dataset.goto}"]`)?.scrollIntoView({ block: 'center' }); return; }
  const d = e.target.closest('[data-del]');
  if (d){ deleteTask(+d.dataset.del); return; }
  const dup = e.target.closest('[data-dup]');
  if (dup){ duplicateTask(+dup.dataset.dup); return; }
  if (e.target.closest('[data-addrow]')){
    const id = data.seq++;
    T().push({ id, title: 'Nouvelle tâche', status: 'todo', deps: [], owner: '', due: '', description: '' });
    selected = id; query = ''; document.getElementById('q').value = '';
    tSort = { key: 'id', dir: 1 }; commit();
    const inp = tblEl.querySelector(`tr[data-id="${id}"] [data-f="title"]`);
    inp?.scrollIntoView({ block: 'center' }); inp?.focus(); inp?.select();
    return;
  }
  const tr = e.target.closest('tr[data-id]');
  if (tr && !e.target.closest('input, select, textarea, button')){ selected = +tr.dataset.id; render(); }
});

/* ---------- Panneau ---------- */
function setStatus(id, st){
  const t = byId(id); if (!t) return;
  t.status = st; commit();
  if (st === 'waiting' && id === selected) document.getElementById('editWait')?.focus();
}
function select(id){ selected = selected === id ? null : id; render(); }

function listItem(t, action){
  const s = state(t);
  const di = dueInfo(t);
  return `<li><i class="dot ${s} ${isMs(t) ? 'dia' : ''}"></i><div class="tbody"><span class="tname" data-sel="${t.id}">${isMs(t) ? '<span class="ms-pfx">Jalon</span> ' : ''}${esc(t.title)}</span>
    <span class="tmeta">${esc(t.owner || 'Non assignée')} · <span class="${di.cls}">${esc(di.txt)}</span></span>${waitTxt(t) ? `<span class="tmeta twait">${esc(waitTxt(t))}</span>` : ''}</div>${action}</li>`;
}
const byDue = (a, b) => (a.due || '9999') .localeCompare(b.due || '9999');

function renderFilters(){
  const list = owners();
  if (who && !list.includes(who)) who = '';
  document.getElementById('ownerList').innerHTML = list.map(o => `<option value="${esc(o)}"></option>`).join('');
  const f = document.getElementById('whoFilter');
  f.innerHTML = `<option value="">Tout le monde</option>` + list.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('');
  f.value = who;
}

function renderSide(){
  const st = T().map(state);
  const c = k => st.filter(x => x === k).length;
  const total = T().length, done = c('done');
  const pct = total ? Math.round(done / total * 100) : 0;
  document.getElementById('barFill').style.width = pct + '%';
  document.getElementById('pct').textContent = `${done}/${total} · ${pct} %`;
  document.getElementById('counts').innerHTML =
    [['ready','Prêtes'],['doing','En cours'],['waiting','En attente'],['blocked','Bloquées'],['done','Faites']]
      .map(([k,l]) => `<div class="count c-${k}"><strong>${c(k)}</strong><span>${l}</span></div>`).join('');
  const late = T().filter(isLate).length;
  document.getElementById('lateCount').textContent = late ? `${late} en retard` : '';
  const nm = T().filter(t => isMs(t) && t.status !== 'done' && t.due).sort(byDue)[0];
  const nmEl = document.getElementById('nextMs');
  nmEl.hidden = !nm;
  if (nm){
    const n = daysLeft(nm.due);
    nmEl.innerHTML = `<span class="ms-ico" aria-hidden="true">◆</span> Prochain jalon : <button type="button" class="linkish" data-selms="${nm.id}">${esc(nm.title)}</button> · ${fmtDate(nm.due)} <b class="${n < 0 ? 'late' : n <= 3 ? 'soon' : ''}">${n < 0 ? `${-n} j de retard` : n === 0 ? "aujourd'hui" : `J-${n}`}</b>`;
  }
  renderFilters();
  const ready = T().filter(t => state(t) === 'ready' && mine(t)).sort(byDue), doing = T().filter(t => t.status === 'doing' && mine(t)).sort(byDue);
  document.getElementById('nReady').textContent = ready.length;
  document.getElementById('nDoing').textContent = doing.length;
  document.getElementById('readyList').innerHTML = ready.length
    ? ready.map(t => listItem(t, isMs(t) ? `<button class="btn" data-act="finish" data-id="${t.id}">Atteint</button>` : `<button class="btn" data-act="start" data-id="${t.id}">Démarrer</button>`)).join('')
    : `<p class="empty">${total && done === total ? 'Tout est fait. Profite de la balade.' : 'Rien à démarrer pour l’instant : termine une tâche en cours.'}</p>`;
  const waiting = T().filter(t => state(t) === 'waiting' && mine(t)).sort(byDue);
  document.getElementById('nWaiting').textContent = waiting.length;
  document.getElementById('waitPanel').hidden = !waiting.length;
  document.getElementById('waitList').innerHTML = waiting.map(t => listItem(t, `<button class="btn" data-act="start" data-id="${t.id}">Reprendre</button>`)).join('');
  document.getElementById('doingList').innerHTML = doing.length
    ? doing.map(t => listItem(t, `<button class="btn" data-act="finish" data-id="${t.id}">Terminer</button>`)).join('')
    : `<p class="empty">Aucune tâche en cours.</p>`;
  document.getElementById('addHint').textContent = selected && byId(selected)
    ? `La nouvelle tâche dépendra de « ${byId(selected).title} ».`
    : 'Astuce : sélectionne d\'abord une tâche pour que la nouvelle en dépende.';
  renderDetail();
}

function renderDetail(){
  const el = document.getElementById('detail');
  const t = selected && byId(selected);
  if (!t){ el.innerHTML = `<h2>Tâche sélectionnée</h2><p class="empty">Clique sur une tâche pour la modifier et gérer ses dépendances.</p>`; return; }
  const s = state(t);
  const blockers = t.deps.map(byId).filter(d => d && d.status !== 'done');
  const canProgress = blockers.length === 0;
  const options = T().filter(o => !t.deps.includes(o.id) && !wouldCycle(t.id, o.id));
  const kids = children(t.id);
  el.innerHTML = `
    <h2>${isMs(t) ? 'Jalon' : 'Tâche'} #${t.id} <b style="color:var(--${s})">${lbl(t, s)}</b></h2>
    <div class="seg seg-type" role="group" aria-label="Type">
      <button data-type="task" aria-pressed="${!isMs(t)}">Tâche</button>
      <button data-type="milestone" aria-pressed="${isMs(t)}">◆ Jalon</button>
    </div>
    <input type="text" id="editTitle" value="${esc(t.title)}" aria-label="Titre de la tâche">
    <div class="field"><label class="label" for="editDesc">Description</label><textarea id="editDesc" rows="3" placeholder="Contexte, livrable attendu, critères de fin…">${esc(t.description || '')}</textarea></div>
    <div class="grid2">
      <div><label class="label" for="editOwner">Responsable</label><input type="text" id="editOwner" list="ownerList" value="${esc(t.owner || '')}" placeholder="Non assignée" autocomplete="off"></div>
      <div><label class="label" for="editDue">Échéance</label><input type="date" id="editDue" value="${esc(t.due || '')}"></div>
      <div><label class="label" for="editArea">Domaine</label><select id="editArea">${areaOptions(t)}</select></div>
      ${isMs(t) ? '' : `<div><label class="label" for="editSize">Taille</label><select id="editSize">${sizeOptions(t, '—')}</select></div>`}
    </div>
    ${isLate(t) ? `<p class="hint" style="color:var(--danger)">${esc(dueInfo(t).txt)}.</p>` : ''}
    ${lateDeps(t).length ? `<p class="hint warn">Échéance antérieure à celle de son prérequis : ${lateDeps(t).map(d => `${esc(d.title)} (${fmtDate(d.due)})`).join(', ')}.</p>` : ''}
    ${isMs(t) ? `<div class="seg seg-2w" role="group" aria-label="Statut du jalon">
      <button data-st="todo" aria-pressed="${t.status!=='done'}">À venir</button>
      <button data-st="done" aria-pressed="${t.status==='done'}" ${!canProgress && t.status!=='done' ? 'disabled' : ''}>Atteint</button>
    </div>` : `<div class="seg" role="group" aria-label="Statut">
      <button data-st="todo" aria-pressed="${t.status==='todo'}">À faire</button>
      <button data-st="doing" aria-pressed="${t.status==='doing'}" ${!canProgress && t.status!=='doing' ? 'disabled' : ''}>En cours</button>
      <button data-st="waiting" aria-pressed="${t.status==='waiting'}" ${!canProgress && t.status!=='waiting' ? 'disabled' : ''}>En attente</button>
      <button data-st="done" aria-pressed="${t.status==='done'}" ${!canProgress && t.status!=='done' ? 'disabled' : ''}>Faite</button>
    </div>`}
    ${t.status === 'waiting' && !isMs(t) ? `<div class="field"><label class="label" for="editWait">En attente de…</label><input type="text" id="editWait" value="${esc(t.waitFor || '')}" placeholder="Ex. réponse du client, livraison, validation" autocomplete="off"></div>` : ''}
    ${isMs(t) && !t.due ? `<p class="hint warn">Donne une date à ce jalon pour le placer sur l'axe de temps.</p>` : ''}
    ${blockers.length ? `<p class="hint warn">${isMs(t) ? 'Atteint quand ces tâches seront faites' : 'Bloquée par'} : ${blockers.map(b => esc(b.title)).join(', ')}.</p>` : ''}
    <div class="label">Dépend de</div>
    <div class="chips">${t.deps.length ? t.deps.map(byId).filter(Boolean).map(d =>
      `<span class="chip"><i class="dot ${state(d)}"></i><span data-sel="${d.id}">${esc(d.title)}</span><button data-undep="${d.id}" aria-label="Retirer la dépendance ${esc(d.title)}">×</button></span>`).join('') : '<span class="hint">Aucun prérequis.</span>'}</div>
    <select id="addDep" aria-label="Ajouter une dépendance" ${options.length ? '' : 'disabled'}>
      <option value="">${options.length ? '+ Ajouter un prérequis…' : 'Aucun prérequis possible (cycle)'}</option>
      ${options.map(o => `<option value="${o.id}">#${o.id} ${esc(o.title)}</option>`).join('')}
    </select>
    <div class="label">Débloque</div>
    <div class="chips">${kids.length ? kids.map(k => `<span class="chip" style="padding-right:9px"><i class="dot ${state(k)}"></i><span data-sel="${k.id}">${esc(k.title)}</span></span>`).join('') : '<span class="hint">Aucune tâche ne dépend de celle-ci.</span>'}</div>
    <div class="row"><button class="btn" data-act="deselect">Fermer</button><span class="row-end"><button class="btn" data-act="duplicate" title="Dupliquer (Ctrl+D)">Dupliquer</button><button class="btn danger" data-act="delete" title="Supprimer (touche Suppr)">Supprimer</button></span></div>
    <p class="kbd-hint">Raccourcis : <kbd>Ctrl</kbd>+<kbd>D</kbd> dupliquer · <kbd>Suppr</kbd> supprimer</p>`;
}

function render(){ syncView(); drawMain(); renderSide(); }
function commit(){ save(); render(); }

/* ---------- Événements ---------- */
document.getElementById('g').addEventListener('click', e => {
  const n = e.target.closest('.node');
  if (n) select(+n.dataset.id); else { selected = null; render(); }
});
document.getElementById('g').addEventListener('keydown', e => {
  const n = e.target.closest('.node'); if (n && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); select(+n.dataset.id); }
});
document.querySelector('aside').addEventListener('click', e => {
  const sel = e.target.closest('[data-sel]'); if (sel){ selected = null; select(+sel.dataset.sel); return; }
  const st = e.target.closest('[data-st]'); if (st && !st.disabled){ setStatus(selected, st.dataset.st); return; }
  const ty = e.target.closest('[data-type]');
  if (ty){
    const t = byId(selected);
    if (ty.dataset.type === 'milestone'){ t.type = 'milestone'; if (t.status === 'doing' || t.status === 'waiting') t.status = 'todo'; }
    else delete t.type;
    commit(); return;
  }
  const un = e.target.closest('[data-undep]'); if (un){ const t = byId(selected); t.deps = t.deps.filter(d => d !== +un.dataset.undep); commit(); return; }
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act;
  if (act === 'start') setStatus(+a.dataset.id, 'doing');
  if (act === 'finish') setStatus(+a.dataset.id, 'done');
  if (act === 'deselect'){ selected = null; render(); }
  if (act === 'delete') deleteTask(selected);
  if (act === 'duplicate') duplicateTask(selected);
});
document.querySelector('aside').addEventListener('change', e => {
  if (e.target.id === 'addDep' && e.target.value){ byId(selected).deps.push(+e.target.value); commit(); }
  if (e.target.id === 'editOwner'){ byId(selected).owner = e.target.value.trim(); commit(); }
  if (e.target.id === 'editDue'){ byId(selected).due = e.target.value; commit(); }
  if (e.target.id === 'editArea'){ setArea(byId(selected), e.target.value); commit(); }
  if (e.target.id === 'editSize'){ setSize(byId(selected), e.target.value); commit(); }
  if (e.target.id === 'editWait'){ byId(selected).waitFor = e.target.value.trim(); commit(); }
});
document.querySelector('aside').addEventListener('input', e => {
  if (e.target.id === 'editTitle'){ byId(selected).title = e.target.value || 'Sans titre'; save(); drawMain(); }
  if (e.target.id === 'editDesc'){ byId(selected).description = e.target.value; save(); drawMain(); }
});
document.getElementById('addForm').addEventListener('submit', e => {
  e.preventDefault();
  const inp = document.getElementById('newTitle'), title = inp.value.trim();
  if (!title){ inp.focus(); return; }
  const id = data.seq++;
  const ownEl = document.getElementById('newOwner'), dueEl = document.getElementById('newDue'), descEl = document.getElementById('newDesc');
  const msEl = document.getElementById('newMs');
  T().push({id, title, status:'todo', deps: selected && byId(selected) ? [selected] : [], owner: ownEl.value.trim(), due: dueEl.value, description: descEl.value.trim(), ...(msEl.checked ? {type:'milestone'} : {})});
  const nt = byId(id), arEl = document.getElementById('newArea'), szEl = document.getElementById('newSize');
  setArea(nt, arEl.value); if (!msEl.checked) setSize(nt, szEl.value);
  szEl.value = '';                                   // le domaine reste choisi pour la saisie suivante
  msEl.checked = false;
  inp.value = ''; dueEl.value = ''; descEl.value = ''; selected = id; commit();
});
document.getElementById('whoFilter').addEventListener('change', e => { who = e.target.value; render(); });
document.getElementById('nextMs').addEventListener('click', e => {
  const b = e.target.closest('[data-selms]'); if (!b) return;
  selected = +b.dataset.selms; render();
  document.querySelector(`#g [data-id="${b.dataset.selms}"], .kcard[data-id="${b.dataset.selms}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
});
/* ---------- Suppression d'une tâche (bouton ou touche Suppr), avec annulation ---------- */
let undo = null, toastTimer = null;
function deleteTask(id){
  const t = byId(id); if (!t) return;
  const saved = clone(t), pid = store.id;
  const dependents = T().filter(x => x.deps.includes(id)).map(x => x.id);
  data.tasks = T().filter(x => x.id !== id);
  T().forEach(x => x.deps = x.deps.filter(d => d !== id));
  if (selected === id) selected = null;
  commit();
  undo = () => {
    if (store.id !== pid || byId(id)) return;
    saved.deps = saved.deps.filter(d => byId(d));
    T().push(saved);
    dependents.forEach(x => { const k = byId(x); if (k && !k.deps.includes(id)) k.deps.push(id); });
    selected = id; commit();
  };
  showToast(`« ${t.title} » supprimée.`);
}
/* ---------- Duplication d'une tâche (bouton, ligne du tableau ou Ctrl+D), avec annulation ---------- */
function duplicateTask(id){
  const t = byId(id); if (!t) return;
  const copy = clone(t), nid = data.seq++, pid = store.id;
  copy.id = nid;
  copy.title = (t.title + ' (copie)').slice(0, 300);
  copy.deps = t.deps.filter(d => byId(d));          // mêmes prérequis ; les tâches qu'elle débloque ne sont pas modifiées
  copy.status = 'todo';                              // la copie repart à zéro
  delete copy.waitFor;
  const i = T().indexOf(t);
  T().splice(i + 1, 0, copy);
  selected = nid; commit();
  if (view === 'table') tblEl.querySelector(`tr[data-id="${nid}"]`)?.scrollIntoView({ block: 'nearest' });
  else document.querySelector(`#g [data-id="${nid}"], .kcard[data-id="${nid}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  const ti = document.getElementById('editTitle'); if (ti && view !== 'table'){ ti.focus(); ti.select(); }
  undo = () => {
    if (store.id !== pid || !byId(nid)) return;
    data.tasks = T().filter(x => x.id !== nid);
    T().forEach(x => x.deps = x.deps.filter(d => d !== nid));
    if (selected === nid) selected = id;
    commit();
  };
  showToast(`« ${t.title} » dupliquée (#${nid}).`);
}
function showToast(text, canUndo = true){
  const el = document.getElementById('toast');
  el.querySelector('span').textContent = text;
  document.getElementById('toastUndo').hidden = !canUndo;
  if (!canUndo) undo = null;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 7000);
}
function hideToast(){ const el = document.getElementById('toast'); if (el) el.hidden = true; undo = null; }
function runUndo(){ const f = undo; hideToast(); if (f) f(); }
document.getElementById('toastUndo').addEventListener('click', runUndo);

const isTyping = el => !!(el && el.closest && el.closest('input, textarea, select, [contenteditable]'));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape'){
    if (!document.getElementById('projMenu').hidden){
      if (armedDel){ armedDel = null; renderMenu(); menuEl.querySelector('button')?.focus(); return; }
      closeMenu(); document.getElementById('projBtn').focus(); return;
    }
    if (selected && !isTyping(e.target)){ selected = null; render(); }
    return;
  }
  if (isTyping(e.target) || e.altKey) return;
  if (e.key === '/' && !e.ctrlKey && !e.metaKey){ e.preventDefault(); qEl.focus(); qEl.select(); return; }
  if (view === 'seq' && !e.ctrlKey && !e.metaKey){
    if (e.key === '+' || e.key === '='){ e.preventDefault(); stepScale(1); return; }
    if (e.key === '-'){ e.preventDefault(); stepScale(-1); return; }
    if (e.key === '0'){ e.preventDefault(); setScale(1); return; }
  }
  if ((e.key === 'Delete' || e.key === 'Backspace') && !e.ctrlKey && !e.metaKey && selected){
    e.preventDefault(); deleteTask(selected); return;
  }
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'd' && selected){ e.preventDefault(); duplicateTask(selected); return; }
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && undo){ e.preventDefault(); runUndo(); }
});

/* ---------- Menu des projets ---------- */
const menuEl = document.getElementById('projMenu'), projBtn = document.getElementById('projBtn');
let armedDel = null;   // id du projet dont la suppression attend une confirmation
const plural = n => `${n} tâche${n > 1 ? 's' : ''}`;
function renderMenu(){
  const list = store.list.map(p => p.id === store.id ? summary(p.id, data) : p)
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  if (armedDel && !list.some(p => p.id === armedDel)) armedDel = null;
  document.getElementById('projCount').textContent = list.length;
  document.getElementById('projList').innerHTML = list.length ? list.map(p => p.id === armedDel ? `
    <li class="prow confirm">
      <span class="pconfirm">Supprimer « ${esc(p.name)} » et ${plural(p.total)} ? Action définitive.</span>
      <span class="pconfirm-actions">
        <button type="button" class="pc-cancel" data-pcancel>Annuler</button>
        <button type="button" class="pc-ok" data-pdelok="${esc(p.id)}">Supprimer</button>
      </span>
    </li>` : `
    <li class="prow"><button type="button" role="menuitem" class="popen" data-proj="${esc(p.id)}" ${p.id === store.id ? 'aria-current="true"' : ''}>
      <span class="pname">${esc(p.name)}</span>
      <span class="pstat">${p.done}/${p.total}</span>
      <span class="pbar"><i style="width:${p.total ? Math.round(p.done / p.total * 100) : 0}%"></i></span>
    </button><button type="button" class="pdel" data-pdel="${esc(p.id)}" aria-label="Supprimer le projet ${esc(p.name)}" title="Supprimer ce projet">
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5M6.8 7v4M9.2 7v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </button></li>`).join('') : '<li class="empty">Aucun projet.</li>';
}
function openMenu(){
  armedDel = null; refreshList(); renderMenu();
  menuEl.hidden = false; projBtn.setAttribute('aria-expanded', 'true');
  (menuEl.querySelector('[aria-current]') || menuEl.querySelector('button'))?.focus();
}
function closeMenu(){ menuEl.hidden = true; projBtn.setAttribute('aria-expanded', 'false'); armedDel = null; }
function armDelete(id){
  armedDel = id; renderMenu();
  menuEl.querySelector('[data-pdelok]')?.focus();
}
projBtn.addEventListener('click', () => menuEl.hidden ? openMenu() : closeMenu());
document.addEventListener('click', e => {
  // un élément du menu re-dessiné n'est plus dans la page : ce n'est pas un clic extérieur
  if (!menuEl.hidden && e.target.isConnected && !e.target.closest('.proj')) closeMenu();
});
menuEl.addEventListener('click', async e => {
  const p = e.target.closest('[data-proj]');
  if (p){ closeMenu(); if (p.dataset.proj !== store.id) await openProject(p.dataset.proj); return; }
  const d = e.target.closest('[data-pdel]');
  if (d){ armDelete(d.dataset.pdel); return; }
  if (e.target.closest('[data-pcancel]')){
    const id = armedDel; armedDel = null; renderMenu();
    menuEl.querySelector(`[data-pdel="${CSS.escape(id || '')}"]`)?.focus();
    return;
  }
  const ok = e.target.closest('[data-pdelok]');
  if (ok){
    const id = ok.dataset.pdelok, current = id === store.id;
    armedDel = null;
    if (current) closeMenu();
    await deleteProject(id);
    if (!current){ renderMenu(); (menuEl.querySelector('[aria-current]') || menuEl.querySelector('button'))?.focus(); }
    setSync('Projet supprimé.');
    return;
  }
  const a = e.target.closest('[data-pact]'); if (!a) return;
  if (a.dataset.pact === 'new'){
    closeMenu(); await createProject(blankProject());
    const n = document.getElementById('projectName'); n.focus(); n.select();
  }
  if (a.dataset.pact === 'sample'){ closeMenu(); await createProject(clone(SAMPLE)); }
  if (a.dataset.pact === 'sampleBig'){ closeMenu(); await createProject(bigSample()); }
  if (a.dataset.pact === 'delete') armDelete(store.id);
});
menuEl.addEventListener('keydown', e => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault();
  const items = [...menuEl.querySelectorAll('button')], i = items.indexOf(document.activeElement);
  items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
});

const nameEl = document.getElementById('projectName');
nameEl.addEventListener('input', () => { data.name = nameEl.value; save(); });
document.getElementById('newArea').innerHTML = areaOptions();
document.getElementById('newSize').innerHTML = sizeOptions(null, '—');

boot();
