export const directoryDefaults = Object.freeze({search:'',position:'',province:'',foot:'',age:'',club:'',availability:'',sort:'name'});
export function selectInvitations(items, {status='all', search='', sort='soon'}={}, now=Date.now()) {
  const term=search.trim().toLowerCase();
  return items.filter(i => (status==='all'||(status==='upcoming'?Date.parse(i.date)>now&&i.status!=='declined':status==='past'?Date.parse(i.date)<=now:i.status===status)) &&
    (!term||`${i.playerName} ${i.scoutName} ${i.venue}`.toLowerCase().includes(term)))
    .sort((a,b)=>sort==='recent'?Date.parse(b.createdAt)-Date.parse(a.createdAt):Date.parse(a.date)-Date.parse(b.date));
}
export function profileReadiness(p) {
  const fields=[['name','Your name'],['town','Your town'],['team','Your team'],['bio','About you'],['strengths','Your strengths']];
  const missing=fields.filter(([key])=>!String(p[key]??'').trim()).map(([,label])=>label);
  if(!Number.isInteger(Number(p.age))||Number(p.age)<18||Number(p.age)>65)missing.push('An age between 18 and 65');
  return {missing,total:6,complete:6-missing.length};
}
export function displayDate(value) {
  const date=new Date(value);
  return Number.isNaN(date.getTime())?'Date unavailable':new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(date);
}
