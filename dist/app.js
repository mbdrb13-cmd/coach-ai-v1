const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const defaults={name:'Sportif',goal:'Remise en forme',level:'Débutant',target:3,history:[]};let state;try{state={...defaults,...JSON.parse(localStorage.getItem('coach-ai-v1')||'{}')}}catch{state={...defaults}};const save=()=>localStorage.setItem('coach-ai-v1',JSON.stringify(state));
const plans=[{id:'full',name:'Full body',type:'Musculation',duration:20,icon:'◈',desc:'Renforcement global, sans matériel.',ex:[['Échauffement doux',180],['Squats à amplitude confortable',60],['Pompes au mur',60],['Pause',60],['Pont fessier',60],['Pause',60],['Gainage adapté',30],['Retour au calme',120]]},{id:'cardio',name:'Cardio doux',type:'Cardio',duration:15,icon:'♥',desc:'Bouger à un rythme confortable.',ex:[['Échauffement',120],['Marche active sur place',180],['Pause',60],['Pas latéraux',120],['Marche tranquille',120]]},{id:'mob',name:'Mobilité & récupération',type:'Mobilité',duration:10,icon:'✳',desc:'Mobilité simple et détente.',ex:[['Respiration calme',60],['Cercles des épaules',60],['Mobilité des chevilles',60],['Étirements doux',120]]},{id:'endurance',name:'Endurance facile',type:'Cardio',duration:25,icon:'◷',desc:'Une marche ou activité aérobie à ton rythme.',ex:[['Échauffement',180],['Marche active',600],['Marche tranquille',120]]}];
plans.forEach(p=>p.duration=Math.ceil(p.ex.reduce((s,e)=>s+e[1],0)/60));
const tabs=[['accueil','⌂','Accueil'],['entrainements','◈','Séances'],['coach','✳','Coach'],['progression','▥','Progrès'],['premium','✦','Premium'],['profil','☺','Profil']];
let current='accueil',filter='Tous',coachCode='',coachBusy=false,coachError='',messages=[{role:'intro',text:'Salut ! Je suis ton coach sportif IA. Parle-moi de ton objectif, du matériel dont tu disposes ou du temps que tu as pour ta prochaine séance.'}];
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('on');setTimeout(()=>$('#toast').classList.remove('on'),1900)}
function today(){const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())}
function startWeek(){let d=today();d.setDate(d.getDate()-((d.getDay()+6)%7));return d}
function weekHistory(){return state.history.filter(h=>new Date(h.at)>=startWeek())}
function stats(){let h=weekHistory(),m=h.reduce((s,x)=>s+x.minutes,0);return `<div class="stats"><div class="stat"><span class="stat-icon">◈</span><div class="label">Séances cette semaine</div><strong>${h.length} <span style="font-size:15px;color:var(--muted)">/ ${state.target}</span></strong><small>Objectif hebdomadaire</small></div><div class="stat"><span class="stat-icon">◷</span><div class="label">Temps actif</div><strong>${m} <span style="font-size:15px">min</span></strong><small>Cette semaine</small></div><div class="stat"><span class="stat-icon">▥</span><div class="label">Séances totales</div><strong>${state.history.length}</strong><small>Depuis le début</small></div></div>`}
function rows(list){return list.map(p=>`<div class="workout"><div class="workout-icon">${p.icon}</div><div><strong>${p.name}</strong><small>${p.type} · ${p.duration} min</small></div><button class="play" aria-label="Démarrer ${p.name}" onclick="start('${p.id}')">▶</button></div>`).join('')}
function week(){let d=startWeek();return '<div class="week">'+['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'].map((l,i)=>{let x=new Date(d);x.setDate(d.getDate()+i);let done=state.history.some(h=>new Date(h.at).toDateString()===x.toDateString());return `<div class="day ${done?'done':''}">${l}<span>${done?'✓':x.getDate()}</span></div>`}).join('')+'</div>'}
function show(id){current=tabs.some(t=>t[0]===id)?id:'accueil';history.replaceState(null,'','#'+current);$('#nav').innerHTML=tabs.map(t=>`<button class="nav-button ${t[0]==='profil'?'profile-nav':''} ${t[0]===current?'active':''}" onclick="show('${t[0]}')" ${t[0]===current?'aria-current="page"':''}><span class="ico" aria-hidden="true">${t[1]}</span><span>${t[2]}</span></button>`).join('');$('#sidebarname').textContent=state.name;let v=$('#view');
if(current==='accueil'){v.innerHTML=`<h1>Salut, ${esc(state.name)} !</h1><p class="sub">Prêt à bouger aujourd’hui ? Chaque effort compte.</p><section class="hero has-image"><div class="hero-copy"><p class="eyebrow">Séance recommandée</p><h2>${state.goal==='Endurance'?'Cardio doux':'Full body'}</h2><p class="sub" style="color:#e0e6dd">${state.goal==='Endurance'?'Une activité facile à ton rythme.':'Un entraînement complet, à ton rythme.'}</p><button class="primary" onclick="start('${state.goal==='Endurance'?'cardio':'full'}')">▶ Démarrer la séance</button></div></section><div class="home-shortcuts"><button class="shortcut" onclick="show('entrainements')"><span class="shortcut-icon">◈</span><span><strong>Mes séances</strong><small>Choisir une activité</small></span><span aria-hidden="true">›</span></button><button class="shortcut premium-shortcut" onclick="show('premium')"><span class="shortcut-icon">✦</span><span><strong>Premium</strong><small>Gagner des points</small></span><span aria-hidden="true">›</span></button></div><div class="section-title"><h2>Mon activité</h2><button class="text-btn" onclick="show('progression')">Voir les progrès</button></div>${stats()}<div class="columns"><section class="card"><div class="section-title"><h2>Entraînements</h2><button class="text-btn" onclick="show('entrainements')">Tout voir</button></div>${rows(plans.slice(0,3))}</section><section class="card coach-card"><div><div class="coach-icon">✳</div><h2>Ton coach IA</h2><p class="sub">Planifie tes séances, trouve des idées et garde le rythme.</p></div><button class="primary" onclick="show('coach')">Discuter avec le coach</button></section></div><section class="card" style="margin-top:18px"><h2>Ma semaine</h2>${week()}<div class="label">${weekHistory().length} séance(s) sur ${state.target}</div><div class="progress-track"><span style="width:${Math.min(100,weekHistory().length/state.target*100)}%"></span></div></section>`;}
if(current==='entrainements'){v.innerHTML=`<h1>Mes entraînements</h1><p class="sub">Choisis une séance adaptée à ton envie du jour.</p><div class="filter">${['Tous','Musculation','Cardio','Mobilité'].map(x=>`<button class="chip ${x===filter?'active':''}" onclick="filter='${x}';show('entrainements')">${x}</button>`).join('')}</div><div class="programs">${plans.filter(p=>filter==='Tous'||p.type===filter).map(p=>`<section class="card"><div class="workout-icon">${p.icon}</div><p class="tag">${p.type} · ${p.duration} min</p><h2>${p.name}</h2><p class="sub">${p.desc}</p><p class="label">${p.ex.length} étapes</p><button class="primary" onclick="start('${p.id}')">Démarrer</button></section>`).join('')}</div><footer>Adapte les mouvements à tes capacités et arrête-toi si tu ressens une douleur.</footer>`;}
if(current==='coach'){v.innerHTML=`<h1>Mon coach IA</h1><p class="sub">Un coach conversationnel qui s’adapte à ton profil.</p><section class="card chat"><div class="section-title"><h2><span class="lime">✳</span> Coach AI V1</h2><button class="text-btn" onclick="resetCoach()">Nouvelle discussion</button></div><div class="chat-log" id="chatlog" aria-live="polite"></div><div class="filter">${['Une séance rapide','Mon planning','Récupération','Une séance sans matériel'].map(t=>`<button class="chip" data-suggestion onclick="send('${t}')">${t}</button>`).join('')}</div><form class="chat-form" onsubmit="event.preventDefault();send(this.elements.question.value);"><input name="question" placeholder="Écris ton message..." aria-label="Message au coach" required maxlength="1000"><button id="sendcoach" class="primary">Envoyer</button></form><p id="coachstatus" class="label" role="status" style="margin-top:12px"></p><form class="access-form" onsubmit="event.preventDefault();setCoachCode(this.elements.access.value);this.reset()"><label class="field">Code d’accès au coach<input type="password" name="access" placeholder="Code privé du propriétaire" autocomplete="off" required maxlength="256"></label><button class="secondary">Activer</button></form><p class="label" style="margin-top:12px">Tes messages, ton objectif, ton niveau et ta fréquence sportive sont transmis au modèle IA. Évite les informations personnelles ou médicales sensibles. Le coach ne remplace pas un professionnel de santé.</p></section>`;renderChat()}
if(current==='progression'){let d=startWeek();let mins=Array.from({length:7},(_,i)=>{let x=new Date(d);x.setDate(d.getDate()+i);return state.history.filter(h=>new Date(h.at).toDateString()===x.toDateString()).reduce((a,h)=>a+h.minutes,0)});v.innerHTML=`<h1>Ma progression</h1><p class="sub">Observe tes habitudes, une séance après l’autre.</p>${stats()}<section class="card"><h2>Minutes actives cette semaine</h2><div class="bars">${mins.map((m,i)=>`<div class="bar-col"><span>${m}</span><div class="bar" style="height:${m/Math.max(1,...mins)*130}px"></div><span>${['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'][i]}</span></div>`).join('')}</div></section><section class="card" style="margin-top:18px"><h2>Historique</h2>${state.history.length?state.history.slice().reverse().map(h=>`<div class="history-item"><div><strong>${esc(h.name)}</strong><div class="label">${new Date(h.at).toLocaleDateString('fr-FR')}</div></div><span class="lime">${h.minutes} min</span></div>`).join(''):'<p class="sub">Aucune séance enregistrée. Ton historique s’affichera ici après ta première séance.</p><button class="primary" onclick="show(\'entrainements\')">Choisir une séance</button>'}</section>`;}
if(current==='premium'){v.innerHTML=premiumMarkup()}
if(current==='profil'){v.innerHTML=`<h1>Mon profil</h1><p class="sub">Personnalise ton expérience sportive.</p><form class="card" style="max-width:760px;margin-top:24px" onsubmit="event.preventDefault();let f=new FormData(this);state.name=f.get('name').trim()||'Sportif';state.goal=f.get('goal');state.level=f.get('level');state.target=Number(f.get('target'));save();show('profil');toast('Profil enregistré')"><div class="form-grid"><label class="field">Ton prénom<input name="name" maxlength="30" value="${esc(state.name)}"></label><label class="field">Objectif<select name="goal">${['Remise en forme','Renforcement','Endurance','Mobilité'].map(x=>`<option ${state.goal===x?'selected':''}>${x}</option>`).join('')}</select></label><label class="field">Niveau<select name="level">${['Débutant','Intermédiaire','Avancé'].map(x=>`<option ${state.level===x?'selected':''}>${x}</option>`).join('')}</select></label><label class="field">Séances par semaine<select name="target">${[1,2,3,4,5].map(x=>`<option ${state.target===x?'selected':''}>${x}</option>`).join('')}</select></label></div><button class="primary" style="margin-top:20px">Enregistrer mon profil</button></form><footer>Ton profil et ton historique sont enregistrés uniquement dans ce navigateur.</footer>`;}
window.scrollTo(0,0)}
function renderChat(){const l=$('#chatlog');if(!l)return;l.innerHTML=messages.map(m=>`<div class="message ${m.role==='user'?'user':''}">${esc(m.text)}</div>`).join('')+(coachBusy?'<div class="message">Le coach prépare sa réponse…</div>':'');l.scrollTop=l.scrollHeight;$('#coachstatus').textContent=coachError||(coachCode?'Code saisi · prêt à envoyer un message':'Saisis ton code d’accès pour démarrer.');$('#sendcoach').disabled=coachBusy||!coachCode;document.querySelectorAll('[data-suggestion]').forEach(x=>x.disabled=coachBusy||!coachCode)}
function setCoachCode(code){if(coachBusy)return;coachCode=code.trim();coachError='';renderChat();}
function resetCoach(){if(coachBusy)return;messages=[{role:'intro',text:'Nouvelle discussion. Comment puis-je t’aider aujourd’hui ?'}];coachError='';renderChat();}
function coachHttpError(status,data){
 if(status===401)return 'Code d’accès incorrect. Saisis de nouveau ton code.';
 if(status===429)return 'Trop de requêtes ou limite du service IA atteinte. Réessaie plus tard.';
 if(status===413)return 'La conversation est trop longue. Commence une nouvelle discussion.';
 if(status===404)return 'Le service IA n’est pas encore déployé. Contacte le propriétaire.';
 if(status===504)return 'Le coach met trop de temps à répondre. Réessaie.';
 if(data&&typeof data.error==='string'&&data.error.trim())return data.error;
 if(status===503)return 'Le service IA n’est pas disponible ou doit être configuré.';
 return 'Le coach est temporairement indisponible. Réessaie.';
}
async function send(t){
 t=t.trim();
 if(!t||coachBusy)return;
 if(!coachCode){coachError='Entre ton code d’accès avant de discuter.';renderChat();return}
 if(t.length>1000){coachError='Ton message dépasse 1 000 caractères.';renderChat();return}
 const draft=$('.chat-form input');if(draft)draft.value='';
 messages.push({role:'user',text:t});
 coachBusy=true;coachError='';renderChat();
 const abort=new AbortController();const timeout=setTimeout(()=>abort.abort(),42000);
 try{
  const context=messages.filter(m=>['user','assistant'].includes(m.role)).slice(-12).map(m=>({role:m.role,content:m.text.slice(0,3000)}));
  const profile={goal:state.goal,level:state.level,target:state.target};
  const encoder=new TextEncoder();
  let payload=JSON.stringify({messages:context,profile});
  while(context.length>1&&(context.reduce((n,m)=>n+m.content.length,0)>14000||encoder.encode(payload).byteLength>18000)){
   context.shift();payload=JSON.stringify({messages:context,profile});
  }
  const res=await fetch('/api/coach',{method:'POST',headers:{'Content-Type':'application/json','X-Coach-Access':coachCode},body:payload,signal:abort.signal});
  let data=null;try{data=await res.json()}catch{}
  if(!res.ok){
   if(res.status===401)coachCode='';
   throw new Error(coachHttpError(res.status,data));
  }
  if(!data||typeof data.reply!=='string'||!data.reply.trim())throw new Error('Le service IA a renvoyé une réponse invalide. Réessaie.');
  messages.push({role:'assistant',text:data.reply});
 }catch(e){
  if(messages.at(-1)?.role==='user'&&messages.at(-1)?.text===t)messages.pop();
  coachError=e.name==='AbortError'?'Le coach met trop de temps à répondre. Réessaie.':e instanceof TypeError?'Connexion impossible. Réessaie.':e.message||'Connexion impossible. Réessaie.';
  if($('.chat-form input'))$('.chat-form input').value=t;
 }finally{clearTimeout(timeout);coachBusy=false;renderChat()}
}
let active=null,index=0,left=0,elapsed=0,running=false,interval=null;
function start(id){active=plans.find(p=>p.id===id);index=0;elapsed=0;left=active.ex[0][1];running=false;renderSession();$('#session').showModal()}
function time(t){return Math.floor(t/60).toString().padStart(2,'0')+':'+(t%60).toString().padStart(2,'0')}
function renderSession(){if(!active)return;$('#session-body').innerHTML=`<div class="session-top"><span class="tag">${active.name}</span><button class="secondary" onclick="closeSession()" aria-label="Fermer">×</button></div><p class="label" style="margin-top:18px">Étape ${index+1} sur ${active.ex.length}</p><h2>${active.ex[index][0]}</h2><div class="progress-track"><span style="width:${(index/active.ex.length)*100}%"></span></div><div class="timer" id="timer">${time(left)}</div><div class="session-actions"><button class="primary" onclick="toggleTimer()">${running?'Pause':'Démarrer'}</button><button class="secondary" onclick="nextStep()">${index===active.ex.length-1?'Terminer':'Étape suivante'}</button></div><p class="label" style="margin-top:16px">Prends ton temps. Tu peux faire une pause à tout moment.</p>`}
function toggleTimer(){running=!running;clearInterval(interval);if(running)interval=setInterval(()=>{elapsed++;left--;if(left<=0){nextStep()}else if($('#timer'))$('#timer').textContent=time(left)},1000);renderSession()}
function nextStep(){clearInterval(interval);running=false;if(index<active.ex.length-1){index++;left=active.ex[index][1];renderSession()}else{if(elapsed>0){state.history.push({name:active.name,at:new Date().toISOString(),minutes:Math.max(1,Math.round(elapsed/60))});save();toast('Séance enregistrée !')}else{toast('Aucun temps actif enregistré')}closeSession();show('progression')}}
function closeSession(){clearInterval(interval);running=false;$('#session').close();active=null}
// Démonstration isolée : aucune annonce réelle et aucun droit Premium réel.
// Les points et les préférences de cette maquette restent en mémoire, non monétisables.
const REWARD_POINTS=10, PREMIUM_COST=50, MAX_ADS=5, PREMIUM_MS=24*60*60*1000;
const premiumDemo={points:0,ads:0,expires:0,day:new Date().toDateString(),plan:Array(7).fill('')};
const demoAds=[
 {title:'Bouge à ton rythme',text:'Découvre un espace où chaque mouvement compte.'},
 {title:'Prends un moment pour toi',text:'Une pause, une respiration, un nouveau départ.'},
 {title:'Tes petites victoires',text:'Construis des habitudes qui te ressemblent.'}
];
const AD_DEMO_SECONDS=30;
let adDemoTimer=null,adDemoPhase='idle',adDemoEndsAt=0;
function syncRewardDay(){
 const day=new Date().toDateString();
 if(day!==premiumDemo.day){premiumDemo.day=day;premiumDemo.ads=0;}
}
function premiumActive(){return premiumDemo.expires>Date.now()}
function premiumMarkup(){
 syncRewardDay();
 const unlocked=premiumActive();
 const pct=Math.min(100,premiumDemo.points/PREMIUM_COST*100);
 const remainder=Math.max(0,PREMIUM_COST-premiumDemo.points);
 const expiry=unlocked?new Date(premiumDemo.expires).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
 return `<div class="premium-theme"><h1>Premium <span class="gold">✦</span></h1><p class="sub">Découvre des outils supplémentaires pour organiser tes séances, sans obligation de paiement.</p>
 <section class="card premium-balance"><div><p class="label">Mes points · démonstration</p><strong class="gold">${premiumDemo.points} <span style="font-size:17px;letter-spacing:0">pts</span></strong><div class="progress-track" role="progressbar" aria-label="Progression vers Premium" aria-valuenow="${Math.min(premiumDemo.points,PREMIUM_COST)}" aria-valuemax="${PREMIUM_COST}"><span style="width:${pct}%"></span></div><p class="label" style="margin:0">${remainder>0?remainder+' points pour débloquer 24 h Premium':'Tu peux débloquer 24 h Premium !'}</p></div><div class="balance-right" aria-hidden="true">✦</div></section>
 <div class="premium-grid"><section class="card"><span class="premium-icon">▶</span><h2>Gagner 10 points</h2><p class="sub">Choisis de regarder une annonce récompensée. Tu peux toujours la refuser ou l’arrêter.</p><p class="label">${premiumDemo.ads} / ${MAX_ADS} simulations aujourd’hui</p><button class="primary" onclick="openDemoAd()" ${premiumDemo.ads>=MAX_ADS?'disabled':''}>Simuler une annonce</button></section>
 <section class="card"><span class="premium-icon">✦</span><h2>${unlocked?'Premium démo actif':'Pass Premium'}</h2><p class="sub">${unlocked?'Accès de démonstration jusqu’au '+expiry+'.':'Échange 50 points contre 24 heures d’accès aux fonctions Premium.'}</p><button class="secondary" onclick="redeemPremiumDemo()" ${premiumDemo.points<PREMIUM_COST||unlocked?'disabled':''}>Échanger 50 points</button></section></div>
 <section class="card premium-plan"><div><h2>Mon planning avancé</h2><p class="sub">Prépare ta semaine avec des séances adaptées à tes envies.</p></div>${unlocked?['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'].map((day,i)=>`<label class="plan-row"><span class="plan-day">${day}</span><select aria-label="Séance du ${day}" onchange="setPremiumDay(${i},this.value)"><option value="">Repos / libre</option>${plans.map(p=>`<option value="${p.id}" ${premiumDemo.plan[i]===p.id?'selected':''}>${p.name}</option>`).join('')}</select></label>`).join(''):'<p class="label">✦ Disponible avec le pass Premium de démonstration.</p>'}</section>
 <section class="card premium-plan"><h2>Suivi détaillé</h2>${unlocked?`<p class="label">Temps actif enregistré : ${state.history.reduce((a,h)=>a+h.minutes,0)} min</p><p class="label">Séances enregistrées : ${state.history.length}</p>`:'<p class="sub">Retrouve des statistiques complémentaires en Premium.</p>'}</section>
 <p class="preview-note">Maquette uniquement : annonces fictives, points sans valeur réelle et aucun paiement. Les fonctions existantes restent gratuites. Les points et le planning de démonstration ne sont pas conservés après actualisation.</p></div>`;
}
function setPremiumDay(i,id){if(premiumActive()&&Number.isInteger(i)&&i>=0&&i<7&&(id===''||plans.some(p=>p.id===id)))premiumDemo.plan[i]=id}
function redeemPremiumDemo(){
 if(premiumActive()||premiumDemo.points<PREMIUM_COST)return false;
 premiumDemo.points-=PREMIUM_COST;premiumDemo.expires=Date.now()+PREMIUM_MS;
 if(current==='premium')show('premium');toast('Pass Premium démo activé !');return true;
}
function openDemoAd(){
 syncRewardDay();
 if(premiumDemo.ads>=MAX_ADS||adDemoPhase!=='idle')return;
 adDemoPhase='offer';
 $('#ad-demo-body').innerHTML=`<h2 id="ad-demo-title">Gagner 10 points</h2><p class="sub">Tu peux simuler une publicité aléatoire pendant 30 secondes. Aucun réseau publicitaire ni appel externe ne sera utilisé.</p><div class="dialog-actions"><button class="secondary" onclick="closeDemoAd()">Non merci</button><button class="primary" onclick="startDemoAd()">Continuer</button></div>`;
 $('#ad-demo').showModal();
}
function updateDemoCountdown(){
 if(adDemoPhase!=='playing')return;
 const remaining=Math.max(0,Math.ceil((adDemoEndsAt-Date.now())/1000));
 const status=$('#ad-status');
 if(remaining>0){
  if(status)status.textContent='Temps restant : '+remaining+' seconde'+(remaining>1?'s':'');
  adDemoTimer=setTimeout(updateDemoCountdown,Math.min(250,Math.max(50,adDemoEndsAt-Date.now())));
 }else{
  adDemoPhase='complete';adDemoTimer=null;
  if(status)status.textContent='Simulation terminée : tu peux récupérer tes points.';
  const claim=$('#ad-claim');if(claim)claim.disabled=false;
 }
}
function startDemoAd(){
 if(adDemoPhase!=='offer')return;
 adDemoPhase='playing';
 const ad=demoAds[Math.floor(Math.random()*demoAds.length)];
 $('#ad-demo-body').innerHTML=`<h2 id="ad-demo-title">Simulation de publicité</h2><div class="ad-preview"><small>ANNONCE FICTIVE</small><strong>${ad.title}</strong><p style="margin:8px 0 0">${ad.text}</p></div><p class="label ad-status" aria-live="polite" id="ad-status">Temps restant : 30 secondes</p><div class="dialog-actions"><button class="secondary" onclick="closeDemoAd()">Fermer</button><button class="primary" id="ad-claim" onclick="claimDemoReward()" disabled>Gagner 10 pts</button></div>`;
 adDemoEndsAt=Date.now()+AD_DEMO_SECONDS*1000;
 updateDemoCountdown();
}
function claimDemoReward(){
 syncRewardDay();
 if(adDemoPhase!=='complete'||premiumDemo.ads>=MAX_ADS)return false;
 premiumDemo.points+=REWARD_POINTS;premiumDemo.ads+=1;closeDemoAd();
 if(current==='premium')show('premium');toast('+10 points de démonstration');return true;
}
function resetDemoAd(){clearTimeout(adDemoTimer);adDemoTimer=null;adDemoEndsAt=0;adDemoPhase='idle'}
function closeDemoAd(){resetDemoAd();$('#ad-demo').close()}
$('#ad-demo').addEventListener('cancel',resetDemoAd);

$('#session').addEventListener('cancel',()=>{clearInterval(interval);running=false;active=null});$('#date').textContent=new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});window.addEventListener('hashchange',()=>show(location.hash.slice(1)));show(location.hash.slice(1)||'accueil');
