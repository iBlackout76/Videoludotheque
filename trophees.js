'use strict';
// Trophées d'un jeu : liste importée d'un fichier texte « [Rang] Nom — Description », une case par trophée
const trOuvert=new Set();
const TR_RANGS={Platine:'#0a84c6',Or:'#b8860b',Argent:'#7d8794',Bronze:'#a0602c'};
function trLire(texte){
 return texte.replace(/^\uFEFF/,'').split(/\r?\n/).map(l=>{const m=l.trim().match(/^\[([^\]]*)\]\s*(.*?)\s+—\s*(.*)$/);
  if(!m||!m[2])return null;const r=m[1].trim();return{r:r?r[0].toUpperCase()+r.slice(1):'',n:m[2],d:m[3]}}).filter(Boolean)}
// Achèvement automatique : le Platine s'il y en a un, sinon tous les trophées cochés.
// L'ancienne valeur est gardée (achAvant) pour la remettre si on décoche.
function trAchevement(g,l){
 const platines=l.filter(t=>t.r==='Platine'),complet=l.length>0&&(platines.length?platines:l).every(t=>t.o);
 if(complet){const cons=consolesOf(g).join(' ');
  const v=platines.length?'Trophée Platine':/PlayStation/.test(cons)?'Tous les trophées':/Xbox|iOS/.test(cons)?'Tous les succès':'Toutes les réalisations';
  return isAch(g)?{}:{achevement:v,achAvant:g.achevement||''}}
 return g.achAvant===undefined?{}:{achevement:g.achAvant,achAvant:undefined,anneeAch:''}}
const trResume=l=>`${l.filter(t=>t.o).length} / ${l.length}`;
const trPourcent=l=>Math.floor(100*l.filter(t=>t.o).length/l.length);
const trSection=g=>`<details class="serie trophees" data-jeu="${esc(g.id)}" ${trOuvert.has(g.id)?'open':''}><summary>🏆 Trophées <span class="trnb">${g.trophees?.length?trResume(g.trophees):''}</span></summary><div class="trbox"></div></details>`;
function trBrancher(g){
 const d=dlg.querySelector('details.trophees');if(!d)return;
 d.addEventListener('toggle',()=>d.open?trOuvert.add(g.id):trOuvert.delete(g.id));
 const box=d.querySelector('.trbox');
 // toujours repartir de la fiche enregistrée : la synchro peut l'avoir mise à jour
 const liste=()=>get(g.id)?.trophees||[];
  // renvoie vrai si le champ Achèvement a changé
 const ecrire=async l=>{const avant=get(g.id);if(!avant)return;const maj=trAchevement(avant,l);
  db.games[g.id]={...avant,trophees:l,...maj,_m:Date.now()};await save();autoSync();
  return maj.achevement!==undefined&&maj.achevement!==avant.achevement};
 // réaffiche la fiche sans perdre la position de lecture
 const rafraichir=()=>{const y=dlg.scrollTop;viewGame(g.id,true);dlg.scrollTop=y;render()};
 const compter=()=>{const l=liste();d.querySelector('.trnb').textContent=l.length?trResume(l):'';
  const p=box.querySelector('.trpc');if(p&&l.length){p.querySelector('b').textContent=trPourcent(l)+' %';p.querySelector('progress').value=trPourcent(l)}};
 const dessiner=msg=>{const l=liste();
  box.innerHTML=`${l.length?'<div class="trpc"><span>Progression</span><b></b><progress max="100" aria-label="Progression des trophées"></progress></div>':''}${l.map((t,i)=>`<label class="tr"><input type="checkbox" data-i="${i}" ${t.o?'checked':''}><span><b>${esc(t.n)}</b><em style="--r:${TR_RANGS[t.r]||'#666'}">${esc(t.r)}</em><small>${esc(t.d)}</small></span></label>`).join('')||'<p class="sub">Aucune liste pour ce jeu.</p>'}
<div class="phboutons"><label class="phbtn">📄 ${l.length?'Réimporter':'Importer'} la liste (.txt)<input type="file" accept=".txt,text/plain" hidden></label>${l.length?'<button type="button" class="trsup">Supprimer la liste</button>':''}</div><p class="sub trmsg" aria-live="polite">${esc(msg||'')}</p>`;
  compter();
  box.querySelector('input[type=file]').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
   const neuf=trLire(await f.text());
   if(!neuf.length)return dessiner('Aucun trophée reconnu dans ce fichier.');
   // les cases déjà cochées sont conservées (même nom de trophée)
   const coches=new Set(liste().filter(t=>t.o).map(t=>norm(t.n))),noms=new Set(neuf.map(t=>norm(t.n)));
   const perdus=[...coches].filter(n=>!noms.has(n)).length;
   if(perdus&&!confirm(`${perdus} trophée(s) coché(s) ne sont pas dans ce fichier. Remplacer quand même la liste ?`))return;
   if(await ecrire(neuf.map(t=>coches.has(norm(t.n))?{...t,o:1}:t)))rafraichir();else dessiner(`${neuf.length} trophées importés.`)};
  const sup=box.querySelector('.trsup');
  if(sup)sup.onclick=async()=>{if(!confirm('Supprimer la liste des trophées et les cases cochées ?'))return;if(await ecrire([]))rafraichir();else dessiner()}};
 box.onchange=async e=>{const i=e.target.dataset?.i;if(i===undefined)return;
  const l=liste().map((t,k)=>k===+i?{...t,o:e.target.checked?1:0}:t);if(await ecrire(l))rafraichir();else compter()};
 dessiner()}
