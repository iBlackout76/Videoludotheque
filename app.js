'use strict';
const CONSOLES=['PlayStation','PlayStation 2','PlayStation 3','PlayStation 4','PlayStation 5','PlayStation Portable','PlayStation Vita','Game Boy','Game Boy Color','Game Boy Advance','Nintendo DS','Nintendo DSi','Nintendo 3DS','New Nintendo 3DS','Nintendo 64','Nintendo GameCube','Wii','Wii U','Nintendo Switch','Nintendo Switch 2','Xbox 360','Windows','iOS','Mobile'];
// consoles regroupées : filtre et répartition sous la console principale
const GROUPE={'Nintendo DSi':'Nintendo DS','New Nintendo 3DS':'Nintendo 3DS'};
const famille=c=>GROUPE[c]||c;
const STATUTS=['Dans la collection','Liste de souhaits','Précommandé','Acheté','Archivé'];
const COMPLETION=['Pas commencé','En cours','Partiellement','Terminé','Jeu service','Archivé'];
const ACHEV=['Pas commencé','En cours','Partiellement','Trophée Platine','Tous les trophées','Tous les succès','Toutes les réalisations','Voir les jeux compilés',"Pas d'achèvement"];
const ANNEES=['',...Array.from({length:new Date().getFullYear()-2013},(_,i)=>String(new Date().getFullYear()-i)),'Indéterminée'];
const FORMATS=['Physique','Numérique'];
const SUPPORTS=['Cartouche','CD','DVD','BD','BD UHD','Téléchargement','UMD','PlayStation Store','PlayStation Store - Classic PSOne','Mini DVD - Disque optique Nintendo GameCube','DVD - Disque optique Nintendo Wii','iDensity - Disque optique Nintendo Wii U','DSi Shop - DSiWare','Wii Shop - WiiWare','Wii Shop - Virtual Console','Nintendo eShop','Nintendo eShop - Virtual Console','Nintendo eShop - Virtual Console - Programme Ambassadeur','Xbox Games Store','Xbox Games Store - Xbox Live Arcade','Xbox Games Store - Xbox Live Indie Games','Microsoft Store','Steam','App Store','App Store - Apple Arcade','Google Play Store'];
const CHART_EXCLUDED=['PlayStation Store - Classic PSOne','Wii Shop - Virtual Console','Nintendo eShop - Virtual Console','Nintendo eShop - Virtual Console - Programme Ambassadeur','Xbox Games Store - Xbox Live Arcade'];

