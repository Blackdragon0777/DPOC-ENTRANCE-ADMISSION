/* DPOC Entrance Admission Portal
 * Configure the Supabase URL and anon/public key below before use.
 * Never place a Supabase service-role key in this file.
 */
const SUPABASE_URL = 'https://blackdragon0777.github.io/DPOC-ENTRANCE-ADMISSION/';
const SUPABASE_ANON_KEY = 'sb_publishable_Dwian2bGHca3DZvk9w0qMQ_nH94Q9Ib';
const OWNER_EMAIL = 'notoriousuno0@gmail.com';

const defaultConfig = {
  title: 'DPOC | ENTRANCE ADMISSION',
  description: 'Complete the admission form carefully. Authorized staff will review your submission.',
  qualifications: [
    'Demonstrates mature, respectful, and professional conduct within the community.',
    'Maintains an active Discord account and participates appropriately in community activities.',
    'Can follow community SOPs, policies, and confidentiality expectations.',
    'Communicates clearly and respectfully in written form.',
    'Has no active community restriction that prevents admission.',
    'Can participate in required training or an admission interview.'
  ],
  requirements: [
    'Provide your Discord username or user ID.',
    'Confirm that you meet the community age requirement; do not provide your date of birth.',
    'Previous roleplay or community experience is optional.',
    'Answer all required entrance examination questions.',
    'Agree to abide by community rules and the admission review process.'
  ],
  questions: [
    {id:'q1',prompt:'What motivates you to apply to the Directorate of Protective Operation?',type:'text',required:true},
    {id:'q2',prompt:'Which quality is most important when handling confidential community information?',type:'choice',required:true,options:['Discretion and responsible handling','Sharing it with friends','Posting it publicly','Keeping no records']},
    {id:'q3',prompt:'A member asks you to disclose a private staff discussion. What is the most appropriate response?',type:'choice',required:true,options:['Decline politely and refer them to the proper authorized channel','Send them a screenshot','Discuss it in a public channel','Share only part of it']},
    {id:'q4',prompt:'In your own words, explain why professional conduct matters in a staff role.',type:'text',required:true},
    {id:'q5',prompt:'You notice that a report contains conflicting statements. What should you do first?',type:'choice',required:true,options:['Record the inconsistency and seek clarification through the proper process','Immediately declare one person guilty','Ignore the report','Publish the report to ask the community']},
    {id:'q6',prompt:'How should you respond if a superior asks you to violate community policy?',type:'choice',required:true,options:['Respectfully raise the policy concern through an appropriate channel','Comply without question','Tell everyone publicly','Delete the policy']},
    {id:'q7',prompt:'Describe how you would remain impartial when reviewing a complaint involving a friend.',type:'text',required:true},
    {id:'q8',prompt:'What does accountability mean to you in a community staff position?',type:'text',required:true},
    {id:'q9',prompt:'A colleague makes an inappropriate comment during an official activity. What is a professional response?',type:'choice',required:true,options:['Address it appropriately and report through the established process if needed','Encourage the behavior','Retaliate against the colleague','Pretend policy does not apply']},
    {id:'q10',prompt:'Why is it important to distinguish verified facts from assumptions in a report?',type:'text',required:true},
    {id:'q11',prompt:'You realize you made an error in a submitted report. What should you do?',type:'choice',required:true,options:['Promptly correct it and disclose the correction according to procedure','Hide the error','Blame another member','Leave the incorrect report unchanged']},
    {id:'q12',prompt:'How would you handle a disagreement with another staff member while keeping the discussion professional?',type:'text',required:true},
    {id:'q13',prompt:'Which action best demonstrates respect for privacy?',type:'choice',required:true,options:['Accessing or sharing information only when authorized and necessary','Collecting extra personal details just in case','Sharing private records in casual chat','Keeping personal copies of every record']},
    {id:'q14',prompt:'What would you do if you were unsure how to handle an unfamiliar admission case?',type:'text',required:true},
    {id:'q15',prompt:'Explain what makes an admission decision fair, consistent, and defensible.',type:'text',required:true}
  ]
};

