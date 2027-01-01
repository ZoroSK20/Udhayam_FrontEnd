import './registration.css'
export const googleIcon='<svg width="21" height="21" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6c-.3 1.4-1 2.5-2.2 3.3v3h3.6c2.1-2 3.2-4.8 3.2-8.4"/><path fill="#34A853" d="M12 23q4.5 0 7.4-2.4l-3.6-3Q14.4 19 12 19c-3.1 0-5.7-2.1-6.6-5H2v3A11 11 0 0 0 12 23"/><path fill="#FBBC05" d="M5.5 14.2a7 7 0 0 1 0-4.4V7H2a11 11 0 0 0 0 10z"/><path fill="#EA4335" d="M12 5q2.7 0 4.6 1.8l3.2-3.1A11 11 0 0 0 2 7l3.5 2.8A7 7 0 0 1 12 5"/></svg>'
const steps=['Register','Complete profile','Dashboard']
const shapes=[
 'M17 5a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 22v-2a9 7 0 0 1 18 0v2',
 'M2 4h20v16H2zM15 10h4m-4 4h4M5 16q3-5 6 0M10 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'
]
function rail(step){
 return `<aside aria-label="Registration progress"><ol>${steps.map((label,i)=>{
 const current=step===i,done=i<step
 const action=(step===1&&i===0)?'back':null
 const content=`<span class="stepIcon"><svg viewBox="-2 -2 28 28" aria-hidden="true"><path pathLength="1" d="${done?'M4 12l5 5L20 6':shapes[i]}"/></svg></span>
 <span><small>Step 0${i+1}</small>${label}</span>`
 return `<li class="${done?'finished':current?'present':'waiting'}" ${current?'aria-current="step"':''}>${action?`<button data-action="${action}">${content}</button>`:`<div>${content}</div>`}</li>`
 }).join('')}</ol></aside>`
}
export function stage(main,step,html,editing=false){
 document.body.className='entry onboarding'
 document.title=(editing?'Edit profile':steps[step])+' | Udhayam ’27'
 main.innerHTML=`<div class="journey ${step===1?'wide':''} ${editing?'editing':''}">${editing?'':rail(step)}${html}</div>`
 window.scrollTo(0,0)
 const title=main.querySelector('h1')
 title.tabIndex=-1
 title.focus({preventScroll:true})
}
export function profileForm(main,student,onSave,editing){
 const freePreview=import.meta.env.PUBLIC_FREE_PREVIEW==='true'
 const field=(name,label,placeholder,opts='',wide=false)=>`<label class="${wide?'full':''}">${label}<input name="${name}" required placeholder="${placeholder}" ${opts}></label>`
 stage(main,1,`<section class="profilePanel">
 <h1>${editing?'Edit your profile':'Complete your profile'}</h1>
 <div class="identity">${googleIcon}<div><strong>Google account</strong>
 <span>${freePreview?'Use fictional details only. This profile is for the preview.':'Enter your details to complete your student profile.'}</span></div></div>
 <p class="hint">All fields are required.</p>
 <form class="studentFields">
 ${field('name','Full name','Enter your name','autocomplete="name" maxlength="80"')}
 ${freePreview?'':field('mobile','Mobile number','Enter 10 digits','type="tel" inputmode="tel" autocomplete="tel-national" maxlength="10" minlength="10" pattern="[0-9]{10}" title="Enter exactly 10 digits"')}
 ${field('college','College name','Enter your college name','autocomplete="organization" maxlength="120"',true)}
 ${field('department','Department','Enter your department','maxlength="90"')}
 <label>Year of study<select name="year" required><option value="">Select your year of study</option>${['First year','Second year','Third year','Fourth year','Fifth year','Sixth year'].map(y=>`<option>${y}</option>`).join('')}</select></label>
 ${field('registerNumber','Register number','Enter your register number','maxlength="40" autocapitalize="characters"',true)}
 ${editing?'':`<div class="consent full"><label><input type="checkbox" name="terms" required>I agree to the</label> <button type="button" data-action="terms">terms and conditions</button></div>`}
 <button class="btn red full submitProfile">${editing?'Save changes':'Complete registration'} <span aria-hidden="true">→</span></button>
 <button type="button" class="goBack full" data-action="${editing?'p8':'back'}">${editing?'Cancel':'← Back to register'}</button>
 </form></section>`,editing)
 const form=main.querySelector('form')
 const values=student
 for(const input of form.elements){
  if(input.name&&input.type!=='checkbox')input.value=values[input.name]||''
 }
 function data(){
  const fields=Object.fromEntries(new FormData(form))
  delete fields.terms
  for(const key in fields)fields[key]=fields[key].trim()
  return fields
 }
 const mobile=form.elements.namedItem('mobile')
 mobile?.addEventListener('paste',event=>{
  if(!event.clipboardData)return
  event.preventDefault()
  const digits=event.clipboardData.getData('text').replace(/[^0-9]/g,'')
  mobile.setRangeText(digits,mobile.selectionStart,mobile.selectionEnd,'end')
  mobile.dispatchEvent(new Event('input',{bubbles:true}))
 })
 function validate(input){
  if(input.type==='checkbox')return
  const value=input.value.trim()
  let error=input.value&&!value?'Please enter a value.':''
  if(input===mobile&&value&&value.length!==10)error='Enter exactly 10 digits.'
  input.setCustomValidity(error)
 }
 form.oninput=event=>{
  const input=event.target
  if(input===mobile)mobile.value=mobile.value.replace(/[^0-9]/g,'').slice(0,10)
  validate(input)
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  for(const input of form.elements)if(input.name)validate(input)
  if(!form.reportValidity())return
  const submit=form.querySelector('.submitProfile')
  if(submit.disabled)return
  submit.disabled=true
  try{await onSave(data())}finally{submit.disabled=false}
 }
}