/* ---------- stockage ---------- */
let db={games:{},dlc:{}};
const idb=()=>new Promise((ok,ko)=>{const r=indexedDB.open('ludo',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
async function load(){const d=await idb();return new Promise((ok,ko)=>{const r=d.transaction('kv').objectStore('kv').get('db');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)})}
// anciennes valeurs d'année supprimées ; un jeu service reste identifié par sa complétion
const nettoyer=()=>{for(const g of Object.values(db.games||{})){if(g.annee==='Jeu service'){g.completion='Jeu service';g.annee=''}else if(g.annee==='Voir les jeux compilés')g.annee=''}};
async function save(){nettoyer();const d=await idb();return new Promise((ok,ko)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(db,'db');t.oncomplete=ok;t.onerror=()=>ko(t.error)})}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const live=t=>Object.values(db[t]).filter(x=>!x._del);
const get=id=>db.games[id]&&!db.games[id]._del?db.games[id]:null;
const merge=(a,b)=>{for(const t of['games','dlc'])for(const[id,r]of Object.entries(b[t]||{}))if(!a[t][id]||r._m>a[t][id]._m)a[t][id]=r;return a};

/* ---------- vues (mêmes filtres que Notion) ---------- */
const estComp=g=>live('games').some(x=>x.compilation===g.id);
// une compilation n'est pas comptée : ce sont ses jeux qui le sont
const isDone=g=>g.completion==='Terminé'&&!estComp(g);
const isAch=g=>!sansAch(consolesOf(g),g.supports||[])&&['Trophée Platine','Tous les trophées','Tous les succès','Toutes les réalisations'].includes(g.achevement);
const ANNEES_ACH=['',...Array.from({length:new Date().getFullYear()-2004},(_,i)=>String(new Date().getFullYear()-i))];
let calYear=null,calCat=null,calPick=false;const openSeries=new Set();
const VIEWS={
 'Collection':g=>g.completion!=='Archivé'&&!['Liste de souhaits','Précommandé','Acheté','Archivé'].includes(g.statut),
 'Souhaits':g=>['Liste de souhaits','Acheté','Précommandé'].includes(g.statut),
 'Complétion':g=>isDone(g)||isAch(g),
 'Pas commencé':g=>g.completion==='Pas commencé'&&g.statut==='Dans la collection',
 'Archives':g=>g.statut==='Archivé',
 'Répartition':g=>!get(g.compilation)&&(g.supports||[]).some(s=>SUPPORTS.includes(s)&&!CHART_EXCLUDED.includes(s))&&!['Jeu service','Archivé'].includes(g.completion)&&g.statut==='Dans la collection',
 'DLC':null,'Réglages':null};
for(const[name,f]of Object.entries(VIEWS))if(f&&name!=='Complétion')VIEWS[name]=g=>!get(g.compilation)&&f(g);
let view='Collection',limit=100;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cmp=(a,b)=>a.titre.localeCompare(b.titre,'fr',{numeric:true});
const norm=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const ICONS={'Collection':['📚','#6d4aff'],'Souhaits':['💖','#d9368b'],'Complétion':['🏁','#14945f'],'Pas commencé':['⏳','#c96a0a'],'Archives':['🗄️','#6b7280'],'Répartition':['📊','#0b84a5'],'DLC':['🧩','#d9560b'],'Réglages':['⚙️','#54516b']};
function skin(c=''){
 const short={'PlayStation':'PS1','PlayStation 2':'PS2','PlayStation 3':'PS3','PlayStation 4':'PS4','PlayStation 5':'PS5','PlayStation Portable':'PSP','PlayStation Vita':'Vita','Game Boy':'GB','Game Boy Color':'GBC','Game Boy Advance':'GBA','Nintendo DS':'DS','Nintendo DSi':'DSi','Nintendo 3DS':'3DS','New Nintendo 3DS':'New 3DS','Nintendo 64':'N64','Nintendo GameCube':'GC','Wii':'Wii','Wii U':'Wii U','Nintendo Switch':'NSW','Nintendo Switch 2':'NSW2','Xbox 360':'360','Windows':'PC','iOS':'iOS','Mobile':'📱'}[c]||'?';
 const color=c.startsWith('PlayStation')?'#1f5fd6':/^(Game Boy|Nintendo|Wii)/.test(c)?'#e0283c':c.startsWith('Xbox')?'#178a2e':c==='Windows'?'#0f8f6b':c==='iOS'?'#62646e':'#8b3fd9';
 return{short,color}}
const ART={
 disc:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>',
 cart:'<path d="M5 3h14v18H5zM8 7h8v6H8zM8 17h8"/>',
 hand:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M9 5h6v6H9zM9 16h3M10.5 14.5v3M15 16h.01"/>',
 wide:'<rect x="2" y="6" width="20" height="12" rx="4"/><path d="M8 9h8v6H8zM4.5 12h1M18.5 12h1"/>',
 dual:'<rect x="4" y="2" width="16" height="9" rx="1.5"/><rect x="4" y="13" width="16" height="9" rx="1.5"/><path d="M9 15.5h6v4H9z"/>',
 pc:'<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 21h8M12 16v5"/>',
 phone:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>'};
const KIND={'PlayStation Portable':'wide','PlayStation Vita':'wide','Game Boy':'hand','Game Boy Color':'hand','Game Boy Advance':'wide','Nintendo DS':'dual','Nintendo DSi':'dual','Nintendo 3DS':'dual','New Nintendo 3DS':'dual','Nintendo 64':'cart','Nintendo Switch':'wide','Nintendo Switch 2':'wide','Windows':'pc','iOS':'phone','Mobile':'phone'};
const noLogo=new Set();
function emblem(c=''){const s=skin(c),file=c==='Mobile'?'Mobile':s.short.replace(/\W/g,'');
 const svg=`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ART[KIND[c]||'disc']}</svg>`;
 const img=c&&!noLogo.has(file)?`<img src="logos/${file}.png" alt="" onload="this.parentNode.classList.add('custom')" onerror="noLogo.add('${file}');this.remove()">`:'';
 return`<div class="tile">${img}${svg}<small>${c==='Mobile'?'Mobile':s.short}</small></div>`}
const pill=(t,c)=>t?`<span class="pill" style="--p:${c}">${esc(t)}</span>`:'';
const tone=t=>({'Terminé':'#16a34a','En cours':'#ea8a0c','Partiellement':'#ea8a0c','Pas commencé':'#e0283c','Liste de souhaits':'#d9368b','Précommandé':'#8b3fd9','Acheté':'#0a84c6'}[t]||'#6b7280');
// plusieurs consoles (g.consoles) et versions liées (g.groupe)
const consolesOf=g=>g.consoles?.length>1?g.consoles:[g.console||''];
const consTxt=g=>g.consoles?.length>1?g.consoles.join(' · '):g.console||'';
function emblemG(g){const l=consolesOf(g);if(l.length<2)return emblem(g.console);
 const f=$('#fc').value,hit=f&&l.find(x=>famille(x)===f);if(hit)return emblem(hit);
 if(!l.every(x=>x.startsWith('PlayStation')))return emblem(l[0]);
 const img=noLogo.has('PSStore')?'':`<img src="logos/PSStore.png" alt="" onload="this.parentNode.classList.add('custom')" onerror="if(this.src.endsWith('PSStore.png'))this.src='logos/PSN.png';else{noLogo.add('PSStore');this.remove()}">`;
 return`<div class="tile">${img}<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">${ART.disc}</svg><small>PSN</small></div>`}
// les anciens champs « Jeu d'origine / de substitution » comptent comme des liens
const lies=(a,b)=>(a.groupe&&a.groupe===b.groupe)||a.origine===b.id||b.origine===a.id||a.substitution===b.id||b.substitution===a.id;
function versionsDe(id){const l=live('games'),vu=new Set([id]),file=[get(id)].filter(Boolean);
 while(file.length){const a=file.pop();for(const b of l)if(!vu.has(b.id)&&lies(a,b)){vu.add(b.id);file.push(b)}}
 vu.delete(id);return[...vu].map(get).filter(Boolean).sort(cmp)}
const row=g=>{const s=skin(g.console);return`<div class="row" data-id="${esc(g.id)}" style="--k:${s.color}">${emblemG(g)}<div class="info"><div class="name">${esc(g.titre)}</div><div class="sub">${esc([consTxt(g),g.edition].filter(Boolean).join(' · '))}</div>${get(g.compilation)?`<div class="sub">📦 Fait partie de : ${esc(get(g.compilation).titre)}</div>`:''}<div class="pills">${pill(g.completion,tone(g.completion))}${(g.formats||[]).map(f=>pill(f,f==='Physique'?'#5b8cff':'#98a1b8')).join('')}${g.statut!=='Dans la collection'?pill(g.statut,tone(g.statut)):''}${/Trophée|Tous|Toutes/.test(g.achevement||'')?pill('🏆 '+g.achevement,'#b58400'):''}</div></div></div>`};
const grid=l=>`<div class="grid">${l.map(row).join('')}</div>`;
function hero(){const own=live('games').filter(VIEWS['Collection']);const done=own.filter(g=>g.completion==='Terminé').length;
 $('#stats').innerHTML=[[own.length,'dans la collection'],[own.length?Math.round(done/own.length*100)+' %':'0 %','terminés'],[live('games').filter(VIEWS['Souhaits']).length,'souhaits']].map(([n,t])=>`<div><b>${n}</b>${t}</div>`).join('')+formatChart()}
function formatChart(){
 const l=live('games').filter(VIEWS['Répartition']);
 const n=['Physique','Numérique'].map(f=>[f,l.filter(g=>g.formats?.includes(f)).length]),max=Math.max(1,...n.map(x=>x[1]));
 return`<button type="button" id="chart" class="${view==='Répartition'?'on':''}" aria-label="Répartition par console">${n.map(([f,v])=>`<span class="hrow ${f==='Numérique'?'num':''}"><span>${f}</span><span class="track"><i style="width:${v/max*100}%"></i></span><b>${v}</b></span>`).join('')}<small>Détail par console ›</small></button>`}

function render(){
 hero();
 $('#nav').innerHTML=Object.keys(VIEWS).filter(v=>v!=='Répartition').map(v=>`<button data-v="${v}" class="${v===view?'on':''}" style="--c:${ICONS[v][1]}">${ICONS[v][0]} ${v}</button>`).join('');
 const c=$('#fc').value;
 $('#fc').innerHTML='<option value="">Toutes les consoles</option>'+CONSOLES.filter(x=>!GROUPE[x]).map(x=>`<option ${x===c?'selected':''}>${x}</option>`).join('');
 const m=$('#main');
 if(view==='Réglages'){settings(m);phReglages(m);if(tabTrail.length)m.insertAdjacentHTML('afterbegin',BACK);return}
 const q=norm($('#q').value);
 if(view==='DLC'){
  const l=live('dlc').map(d=>({...d,jeu:get(d.game)})).filter(d=>norm(d.titre+' '+(d.jeu?.titre||'')).includes(q)&&(!c||inConsole(d.jeu||{},c))).sort(cmp);
  m.innerHTML=`<p class="sub">${l.length} DLC</p><div class="grid">`+l.slice(0,limit).map(d=>`<div class="row" data-dlc="${esc(d.id)}"><div class="info"><div class="name">${d.possede?'✅':'⬜️'} ${esc(d.titre)}</div><div class="sub">${esc(d.jeu?[d.jeu.titre,consTxt(d.jeu)].join(' · '):'')}</div></div></div>`).join('')+'</div>'+more(l.length);if(tabTrail.length)m.insertAdjacentHTML('afterbegin',BACK);return}
 const l=live('games').filter(g=>VIEWS[view](g)&&(!c||inConsole(g,c))&&norm([g.titre,...(g.series||[]),...live('games').filter(x=>x.compilation===g.id).map(x=>x.titre)].join(' ')).includes(q)).sort(cmp);
 if(view==='Répartition'){chart(m,l);if(tabTrail.length)m.insertAdjacentHTML('afterbegin',BACK);return}
 let h=`<p class="sub">${l.length} jeu(x)</p>`;
 if(view==='Complétion')h+=calendar(l);
 else h+=grid(l.slice(0,limit))+more(l.length);
 m.innerHTML=(tabTrail.length?BACK:'')+h;
}
const more=n=>n>limit?'<p><button id="more">Afficher plus</button></p>':'';
const inConsole=(g,c)=>consolesOf(g).some(x=>famille(x)===c);
function calendar(l){
 const by={},put=(y,k,g)=>(by[y]??={f:[],a:[]})[k].push(g);
 for(const g of l){if(isDone(g))put(g.annee||'À renseigner','f',g);if(isAch(g))put(g.anneeAch||'À renseigner','a',g)}
 const years=Object.keys(by).filter(y=>/^\d{4}$/.test(y)).sort((a,b)=>b-a),autres=['Indéterminée','À renseigner'].filter(y=>by[y]);
 if(!years.length&&!autres.length)return'<p class="sub">Aucun jeu terminé ou achevé pour le moment.</p>';
 if(!by[calYear])calYear=years[0]||autres[0];
 const i=years.indexOf(calYear),o=by[calYear];
 const arrow=(y,t,label)=>`<button type="button" data-year="${y||''}" aria-label="${label}" ${y?'':'disabled'}>${t}</button>`;
 const tile=(k,t)=>`<button type="button" class="case" data-cat="${k}" aria-pressed="${calCat===k}"><span>${t}</span><b>${o[k].length}</b></button>`;
 const nb=y=>new Set([...by[y].f,...by[y].a].map(g=>g.id)).size;
 const haut=`<div class="autres">${autres.map(y=>`<button type="button" data-year="${y}" aria-pressed="${!calPick&&calYear===y}">${y} (${nb(y)})</button>`).join('')}${years.length?`<button type="button" data-pick aria-pressed="${calPick}">📅 Voir le calendrier</button>`:''}</div>`;
 if(calPick)return haut+`<div class="annees">${years.map(y=>`<button type="button" data-year="${y}" aria-pressed="${calYear===y}"><b>${y}</b><small>🏁 ${by[y].f.length} · 🏆 ${by[y].a.length}</small></button>`).join('')}</div>`;
 return haut+`<div class="yearnav">${arrow(i<0?years[0]:years[i+1],'‹','Année précédente')}<b>${esc(calYear)}</b>${arrow(i>0?years[i-1]:'','›','Année suivante')}</div>
<div class="cases">${tile('f','🏁 Terminés')}${tile('a','🏆 Achèvement')}</div>
${calCat?(o[calCat].length?grid([...o[calCat]].sort(cmp)):'<p class="sub">Aucun jeu.</p>'):'<p class="sub">Touche une case pour voir les jeux.</p>'}`}
$('#main').addEventListener('click',e=>{const y=e.target.closest('[data-year]'),c=e.target.closest('[data-cat]');
 if(e.target.closest('[data-pick]')){calPick=!calPick;render()}
 else if(y&&y.dataset.year){calYear=y.dataset.year;calPick=false;render()}else if(c){calCat=calCat===c.dataset.cat?null:c.dataset.cat;render()}});
function chart(m,l){
 const by={};for(const g of l){const o=by[famille(g.console)||'(sans)']??={p:0,n:0,t:0};o.t++;if(g.formats?.includes('Physique'))o.p++;if(g.formats?.includes('Numérique'))o.n++}
  m.innerHTML=`<p class="sub">${l.length} jeux · <b style="color:var(--phy)">■</b> Physique · <b style="color:var(--num)">■</b> Numérique</p>`+Object.entries(by).sort().map(([k,o])=>`<div class="stat"><div style="display:flex;gap:10px;align-items:center;--k:${skin(k).color}">${emblem(k==='(sans)'?'':k)}<b>${esc(k)}</b></div> <span class="sub">${o.t} (physique ${o.p}, numérique ${o.n})</span><div class="bar"><i style="width:${o.p/(o.p+o.n||1)*100}%;background:var(--phy)"></i><i style="width:${o.n/(o.p+o.n||1)*100}%;background:var(--num)"></i></div></div>`).join('');
}

/* ---------- formulaires ---------- */
const dlg=$('#dlg');
let curView=null,trail=[],lockY=0;const tabTrail=[];
// bloque l'arrière-plan tant qu'une fiche est ouverte (nécessaire sur iOS)
new MutationObserver(()=>{const b=document.body;
 if(dlg.open&&!b.classList.contains('lock')){lockY=scrollY;b.style.top=-lockY+'px';b.classList.add('lock')}
 else if(!dlg.open&&b.classList.contains('lock')){b.classList.remove('lock');b.style.top='';scrollTo(0,lockY);curView=null;trail=[]}
}).observe(dlg,{attributes:true,attributeFilter:['open']});
function goBack(){
 if(!dlg.open){const v=tabTrail.pop();if(v){view=v;limit=100;render();scrollTo(0,0)}return}
 const f=$('#f');
 if(f){if(dlg.dataset.dirty&&!confirm('Quitter sans enregistrer les modifications ?'))return;$('#close').click();return}
 let p;while((p=trail.pop())&&(p===curView||!get(p)));p?viewGame(p,true):dlg.close()}
dlg.addEventListener('click',e=>{if(e.target.closest('.back'))goBack()});
$('#main').addEventListener('click',e=>{if(e.target.closest('.back'))goBack()});
let touch=null;
addEventListener('touchstart',e=>{const t=e.touches[0];
 touch=e.touches.length===1&&!e.target.closest('nav,input,select,textarea,.viewer')?{x:t.clientX,y:t.clientY,at:Date.now()}:null},{passive:true});
addEventListener('touchend',e=>{if(!touch)return;const t=e.changedTouches[0],dx=t.clientX-touch.x,dy=Math.abs(t.clientY-touch.y);
 if(dx>80&&dy<dx*0.5&&Date.now()-touch.at<700){e.preventDefault();goBack()}touch=null},{passive:false});
const opts=(list,v)=>[...new Set([...list,v??''])].map(o=>`<option ${o===(v??'')?'selected':''}>${esc(o)}</option>`).join('');
const checks=(name,list,v=[])=>[...new Set([...list,...v])].map(o=>`<label><input type="checkbox" name="${name}" value="${esc(o)}" ${v.includes(o)?'checked':''}><span>${esc(o)}</span></label>`).join('');
const label=g=>`${g.titre} — ${consTxt(g)||'?'}${g.edition?' ('+g.edition+')':''} #${g.id.slice(-4)}`;
const PHYSIQUES=['Cartouche','CD','DVD','BD','BD UHD','UMD','Mini DVD - Disque optique Nintendo GameCube','DVD - Disque optique Nintendo Wii','iDensity - Disque optique Nintendo Wii U'];
const APPLE_SUPPORTS=['App Store','App Store - Apple Arcade'];
const SANS_ACHEVEMENT=['PlayStation','PlayStation 2','PlayStation Portable','Game Boy','Game Boy Color','Game Boy Advance','Nintendo DS','Nintendo DSi','Nintendo 3DS','New Nintendo 3DS','Nintendo 64','Nintendo GameCube','Wii','Wii U','Nintendo Switch','Nintendo Switch 2','Mobile'];
const consolesForm=f=>f.multi.checked?[...f.querySelectorAll('[name=consoles]:checked')].map(i=>i.value):[f.console.value].filter(Boolean);
const sansAch=(cons,supports)=>supports.includes('PlayStation Store - Classic PSOne')||(cons.length>0&&cons.every(c=>SANS_ACHEVEMENT.includes(c)));
function applyRules(f){
 const multi=f.multi.checked,cons=consolesForm(f);
 $('#oneC').hidden=multi;$('#manyC').hidden=!multi;
 const sans=sansAch(cons,[...f.querySelectorAll('[name=supports]:checked')].map(i=>i.value)),compil=f.estCompilation.checked;
 f.achevement.parentNode.hidden=sans;
 f.annee.parentNode.hidden=compil;$('#anComp').hidden=!compil;
 f.anneeAch.parentNode.hidden=sans||(compil&&!isAch({achevement:f.achevement.value}));
 const apple=cons.length>0&&cons.every(c=>c==='iOS');
 for(const i of f.querySelectorAll('[name=formats]')){if(apple)i.checked=i.value==='Numérique';i.parentNode.hidden=apple&&i.value!=='Numérique'}
 const formats=[...f.querySelectorAll('[name=formats]:checked')].map(i=>i.value);
 for(const i of f.querySelectorAll('[name=supports]')){
  const ok=apple?APPLE_SUPPORTS.includes(i.value):formats.includes(PHYSIQUES.includes(i.value)?'Physique':'Numérique');
  i.disabled=!ok;i.parentNode.hidden=!ok}
}
function applyComp(pid,forced){
 const p=get(pid);if(!p)return;
 const kids=()=>live('games').filter(x=>x.compilation===pid&&!['Archivé','Jeu service'].includes(x.completion));
 if(forced)for(const k of kids())if(k.completion!=='Terminé')db.games[k.id]={...k,completion:'Terminé',_m:Date.now()}
 const c=kids().map(k=>k.completion);if(!c.length)return;
 const v=c.every(x=>x==='Terminé')?'Terminé':c.every(x=>x==='Pas commencé')?'Pas commencé':c.some(x=>x==='Terminé'||x==='Partiellement')?'Partiellement':'En cours';
 if(v!==p.completion)db.games[pid]={...p,completion:v,_m:Date.now()}
}
function setupComp(f,before,all){
 const items=before.map(x=>({id:x.id,titre:x.titre}));
 const input=$('#compNew'),box=$('#compBox'),list=$('#compList');
 const draw=()=>{list.innerHTML=items.map((k,i)=>`<div class="chip">${k.id?`<button type="button" class="open" data-open="${esc(k.id)}">${esc(k.titre)} ›</button>`:`<span>${esc(k.titre)} <small>(nouvelle fiche)</small></span>`}<button type="button" data-rm="${i}" aria-label="Retirer">✕</button></div>`).join('')};
 const add=()=>{const v=input.value.trim();if(!v)return true;
  const hit=all.find(x=>label(x)===v);
  if(hit&&get(hit.compilation)&&!before.some(b=>b.id===hit.id)&&!confirm('Ce jeu est déjà dans une autre compilation. Le déplacer ?'))return false;
  const titre=hit?hit.titre:v;
  if(!items.some(k=>hit?k.id===hit.id:norm(k.titre)===norm(titre)))items.push({id:hit?.id,titre});
  input.value='';draw();return true};
 $('#compAdd').onclick=()=>{add();input.focus()};
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add()}};
 let dirty=false;f.addEventListener('input',()=>dirty=true);
 list.onclick=e=>{const o=e.target.closest('[data-open]');
  if(o){if((dirty||items.length!==before.length||items.some(k=>!k.id))&&!confirm('Quitter sans enregistrer les modifications ?'))return;return viewGame(o.dataset.open)}
  const b=e.target.closest('[data-rm]');if(b){items.splice(+b.dataset.rm,1);dlg.dataset.dirty='1';draw()}};
 const show=()=>box.hidden=!f.estCompilation.checked;
 f.estCompilation.onchange=show;show();draw();
 return{items,add}}