let db = null, currentUser = null, currentRole = null, activeConfig = structuredClone(defaultConfig), applications = [];

const $ = id => document.getElementById(id);
const isConfigured = () => !SUPABASE_URL.includes('PASTE_') && !SUPABASE_ANON_KEY.includes('PASTE_');
function escapeHtml(value='') { return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function showMessage(id,text,good=false){const el=$(id);if(el){el.textContent=text;el.style.color=good?'#83d6a4':'#d8bd7c';}}
function renderLines(target,lines){$(target).innerHTML='<ul>'+lines.map(line=>`<li>${escapeHtml(line)}</li>`).join('')+'</ul>';}
function renderConfig(){
  document.title=activeConfig.title;
  $('qualifications').innerHTML='<h3>Qualifications</h3>';
  renderLines('qualifications',activeConfig.qualifications);
  $('requirements').innerHTML='<h3>Requirements</h3>';
  renderLines('requirements',activeConfig.requirements);
  renderQuestions();
}
function renderQuestions(){
  $('questionArea').innerHTML=activeConfig.questions.map((q,i)=>{
    const required=q.required?' <span>*</span>':'';
    let control='';
    if(q.type==='choice'){
      control='<div class="options">'+(q.options||[]).map(opt=>`<label><input type="radio" name="${escapeHtml(q.id)}" value="${escapeHtml(opt)}" ${q.required?'required':''}><span>${escapeHtml(opt)}</span></label>`).join('')+'</div>';
    }else control=`<textarea name="${escapeHtml(q.id)}" rows="3" maxlength="2500" ${q.required?'required':''} placeholder="Write your answer here"></textarea>`;
    return `<div class="question"><p class="question-title"><span class="number">${String(i+1).padStart(2,'0')}</span>${escapeHtml(q.prompt)}${required}</p>${control}</div>`;
  }).join('');
  updateProgress();
}
function updateProgress(){
  const form=$('admissionForm');
  const fields=[...form.querySelectorAll('input:not([type=radio]):not([type=checkbox]),textarea,select')].filter(el=>el.required);
  const radioGroups=[...new Set([...form.querySelectorAll('input[type=radio][required]')].map(el=>el.name))];
  const completed=fields.filter(el=>el.value.trim()).length+radioGroups.filter(name=>form.querySelector(`input[name="${CSS.escape(name)}"]:checked`)).length;
  const total=fields.length+radioGroups.length;
  const percent=total?Math.round(completed/total*100):0;
  $('progressText').textContent=percent+'%';$('progressBar').style.width=percent+'%';
}
function setupSupabase(){
  if(!isConfigured()){showMessage('formMessage','Setup needed: add your Supabase project URL and anon key to app.js.');return;}
  db=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
  loadConfig();
  db.auth.onAuthStateChange((_event,session)=>{currentUser=session?.user||null;setTimeout(checkAccess,0);});
}
async function loadConfig(){
  if(!db)return;
  const {data,error}=await db.from('form_config').select('config').eq('id',1).maybeSingle();
  if(!error&&data?.config){activeConfig={...structuredClone(defaultConfig),...data.config};if(!Array.isArray(activeConfig.questions)||activeConfig.questions.length===0)activeConfig.questions=structuredClone(defaultConfig.questions);renderConfig();}
}
$('admissionForm').addEventListener('input',updateProgress);
$('admissionForm').addEventListener('change',updateProgress);
$('admissionForm').addEventListener('submit',async event=>{
  event.preventDefault();
  if(!db){showMessage('formMessage','The portal is not configured yet. Please contact the administrator.');return;}
  const form=event.currentTarget,button=$('submitButton');button.disabled=true;
  const answers={};
  activeConfig.questions.forEach(q=>{
    if(q.type==='choice')answers[q.id]=form.querySelector(`input[name="${CSS.escape(q.id)}"]:checked`)?.value||'';
    else answers[q.id]=form.elements[q.id]?.value?.trim()||'';
  });
  const payload={applicant_name:form.elements.applicantName.value.trim(),discord_id:form.elements.discord.value.trim(),age_confirmation:form.elements.ageConfirm.value,experience:form.elements.experience.value.trim(),answers,agreement: $('agreement').checked};
  const {error}=await db.from('applications').insert(payload);
  button.disabled=false;
  if(error){showMessage('formMessage','Submission failed. Please check the form or contact admission staff.');return;}
  form.reset();updateProgress();showMessage('formMessage','Application submitted successfully. Your response is pending staff review.',true);
});

$('adminOpen').addEventListener('click',()=>{if(!db){showMessage('formMessage','Admin sign-in is unavailable until Supabase is configured.');return;}$('signInDialog').showModal();});
$('signInForm').addEventListener('submit',async event=>{
  event.preventDefault();if(!db)return;
  const email=$('staffSignInEmail').value.trim().toLowerCase();
  const {error}=await db.auth.signInWithOtp({email,options:{emailRedirectTo:location.href}});
  showMessage('signInMessage',error?'Unable to send sign-in link. Verify that the email is authorized and configured.':'Sign-in link sent. Check your email inbox.',!error);
});
async function checkAccess(){
  if(!db||!currentUser){currentRole=null;$('adminPanel').classList.add('hidden');return;}
  const {data,error}=await db.from('staff_profiles').select('role').eq('user_id',currentUser.id).maybeSingle();
  if(error||!data){currentRole=null;$('adminPanel').classList.add('hidden');return;}
  currentRole=data.role;
  $('adminPanel').classList.remove('hidden');$('adminIdentity').textContent=`Signed in as ${currentUser.email} • Role: ${currentRole}`;
  $('adminOpen').classList.add('hidden');
  document.querySelectorAll('.owner-only').forEach(el=>el.classList.toggle('hidden',currentRole!=='owner'));
  fillEditor();await loadApplications();if(currentRole==='owner')await loadStaff();
}
$('signOut').addEventListener('click',async()=>{await db.auth.signOut();currentUser=null;currentRole=null;$('adminPanel').classList.add('hidden');$('adminOpen').classList.remove('hidden');});
document.querySelectorAll('.tab').forEach(tab=>tab.addEventListener('click',()=>{
  if(tab.dataset.tab==='staff'&&currentRole!=='owner')return;
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t===tab));
  ['editor','applications','staff'].forEach(name=>$(`${name}Tab`).classList.toggle('hidden',name!==tab.dataset.tab));
}));
function fillEditor(){
  $('editTitle').value=activeConfig.title;$('editDescription').value=activeConfig.description;
  $('editQualifications').value=activeConfig.qualifications.join('\n');$('editRequirements').value=activeConfig.requirements.join('\n');
  $('editQuestions').value=JSON.stringify(activeConfig.questions,null,2);
}
$('saveConfig').addEventListener('click',async()=>{
  if(!db||!['owner','editor'].includes(currentRole))return;
  let questions;try{questions=JSON.parse($('editQuestions').value);if(!Array.isArray(questions)||questions.some(q=>!q.id||!q.prompt||!['text','choice'].includes(q.type)))throw Error('invalid');}
  catch{showMessage('editorMessage','Questions JSON is invalid. Check IDs, prompts, and type values.');return;}
  const config={title:$('editTitle').value.trim()||defaultConfig.title,description:$('editDescription').value.trim(),qualifications:$('editQualifications').value.split('\n').map(s=>s.trim()).filter(Boolean),requirements:$('editRequirements').value.split('\n').map(s=>s.trim()).filter(Boolean),questions};
  const {error}=await db.from('form_config').upsert({id:1,config,updated_by:currentUser.id});
  if(error){showMessage('editorMessage','Save failed. Confirm editor permission.');return;}
  activeConfig=config;renderConfig();showMessage('editorMessage','Configuration saved.',true);
});
async function loadApplications(){
  const {data,error}=await db.from('applications').select('*').order('created_at',{ascending:false});
  if(error){$('applicationsList').textContent='Unable to load applications. Verify staff access policies.';return;}
  applications=data||[];
  $('applicationsList').innerHTML=applications.length?applications.map(app=>`<article class="application" data-id="${app.id}">
    <h4>${escapeHtml(app.applicant_name)}</h4><p class="muted">${escapeHtml(app.discord_id)} • ${new Date(app.created_at).toLocaleString()}</p>
    <p><b>Age requirement:</b> ${escapeHtml(app.age_confirmation)}<br><b>Experience:</b> ${escapeHtml(app.experience||'Not provided')}</p>
    <pre>${escapeHtml(JSON.stringify(app.answers,null,2))}</pre>
    <div class="field"><label>Status</label><select class="statusSelect"><option ${app.status==='Pending'?'selected':''}>Pending</option><option ${app.status==='Under Review'?'selected':''}>Under Review</option><option ${app.status==='Accepted'?'selected':''}>Accepted</option><option ${app.status==='Declined'?'selected':''}>Declined</option></select></div>
    <div class="field"><label>Internal staff notes</label><textarea class="notes" rows="2">${escapeHtml(app.staff_notes||'')}</textarea></div>
    <button class="button secondary saveReview">SAVE REVIEW</button><span class="message reviewMessage"></span>
  </article>`).join(''):'<p class="muted">No applications have been submitted yet.</p>';
  document.querySelectorAll('.saveReview').forEach(btn=>btn.addEventListener('click',async()=>{
    const card=btn.closest('.application'),id=card.dataset.id;
    const status=card.querySelector('.statusSelect').value,staff_notes=card.querySelector('.notes').value;
    const {error}=await db.from('applications').update({status,staff_notes,reviewed_by:currentUser.id}).eq('id',id);
    showMessageIn(card.querySelector('.reviewMessage'),error?'Could not save review.':'Review saved.',!error);
  }));
}
function showMessageIn(el,text,good){el.textContent=text;el.style.color=good?'#83d6a4':'#d8bd7c';}
$('exportCsv').addEventListener('click',()=>{
  const cols=['applicant_name','discord_id','age_confirmation','experience','answers','status','staff_notes','created_at'];
  const quote=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const csv=[cols.join(','),...applications.map(a=>cols.map(c=>quote(typeof a[c]==='object'?JSON.stringify(a[c]):a[c])).join(','))].join('\r\n');
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='dpoc-applications.csv';a.click();URL.revokeObjectURL(url);
});
async function loadStaff(){
  const {data,error}=await db.from('staff_profiles').select('user_id,email,role').order('email');
  if(error){$('staffList').textContent='Unable to load staff list.';return;}
  $('staffList').innerHTML=(data||[]).map(member=>`<div class="staff-row"><span>${escapeHtml(member.email)} <small>${escapeHtml(member.role)}</small></span>${member.role==='owner'?'':`<button class="button secondary removeStaff" data-email="${escapeHtml(member.email)}">REMOVE</button>`}</div>`).join('');
  document.querySelectorAll('.removeStaff').forEach(btn=>btn.addEventListener('click',async()=>{
    const {error}=await db.rpc('owner_remove_staff',{staff_email:btn.dataset.email});
    showMessage('staffMessage',error?'Could not remove staff.':'Staff access removed.',!error);if(!error)await loadStaff();
  }));
}
$('addStaff').addEventListener('click',async()=>{
  const email=$('staffEmail').value.trim().toLowerCase();if(!email)return;
  const {error}=await db.rpc('owner_add_staff',{staff_email:email});
  showMessage('staffMessage',error?'Could not add staff. Verify owner account and email.':'Staff email authorized. They can sign in after email verification.',!error);
  if(!error){$('staffEmail').value='';await loadStaff();}
});
renderConfig();
setupSupabase();