/* Local interactive prototype. The seed teams and all actions are browser-local. */
(() => {
 const params=new URLSearchParams(location.search);
 const mode=params.get('team-demo');
 const walkthrough=mode==='walkthrough';
 const sandbox=walkthrough||['ready','blank','pending','joined','created'].includes(mode);
 const key='math-team-demo-v1'+(sandbox?'qa-'+mode:'');
 let dialogSequence=0;
 const teamEmblem='<img class="team-emblem" src="visuals/team-emblem.svg" alt="">';
 const teamOutline='<svg class="team-emblem" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a5 5 0 0 1 3.5 4.8v1"/></svg>';
 const teamTitle=(name,icon=teamEmblem)=>'<span class="team-name-label">'+icon+esc(name)+'</span>';
 const sampleProfile={name:'程思齐', identity:'技术专家', org:'复旦大学', phone:'000-0000-0002', email:'cheng@example.test', bio:'负责算法设计与实验验证。', tags:'数学推理、算法'};
 const seed=()=>({profile:null,memberOf:null,pendingTrack:null,requests:[],locked:false,teams:[{id:'a',track:0,name:'数学探索队',captain:'示例队长',identity:'技术专家',org:'示例机构',phone:'待队长填写',email:'待队长填写',members:[{name:'示例队长',role:'队长'}]},{id:'b',track:1,name:'量子协作队',captain:'示例队长二',identity:'行业专家',org:'示例机构',phone:'待队长填写',email:'待队长填写',members:[{name:'示例队长二',role:'队长'}]}]});
 let data; try{data=JSON.parse(localStorage.getItem(key))||seed()}catch{data=seed()}
 // Preserve old local teams while moving the black-hole track into the fourth slot.
 if(!data.fourTrackMigration){
   (data.teams||[]).forEach(team=>{ if(team.track===3) team.track=-1; else if(team.track===4) team.track=3; });
   if(data.pendingTrack===3) data.pendingTrack=-1; else if(data.pendingTrack===4) data.pendingTrack=3;
   data.fourTrackMigration=true;
   localStorage.setItem(key,JSON.stringify(data));
 }
 // Illustrative teams, not actual registrations; generated for the visual prototype.
 const names=['林知远','陈思远','周明哲','李若宁','王景行','张予安','赵子涵','徐嘉禾','沈云舟','许清扬','陆星辰','顾知行','吴承宇','孙明远','何书言','刘安然','杨景和','郑可言'];
 const universities=['复旦大学','上海交通大学','同济大学','浙江大学','上海大学','华东师范大学'];
 data.teams=data.teams||[];
 for(let track=0;track<TRACKS.length;track++){
   const existing=data.teams.filter(x=>x.track===track);
   existing.forEach((x,i)=>{if(x.captain.includes('示例')){x.captain=names[(track*3+i)%names.length];x.org=universities[(track+i)%universities.length];if(x.members?.[0])x.members[0].name=x.captain}});
   for(let i=existing.length;i<18;i++){const name=names[(i+track*3)%names.length];data.teams.push({id:`demo-${track}-${i}`,track,name:`${['数智探索','协同求解','创新实践','求真研究','启航'][track]} ${String(i+1).padStart(2,'0')}队`,captain:name,identity:i%2?'行业专家':'技术专家',org:universities[(i+track)%universities.length],phone:'待填写',email:'待填写',members:[{name,role:'队长'}]})}
 }
 function seedSampleMembers(teams) {
   const profiles=[['沈砚青','算法'],['周屿','工程'],['顾棠','数据'],['许星河','研究']];
   for(const t of teams) {
     if(t.id==='a'||t.id==='b'||/^demo-\d+-\d+$/.test(t.id)){
       const captain=t.members.find(m=>m.role==='队长');
       if(captain){
         const seq=t.id==='a'?0:t.id==='b'?100:t.track*100+Number(t.id.split('-').at(-1))+1;
         captain.phone||=`000-0000-${String(seq).padStart(4,'0')}`;
         captain.email||=t.id==='a'?'captain@example.test':`captain-${seq}@example.test`;
       }
     }
     if(t.sampleRosterInitialized)continue;
     const head=t.id==='a'||t.id==='b'||/^demo-\d+-0$/.test(t.id);
     const full=/^demo-\d+-2$/.test(t.id);
     if(!head&&!full)continue;
     t.sampleRosterInitialized=true;
     if(t.members.length!==1)continue;
     for(const [i,[name,role]] of profiles.slice(0,full?4:2).entries()) t.members.push({
       name,role,bio:'参与赛道任务的分析和验证。',org:t.org,
       phone:`000-0001-000${i+1}`,email:`member-${i+1}@example.test`
     });
   }
 }
 seedSampleMembers(data.teams);
 let activePreset = mode || 'ready';
 function buildPresetState(preset) {
   activePreset = preset;
   const fresh = seed();
   seedSampleMembers(fresh.teams);
   fresh.locked = false;
   fresh.exitStatus = null;
   fresh.captainInbox = [];
   const t0 = fresh.teams[0];
   Object.assign(t0.members[0], {phone:'000-0000-0000', email:'captain@example.test', sharePhone:true, shareEmail:true});
   if(t0.members[1]) Object.assign(t0.members[1], {phone:'000-0000-0001', email:'teammate@example.test'});

   if(preset === 'blank') {
     fresh.profile = null;
     fresh.memberOf = null;
     fresh.requests = [];
   } else if(preset === 'ready' || preset === 'ready_locked') {
     fresh.profile = {...sampleProfile};
     fresh.memberOf = null;
     fresh.requests = [];
     if(preset === 'ready_locked') fresh.locked = true;
   } else if(preset === 'pending') {
     fresh.profile = {...sampleProfile};
     fresh.memberOf = null;
     fresh.requests = ['a','demo-0-1'].map((id,i)=>({id:`qa-pending-${i}`, team:id, profile:{...sampleProfile}, status:'待审核'}));
   } else if(preset === 'joined' || preset === 'joined_exit' || preset === 'joined_locked') {
     fresh.profile = {...sampleProfile};
     const req = {id:'qa-approved', team:t0.id, profile:{...sampleProfile}, status:'已通过'};
     const reqOther = {id:'qa-auto-rej', team:'demo-0-1', profile:{...sampleProfile}, status:rejected, reason:joinedElsewhere};
     fresh.requests = [req, reqOther];
     fresh.memberOf = t0.id;
     t0.members.push({...sampleProfile, role:'成员', requestId:req.id});
     if(preset === 'joined_exit') fresh.exitStatus = '待队长审核';
     if(preset === 'joined_locked') fresh.locked = true;
   } else if(preset === 'approved_auto') {
     fresh.profile = {...sampleProfile};
     const reqOk = {id:'qa-approved', team:t0.id, profile:{...sampleProfile}, status:'已通过'};
     const reqAuto = {id:'qa-auto-rej', team:'demo-0-1', profile:{...sampleProfile}, status:'已拒绝', reason:joinedElsewhere};
     fresh.requests = [reqOk, reqAuto];
     fresh.memberOf = t0.id;
     t0.members.push({...sampleProfile, role:'成员', requestId:reqOk.id});
   } else if(preset === 'exited_removed') {
     fresh.profile = {...sampleProfile};
     fresh.memberOf = null;
     fresh.requests = [
       {id:'qa-exited', team:'a', profile:{...sampleProfile}, status:'已退出'},
       {id:'qa-removed', team:'demo-0-1', profile:{...sampleProfile}, status:'已移除'}
     ];
   } else if(preset === 'created' || preset === 'created_exit' || preset === 'created_locked') {
     fresh.profile = {...sampleProfile};
     const cid = 'registered-qa';
     fresh.teams.push({
       id:cid, track:0, name:'数智验证队', captain:sampleProfile.name, identity:sampleProfile.identity, org:sampleProfile.org,
       members:[
         {...sampleProfile, role:'队长'},
         {name:'苏清宁', role:'技术专家', org:'上海交通大学', bio:'专注图论构造与启发式搜索。', phone:'000-0000-0011', email:'su@example.test'},
         {name:'周以安', role:'行业专家', org:'同济大学', bio:'负责工程验证与实验管线。', phone:'000-0000-0012', email:'zhou@example.test'}
       ]
     });
     fresh.memberOf = cid;
     fresh.requests = [
       {id:'qa-closed-0', team:'a', profile:{...sampleProfile}, status:closed, reason:createdOwn},
       {id:'qa-closed-1', team:'demo-0-1', profile:{...sampleProfile}, status:closed, reason:createdOwn}
     ];
     fresh.captainInbox = [
       ['梁书言','技术专家','研究数值算法与复杂度分析，负责原型求解器的实现。','数值优化、算法'],
       ['徐明澈','行业专家','从事工程建模与仿真，能提供指标设计和算例验证。','工程建模、仿真'],
       ['许知遥','研究人员','关注离散数学，擅长把推导结果整理成可复核的实验。','离散数学、实验验证'],
     ].map(([name,identity,bio,tags],i)=>({
       id:`captain-demo-${i}`, team:cid, status:'待审核',
       profile:{name, identity, org:universities[i], bio, tags, phone:`000-0000-010${i}`, email:`applicant${i}@example.test`}
     }));
     if(preset === 'created_exit') fresh.exitStatus = '待队长审核';
     if(preset === 'created_locked') fresh.locked = true;
   }
   data = fresh;
   save();
   updateManageNotice();
 }

 function makeStateBar(items, onPick) {
   const bar = document.createElement('div');
   bar.className = 'state-tag-bar';
   bar.innerHTML = '<span class="state-tag-label">状态切换</span>' + items.map(([id, label]) =>
     `<button type="button" class="state-tag${activePreset===id?' on':''}" data-preset="${id}">${esc(label)}</button>`
   ).join('');
   bar.querySelectorAll('[data-preset]').forEach(btn => {
     btn.onclick = () => {
       buildPresetState(btn.dataset.preset);
       onPick(btn.dataset.preset);
     };
   });
   return bar;
 }

 const save=()=>localStorage.setItem(key,JSON.stringify(data));
 if(sandbox&&!localStorage.getItem(key)) {
   if(mode!=='blank') data.profile={...sampleProfile};
   if(mode==='ready'||mode==='pending'||mode==='joined') {
     const t=data.teams[0];
     Object.assign(t.members[0],{phone:'000-0000-0000',email:'captain@example.test',sharePhone:true,shareEmail:true});
     Object.assign(t.members[1],{phone:'000-0000-0001',email:'teammate@example.test'});
     if(mode==='joined') {
       const request={id:'qa-approved',team:t.id,profile:{...data.profile},status:'已通过'};
       data.requests.push(request);
       data.memberOf=t.id;
       t.members.push({...data.profile,role:'成员',requestId:request.id});
     }
   }
   if(mode==='pending'||walkthrough) {
     data.requests=['a','demo-0-1'].map((id,i)=>({id:`qa-pending-${i}`,team:id,profile:{...data.profile},status:'待审核'}));
   }
   if(mode==='created') {
     const id='registered-qa';
     data.teams.push({id,track:0,name:'数智验证队',captain:sampleProfile.name,identity:sampleProfile.identity,org:sampleProfile.org,
       members:[{...sampleProfile,role:'队长'}, {name:'苏清宁',role:'技术专家',email:'su@example.test'}, {name:'周以安',role:'行业专家',email:'zhou@example.test',shareEmail:true}]});
     data.memberOf=id;
   }
   save();
 }
 // Keep demo applicants separate from the signed-in user's outgoing applications.
 function seedCaptainDemo() {
   if(mode!=='created')return false;
   const owner=data.teams.find(t=>t.id==='registered-qa');
   if(!owner)return false;
   let changed=false;
   if(!data.captainInbox){
     data.captainInbox=[
     ['梁书言','技术专家','研究数值算法与复杂度分析，负责原型求解器的实现。','数值优化、算法'],
     ['徐明澈','行业专家','从事工程建模与仿真，能提供指标设计和算例验证。','工程建模、仿真'],
     ['许知遥','研究人员','关注离散数学，擅长把推导结果整理成可复核的实验。','离散数学、实验验证'],
     ].map(([name,identity,bio,tags],i)=>({id:`captain-qa-${i}`,team:owner.id,
       profile:{name,identity,bio,tags,org:universities[i],phone:`000-0002-000${i+1}`,email:`applicant-${i+1}@example.test`},status:'待审核'}));
     changed=true;
   }
   if(!data.captainHistoryInitialized&&data.memberOf===owner.id){
     if(!data.requests.length) {
       data.requests=[
         ['b','已拒绝'],
         ['demo-0-1','已关闭'],
         ['a','已关闭'],
       ].map(([team,status],i)=>({id:`captain-history-${i}`,team,profile:{...sampleProfile},status,
         ...(status==='已关闭'?{reason:'已创建参赛队伍'}:{})}));
     }
     data.captainHistoryInitialized=true;
     changed=true;
   }
   return changed;
 }
 if(seedCaptainDemo())save();
 const memberIdentity=m=>m.identity||({算法:'技术专家',工程:'行业专家',数据:'技术专家',研究:'行业专家'}[m.role]||m.role);
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const identityPill=label=>{
   const tone=label==='行业专家'?' team-identity--industry':label==='技术专家'?' team-identity--technical':'';
   return label?`<span class="pill team-identity${tone}">${esc(label)}</span>`:'';
 };
 const team=id=>data.teams.find(t=>t.id===id);
 const inboxFor=id=>[...data.requests,...(data.captainInbox||[])].filter(r=>r.team===id);
 const locked=()=>Boolean((sandbox&&params.get('team-lock')==='1')||data.locked||(data.deadline&&Date.now()>=new Date(data.deadline).getTime()));
 const joinFormRoute='#/apply#join-registration';
 const closed='已关闭';
 const rejected='已拒绝';
 const joinedElsewhere='已加入其他队伍';
 const createdOwn='已创建参赛队伍';
 const teamCapacity=5;
 const currentTrack=()=>Number((window.__virtualHash||location.hash).match(/^#\/track\/(\d+)/)?.[1] ?? -1);
 let returnToTeam=null;

 function migrateApplicationResults() {
   let changed=false;
   for(const request of data.requests){
     if(request.status!==closed||request.reason!==joinedElsewhere)continue;
     request.status=rejected;
     changed=true;
   }
   return changed;
 }
 if(migrateApplicationResults())save();

 function visibleTeamName(t,name) {
   if(!name)return '—';
   if(t?.id===data.memberOf&&currentMember(t))return name;
   const chars=Array.from(name.trim());
   if(chars.length<2)return '*';
   return chars[0]+'*'+(chars.length>2?chars.at(-1):'');
 }
 function publicMember(t,member) {
   const captain=member.role==='队长';
   return `<span class="team-detail-member"><svg class="team-member-icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 21v-2a5.5 5.5 0 0 1 5.5-5.5h4a5.5 5.5 0 0 1 5.5 5.5v2"/></svg><strong>${esc(visibleTeamName(t,captain?t.captain:member.name))}</strong>${identityPill(captain?t.identity:memberIdentity(member))}</span>`;
 }
 const sharingEnabled=()=>true;
 function profileSummary(profile,extra=[]) {
   const fields=[...extra,['姓名',profile.name],['身份 / 职业',profile.identity],['单位或组织',profile.org],
     ['手机号',profile.phone],['邮箱',profile.email],['个人简介',profile.bio],['技能标签',profile.tags]];
   return `<dl class="team-confirm-summary">${fields.filter(([,value])=>value).map(([label,value])=>`<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
 }
 function statusPill(label) {
   const style=['待审核','已申请'].includes(label)?'pill-primary':label==='已通过'||label==='已加入'?'team-approved':'';
   return `<span class="pill ${style}">${esc(label)}</span>`;
 }
 function settleOtherRequests(approved,status,reason) {
   for(const request of data.requests) {
     if(request!==approved && request.status==='待审核') {
       request.status=status;
       request.reason=reason;
     }
   }
 }
 function refreshData() {
   const stored=localStorage.getItem(key);
   if(!stored) return;
   try {
     const latest=JSON.parse(stored);
     if(latest && Array.isArray(latest.teams) && Array.isArray(latest.requests)) {
       // Preserve sample teams added in this version if the stored prototype predates them.
       data={...latest,teams:[...latest.teams,...data.teams.filter(t=>!latest.teams.some(x=>x.id===t.id)&&!t.id.startsWith('registered-'))]};
       seedSampleMembers(data.teams);
       seedCaptainDemo();
       migrateApplicationResults();
     }
   } catch {}
 }

 function commitTeamChange(action) {
   const run=()=>{refreshData();return action()};
   return navigator.locks ? navigator.locks.request(key,run) : Promise.resolve(run());
 }

 window.__saveTeamRegistration=async(form,track)=>{
   const route=(window.__virtualHash||location.hash);
   const read=k=>form.querySelector('[data-rule="'+k+'"]')?.value.trim()||'';
   const name=read('team'), job=read('job');
   const details={name:read('name'),org:read('org'),phone:read('phone'),email:read('email'),bio:form.elements.captainBio.value.trim()};
   let confirmed=null;
   while(window.__virtualHash=location.hash===route) {
     const result=await commitTeamChange(()=>{
       if((window.__virtualHash||location.hash)!==route)return {cancelled:true};
       if(data.memberOf)return {blocked:team(data.memberOf)?.id.startsWith('registered-')?'你已经创建了一支参赛队伍。':'你已经加入一支参赛队伍，无法再创建队伍。'};
       if(locked())return {blocked:'组队已锁定。'};
       const pending=data.requests.filter(r=>r.status==='待审核').map(r=>r.id);
       const profile={...data.profile,...details,identity:data.profile?.identity||job};
       if(!confirmed||pending.some(id=>!confirmed.has(id)))return {pending,profile};
       const id='registered-'+crypto.randomUUID();
       data.profile=profile;
       data.teams.push({id,track,name,captain:profile.name,identity:profile.identity,org:profile.org,members:[{...profile,role:'队长'}]});
       data.memberOf=id;
       data.exitStatus=null;
       data.pendingTrack=null;
       settleOtherRequests(null,closed,createdOwn);
       save();
       return {saved:true};
     });
     if(result.saved)return true;
     if(result.cancelled)return false;
     if(result.blocked) {
       await teamDialog('暂无法创建队伍',`<p>${esc(result.blocked)}</p>`);
       return false;
     }
     const notice=result.pending.length?`<p>创建后，${result.pending.length} 条待审核申请将自动关闭。</p>`:'';
     if(!await teamDialog('确认创建队伍',`<p>请检查队伍和个人信息。个人简介是队长和队员了解你的重要依据；正式队员可查看你的简介、手机号和邮箱。</p>
       ${profileSummary(result.profile,[['队伍',name],['赛道',TRACKS[track]?.title]])}${notice}`,result.pending.length?'创建并关闭申请':'确认创建'))return false;
     confirmed=new Set(result.pending);
   }
   return false;
 };

 const originalTrack=window.renderTrackDetail;
 window.renderTrackDetail=function(idx){
   const root=document.getElementById('trackDetail');
   if(!root||!TRACKS[idx])return;
   originalTrack(idx);
   const bar=root.querySelector('.td-pagetabs');
   const detailPanel=root.querySelector('.td-ppanel[data-pt="detail"]');
   if(!bar||!detailPanel)return;
   const button=document.createElement('button');
   button.className='td-ptab';
   button.type='button';
   button.dataset.pt='teams';
   button.textContent='参赛队伍';
   bar.querySelector('[data-pt="detail"]').after(button);

   const panel=document.createElement('div');
   panel.className='td-ppanel';
   panel.dataset.pt='teams';
   detailPanel.after(panel);
   drawTeams(panel,idx);
   button.onclick=()=>{
     refreshData();
     drawTeams(panel,idx);
     bar.querySelectorAll('.td-ptab').forEach(t=>t.classList.toggle('on',t===button));
     root.querySelectorAll('.td-ppanel').forEach(p=>p.classList.toggle('on',p===panel));
   };
   bar.querySelectorAll('.td-ptab:not([data-pt="teams"])').forEach(t=>t.addEventListener('click',()=>{
     panel.classList.remove('on');
     button.classList.remove('on');
   }));
 };

 function drawTeams(panel,idx) {
   const expanded=new Set([...panel.querySelectorAll('[data-info][aria-expanded="true"]')].map(b=>b.dataset.info));
   const rows=data.teams.filter(x=>x.track===idx).map(t=>{
     const isMember=data.memberOf===t.id;
     const lastRequest=[...data.requests].reverse().find(r=>r.team===t.id);
     const isPending=lastRequest?.status==='待审核';
     const recorded=lastRequest && ['已关闭','已拒绝','已退出','已移除'].includes(lastRequest.status);
     const settled=data.memberOf&&[joinedElsewhere,createdOwn].includes(lastRequest?.reason);
     const label=isMember?'已加入':isPending?'待审核':settled?lastRequest.status:t.members.length>=teamCapacity?'已满员':locked()?'已锁定':data.memberOf?'不可申请':'申请加入';
     const badge=isMember?statusPill('已加入'):isPending?statusPill('已申请'):recorded?statusPill(lastRequest.status):'';
     const open=expanded.has(t.id);
     const id=esc(t.id);
     const members=t.members.filter(m=>m.role!=='队长').map(m=>publicMember(t,m)).join('')
       ||'<span class="team-empty-members">暂无队员</span>';
     return `<tr class="team-main-row${open?' team-row-open':''}">
       <td class="lb-team">${teamTitle(t.name,teamOutline)} ${badge}</td>
       <td>${esc(visibleTeamName(t,t.captain))} ${identityPill(t.identity)}</td>
       <td>${esc(t.org)}</td><td>${t.members.length} / ${teamCapacity} 人</td>
       <td class="team-actions"><div class="team-action-pair"><button type="button" class="btn" data-info="${id}" aria-expanded="${open}" aria-controls="team-detail-${id}">${open?'收起信息':'成员信息'}</button>
       <button type="button" class="btn btn-primary" data-team="${id}" ${label==='申请加入'?'':'disabled'}>${label}</button></div></td>
     </tr>
     <tr id="team-detail-${id}" class="team-extra-row" ${open?'':'hidden'}><td colspan="5" class="team-extra">
       <div class="team-detail">
         <div class="team-detail-line"><span class="team-detail-label">队员：</span><div class="team-detail-members">${members}</div></div>
       </div>
     </td></tr>`;
   });
   panel.innerHTML=`<div class="lb-head"><div><h2 class="lb-title">参赛队伍</h2><p class="lb-sub">可申请多个队伍，最先通过的队伍即为你的参赛队伍。正式入队前，成员姓名为脱敏显示。</p></div></div>
     <div class="team-list-state-slot"></div>
     <div class="team-list"><div class="lb-table-wrap"><table class="lb-table">
     <thead><tr><th>队伍名称</th><th>队长及身份</th><th>单位</th><th>成员</th><th class="team-actions">操作</th></tr></thead>
     <tbody>${rows.join('')||'<tr><td colspan="5">暂无队伍。</td></tr>'}</tbody></table></div></div>`;
   const stateSlot=panel.querySelector('.team-list-state-slot');
   if(stateSlot) stateSlot.append(makeStateBar([
     ['blank','未报名'],
     ['ready','已报名'],
     ['pending','待审核'],
     ['joined','已入队'],
     ['created','已创建队伍']
   ], ()=>drawTeams(panel,idx)));
   panel.querySelectorAll('[data-team]').forEach(b=>b.onclick=()=>requestJoin(b.dataset.team));
   panel.querySelectorAll('[data-info]').forEach(b=>b.onclick=()=>{
     const row=b.closest('tr');
     const extra=row.nextElementSibling;
     extra.hidden=!extra.hidden;
     b.setAttribute('aria-expanded',String(!extra.hidden));
     b.textContent=extra.hidden?'成员信息':'收起信息';
     row.classList.toggle('team-row-open',!extra.hidden);
   });
 }
 function refreshTeams(id) {
   const panel=document.querySelector('#trackDetail .td-ppanel[data-pt="teams"].on');
   if(!panel || currentTrack()<0) return;
   const container=panel.querySelector('.lb-table-wrap');
   const left=container?.scrollLeft||0;
   drawTeams(panel,currentTrack());
   panel.querySelector('.lb-table-wrap').scrollLeft=left;
   if(id) panel.querySelector(`[data-info="${CSS.escape(id)}"]`)?.focus({preventScroll:true});
 }

 function teamDialog(title,content,confirmLabel,collect) {
   return new Promise(resolve=>{
     const box=document.createElement('dialog');
     box.className='team-confirm-dialog';
     const titleId=`team-dialog-title-${++dialogSequence}`;
     box.setAttribute('aria-labelledby',titleId);
     box.innerHTML=`<h2 id="${titleId}">${esc(title)}</h2>${content}<div class="team-confirm-actions">
       ${confirmLabel?'<button type="button" class="btn" data-cancel>取消</button>':''}
       <button type="button" class="btn btn-primary" data-confirm>${esc(confirmLabel||'确定')}</button>
       </div>`;
     document.body.append(box);
     box.querySelector('[data-confirm]').onclick=()=>box.close('confirm');
     box.querySelector('[data-cancel]')?.addEventListener('click',()=>box.close());
     box.addEventListener('close',()=>{
       const result=box.returnValue==='confirm'?(collect?collect(box):true):false;
       box.remove();
       resolve(result);
     },{once:true});
     box.showModal();
   });
 }

 const validContact=(value,type)=> {
   const text=String(value||'').trim();
   const valid=type==='email'?/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text):
     /^[+0-9() -]{6,24}$/.test(text)&&/^\d{6,18}$/.test(text.replace(/\D/g,''));
   return valid?text:'';
 };
 function updateManageNotice() {
   const nav=document.querySelector('.nav-link[data-nav="manage"]');
   const outgoing=data.requests.some(r=>r.status==='待审核');
   const exiting=data.exitStatus==='待队长审核';
   const incoming=(data.captainInbox||[]).some(r=>r.team===data.memberOf&&r.status==='待审核');
   const pending=outgoing||incoming||exiting;
   if(nav && pending && !nav.querySelector('.notice-dot')) nav.insertAdjacentHTML('beforeend','<span class="notice-dot" role="img" aria-label="有待处理申请"></span>');
   if(!pending)nav?.querySelector('.notice-dot')?.remove();
   if(nav)nav.setAttribute('href',outgoing?'#/manage#applications':incoming?'#/manage#created':exiting?'#/manage#members':'#/manage');
 }
 async function requestJoin(id) {
   refreshData();
   const chosen=team(id);
   if(!chosen || chosen.track!==currentTrack())return;
   if(data.memberOf || locked() || chosen.members.length>=teamCapacity) {
     const reason=data.memberOf?'你已确定参赛队伍。':locked()?'组队已锁定。':'该队伍已满。';
     await teamDialog('暂无法申请',`<p>${reason}</p>`);
     return;
   }
   if(data.requests.some(r=>r.team===id&&r.status==='待审核'))return;
   if(!data.profile) {
     data.pendingTrack=id;
     save();
     window.__virtualHash=location.hash=joinFormRoute;
     return;
   }
   const confirmed=await teamDialog('确认申请加入',`
     <p><strong>${teamTitle(chosen.name)}</strong> · ${esc(chosen.org)}</p>
     <div class="team-confirm-roster">
       <h3>队伍成员（${chosen.members.length} / ${teamCapacity} 人）</h3>
       <ul role="list">
         ${chosen.members.map(member=>`<li><span>${member.role==='队长'?'队长':'队员'}</span>${publicMember(chosen,member)}</li>`).join('')}
       </ul>
     </div>
     <p>你可以同时申请多个队伍，最先通过申请的队伍即为你的参赛队伍。</p>`,'确定加入');
   if(!confirmed || currentTrack()!==chosen.track)return;
   const applied=await commitTeamChange(()=>{
     const latest=team(id);
     if(!latest || currentTrack()!==chosen.track || !data.profile || data.memberOf || locked() || latest.members.length>=teamCapacity)return false;
     if(!data.requests.some(r=>r.team===id&&r.status==='待审核')) {
       data.requests.push({id:crypto.randomUUID(),team:id,profile:{...data.profile},status:'待审核'});
       save();
     }
     return true;
   });
   if(!applied) {
     await teamDialog('暂无法申请','<p>组队状态已变化，请查看队伍列表。</p>');
     refreshTeams(id);
     return;
   }
   updateManageNotice();
   refreshTeams(id);
 }

 function registration() {
   const page=document.querySelector('[data-route="apply"]');
   const wrap=page.querySelector('.wrap');
   const inJoinFlow=window.__virtualHash=location.hash===joinFormRoute && Boolean(team(data.pendingTrack));
   let panel=wrap.querySelector('#join-registration');
   if(!panel) {
     panel=document.createElement('section');
     panel.id='join-registration';
     panel.className='team-demo-card';
     panel.innerHTML=`<h2>个人报名信息</h2><p class="team-join-notice" role="status" hidden>您未报名，请先填写报名信息。保存后将返回刚才的队伍。</p>
       <form class="team-demo-form" id="join-form">
         <label>姓名<input name="name" required></label>
         <label>身份标识<select name="identity"><option>技术专家</option><option>行业专家</option><option>研究人员</option><option>开发者</option><option>学生</option></select></label>
         <label>单位或组织<input name="org" required></label>
         <label>手机号<input name="phone" type="tel" required></label>
         <label>邮箱<input name="email" type="email" required></label>
         <label>个人简介<textarea name="bio" required maxlength="300" aria-describedby="team-bio-help"></textarea><small class="team-bio-help" id="team-bio-help">请认真填写。队长会据此审核，正式队员也可查看。请勿填写证件号等敏感信息。</small></label>
         <label>技能标签<input name="tags" placeholder="例如：数学推理、算法"></label>
         <div class="team-demo-form-actions"><button type="submit" class="btn btn-primary">保存报名信息</button></div>
       </form>`;
     wrap.prepend(panel);
     panel.querySelector('form').onsubmit=async e=>{
       e.preventDefault();
       const form=e.currentTarget;
       const submit=form.querySelector('[type="submit"]');
       if(submit.disabled)return;
       const route=(window.__virtualHash||location.hash);
       const profile=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
       const invalid=['name','org','bio'].find(k=>!profile[k])||(!validContact(profile.phone,'phone')?'phone':'');
       if(invalid){
         const field=form.elements[invalid];
         field.setCustomValidity(invalid==='phone'?'请填写有效的联系手机号。':'此项不能为空。');
         field.reportValidity();
         return;
       }
       submit.disabled=true;
       try{
         if(!await teamDialog('确认报名信息',`<p>请核对姓名、联系方式和个人简介。简介是队长审核和队员了解你的重要依据。正式入队后，联系方式默认向同队成员共享。</p>${profileSummary(profile)}`,'确认保存'))return;
         if((window.__virtualHash||location.hash)!==route)return;
         const result=await commitTeamChange(()=>{
           if((window.__virtualHash||location.hash)!==route)return null;
           const mine=team(data.memberOf),own=currentMember(mine);
           if(own)Object.assign(own,profile);
           if(own?.role==='队长')Object.assign(mine,{captain:profile.name,identity:profile.identity,org:profile.org});
           data.profile=profile;
           const target=window.__virtualHash=location.hash===joinFormRoute?team(data.pendingTrack):null;
           data.pendingTrack=null;
           save();
           return {target,own};
         });
         if(!result)return;
         const {target,own}=result;
         if(!target) {
           const bio=document.getElementById('applyCaptainBio');
           if(bio&&!bio.value.trim())bio.value=profile.bio;
           await teamDialog('报名信息已保存',own?'<p>同队成员看到的个人资料已更新。</p>':'<p>你现在可以在赛道详情页申请加入队伍。</p>');
           return;
         }
         returnToTeam=target.id;
         window.__virtualHash=location.hash='#/track/'+target.track;
       }finally{
         submit.disabled=false;
       }
     };
     panel.querySelector('form').addEventListener('input',event=>event.target.setCustomValidity?.(''));
   }
   panel.querySelector('.team-join-notice').hidden=!inJoinFlow;
   const form=panel.querySelector('form');
   if(data.profile) {
     for(const [name,value] of Object.entries(data.profile)) {
       if(form.elements.namedItem(name)) form.elements.namedItem(name).value=value;
     }
     const bio=document.getElementById('applyCaptainBio');
     if(bio&&!bio.value.trim())bio.value=data.profile.bio||'';
   }
 }
 function manageTable(headers,rows,empty) {
   return `<div class="lb-table-wrap team-manage-table"><table class="lb-table"><thead><tr>
     ${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead>
     <tbody>${rows.join('')||`<tr><td colspan="${headers.length}">${empty}</td></tr>`}</tbody></table></div>`;
 }

 const originalManage=window.renderManage;
 const captainView=sandbox?(params.get('review-team')||((mode==='pending'||mode==='joined'||walkthrough)?'a':'')):'';
 window.renderManage=function(idx){
   const tabs=document.getElementById('manageTabs');
   refreshData();
   updateManageNotice();
   const selected=window.__manageWantTab?null:tabs.querySelector('[aria-selected="true"]');
   const active=selected?.dataset.demoTab;
   const showMembers=selected?.dataset.tab==='team';
   originalManage(idx);
   tabs.querySelectorAll('[data-demo-tab]').forEach(t=>t.remove());
   const target=document.getElementById('manageBody');
   const legacyTools=[];
   const hideLegacy=()=>legacyTools.forEach(item=>item.hidden=true);
   const membersTab=tabs.querySelector('[data-tab="team"]');
   membersTab.onclick=()=>{
     refreshData();
     hideLegacy();
     selectManageTab(tabs,membersTab);
     drawMemberRoster(target,team(data.memberOf),idx);
   };
   const mine=team(data.memberOf);
   const created=mine?.id.startsWith('registered-')?mine:null;
   const reviewedTeam=created||team(captainView);
   const pendingCount=data.requests.filter(r=>r.status==='待审核').length;
   let after=tabs.querySelector('[data-tab="team"]');

   for(const [kind,label,count] of [
     ['applications','我的申请',pendingCount],
     ['created','我创建的',inboxFor(reviewedTeam?.id).filter(r=>r.status==='待审核').length]
   ]) {
     const tab=document.createElement('button');
     tab.className='td-ptab';
     tab.type='button';
     tab.dataset.demoTab=kind;
     tab.setAttribute('aria-selected','false');
     tab.textContent=label;
     if(count){
       const badge=document.createElement('span');
       badge.className='notice-dot';
       badge.setAttribute('role','img');
       badge.setAttribute('aria-label','有待审核申请');
       tab.append(badge);
     }
     after.after(tab);
     after=tab;
     tab.onclick=()=>{
       hideLegacy();
       selectManageTab(tabs,tab);
       target.innerHTML='<section class="team-manage-panel"></section>';
       const panel=target.firstElementChild;
       if(kind==='applications') drawApplications(panel,mine);
       else drawCreated(panel,created,reviewedTeam,idx);
     };
   }
   if(active)tabs.querySelector(`[data-demo-tab="${active}"]`)?.click();
   else if(showMembers)membersTab.click();
 };

 function currentMember(mine) {
   if(!mine)return null;
   if(mine.id.startsWith('registered-'))return mine.members.find(m=>m.role==='队长');
   const approved=data.requests.find(r=>r.team===mine.id&&r.status==='已通过');
   return approved?mine.members.find(m=>m.requestId===approved.id):null;
 }
 function drawMemberRoster(target,mine,idx) {
   const own=currentMember(mine);
   const renderMemberBar=(host)=>host.prepend(makeStateBar([
     ['blank','空状态'],
     ['joined','已入队（队员）'],
     ['created','队长视角（含移除）']
   ], ()=>drawMemberRoster(target,team(data.memberOf),idx)));
   if(!mine||!own) {
     target.innerHTML='<section class="team-manage-panel team-empty-panel"><div class="team-empty-state"><strong>暂未加入队伍</strong><p>正式入队后，可在这里查看同队成员的简介与联系方式。</p><div class="team-empty-actions"><a class="btn btn-primary" href="#/track/0#teams">寻找队友</a><a class="btn" href="#/apply#applyForm">创建队伍</a></div></div></section>';
     renderMemberBar(target.firstElementChild);
     return;
   }
   const captain=own.role==='队长';
   const contact=(member,kind)=>{
     if(member.role==='队长'){
       return validContact(member[kind],kind)||(member===own?validContact(data.profile?.[kind],kind):'')||validContact(mine[kind],kind);
     }
     return sharingEnabled(member,kind)?validContact(member[kind],kind):'';
   };
   const rows=mine.members.map((member,i)=>{
     const identity=memberIdentity(member);
     const absent=kind=>member.role==='队长'||sharingEnabled(member,kind)?'待补充':'未共享';
     return `<tr><td>${esc(member.name)}${member===own?'（我）':''}${member.role==='队长'?' <span class="pill pill-primary team-captain-badge">队长</span>':''}</td><td>${identityPill(member.role==='队长'?mine.identity||identity:identity)}</td>
       <td class="team-application-profile">${esc(member.bio||'—')}${member.org||member.tags?`<br><small>${esc([member.org,member.tags].filter(Boolean).join(' · '))}</small>`:''}</td>
       <td class="team-roster-contact">${esc(contact(member,'phone')||absent('phone'))}</td>
       <td class="team-roster-contact">${esc(contact(member,'email')||absent('email'))}</td>${captain?`<td>${member.role==='队长'?'—':`<button type="button" class="btn team-remove" data-remove-member="${i}" ${locked()?'disabled':''}>移除</button>`}</td>`:''}</tr>`;
   });
   const actions=captain
     ? `<a class="btn" href="#/apply#join-registration">${contact(own,'phone')&&contact(own,'email')?'更新联系方式':'补充队长联系方式'}</a>`
     : '';
   target.innerHTML=`<section class="team-manage-panel"><div class="lb-head team-roster-head"><div><h3 class="lb-title">${esc(mine.name)} · 队伍成员</h3><p class="lb-sub">每队最多 ${teamCapacity} 人（含队长），正式入队后可查看同队成员简介与联系方式。</p></div>
     ${actions?`<div class="team-roster-actions">${actions}</div>`:''}</div>
     ${manageTable(['成员','身份','个人简介','手机号','邮箱',...(captain?['操作']:[])],rows,'暂无成员。')}</section>`;

   renderMemberBar(target.firstElementChild);
   const exit=target.querySelector('[data-request-exit]');
   if(exit)exit.onclick=()=>requestTeamExit(mine,idx);
   if(captain)wireRosterRemoval(target,mine,idx,()=>data.memberOf===mine.id&&currentMember(team(mine.id))?.role==='队长');
 }

 async function requestTeamExit(mine,idx) {
   if(!await teamDialog('申请退出队伍',`<p>确认向「${esc(mine.name)}」提交退出申请？队长同意后，你将退出队伍，双方不再共享队伍成员资料和联系方式。</p>`,'提交申请'))return;
   await commitTeamChange(()=>{
     if(data.memberOf!==mine.id||locked())return;
     data.exitStatus='待队长审核';
     save();
   });
   if((window.__virtualHash||location.hash).startsWith('#/manage'))window.renderManage(idx);
 }

 function drawApplications(panel,mine) {
   const joined=r=>r.status==='已通过'&&r.team===mine?.id;
   const joinedTeam=data.requests.some(joined)?mine:null;
   const ownTeam=mine?.id.startsWith('registered-')?mine:null;
   const currentTeam=joinedTeam||ownTeam;
   const currentReason=ownTeam?createdOwn:joinedElsewhere;
   const settledStatus=ownTeam?closed:rejected;
   const hasSettled=data.requests.some(r=>r.status===settledStatus&&r.reason===currentReason);
   const rows=[...data.requests].reverse().sort((a,b)=>Number(joined(b))-Number(joined(a))).map(r=>{
     const target=team(r.team);
     const label=joined(r)?'已加入':r.status;
     return `<tr><td>${teamTitle(target?.name||'队伍')}</td><td>${esc(TRACKS[target?.track]?.title||'—')}</td>
       <td>${esc(visibleTeamName(target,target?.captain))}</td><td>${statusPill(label)}</td></tr>`;
   });
   const result='';
   if(!rows.length) {
     panel.classList.add('team-empty-panel');
     panel.innerHTML='<div class="team-empty-state"><strong>暂无入队申请</strong><p>你可以前往赛道详情页查看参赛队伍并提交入队申请，可同时申请多个队伍。</p><div class="team-empty-actions"><a class="btn btn-primary" href="#/track/0#teams">去寻找队友</a></div></div>';
   } else {
     panel.classList.remove('team-empty-panel');
     panel.innerHTML=manageTable(['队伍名称','赛道','队长','状态'],rows,'暂无申请。');
   }
   panel.prepend(makeStateBar([
     ['blank','空状态'],
     ['pending','待审核（2条）'],
     ['approved_auto','已入队 · 其余已拒绝'],
     ['created','已建队 · 原申请已关闭'],
     ['exited_removed','已退出 · 已移除']
   ], ()=>drawApplications(panel,team(data.memberOf))));
 }

 function drawCreated(panel,created,reviewedTeam,idx) {
   const rerenderCreated=()=>{
     const m=team(data.memberOf);
     const cr=m?.id.startsWith('registered-')?m:null;
     drawCreated(panel,cr,cr,idx);
   };
   const addCreatedBar=()=>panel.prepend(makeStateBar([
     ['blank','空状态'],
     ['joined','已入其他队'],
     ['created','创建队伍（待审3条）']
   ], rerenderCreated));
   const joined=team(data.memberOf);
   if(!reviewedTeam) {
     panel.classList.add('team-empty-panel');
     panel.innerHTML=`<div class="team-empty-state">
       <strong>${joined?'暂未创建队伍':'暂无创建的队伍'}</strong>
       ${joined?`<p>你已加入「${esc(joined.name)}」，每人只能有一支参赛队伍。</p>`:
         `<p>创建队伍后，可在这里审核入队申请与管理队员退出。</p>${locked()?'':'<div class="team-empty-actions"><a class="btn btn-primary" href="#/apply#applyForm">创建队伍</a></div>'}`}</div>`;
     addCreatedBar();
     return;
   }
   panel.classList.remove('team-empty-panel');
   panel.innerHTML='';
   addCreatedBar();

   const list=document.createElement('div');
   list.className=walkthrough?'team-captain-list':'team-created';
   const requests=inboxFor(reviewedTeam.id);
   const full=reviewedTeam.members.length>=teamCapacity;
   const rows=requests.map(r=>`<tr>
     <td>${esc(r.profile.name)} ${identityPill(r.profile.identity)}</td>
     <td class="team-application-profile">${esc(r.profile.bio||'—')}<br><small>${esc(r.profile.tags||'')}</small></td>
     <td>${statusPill(r.status)}</td><td>${r.status==='待审核'?
     `<button type="button" class="btn btn-primary" data-decision="approve" data-request="${esc(r.id)}" ${locked()||full?'disabled':''}>${full?'队伍已满':'通过'}</button>
      ${walkthrough?'':`<button type="button" class="btn" data-decision="reject" data-request="${esc(r.id)}" ${locked()?'disabled':''}>拒绝</button>`}`:'—'}</td></tr>`);
   const header=`<div class="lb-head"><div><h3 class="lb-title">${esc(reviewedTeam.name)} · 入队申请</h3><p class="lb-sub">每队最多 ${teamCapacity} 人（含队长），通过后该队员将加入队伍并共享队员简介与联系方式。</p></div></div>`;
   list.innerHTML=`${header}
     ${manageTable(['申请人','个人简介与标签','状态','操作'],rows,'暂无入队申请。')}`;
   panel.append(list);
   if(walkthrough&&data.memberOf)panel.insertAdjacentHTML('beforeend',walkthroughAction('#/manage#applications','返回查看结果'));
   if(sandbox&&!walkthrough&&!created&&params.get('review-roster')==='1') {
     const roster=document.createElement('div');
     roster.className='team-captain-list';
     roster.innerHTML=`<div class="lb-head"><h3 class="lb-title">演示队伍成员 · ${reviewedTeam.members.length} / ${teamCapacity} 人</h3></div>
       ${manageTable(['成员','角色','操作'],reviewedTeam.members.map((m,i)=>`<tr><td>${esc(m.name)}${m.role==='队长'?' <span class="pill pill-primary team-captain-badge">队长</span>':''}</td>
         <td>${identityPill(m.role==='队长'?reviewedTeam.identity:memberIdentity(m))}</td><td>${m.role==='队长'?'—':
         `<button type="button" class="btn team-remove" data-remove-member="${i}" ${locked()?'disabled':''}>移除</button>`}</td></tr>`),'暂无成员。')}`;
     panel.append(roster);
     wireRosterRemoval(roster,reviewedTeam,idx,()=>captainView===reviewedTeam.id||(reviewedTeam.id===data.memberOf&&reviewedTeam.id.startsWith('registered-')));
   }
   for(const button of list.querySelectorAll('[data-request]')) button.onclick=async()=>{
     refreshData();
     const preview=inboxFor(reviewedTeam.id).find(r=>r.id===button.dataset.request);
     const current=team(reviewedTeam.id);
     if(!preview||preview.status!=='待审核'||!current||locked())return;
     const approve=button.dataset.decision==='approve';
     const slots=teamCapacity-current.members.length;
     const name=esc(preview.profile.name);
     if(approve&&slots<1){await teamDialog('队伍已满','<p>队伍最多 5 人，暂不能通过新的申请。</p>');return;}
     const message=approve
       ? `<p>确认让 <strong>${name}</strong> 加入「${esc(current.name)}」？每队最多 ${teamCapacity} 人（含队长），队长最多可接纳 ${teamCapacity-1} 名队员；目前还剩 ${slots} 个名额。</p><p>通过后，此人正式入队，报名简介和联系方式默认向同队成员共享。</p>`
       : `<p>确认拒绝 <strong>${name}</strong> 的入队申请？申请人将看到「已拒绝」，不会加入队伍。</p>`;
     if(!await teamDialog(approve?'确认通过入队申请':'确认拒绝入队申请',message,approve?'确认通过':'确认拒绝'))return;
     const problem=await commitTeamChange(()=>{
       const request=inboxFor(reviewedTeam.id).find(r=>r.id===button.dataset.request);
       const target=team(reviewedTeam.id);
       if(!request||request.status!=='待审核'||locked()||!target)return '申请状态已变化，请查看最新结果。';
       const incoming=(data.captainInbox||[]).includes(request);
       if(incoming&&data.memberOf!==target.id)return '';
       if(approve) {
         if(!incoming&&data.memberOf)return '申请人已确定参赛队伍。';
         if(target.members.length>=teamCapacity)return '该队伍已满。';
         request.status='已通过';
         target.members.push({...request.profile,role:'成员',requestId:request.id});
         if(!incoming){
           data.memberOf=request.team;
           data.exitStatus=null;
           settleOtherRequests(request,rejected,joinedElsewhere);
         }
       } else request.status=rejected;
       save();
       return '';
     });
     if(problem)await teamDialog('无法处理申请',`<p>${esc(problem)}</p>`);
     if((window.__virtualHash||location.hash).startsWith('#/manage'))window.renderManage(idx);
   };
 }

 function wireRosterRemoval(roster,reviewedTeam,idx,canRemove) {
   for(const button of roster.querySelectorAll('[data-remove-member]')) button.onclick=async()=>{
     const member=reviewedTeam.members[Number(button.dataset.removeMember)];
     if(!member||member.role==='队长')return;
     if(!await teamDialog('确认移除队员',`<p>将 <strong>${esc(member.name)}</strong> 移出 ${esc(reviewedTeam.name)}。移除后，双方不再共享队伍成员资料和联系方式。</p>`,'确定移除'))return;
     refreshData();
     const current=team(reviewedTeam.id);
     if(locked()||!current||!canRemove())return;
     const i=current.members.findIndex(m=>m.role!=='队长'&&(member.requestId?m.requestId===member.requestId:m.name===member.name&&m.role===member.role));
     if(i<0)return;
     current.members.splice(i,1);
     const incoming=(data.captainInbox||[]).find(r=>r.id===member.requestId&&r.team===current.id);
     if(incoming?.status==='已通过')incoming.status='已移除';
     const request=data.requests.find(r=>r.id===member.requestId);
     if(request?.status==='已通过'&&data.memberOf===current.id){
       request.status='已移除';
       data.memberOf=null;
       data.exitStatus=null;
     }
     save();
     window.renderManage(idx);
   };
 }

 function syncRoute() {
   if((window.__virtualHash||location.hash).startsWith('#/apply')) registration();
   updateManageNotice();
   const manageTab=(window.__virtualHash||location.hash).match(/^#\/manage(?:\/\d+)?#(applications|created|members)$/)?.[1];
   if(manageTab) {
     const tab=document.querySelector(manageTab==='members'?'#manageTabs [data-tab="team"]':`#manageTabs [data-demo-tab="${manageTab}"]`);
     if(tab?.getAttribute('aria-selected')!=='true')tab?.click();
   }
   if(currentTrack()<0)return;
   if(returnToTeam) {
     const id=returnToTeam;
     returnToTeam=null;
     if(team(id)?.track!==currentTrack())return;
     document.querySelector('#trackDetail .td-ptab[data-pt="teams"]')?.click();
     setTimeout(()=>{
       if(team(id)?.track!==currentTrack())return;
       document.querySelector(`#trackDetail [data-team="${CSS.escape(id)}"]`)?.focus();
       requestJoin(id);
     },60);
   } else if((window.__virtualHash||location.hash).endsWith('#teams') || (window.__virtualHash||location.hash).includes('#team-') || (sandbox&&(window.__virtualHash||location.hash).endsWith('#try-join'))) {
     document.querySelector('#trackDetail .td-ptab[data-pt="teams"]')?.click();
     const id=(window.__virtualHash||location.hash).match(/#team-([a-z0-9-]+)$/i)?.[1];
     if(id) {
       const row=document.querySelector(`#trackDetail [data-info="${CSS.escape(id)}"]`);
       row?.focus({preventScroll:true});
       setTimeout(()=>row?.closest('tr').scrollIntoView({block:'center'}),60);
     } else setTimeout(()=>document.querySelector('#trackDetail .td-pagetabs')?.scrollIntoView(),60);
     if(sandbox&&(window.__virtualHash||location.hash).endsWith('#try-join')) {
       history.replaceState(null,'',`#/track/${currentTrack()}#teams`);
       const first=[...document.querySelectorAll('#trackDetail .td-ppanel.on [data-team]:not([disabled])')][0];
       if(first)first.click();
       else teamDialog('本场景暂无可申请队伍','<p>可到「我的申请」查看状态，或点页面上方的「重置本场景」重新体验。</p>');
     }
   }
 }
 function walkthroughAction(href,label) {
   return `<div class="team-walkthrough-actions"><a class="btn btn-primary" href="${href}">${label}</a></div>`;
 }
 function mountSandbox() {
   if(!sandbox)return;
   const guide=document.createElement('aside');
   guide.className='team-demo-guide';
   guide.setAttribute('aria-label','组队演示');
   const scenario={
     ready:['已填报名表','#/track/0#try-join'], blank:['未报名','#/track/0#teams'],
     pending:['两队待审核','#/manage#applications'], joined:['已入队','#/manage#members'], created:['队长','#/manage#created'],
     walkthrough:['汇报演示','#/manage#applications']
   }[mode];
   guide.innerHTML=`<div class="wrap"><span><strong>组队演示</strong> · ${scenario[0]}</span>
     ${walkthrough?'':'<a href="#/track/0#teams">参赛队伍</a> <a href="#/manage#applications">我的申请</a> <a href="#/manage#created">我创建的</a> <a href="#/manage#members">队伍成员</a>'}
     <a href="组队交互验收.html">验收步骤</a><button type="button" class="btn" data-reset>${walkthrough?'重新演示':'重置本场景'}</button></div>`;
   document.querySelector('.topbar').after(guide);
   guide.querySelector('[data-reset]').onclick=()=>{
     localStorage.removeItem(key);
     location.replace(scenario[1]);
     location.reload();
   };
 }
 window.addEventListener('hashchange',syncRoute);
 // 验收状态已整合至各页面内状态切换 Tag
 window.addEventListener('DOMContentLoaded',syncRoute);
 window.addEventListener('storage',event=>{
   if(event.key!==key||!event.newValue)return;
   refreshData();
   updateManageNotice();
   if((window.__virtualHash||location.hash).startsWith('#/manage'))window.renderManage(CURRENT_MANAGE_TEAM);
   else if(currentTrack()>=0)refreshTeams();
 });
})();