// séries : jeux possédés partageant la même série (souhaits exclus)
const BACK='<button type="button" class="back">‹ Retour</button>';
const nomsSeries=()=>{const m=new Map();for(const g of live('games'))for(const x of g.series||[])if(!m.has(norm(x)))m.set(norm(x),x);return m};
// badge d'achèvement des tuiles (rien sur les consoles sans achèvement)
const pastilleAch=x=>{const a=x.achevement;if(sansAch(consolesOf(x),x.supports||[])||!a||a==="Pas d'achèvement"||a==='Voir les jeux compilés')return'';
 return pill('🏆 '+(a==='Trophée Platine'?'Platiné':a),isAch(x)?'#0a84c6':tone(a))};
const tuile=x=>`<button type="button" class="mini" data-id="${esc(x.id)}" style="--k:${skin(x.console).color}">${emblemG(x)}<span>${esc(x.titre)}</span><small>${esc(consTxt(x))}</small>${pill(x.completion,tone(x.completion))}${pastilleAch(x)}</button>`;
// un jeu contenu dans une compilation est représenté par la compilation elle-même
const blocsSeries=g=>(g.series||[]).map(nom=>{const k=norm(nom),vus=new Map();
 for(const x of live('games')){if(!(x.series||[]).some(y=>norm(y)===k))continue;const t=get(x.compilation)||x;
  if(t.id!==g.id&&t.id!==g.compilation&&t.statut!=='Liste de souhaits')vus.set(t.id,t)}
 const l=[...vus.values()].sort(cmp),key=g.id+'|'+k;
 return l.length?`<details class="serie" data-s="${esc(key)}" ${openSeries.has(key)?'open':''}><summary>Série : ${esc(nom)} (${l.length} autre${l.length>1?'s':''})</summary><div class="minis">${l.map(tuile).join('')}</div></details>`:''}).join('');
