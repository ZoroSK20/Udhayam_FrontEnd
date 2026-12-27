import {writeFileSync} from 'node:fs'
let seed=89
const rand=()=> (seed=seed*16807%2147483647)/2147483647
function city(y,color){
 let s=''
 for(let x=-20;x<1680;){
 let w=24+rand()*90,h=y-rand()*125
 s+='<path fill="'+color+'" d="M'+x+' '+h+'h'+(w+1)+'V1000H'+x+'Z m12 1v-10h22v10"/>'
 if(rand()<.36)s+='<path stroke="'+color+'" stroke-width="3" d="M'+(x+14)+' '+h+'v-57m-9 12h18m-15 5h12"/>'
 if(rand()<.14)s+='<path fill="'+color+'" d="M'+(x+7)+' '+h+'v-44l16 -8 16 8v31H'+(x+7)+'Z"/>'
 for(let i=6;i<w-4;i+=10)for(let j=h+8;j<900;j+=16)if(rand()<.21)s+='<rect x="'+(x+i)+'" y="'+j+'" width="4" height="7" fill="#f73725" opacity=".48"/>'
 x+=w
 }
 return s
}
let web='',rays=''
for(let i=0;i<16;i++){
 let r=208+rand()*56
 web+='<g transform="rotate('+i*22.5+')"><path d="M0 0V-1500"/>'
 for(let j=0;j<9;j++,r*=1.27)web+='<path d="M0 -'+r+'q'+r*.17+' '+r*.14+' '+r*.38268+' '+r*.07612+'"/>'
 web+='</g>'
}
for(let i=0;i<160;i++)rays+='<path transform="rotate('+rand()*360+')" d="M0 -'+(160+rand()*340)+'L-4 -1300H'+rand()*65+'Z"/>'
writeFileSync('public/sky.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900">
<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#130006"/><stop offset=".48" stop-color="#910616"/><stop offset=".86" stop-color="#ff1a17"/></linearGradient>
<pattern id="dots" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(26)"><circle r="1.6" cx="3" cy="3"/></pattern>
<linearGradient id="sun" x2="0" y2="1"><stop stop-color="#fff7cd"/><stop offset="1" stop-color="#ff9a48"/></linearGradient>
<g id="web" fill="none" stroke="#ffc5ad" stroke-width="1.5">${web}</g>
</defs>
<path fill="url(#sky)" d="M0 0H1600V900H0Z"/>
<g transform="translate(800 445)" opacity=".12">${rays}</g>
<path fill="url(#dots)" opacity=".32" d="M0 0H1600V900H0Z"/>
<use href="#web" transform="translate(-15 -20) scale(.47)" opacity=".45"/>
<use href="#web" transform="translate(1615 -20) scale(-.47 .47)" opacity=".45"/>
${city(799,'#830614')}${city(866,'#39040c')}${city(906,'#060305')}
</svg>`)
import {readFileSync} from 'node:fs'
writeFileSync('public/banner.svg',readFileSync('public/sky.svg','utf8').replace('<svg ','<svg preserveAspectRatio="none" '))
