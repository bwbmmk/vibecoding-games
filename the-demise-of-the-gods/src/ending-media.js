// Packed builds embed assets; development reads the exact same project files.
export const ENDING_MEDIA = null;
export function endingAsset(id){
  if(id==='epilogue')id='film-embers';
  if(ENDING_MEDIA?.[id])return ENDING_MEDIA[id];
  if(id.startsWith('film-'))return `assets/ending/${id.slice(5)}-v2.webm`;
  if(id.startsWith('poster-'))return `assets/ending/${id.slice(7)}-v2.jpg`;
  return `assets/ending/${id}.jpg`;
}
export function endingIllustration(kind){
  const id=kind==='final-transfer'?'transfer':kind==='final-embers'?'embers':null;
  return id?`<div class="ending-shot"><img src="${endingAsset(id)}" alt="${id==='transfer'?'执炬王亲手交出掌中之火':'烬散为余火，照亮万家'}"><div class="ending-grain"></div></div>`:null;
}