dlg.addEventListener('toggle',e=>{const k=e.target.dataset?.s;if(k)e.target.open?openSeries.add(k):openSeries.delete(k)},true);
function viewGame(id,isBack){
 const g=get(id);if(!g)return;
 if(!isBack&&dlg.open&&curView&&curView!==id)trail.push(curView);
 curView=id;
 const fields=[['Statut',g.statut],['Console',consTxt(g)],['Édition',g.edition],['Format(s)',(g.formats||[]).join(', ')],['Support(s)',(g.supports||[]).join(', ')],['Série/univers',(g.series||[]).join(', ')],['Complétion',g.completion],['Année de complétion',g.annee],['Achèvement',g.achevement],["Année d'achèvement",g.anneeAch],['Complétude',g.completude],['Commentaire(s)',g.commentaire]];
 const jeux=live('games').filter(x=>x.compilation===id).sort(cmp),sans=sansAch(consolesOf(g),g.supports||[]);
 if(jeux.length){const detail=k=>jeux.filter(x=>x[k]).map(x=>x.titre+' : '+x[k]);
  fields.find(x=>x[0]==='Année de complétion')[1]=detail('annee').join('\n');
  fields.find(x=>x[0]==="Année d'achèvement")[1]=[...(isAch(g)&&g.anneeAch?['Compilation entière : '+g.anneeAch]:[]),...detail('anneeAch')].join('\n')}
 const block=(k,t)=>{const s=live('games').filter(x=>x[k]===id).sort(cmp);return s.length?`<h4>${t}</h4>${grid(s)}`:''};
 const dl=live('dlc').filter(d=>d.game===id).sort(cmp);
 dlg.innerHTML=`<div class="view" style="--k:${skin(g.console).color}">${BACK}<div class="head">${emblemG(g)}<h3 tabindex="-1" autofocus>${esc(g.titre)}</h3></div>
${get(g.compilation)?`<button type="button" id="back" class="partof">📦 Fait partie de : ${esc(get(g.compilation).titre)} ›</button>`:''}
<dl>${fields.filter(x=>x[1]&&!(sans&&/achèvement/i.test(x[0]))).map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
${jeux.length?`<h4>Jeux de la compilation</h4><div class="minis">${jeux.map(tuile).join('')}</div>`:''}${versionsDe(id).length?`<h4>Variante(s)</h4>${grid(versionsDe(id))}`:''}
${dl.length?`<h4>DLC</h4>${dl.map(d=>`<p>${d.possede?'✅':'⬜️'} ${esc(d.titre)}</p>`).join('')}`:''}
${phSection(g)}
${sans||g.statut==='Liste de souhaits'?'':trSection(g)}
${blocsSeries(g)}
<div class="actions"><button type="button" id="edit" class="primary">Modifier</button><button type="button" id="close">Fermer</button></div></div>`;
 if(!dlg.open)dlg.showModal();
 dlg.scrollTop=0;dlg.querySelector('h3').focus({preventScroll:true});
 $('#edit').onclick=()=>editGame(id);
 $('#close').onclick=()=>dlg.close();
 if($('#back'))$('#back').onclick=()=>viewGame(g.compilation);
 phBrancher(g);
 trBrancher(g);
}
function champAnnee(nom,titre,liste,v){v=v||'';
 const l=[...new Set([...liste.filter(Boolean),v].filter(Boolean))];
 return`<div class="champ"><span>${titre}</span><input type="hidden" name="${nom}" value="${esc(v)}"><button type="button" class="anbtn" aria-expanded="false">📅 <b>${esc(v||'Choisir une année')}</b></button><div class="angrid" hidden>${l.map(y=>`<button type="button" data-an="${esc(y)}" aria-pressed="${y===v}">${esc(y)}</button>`).join('')}<button type="button" data-an="" class="effacer">Effacer</button></div></div>`}
