let sequence=0;
export function renderKit(player,club){
 const id='kit-'+(++sequence),base=club.base,accent=club.accent;
 const stripes=Array.from({length:9},(_,i)=>`<path d="M${25+i*18} 0V220" stroke="${accent}" stroke-width="${club.pattern==='vertical'?10:2}"/>`).join('');
 const motifs={
 sash:`<path d="M155 0 15 210" stroke="${accent}" stroke-width="35"/><path d="M173 0 33 210" stroke="#fff" stroke-opacity=".6" stroke-width="3"/>`,
 checks:`<pattern id="${id}check" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M0 0H16V16H0ZM16 16H32V32H16Z" fill="${accent}" opacity=".8"/></pattern><rect width="200" height="220" fill="url(#${id}check)"/>`,
 waves:Array.from({length:9},(_,i)=>`<path d="M0 ${i*25} Q50 ${i*25-30} 100 ${i*25} T200 ${i*25}" fill="none" stroke="${accent}" stroke-width="7" opacity="${.3+i*.07}"/>`).join(''),
 chevron:`<path d="M20 40 100 99 180 40M20 60 100 119 180 60" fill="none" stroke="${accent}" stroke-width="13"/>`,
 pinstripe:stripes,
 diagonal:Array.from({length:8},(_,i)=>`<path d="M${i*35-100} 0l150 220" stroke="${accent}" stroke-width="9" opacity=".7"/>`).join(''),
 hoops:Array.from({length:6},(_,i)=>`<path d="M0 ${36+i*31}H200" stroke="${accent}" stroke-width="15"/>`).join(''),
 split:`<path d="M100 0H200V220H100Z" fill="${accent}"/><path d="M98 0v220" stroke="#e3b347" stroke-width="4"/>`,
 bolts:`<path d="m44 0 44 71-29-5 44 92-7-57 28 7L95 0ZM126 9l30 58-20-5 34 84-5-54 23 4-30-87Z" fill="${accent}"/>`,
 diamond:`<pattern id="${id}diam" width="40" height="48" patternUnits="userSpaceOnUse"><path d="m20 0 20 24-20 24L0 24Z" fill="none" stroke="${accent}" stroke-width="3"/></pattern><rect width="200" height="220" fill="url(#${id}diam)"/>`,
 vertical:stripes,
 blocks:`<path d="M0 70H200V98H0ZM45 98H100V185H45ZM100 20H155V70H100Z" fill="${accent}"/><path d="M0 105H200" stroke="#f4f0db" stroke-width="3"/>`
 };
 return `<svg viewBox="0 0 200 220" role="img" aria-label="${club.name} ${club.pattern} football shirt"><defs><clipPath id="${id}"><path d="M65 20 34 30 8 75 41 94 52 71 48 211Q100 220 152 211L148 71 159 94 192 75 166 30 135 20Q100 44 65 20Z"/></clipPath><linearGradient id="${id}shade"><stop stop-color="#000" stop-opacity=".3"/><stop offset=".3" stop-color="#fff" stop-opacity=".14"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient><pattern id="${id}mesh" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".55" fill="#fff" opacity=".17"/></pattern></defs><g clip-path="url(#${id})"><rect width="200" height="220" fill="${base}"/>${motifs[club.pattern]}<rect width="200" height="220" fill="url(#${id}mesh)"/><rect width="200" height="220" fill="url(#${id}shade)"/><path d="M5 76 42 95M159 95l37-22" stroke="${accent}" stroke-width="12"/><path d="M52 68 48 210M148 68l4 142" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="2"/><path d="M52 205Q100 214 148 205" fill="none" stroke="#fff" stroke-opacity=".35"/></g><path d="M65 20 77 16Q100 34 123 16L135 20Q100 54 65 20Z" fill="${accent}"/><path d="M77 17Q100 34 123 17" fill="none" stroke="${base}" stroke-width="4"/><path d="M121 58h18v20l-9 7-9-7Z" fill="${accent}" stroke="#fff" stroke-width="1"/><text x="130" y="72" text-anchor="middle" font-size="7" font-weight="bold" fill="${base}" font-family="Arial">${club.code}</text><path d="m62 65 9-5 9 5-9 5Z" fill="${accent}"/><rect x="69" y="103" width="62" height="58" rx="7" fill="${base}" opacity=".84"/><text x="100" y="148" text-anchor="middle" fill="#fff" font-size="45" font-family="Arial" font-weight="bold">${String(player.number).replace(/[^0-9]/g,'')}</text><text x="100" y="183" text-anchor="middle" fill="#fff" stroke="${base}" stroke-width="2" paint-order="stroke" font-size="10" font-family="Arial" font-weight="bold" letter-spacing="2">${club.code} FOOTBALL</text></svg>`;
}
