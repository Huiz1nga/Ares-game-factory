// 所有插画均由本地几何图形绘制。色板继承自挂载容器。
const marks={
  wind:'<path d="M3 8h10a3 3 0 1 0-3-3M2 12h17a2 2 0 1 0-2-2M4 16h10a3 3 0 1 1-3 3"/>',
  coin:'<circle cx="12" cy="12" r="9"/><path d="M12 7l3 5-3 5-3-5z"/>',
  fuel:'<path d="M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0q0-4-7-13ZM9 15q0 3 3 3"/>',
  stack:'<rect x="8" y="5" width="12" height="16" rx="2"/><path d="M5 17 3 4q0-1 2-1l9-1"/>',
  letter:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="m3 7 9 7 9-7"/>',
  reset:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
  near:'<path d="M2 10q2 2 5 0t5 0 5 0 5 0M2 15q2 2 5 0t5 0 5 0 5 0"/>',
  far:'<path d="m2 19 8-15 4 8 3-4 5 11Zm5-9 3 2 3-2"/>',
  next:'<path d="M3 12h17m-7-7 7 7-7 7"/>'
}
export const icon=name=>'<svg class="zd-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+marks[name]+'</svg>'
const pieces={
  sail:`<path fill="#f78350" d="m52 8 21 5-21 6z"/><path d="M51 6v57"/>
    <path fill="#ffecc0" d="M47 16Q37 33 17 49l30-2z"/><path fill="#ff9960" d="M56 20q21 9 26 26l-26 1z"/>
    <path fill="#e26a41" d="M14 53q36 5 74-2L74 65H32z"/><path d="M24 55l10 6h34" stroke="#ffd99a"/>
    <path d="M8 63q10-4 21 4t22 0q10-6 21 0t20-4" stroke="#86eadf"/>`,
  fuel:`<path fill="#d5793e" d="M42 6h16v12H42z"/><path fill="#94e1d8" d="M38 15h24v6h-3v8a22 22 0 1 1-18 0v-8h-3z"/>
    <path fill="#157581" d="M31 45q7-7 19-3 12 4 19-1a20 20 0 1 1-38 4z"/>
    <path d="M39 36Q29 45 37 55M44 19h11" stroke="#ffefc0" stroke-width="4"/>
    <path fill="#ffbd61" d="m51 36-9 15h7l-2 9 11-15h-8z" stroke-width="1.4"/>`,
  mail:`<path fill="#ffb353" d="m9 21 35 7v24q-20-1-24-11h9Q16 37 15 32l9 1Q12 30 9 21Zm82 0-35 7v24q20-1 24-11h-9q13-4 14-9l-9 1q12-3 15-12Z"/>
    <g transform="rotate(-10 50 43)"><rect x="25" y="23" width="51" height="37" rx="4" fill="#fff0d2"/>
    <path fill="#ffda99" d="m26 57 24-18 25 18M26 25l24 20 25-20"/>
    <circle fill="#f46a4e" cx="50" cy="44" r="7"/><path d="m48 42 4 3-3 1" stroke="#ffda99"/></g>`
}
export const art=kind=>`<svg class="zd-art" viewBox="0 0 100 76" aria-hidden="true">
  <circle cx="50" cy="39" r="33" fill="currentColor" opacity=".17"/>
  <circle cx="50" cy="39" r="36" fill="none" stroke="currentColor" opacity=".45" stroke-dasharray="1 5"/>
  <path fill="currentColor" d="M17 7l2 5 5 2-5 1-2 6-1-6-5-1 5-2zM85 48l2 5 5 1-5 2-2 6-2-6-5-2 5-1zM73 5l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>
  <g stroke="#202d36" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5">${pieces[kind]}</g></svg>`