function brancherAnnees(f){for(const c of f.querySelectorAll('.champ')){const b=c.querySelector('.anbtn'),gr=c.querySelector('.angrid'),i=c.querySelector('input');
 const ouvrir=o=>{gr.hidden=!o;b.setAttribute('aria-expanded',o)};
 b.onclick=()=>ouvrir(gr.hidden);
 gr.onclick=e=>{const y=e.target.closest('[data-an]');if(!y)return;i.value=y.dataset.an;b.querySelector('b').textContent=i.value||'Choisir une année';
  for(const x of gr.querySelectorAll('[aria-pressed]'))x.setAttribute('aria-pressed',x.dataset.an===i.value);ouvrir(false);dlg.dataset.dirty='1'}}}
function editGame(id){
 const g=id?db.games[id]:{statut:view==='Souhaits'?'Liste de souhaits':'Dans la collection',completion:'Pas commencé',achevement:'Pas commencé',formats:[]};
 const all=live('games').filter(x=>x.id!==id).sort(cmp);
 const dl=id?live('dlc').filter(d=>d.game===id).sort(cmp):[];
 dlg.innerHTML=`<form id="f">${BACK}${id?'<h3 tabindex="-1" autofocus>Modifier</h3>':''}
<label>Statut<select name="statut">${opts(STATUTS,g.statut)}</select></label>
<label>Titre<input name="titre" required value="${esc(g.titre)}"></label><div id="dup" class="sub"></div>
${get(g.compilation)?`<button type="button" id="back" class="partof">📦 Fait partie de : ${esc(get(g.compilation).titre)} ›</button>`:''}
<label><input type="checkbox" name="estCompilation" ${(g.estCompilation??(!!id&&live('games').some(x=>x.compilation===id)))?'checked':''}> Compilation</label>
<div id="compBox" hidden><p class="sub">La complétion est calculée d'après ces jeux. Choisir « Terminé » les termine tous.</p><div id="compList"></div><div class="addline"><input id="compNew" list="jeux" placeholder="Titre d'un jeu de la compilation" aria-label="Titre d'un jeu de la compilation"><button type="button" id="compAdd">Ajouter</button></div></div>
<label id="oneC">Console<select name="console">${opts(['',...CONSOLES],g.console)}</select></label>
<label><input type="checkbox" name="multi" ${g.consoles?.length>1?'checked':''}> Plusieurs consoles</label>
<fieldset id="manyC" hidden><legend>Consoles</legend>${checks('consoles',CONSOLES,g.consoles||[])}</fieldset>
<label>Édition<input name="edition" value="${esc(g.edition)}"></label>
<fieldset><legend>Format(s)</legend>${checks('formats',FORMATS,g.formats)}</fieldset>
<fieldset><legend>Support(s)</legend>${checks('supports',SUPPORTS,g.supports)}</fieldset>
<label>Série/univers (séparés par ;)<input name="series" list="seriesList" autocomplete="off" value="${esc((g.series||[]).join('; '))}"></label><datalist id="seriesList"></datalist>
<label>Complétion<select name="completion">${opts(COMPLETION,g.completion)}</select></label>
${champAnnee('annee','Année de complétion',ANNEES,g.annee)}
<label>Achèvement<select name="achevement">${opts(ACHEV,g.achevement)}</select></label>
${champAnnee('anneeAch',"Année d'achèvement",ANNEES_ACH,g.anneeAch)}
<p class="sub" id="anComp" hidden>Les années d'une compilation viennent de ses jeux : renseigne-les sur leurs fiches.</p>
<label>Complétude<input name="completude" value="${esc(g.completude)}"></label>
<label>Commentaire(s)<textarea name="commentaire">${esc(g.commentaire)}</textarea></label>
<label for="verNew">Variante(s)</label><div id="verList"></div><div class="addline"><input id="verNew" list="jeux" placeholder="Chercher une variante" aria-label="Chercher une variante"><button type="button" id="verAdd">Ajouter</button></div>
<datalist id="jeux">${all.map(x=>`<option value="${esc(label(x))}">`).join('')}</datalist>
${id?`<h4>DLC</h4>${dl.map(d=>`<div class="row" data-dlc="${esc(d.id)}">${d.possede?'✅':'⬜️'} ${esc(d.titre)}</div>`).join('')}<button type="button" id="newdlc">+ DLC</button>`:''}
<div class="actions"><button class="primary">Enregistrer</button>${id?'<button type="button" id="del">Supprimer</button>':'<button value="again">Enregistrer + suivant</button>'}<button type="button" id="close">Fermer</button></div></form>`;
 if(!dlg.open)dlg.showModal();
 dlg.scrollTop=0;
 dlg.querySelector('h3')?.focus({preventScroll:true});
 const f=$('#f');
 delete dlg.dataset.dirty;f.oninput=()=>dlg.dataset.dirty='1';
 const rules=()=>applyRules(f);f.console.onchange=rules;for(const i of f.querySelectorAll('[name=formats],[name=supports],[name=consoles]'))i.onchange=rules;
 f.multi.onchange=()=>{const boxes=[...f.querySelectorAll('[name=consoles]')];
  if(f.multi.checked){for(const i of boxes)if(i.value===f.console.value)i.checked=true}
  else{const first=boxes.find(i=>i.checked);if(first)f.console.value=first.value}rules()};
 rules();
 const noms=[...nomsSeries().values()].sort((a,b)=>a.localeCompare(b,'fr'));
 const suggere=()=>{const v=f.series.value,i=v.lastIndexOf(';'),debut=i<0?'':v.slice(0,i+1)+' ';$('#seriesList').innerHTML=noms.map(x=>`<option value="${esc(debut+x)}">`).join('')};
 f.series.addEventListener('input',suggere);suggere();
 const old=id?versionsDe(id).map(x=>x.id):[];let vers=[...old];
 const drawVer=()=>{$('#verList').innerHTML=vers.map(v=>`<div class="chip"><button type="button" class="open" data-open="${esc(v)}">${esc(label(get(v)).replace(/ #\w+$/,''))} ›</button><button type="button" data-rm="${esc(v)}" aria-label="Retirer">✕</button></div>`).join('')};
 const addVer=()=>{const v=$('#verNew').value.trim();if(!v)return true;const hit=all.find(x=>label(x)===v);
  if(!hit){alert('Jeu introuvable : choisis-le dans la liste proposée.');return false}
  vers=[...new Set([...vers,hit.id,...versionsDe(hit.id).map(x=>x.id)])].filter(x=>x!==id);$('#verNew').value='';dlg.dataset.dirty='1';drawVer();return true};
 $('#verAdd').onclick=addVer;
 $('#verNew').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addVer()}};
 $('#verList').onclick=e=>{const o=e.target.closest('[data-open]');
  if(o){if(dlg.dataset.dirty&&!confirm('Quitter sans enregistrer les modifications ?'))return;return viewGame(o.dataset.open)}
  const b=e.target.closest('[data-rm]');if(b){vers=vers.filter(x=>x!==b.dataset.rm);dlg.dataset.dirty='1';drawVer()}};
 drawVer();
 const before=id?live('games').filter(x=>x.compilation===id).sort(cmp):[];
 const comp=setupComp(f,before,all);
 brancherAnnees(f);f.achevement.onchange=rules;f.estCompilation.addEventListener('change',rules);rules();
 if($('#back'))$('#back').onclick=()=>viewGame(g.compilation);
 f.titre.oninput=()=>{const t=norm(f.titre.value.trim());const d=t?all.filter(x=>norm(x.titre)===t):[];$('#dup').textContent=d.length?'⚠️ Déjà présent : '+d.map(x=>consTxt(x)+' ('+x.statut+')').join(', '):''};
 f.onsubmit=async e=>{e.preventDefault();if(f.estCompilation.checked&&!comp.add())return;
  if(!addVer())return;
  if(!f.estCompilation.checked&&before.length&&!confirm('Détacher les '+before.length+' jeu(x) de cette compilation ? Leurs fiches sont conservées.'))return;
  const d=new FormData(f);
  const n={...g,id:id||uid(),_m:Date.now()};
  for(const k of['titre','statut','edition','completion','annee','achevement','completude','commentaire','anneeAch'])n[k]=d.get(k).trim();
  const cons=consolesForm(f);n.console=cons[0]||'';n.consoles=cons.length>1?cons:[];
  n.formats=d.getAll('formats');n.supports=d.getAll('supports');
  if(sansAch(cons,n.supports))n.achevement=n.anneeAch='';
  const connues=nomsSeries();n.series=[...new Map(d.get('series').split(';').map(s=>s.trim()).filter(Boolean).map(x=>[norm(x),connues.get(norm(x))||x])).values()];
  n.estCompilation=d.has('estCompilation');
  if(n.estCompilation){n.annee='';if(!isAch(n))n.anneeAch=''}
  db.games[n.id]=n;
  if([...old].sort().join()!==[...vers].sort().join()){const groupe=vers.length?uid():'';
   for(const v of new Set([n.id,...old,...vers]))db.games[v]={...db.games[v],groupe:v===n.id||vers.includes(v)?groupe:'',origine:'',substitution:'',_m:Date.now()}}
  const kept=n.estCompilation?comp.items:[];
  for(const x of before)if(!kept.some(k=>k.id===x.id))db.games[x.id]={...db.games[x.id],compilation:'',_m:Date.now()};
  for(const k of kept){
   if(k.id){if(db.games[k.id].compilation!==n.id)db.games[k.id]={...db.games[k.id],compilation:n.id,_m:Date.now()}}
   else{const c={id:uid(),_m:Date.now(),titre:k.titre,console:n.console,consoles:[...n.consoles],statut:n.statut,formats:[...n.formats],supports:[...n.supports],series:[...n.series],edition:'',completion:'Pas commencé',annee:'',achevement:sansAch(cons,n.supports)?'':'Pas commencé',completude:'',commentaire:'',compilation:n.id};db.games[c.id]=c}}
  const moved=kept.map(k=>k.id&&all.find(x=>x.id===k.id)?.compilation).filter(x=>x&&x!==n.id);
  if(n.estCompilation)applyComp(n.id,n.completion==='Terminé'&&g.completion!=='Terminé');
  for(const p of[n.compilation,...moved])if(p)applyComp(p);
  await save();
  render();autoSync();if(e.submitter?.value==='again'){editGame();$('#f').titre.focus()}else if(id)viewGame(n.id);else dlg.close()};
 $('#close').onclick=()=>id?viewGame(id):dlg.close();
 if(id){$('#del').onclick=async()=>{if(!confirm('Supprimer ce jeu ?'))return;db.games[id]={id,_del:true,_m:Date.now()};if(g.compilation)applyComp(g.compilation);await save();dlg.close();render();autoSync()};
  $('#newdlc').onclick=()=>editDlc(null,id)}
}
function editDlc(id,game){
 const d=id?db.dlc[id]:{game};
 dlg.innerHTML=`<form id="f">${BACK}<h3 tabindex="-1" autofocus>DLC — ${esc(get(d.game)?.titre)}</h3><label>Titre du DLC<input name="titre" required value="${esc(d.titre)}"></label><label><input type="checkbox" name="possede" ${d.possede?'checked':''}> Possession</label><div class="actions"><button class="primary">Enregistrer</button>${id?'<button type="button" id="del">Supprimer</button>':''}<button type="button" id="close">Fermer</button></div></form>`;
 if(!dlg.open)dlg.showModal();
 delete dlg.dataset.dirty;$('#f').oninput=()=>dlg.dataset.dirty='1';
 const f=$('#f'),done=async r=>{db.dlc[r.id]=r;await save();render();autoSync();curView&&get(curView)?viewGame(curView,true):dlg.close()};
 f.onsubmit=e=>{e.preventDefault();done({...d,id:id||uid(),titre:f.titre.value.trim(),possede:f.possede.checked,_m:Date.now()})};
 $('#close').onclick=()=>curView&&get(curView)?viewGame(curView,true):dlg.close();
 if(id)$('#del').onclick=()=>confirm('Supprimer ce DLC ?')&&done({id,_del:true,_m:Date.now()});
}

