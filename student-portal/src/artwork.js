export function icon(i){
 const paths=[
 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 'M12 2a10 10 0 1 0 .01 0M16 8l-2 6-6 2 2-6z',
 'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2',
 'M9 4a4 4 0 1 0 .01 0M2 20v-2q0-4 7-4t7 4v2M16 4q7 4 0 8m2 3q4 1 4 5',
 'M5 3h14v18H5zM8 9l3 3 5-5M9 16h6',
 'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 15h2m4 0h2',
 'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0',
 'M12 2a7 7 0 1 0 .1 0M8 15l-1 7 5-3 5 3-1-7',
 'M12 3a4 4 0 1 0 .01 0M4 21q0-7 8-7t8 7z',
 'M11 3H4v18h7M9 12h13l-5-5m5 5-5 5']
 return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path pathLength="1" d="${paths[i]}"/></svg>`
}
export function artwork(tier,active,label=""){
 const first=[3,1,5][tier]
 return `<span class="admission tier${tier}">
 <svg class="trace" aria-hidden="true" viewBox="0 0 100 43.23" preserveAspectRatio="none"><path pathLength="100" d="M5 2.16H66V41.07H5Z M75.5 2.16H96.5V41.07H75.5Z"/></svg><span class="print"><span class="spider"><img alt="" src="/passes/image${first}.png"></span>
 <img class="lettering" src="/passes/image${first+1}.png" alt="Udhayam"></span>
 <span class="perforation"></span><span class="codeStub">${active?'<canvas aria-label="Pass QR code"></canvas>':label}</span></span>`
}
