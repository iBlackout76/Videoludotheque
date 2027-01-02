'use strict';
// Photos des jeux, stockées sur Google Drive par un script personnel (voir Réglages)
const CATEGORIES=['Boîte avant','Boîte arrière','Disque - Cartouche','Livret','Autres'];
const phCfg=()=>{try{return JSON.parse(localStorage.getItem('photos'))||{}}catch{return{}}};
const phOuvert=new Set();
async function phApi(c,q){
 let r;try{r=await fetch(c.url,{method:'POST',body:JSON.stringify({...q,cle:c.cle})})}catch{throw Error('Connexion impossible. Vérifie le réseau et l’adresse du script.')}
 let j;try{j=await r.json()}catch{throw Error('Réponse inattendue : vérifie l’adresse et le déploiement (accès « Tout le monde »).')}
 if(j.erreur)throw Error(j.erreur);return j}
// copie réduite (2400 px maximum, JPEG)
function phReduire(file){return new Promise((ok,ko)=>{const u=URL.createObjectURL(file),i=new Image();
 i.onload=()=>{const k=Math.min(1,2400/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');
  c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);
  URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.82))};
 i.onerror=()=>{URL.revokeObjectURL(u);ko(Error('Image illisible sur cet appareil.'))};i.src=u})}
const phSection=g=>`<details class="serie photos" data-jeu="${esc(g.id)}" ${phOuvert.has(g.id)?'open':''}><summary>📷 Photos (Complétude)</summary><div class="phbox"></div></details>`;
function phBrancher(g){
 const d=dlg.querySelector('details.photos');if(!d)return;const box=d.querySelector('.phbox');let charge=false;
 const ouvrir=()=>{if(d.open){phOuvert.add(g.id);if(!charge){charge=true;phAfficher(g,box)}}else phOuvert.delete(g.id)};
 d.addEventListener('toggle',ouvrir);ouvrir()}