/* ---------- import CSV Notion ---------- */
function parseCSV(s){s=s.replace(/^\uFEFF/,'');const rows=[];let r=[],v='',q=false;
 for(let i=0;i<s.length;i++){const c=s[i];
  if(q){if(c==='"'){if(s[i+1]==='"'){v+='"';i++}else q=false}else v+=c}
  else if(c==='"')q=true;else if(c===','){r.push(v);v=''}else if(c==='\n'){r.push(v);rows.push(r);r=[];v=''}else if(c!=='\r')v+=c}
 if(v||r.length){r.push(v);rows.push(r)}
 const h=(rows.shift()||[]).map(x=>x.trim());return rows.filter(x=>x.some(Boolean)).map(x=>Object.fromEntries(h.map((k,i)=>[k,(x[i]||'').trim()])))}
function relNames(cell,known){
 if(!cell)return[];
 const link=/\s\((?:https?:\/\/\S+?|\S+?\.md)\)(?:,\s*|$)/;
 if(link.test(cell))return cell.split(link).filter(Boolean);
 if(known.has(norm(cell)))return[cell];
 const p=cell.split(', '),out=[];
 for(let i=0;i<p.length;){let j=p.length;while(j>i+1&&!known.has(norm(p.slice(i,j).join(', '))))j--;out.push(p.slice(i,j).join(', '));i=j}
 return out}
