import {api} from './api.js'

let script
function loadGoogle(){
 if(window.google?.accounts?.id)return Promise.resolve()
 if(!script)script=new Promise((resolve,reject)=>{
  const element=document.createElement('script')
  element.src='https://accounts.google.com/gsi/client'
  element.async=true
  element.onload=resolve
  element.onerror=()=>{script=null;reject(new Error('Google sign-in unavailable'))}
  document.head.append(element)
 })
 return script
}

// The browser only delivers Google's ID token. The server validates it and
// creates an HttpOnly session before the portal can access any student data.
export async function mountGoogle(status,done){
 const slot=document.querySelector('#googleLogin')
 if(!slot)return
 status.textContent='Connecting to Google…'
 try{
  const [{clientId,nonce}]=await Promise.all([api('/auth/google'),loadGoogle()])
  if(!slot.isConnected)return
  window.google.accounts.id.initialize({
   client_id:clientId,nonce,auto_select:false,ux_mode:'popup',
   callback:async({credential})=>{
    if(!slot.isConnected)return
    status.textContent='Signing in…'
    try{
     await api('/auth/google',{credential})
     if(slot.isConnected)await done()
    }catch{
     if(slot.isConnected)done('Sign-in expired. Please try again.')
    }
   }
  })
  window.google.accounts.id.renderButton(slot,{theme:'outline',text:'continue_with',size:'large',
   width:Math.min(350,slot.clientWidth)})
  status.textContent=''
 }catch{
  status.textContent='Google sign-in is unavailable. Please refresh and try again.'
 }
}
