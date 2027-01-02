'use strict';
// Photos des jeux, stockées sur Google Drive par un script personnel (voir Réglages)
const CATEGORIES=['Boîte avant','Boîte arrière','Livret','Disque - Cartouche','Autres'];
// ordre d'affichage : par catégorie, puis par numéro ; les fichiers ajoutés à la main sous un autre nom vont à la fin
const phRang=nom=>{const i=CATEGORIES.indexOf(nom.replace(/( \d+)?\.\w+$/,''));return i<0?CATEGORIES.length:i};
const phTri=(a,b)=>phRang(a.nom)-phRang(b.nom)||a.nom.localeCompare(b.nom,'fr',{numeric:true});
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
 let remplace=null,liste=[];
 box.innerHTML=`<div class="phlist"><p class="sub">Chargement…</p></div>
<div class="phajout"><label>Catégorie<select class="phcat">${CATEGORIES.map(x=>`<option>${x}</option>`).join('')}</select></label>
<div class="phboutons"><label class="phbtn">📷 Prendre une photo<input type="file" accept="image/*" hidden></label></div></div>
<p class="sub phmsg" aria-live="polite"></p>`;
 const $b=s=>box.querySelector(s),say=t=>$b('.phmsg').textContent=t;
 const lister=async()=>{try{const{photos}=await phApi(c,{...q,action:'liste'});
   photos.sort(phTri);liste=photos;
   $b('.phlist').innerHTML=photos.length?`<div class="minis">${photos.map(p=>`<button type="button" class="phmini" data-photo="${esc(p.id)}" data-nom="${esc(p.nom)}">${p.mini?`<img src="${esc(p.mini)}" alt="Photo">`:'<span class="phvide">🖼</span>'}</button>`).join('')}</div>`:'<p class="sub">Aucune photo pour ce jeu.</p>';
   for(const p of photos)if(!p.mini)phApi(c,{...q,action:'voir',id:p.id}).then(({data})=>{const b=[...box.querySelectorAll('[data-photo]')].find(x=>x.dataset.photo===p.id);if(b)b.innerHTML=`<img src="${esc(data)}" alt="Photo">`}).catch(()=>{});
  }catch(e){$b('.phlist').innerHTML=`<p class="sub">⚠️ ${esc(e.message)}</p>`}};
 const fichier=$b('input[type=file]');
 // un ajout lancé par le bouton principal n'est jamais un remplacement
 $b('.phbtn').onclick=()=>remplace=null;
 // aperçu en plein écran dès que la photo est choisie
 const apercevoir=data=>{const v=document.createElement('dialog'),nom=$b('.phcat').value,ancien=remplace;let envoi=false;v.className='viewer';
  v.innerHTML=`<div class="vhaut"><strong>${esc(nom)}</strong><span>${ancien?'Remplacement':''}</span></div><div class="vimg"><img src="${data}" alt="Aperçu"></div><p class="vmsg" aria-live="polite"></p><div class="vbas"><button type="button" data-v="annuler">Annuler</button><button type="button" class="primary" data-v="envoyer">Enregistrer</button></div>`;
  const dire=t=>v.querySelector('.vmsg').textContent=t,boutons=v.querySelectorAll('button');
  v.addEventListener('cancel',e=>{if(envoi)e.preventDefault()});
  v.addEventListener('close',()=>{remplace=null;v.remove()});
  v.addEventListener('click',async e=>{const act=e.target.closest('[data-v]')?.dataset.v;if(!act||envoi)return;
   if(act==='annuler')return v.close();
   envoi=true;for(const b of boutons)b.disabled=true;dire('Envoi vers Google Drive…');
   try{
    await phApi(c,{...q,action:'envoi',nom,data:data.split(',')[1]});
    if(ancien)await phApi(c,{...q,action:'supprimer',id:ancien});
    v.close();say('Photo enregistrée sur Google Drive.');await lister();
   }catch(x){envoi=false;for(const b of boutons)b.disabled=false;dire(x.message)}});
  document.body.append(v);v.showModal()};
 fichier.onchange=async()=>{
  const file=fichier.files[0];fichier.value='';if(!file)return;say('Préparation…');
  try{const data=await phReduire(file);say('');if(box.isConnected&&dlg.open)apercevoir(data)}catch(e){say(e.message)}};
 // visionneuse plein écran (fenêtre au-dessus de la fiche)
 const visionner=(depart,data)=>{const v=document.createElement('dialog'),photos=[...liste],cache=new Map([[photos[depart].id,data]]);let i=depart,voulu=depart;v.className='viewer';
  v.innerHTML=`<div class="vhaut"><button type="button" data-v="fermer">‹ Retour</button><span class="vnum"></span></div><div class="vimg"><button type="button" class="vfl" data-v="avant" aria-label="Photo précédente">‹</button><img alt="Photo"><button type="button" class="vfl" data-v="apres" aria-label="Photo suivante">›</button></div><div class="vbas"><button type="button" data-v="remplacer">Remplacer</button><button type="button" data-v="supprimer">Supprimer</button><button type="button" data-v="fermer">Fermer la photo</button></div><p class="vmsg" aria-live="polite"></p>`;
  const $v=x=>v.querySelector(x),dire=t=>$v('.vmsg').textContent=t;
  const montrer=()=>{$v('img').src=cache.get(photos[i].id);$v('.vnum').textContent=photos.length>1?`${i+1} / ${photos.length}`:'';
   for(const[sel,fin]of[['[data-v=avant]',0],['[data-v=apres]',photos.length-1]]){const b=$v(sel);b.hidden=photos.length<2;b.disabled=i===fin}};
  // les boutons Remplacer et Supprimer agissent toujours sur la photo affichée
  const aller=async n=>{if(n<0||n>=photos.length)return;voulu=n;const id=photos[n].id;
   if(!cache.has(id)){dire('Chargement…');try{cache.set(id,(await phApi(c,{...q,action:'voir',id})).data)}catch(x){voulu=i;return dire(x.message)}}
   if(voulu!==n)return;i=n;dire('');montrer()};
  let x0=null,y0=0;
  $v('.vimg').addEventListener('touchstart',e=>{x0=e.touches.length===1?e.touches[0].clientX:null;y0=e.touches[0].clientY},{passive:true});
  $v('.vimg').addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy))aller(i+(dx<0?1:-1))});
  v.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')aller(i-1);if(e.key==='ArrowRight')aller(i+1)});
  document.body.append(v);v.addEventListener('close',()=>v.remove());v.addEventListener('click',async e=>{
   const act=e.target.closest('[data-v]')?.dataset.v;if(!act)return;const{id,nom}=photos[i];
   if(act==='avant')aller(i-1);if(act==='apres')aller(i+1);
   if(act==='fermer')v.close();
   if(act==='remplacer'){const base=nom.replace(/( \d+)?\.\w+$/,'');if(CATEGORIES.includes(base))$b('.phcat').value=base;v.close();
    // le choix de la nouvelle photo s'ouvre tout de suite
    fichier.click();remplace=id}
   if(act==='supprimer'){if(!confirm('Supprimer définitivement cette photo de Google Drive ?'))return;dire('Suppression…');
    try{await phApi(c,{...q,action:'supprimer',id});v.close();say('Photo supprimée.');await lister()}catch(x){dire(x.message)}}});
  montrer();v.showModal()};
 box.onclick=async e=>{
  const p=e.target.closest('[data-photo]');
  if(p){say('Chargement de la photo…');const id=p.dataset.photo;
   try{const{data}=await phApi(c,{...q,action:'voir',id});say('');const n=liste.findIndex(x=>x.id===id);if(n>=0&&box.isConnected&&dlg.open)visionner(n,data)}catch(x){say(x.message)}
   return}
 };
 await lister()}
function phReglages(m){
 const c=phCfg();
 m.insertAdjacentHTML('beforeend',`<h4>Photos (Google Drive)</h4><label>Adresse du script (finit par /exec)<input id="phurl" type="url" autocomplete="off" value="${esc(c.url)}"></label><label>Mot de passe du script<input id="phcle" type="password" autocomplete="off" value="${esc(c.cle)}"></label><p><button type="button" id="phtest" class="primary">Tester et enregistrer</button></p><p class="sub" id="phmsg" aria-live="polite"></p>`);
 $('#phtest').onclick=async()=>{const n={url:$('#phurl').value.trim(),cle:$('#phcle').value},say=t=>$('#phmsg').textContent=t;
  if(!/^https:\/\/script\.google\.com\/.+\/exec$/.test(n.url))return say('L’adresse doit commencer par https://script.google.com/ et finir par /exec.');
  say('Test…');try{await phApi(n,{action:'test'});localStorage.setItem('photos',JSON.stringify(n));say('Connexion réussie.')}catch(e){say(e.message)}}}