const list=s=>s?s.split(', ').filter(Boolean):[];
function buildImport(gameRows,dlcRows){
 const now=Date.now(),games={},dlc={},byTitle=new Map(),issues=[];
 const recs=gameRows.map(r=>{const g={id:uid(),_m:now,titre:r['Titre']||'',console:r['Console']||'',statut:r['Statut']||'',edition:r['Édition']||'',completion:r['Complétion']||'',annee:r['Année de complétion']||'',achevement:r['Achèvement']||'',completude:r['Complétude']||'',commentaire:r['Commentaire(s)']||'',formats:list(r['Format(s)']),supports:list(r['Support(s)']),series:list(r['Série/univers']),favori:/^(yes|oui|true)$/i.test(r['Favoris']||'')};
  games[g.id]=g;const k=norm(g.titre);byTitle.set(k,[...(byTitle.get(k)||[]),g]);return[g,r]});
 const find=(name,from)=>{const c=(byTitle.get(norm(name))||[]).filter(x=>x!==from);const same=c.filter(x=>x.console===from?.console);const pick=same.length===1?same[0]:c[0];
  if(!pick)issues.push('Introuvable : '+name);else if(c.length>1&&same.length!==1)issues.push('À vérifier (homonymes) : '+name+(from?' ← '+from.titre:''));return pick};
 for(const[g,r]of recs){
  for(const[col,k]of[['Compilation','compilation'],["Jeu d'origine",'origine'],['Jeu de substitution','substitution']]){const n=relNames(r[col],byTitle)[0];if(n)g[k]=find(n,g)?.id||''}}
 for(const[g,r]of recs)for(const[col,k]of[['Jeux compilés','compilation'],['Variante(s)','origine'],['Variante(s) de substitution','substitution']])for(const n of relNames(r[col],byTitle)){const x=find(n,g);if(x&&!x[k])x[k]=g.id}
 for(const r of dlcRows){const d={id:uid(),_m:now,titre:r['Titre du DLC']||'',possede:/^(yes|oui|true)$/i.test(r['Possession']||'')};const n=relNames(r['Vidéoludothèque'],byTitle)[0];if(n)d.game=find(n)?.id||'';dlc[d.id]=d}
 return{games,dlc,issues}}