async function phAfficher(g,box){
 const c=phCfg();
 if(!c.url||!c.cle){box.innerHTML='<p class="sub">Configure d’abord les photos dans Réglages › Photos (Google Drive).</p>';return}
 const q={jeu:g.id,dossier:[g.titre,consTxt(g)].filter(Boolean).join(' - ')};
 let remplace=null,apercu=null;
 box.innerHTML=`<div class="phlist"><p class="sub">Chargement…</p></div>
<div class="phajout"><label>Catégorie<select class="phcat">${CATEGORIES.map(x=>`<option>${x}</option>`).join('')}</select></label>
<div class="phboutons"><label class="phbtn">📷 Prendre une photo<input type="file" accept="image/*" capture="environment" data-src="camera" hidden></label><label class="phbtn">🖼 Choisir un fichier<input type="file" accept="image/*" data-src="fichier" hidden></label></div></div>
<div class="phapercu"></div><p class="sub phmsg" aria-live="polite"></p>`;
 const $b=s=>box.querySelector(s),say=t=>$b('.phmsg').textContent=t;
 const lister=async()=>{try{const{photos}=await phApi(c,{...q,action:'liste'});
   $b('.phlist').innerHTML=photos.length?`<div class="minis">${photos.map(p=>`<button type="button" class="phmini" data-photo="${esc(p.id)}" data-nom="${esc(p.nom)}">${p.mini?`<img src="${esc(p.mini)}" alt="Photo">`:'<span class="phvide">🖼</span>'}</button>`).join('')}</div>`:'<p class="sub">Aucune photo pour ce jeu.</p>';
   for(const p of photos)if(!p.mini)phApi(c,{...q,action:'voir',id:p.id}).then(({data})=>{const b=[...box.querySelectorAll('[data-photo]')].find(x=>x.dataset.photo===p.id);if(b)b.innerHTML=`<img src="${esc(data)}" alt="Photo">`}).catch(()=>{});
  }catch(e){$b('.phlist').innerHTML=`<p class="sub">⚠️ ${esc(e.message)}</p>`}};
 const annuler=()=>{apercu=null;$b('.phapercu').innerHTML=''};
 for(const input of box.querySelectorAll('input[type=file]'))input.onchange=async()=>{
  const file=input.files[0];input.value='';if(!file)return;say('Préparation…');
  try{
   const data=await phReduire(file);
   apercu={data};say('');
   $b('.phapercu').innerHTML=`<img src="${data}" alt="Aperçu"><div class="phboutons"><button type="button" class="primary" data-act="envoyer">Enregistrer</button><button type="button" data-act="annuler">Annuler</button></div>`;
   $b('.phapercu').scrollIntoView({block:'nearest'});
  }catch(e){say(e.message)}};
 // visionneuse plein écran (fenêtre au-dessus de la fiche)
 const visionner=(id,nom,data)=>{const v=document.createElement('dialog');v.className='viewer';
  v.innerHTML=`<div class="vhaut"><button type="button" data-v="fermer">‹ Retour</button></div><div class="vimg"><img src="${esc(data)}" alt="Photo"></div><div class="vbas"><button type="button" data-v="remplacer">Remplacer</button><button type="button" data-v="supprimer">Supprimer</button><button type="button" data-v="fermer">Fermer la photo</button></div><p class="vmsg" aria-live="polite"></p>`;
  document.body.append(v);v.addEventListener('close',()=>v.remove());v.addEventListener('click',async e=>{
   const act=e.target.closest('[data-v]')?.dataset.v;if(!act)return;
   if(act==='fermer')v.close();
   if(act==='remplacer'){remplace=id;const base=nom.replace(/( \d+)?\.\w+$/,'');if(CATEGORIES.includes(base))$b('.phcat').value=base;v.close();
    say('Prends ou choisis la nouvelle photo, puis touche Enregistrer.');$b('.phajout').scrollIntoView({block:'nearest'})}
   if(act==='supprimer'){if(!confirm('Supprimer définitivement cette photo de Google Drive ?'))return;v.querySelector('.vmsg').textContent='Suppression…';
    try{await phApi(c,{...q,action:'supprimer',id});remplace=null;v.close();say('Photo supprimée.');await lister()}catch(x){v.querySelector('.vmsg').textContent=x.message}}});
  v.showModal()};
 box.onclick=async e=>{
  const act=e.target.closest('[data-act]')?.dataset.act,p=e.target.closest('[data-photo]');
  if(p){say('Chargement de la photo…');const id=p.dataset.photo;
   try{const{data}=await phApi(c,{...q,action:'voir',id});say('');if(box.isConnected&&dlg.open)visionner(id,p.dataset.nom,data)}catch(x){say(x.message)}
   return}
  if(act==='annuler'){remplace=null;annuler();say('')}
  if(act==='envoyer'&&apercu){
   const a=apercu,bouton=e.target.closest('button');bouton.disabled=true;say('Envoi vers Google Drive…');
   try{
    await phApi(c,{...q,action:'envoi',nom:$b('.phcat').value,data:a.data.split(',')[1]});
    if(remplace){await phApi(c,{...q,action:'supprimer',id:remplace});remplace=null}
    say('Photo enregistrée sur Google Drive.');annuler();await lister();
   }catch(x){say(x.message);bouton.disabled=false}
  }};
 await lister()}
function phReglages(m){
 const c=phCfg();
 m.insertAdjacentHTML('beforeend',`<h4>Photos (Google Drive)</h4><label>Adresse du script (finit par /exec)<input id="phurl" type="url" autocomplete="off" value="${esc(c.url)}"></label><label>Mot de passe du script<input id="phcle" type="password" autocomplete="off" value="${esc(c.cle)}"></label><p><button type="button" id="phtest" class="primary">Tester et enregistrer</button></p><p class="sub" id="phmsg" aria-live="polite"></p>`);
 $('#phtest').onclick=async()=>{const n={url:$('#phurl').value.trim(),cle:$('#phcle').value},say=t=>$('#phmsg').textContent=t;
  if(!/^https:\/\/script\.google\.com\/.+\/exec$/.test(n.url))return say('L’adresse doit commencer par https://script.google.com/ et finir par /exec.');
  say('Test…');try{await phApi(n,{action:'test'});localStorage.setItem('photos',JSON.stringify(n));say('Connexion réussie.')}catch(e){say(e.message)}}}
