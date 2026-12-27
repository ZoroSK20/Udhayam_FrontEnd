import './explore.css'

const drawings=[
 `<rect x="24" y="31" width="112" height="79" rx="7" fill="#b51e24"/><path fill="#17151d" d="M32 40h96v61H32z"/><path fill="white" d="M24 108h112l14 14v6H10v-6z"/><path d="M12 122h136M68 115h24"/><path stroke="#fff6dd" stroke-width="6" d="M60 56L44 70l16 13m40-27 16 14-16 13"/><path fill="#ffde34" d="M83 45L65 73h13l-6 23 23-32H82l11-19z"/>`,
 `<path fill="#fa5533" d="M23 36h36a16 16 0 1 1 26 0h30v28a16 16 0 1 1 0 24v35H85a16 16 0 1 0-26 0H23V91a16 16 0 1 0 0-28z"/><path fill="#fff6df" d="M61 62q0-21 20-21 20 0 20 17c0 17-15 14-15 25H72c0-17 14-16 14-24 0-7-11-7-11 3z"/><circle cx="79" cy="95" r="7" fill="white"/>`,
 `<path d="M40 125C67 165 138 92 122 136" fill="none"/><path fill="#212032" d="M72 60L26 120l15 13 66-47z"/><circle cx="101" cy="54" r="36" fill="#fff8df"/><path d="M72 34l49 48M78 28l49 48M89 21l45 44M68 46l39 41M83 78l40-48M77 67l35-42M98 83l31-39" stroke-width="2"/><path fill="#ec2839" d="M68 30l58 55 6-7-58-55z"/><path stroke="white" d="M64 91L44 115"/><path d="M20 46V20l26-5v22" fill="none"/><ellipse cx="14" cy="46" rx="7" ry="5"/><ellipse cx="40" cy="37" rx="7" ry="5"/>`,
 `<circle cx="80" cy="77" r="57" fill="#ff7528"/><path d="M24 77h112M80 20v114M39 39q49 38 0 76M121 39q-49 38 0 76" fill="none"/><path d="M31 66q4-21 25-31" stroke="white" fill="none" stroke-width="6"/>`
]
function art(i){
 return `<svg class="art" aria-hidden="true" viewBox="0 0 160 150" stroke="#131015" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
 <path stroke-width="2" fill="${['#ffd636','#ffcb64','#ffd636','#ffce63'][i]}" d="M5 77l24-10L6 26l45 16L47 7l24 23L96 2l4 34 48-21-23 43 32-1-23 25 22 30-40-4 5 34-36-21-27 24-7-28-45 12 20-36z"/>
 <g transform="rotate(${[-9,12,-7,23][i]} 80 75)">${drawings[i]}</g></svg>`
}
const categories=['Technical','Non-Technical','Culturals','Sports']
const descriptions=[
 'Solve three programming challenges in 60 minutes. Work independently in C++, Java or Python. Lab computers are provided.',
 'Build and debug a working circuit with your teammates in 90 minutes. Components and tools are provided.',
 'Follow clues across campus in a 45-minute treasure hunt. Bring one charged phone per team.',
 'Capture campus life in one original photograph. Shoot on a phone or camera and submit the unedited frame within 45 minutes.',
 'Perform a solo vocal or instrumental piece of up to four minutes. Bring your own instrument or backing track.',
 'Perform a three to five minute group routine. Submit your backing track at the stage desk before check-in.',
 'Play half-court basketball in teams of three. Games end at 21 points or after ten minutes. Wear court shoes.',
 'Play singles in a best-of-three match. Each game goes to 11 points. Bring your own paddle.'
]
const capacities=[60,20,30,40,24,18,16,32]
const taken=[42,14,23,28,18,12,15,20]
export const slots=i=>Math.max(0,capacities[i]-taken[i]-Number(JSON.parse(sessionStorage.getItem('udy-current-demo')||'null')?.registered.includes(i)??false))
const letters=t=>[...t].map((l,j)=>`<span style="--j:${j}">${l}</span>`).join('')
const heading=t=>`<h2 aria-label="${t}">${t.split(' ').map(w=>`<b aria-hidden="true">${letters(w)}</b>`).join(' ')}</h2>`
export function explore(index,events,student){
 if(index===null)return `<div class="festival">${heading('Explore Events')}<div class="posters">${categories.map((name,i)=>`
 <button class="poster" style="--i:${i}" data-action="category${i}" aria-label="Explore ${name}">
 <small>VOL. 0${i+1}</small>${art(i)}<strong>${letters(name)}</strong>
 <em>02 EVENTS</em><div>Explore <span>→</span></div></button>`).join('')}</div></div>`
 return `<div class="festival listing"><button class="back" data-action="p1">← All categories</button>
 ${heading(categories[index])}<div class="posters">${events.map(([name,cat,time,place,team],i)=>cat!==categories[index]?'':`
 <button class="poster" style="--i:${i%2}" data-action="event${i}">
 <small>${team?'Team':'Individual'} · ${student.registered.includes(i)?'Registered ✓':slots(i)+' spots left'}</small>
 ${art(index)}<strong>${name}</strong><em>${events[i][5]} Feb · ${time} · ${place}</em><div>View details <span>→</span></div></button>`).join('')}</div></div>`
}
export function info(i,events){
 const [,cat,time,place,team]=events[i]
 return `<small>${cat} · ${team?'Team':'Individual'}</small><p>${descriptions[i]}</p>
 <div class="facts">${events[i][5]} Feb 2027 · ${time} · ${place}<br>${i<4?'Red or White pass':'White pass'} · ${slots(i)} ${team?'team spots':'spots'} left</div>`
}