const balloon=`<svg class="zd-balloon" viewBox="0 0 98 108" aria-hidden="true">
  <g stroke="#233840" stroke-linejoin="round" stroke-width="2">
  <path d="M31 62l10 30h16l9-30" fill="none"/>
  <path d="M49 4C3 4 6 50 32 73l34 0C91 50 95 4 49 4" fill="#ee6145"/>
  <path d="M49 4C24 4 20 39 39 73H59C78 39 74 4 49 4Z" fill="#ffdf9a"/>
  <path d="M49 4Q38 25 46 73h6Q60 25 49 4Z" fill="#f58354" stroke="none"/>
  <path d="M17 42Q48 52 81 42L78 52Q49 63 20 52Z" fill="#fff6cf"/>
  <path d="M31 70h36l-4 7H35Z" fill="#f59d4c"/>
  <path d="M34 85h30l-3 16H37Z" fill="#ffeac5"/><path d="m35 86 14 10 14-10" fill="none"/>
  </g><path d="M25 28q1-7 9-11" fill="none" stroke="#fff" opacity=".7" stroke-width="4" stroke-linecap="round"/></svg>`
function tower(x,y,k) {
  return `<g transform="translate(${x} ${y}) scale(${k})" stroke="var(--ridge)" stroke-linejoin="round" stroke-width="2">
    <path fill="var(--land)" d="m-35 0 16-6 28 1 25 8-16 6L4 25-2 14-15 18-26 5z"/>
    <path fill="#ffe7aa" d="m-10-5 4-33H5l4 34z"/><path fill="#ea7655" d="m-8-22 14-5v9l-15 5Z"/>
    <path fill="#ffb648" d="M-8-38v-12H8v12z"/><path fill="#df533f" d="M-12-50 0-61l12 11Z"/>
    <path stroke="var(--sun)" stroke-width="4" d="M-3-45H2"/></g>`
}
export function landscape(n) {
  const line=i=>8+83*i/n
  const dots=Array.from({length:n+1},(_,i)=>`<i style="left:${line(i)}%"></i>`).join('')
  const stars=Array.from({length:80},(_,i)=>`<circle cx="${(i*199)%800}" cy="${(i*i*29+8)%118}" r="${i%6===0?1.4:.7}"/>`).join('')
  return `<svg width="100%" height="100%" viewBox="0 0 800 170" preserveAspectRatio="none" aria-hidden="true">
    <g fill="#fffcce" opacity=".7">${stars}</g>
    <path fill="var(--sun)" d="M0 57q44 4 73-9c39-19 83 8 123 2L0 70ZM409 66q46-9 62-17t56-2l44 6-117 11zm200-34 191-19v15z" opacity=".3"/>
    <path fill="var(--ridge)" opacity=".42" d="m0 61 88 44 67-24 34 9 116-58 59 39 24-12 70 40 154-43 54 39 98-54 36 21v108H0Z"/>
    <path fill="var(--sun)" opacity=".36" d="m226 72 79-40-28 32-9-4-20 14 3-8zm70-16 9-24 30 20-18-5 4 9-13-6z"/>
    <path fill="var(--ridge)" opacity=".75" d="M0 96L57 61 192 119 291 94 435 125 520 80 650 124 743 88 800 94V170H0Z"/>
    <path fill="var(--skyline)" d="M0 125Q120 106 248 129T500 120T800 119V170H0Z"/>
    ${tower(157,97,.64)}${tower(465,83,.48)}${tower(730,101,1.13)}
    <g fill="var(--sun)" opacity=".52"><path d="m50 108 116-8-81 13zm189 16 318-14-135 15zM626 97l87-3-43 7z"/></g>
    <path fill="var(--ridge)" d="m0 82 45 37 47 4 65 26 190-4 79 15 136-23 42 4 80-20 34 5 82-30v74H0Z"/>
    <path fill="var(--land)" d="M0 120Q18 99 49 123Q99 119 136 151L280 163 414 157 535 164Q611 141 669 145Q685 122 737 130Q777 110 800 121V170H0Z"/>
    <path d="m359 39q6-4 11 0 2-6 9-8m12-9q6-3 10 1 3-6 8-7M386 45q6-3 9 1 4-6 9-6" fill="none" stroke="var(--land)" stroke-width="2"/>
    </svg><div class="zd-line">${dots}${balloon}</div>`
}