/* ---------- synchro GitHub ---------- */
const cfg=()=>{try{return JSON.parse(localStorage.getItem('sync'))||{}}catch{return{}}};
const b64=s=>{const u=new TextEncoder().encode(s);let o='';for(let i=0;i<u.length;i+=32768)o+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(o)};
async function sync(){
 const{repo,token}=cfg();if(!repo||!token)throw Error('Synchro non configurée');
 const url=`https://api.github.com/repos/${repo}/contents/collection.json`;
 const call=(accept,o={})=>fetch(url,{cache:'no-store',...o,headers:{Authorization:'Bearer '+token,Accept:accept}});
 for(let t=0;t<3;t++){
  let sha;const meta=await call('application/vnd.github+json');
  if(meta.ok){sha=(await meta.json()).sha;const raw=await call('application/vnd.github.raw+json');if(!raw.ok)throw Error('Lecture GitHub '+raw.status);merge(db,await raw.json());await save()}
  else if(meta.status!==404)throw Error('GitHub '+meta.status);
  const put=await call('application/vnd.github+json',{method:'PUT',body:JSON.stringify({message:'Synchro collection',content:b64(JSON.stringify(db)),sha})});
  if(put.ok)return;
  if(put.status!==409&&put.status!==422)throw Error('Écriture GitHub '+put.status)}
 throw Error('Conflit de synchro, réessaie')}
let busy=false,timer;
function autoSync(){if(!cfg().token)return;clearTimeout(timer);timer=setTimeout(async()=>{if(busy)return autoSync();busy=true;try{await sync();if(!dlg.open&&view!=='Réglages')render()}catch(e){console.warn(e)}busy=false},1500)}

function settings(m){
 const s=cfg();
 m.innerHTML=`<h3>Importer depuis Notion</h3><p class="sub">Choisis les CSV exportés (Vidéoludothèque et DLC, ensemble). L'import remplace la collection actuelle.</p><input id="csv" type="file" accept=".csv" multiple>
<h3>Synchronisation GitHub</h3><label>Dépôt privé (utilisateur/depot)<input id="repo" value="${esc(s.repo)}" autocapitalize="off"></label><label>Jeton d'accès (fine-grained, Contents : lecture et écriture)<input id="token" type="password" value="${esc(s.token)}"></label><div class="actions"><button id="sync" class="primary">Enregistrer et synchroniser</button></div>
<h3>Sauvegarde</h3><div class="actions"><button id="exp">Exporter (JSON)</button></div><label>Restaurer / fusionner un JSON<input id="imp" type="file" accept=".json"></label><p id="msg" class="sub"></p>`;
 const say=t=>$('#msg').textContent=t;
 $('#csv').onchange=async e=>{try{let g=[],d=[];for(const f of e.target.files){const r=parseCSV(await f.text());if(r[0]&&'Titre du DLC'in r[0])d=r;else if(r[0]&&'Titre'in r[0]&&'Console'in r[0])g=r;else throw Error('CSV non reconnu : '+f.name)}
  if(!g.length)throw Error('Il manque le CSV Vidéoludothèque');
  const n=buildImport(g,d);if(!confirm(`Remplacer par ${g.length} jeux et ${d.length} DLC ?`))return;
  for(const t of['games','dlc']){for(const id in db[t])db[t][id]={id,_del:true,_m:Date.now()};Object.assign(db[t],n[t])}
  await save();autoSync();say(`Importé : ${g.length} jeux, ${d.length} DLC. ${n.issues.length} relation(s) à vérifier. ${n.issues.slice(0,30).join(' | ')}`)}catch(x){say(x.message)}};
 $('#sync').onclick=async()=>{localStorage.setItem('sync',JSON.stringify({repo:$('#repo').value.trim(),token:$('#token').value.trim()}));say('Synchro…');try{await sync();say('Synchronisé.')}catch(x){say(x.message)}};
 $('#exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='collection.json';a.click()};
 $('#imp').onchange=async e=>{try{merge(db,JSON.parse(await e.target.files[0].text()));await save();autoSync();say('Fusion terminée.')}catch{say('Fichier invalide.')}};
}

$('#stats').onclick=e=>{if(e.target.closest('#chart')){tabTrail.push(view);view=view==='Répartition'?'Collection':'Répartition';limit=100;render()}};
$('#nav').onclick=e=>{const v=e.target.dataset.v;if(v&&v!==view){tabTrail.push(view);view=v;limit=100;render()}};
$('#q').oninput=$('#fc').onchange=()=>{limit=100;render()};
$('#add').onclick=()=>editGame();
for(const el of[$('#main'),dlg])el.addEventListener('click',e=>{if(e.target.id==='more'){limit+=200;return render()}const g=e.target.closest('[data-id]'),d=e.target.closest('[data-dlc]');if(g)viewGame(g.dataset.id);else if(d)editDlc(d.dataset.dlc)});
addEventListener('online',autoSync);
document.addEventListener('visibilitychange',()=>document.visibilityState==='visible'&&autoSync());
load().then(d=>{if(d){db=d;nettoyer()}render();autoSync();navigator.storage?.persist?.()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
