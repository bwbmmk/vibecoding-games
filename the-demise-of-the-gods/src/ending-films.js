import { FINAL_ENDINGS } from './story-finale.js';

export const ENDING_FILMS = Object.fromEntries([
  ['throne','余晖王座'],['night','无神长夜'],['embers','万家微火'],
].map(([id,title])=>[id,{id,title,video:`film-${id}`,poster:`poster-${id}`,seconds:24,pages:FINAL_ENDINGS[id].length,transcript:FINAL_ENDINGS[id].map(page=>`${page.title}\n${page.body}\n${page.quote}`).join('\n\n')}]));

export function endingFilmForPage({creator=false,levelId,phase,choice,index,panel,nextPanel}={}){
  if(creator)return null;
  const theater=phase==='theater',id=theater?panel?.picture?.phase:choice;
  const film=ENDING_FILMS[id];if(!film)return null;
  if(theater){
    const followedBySameEnding=nextPanel?.picture?.level==='finale'&&nextPanel.picture.phase===id;
    return panel?.picture?.level==='finale'&&panel.picture.index===film.pages-1&&!followedBySameEnding?film:null;
  }
  return levelId==='finale'&&phase==='ending'&&index===film.pages-1?film:null;
}

// UI-only playback. This object never receives Runner, narrative or storage.
export class EndingFilmSession {
  constructor({video,audio,getPreferences=()=>({}),onState=()=>{}}){this.video=video;this.audio=audio;this.getPreferences=getPreferences;this.onState=onState;this.active=false;this.isolated=false;this.generation=0;this.state='closed';}
  notify(state){this.state=state;this.onState(state,this.film);}
  isolate(){
    if(this.isolated)return;this.isolated=true;
    this.saved={paused:this.audio.paused,allowTail:this.audio.allowTail,journalOpen:this.audio.journalOpen};
    if(this.audio.journalOpen)this.audio.setJournal(false);
    this.audio.pause(true);this.duck();
  }
  duck(){
    const ctx=this.audio.ctx;if(!ctx||!this.isolated)return;
    // Suppress any fading event tails at the master as well. Video uses its own
    // media audio path, so its independently controlled volume stays unaffected.
    for(const bus of [this.audio.music,this.audio.effects,this.audio.master]){bus?.gain.cancelScheduledValues(ctx.currentTime);bus?.gain.setTargetAtTime(0,ctx.currentTime,.025);}
  }
  restore(){
    if(!this.isolated)return;this.isolated=false;
    this.audio.setJournal(this.saved.journalOpen);this.audio.pause(this.saved.paused,this.saved.allowTail);
    if(this.audio.ctx&&this.audio.master)this.audio.master.gain.setTargetAtTime(this.audio.enabled?.65:0,this.audio.ctx.currentTime,.06);
    this.saved=null;
  }
  syncPreferences(){const prefs=this.getPreferences();this.video.muted=!!prefs.muted;this.video.volume=Math.max(0,Math.min(1,Number(prefs.musicVolume) || 0));this.duck();}
  open(film,{defer=false}={}){
    if(this.active)this.close();this.film=film;this.active=true;this.generation++;this.video.defaultPlaybackRate=1;this.video.playbackRate=1;this.video.poster=film.posterSrc;this.syncPreferences();
    if(defer){this.notify('poster');return Promise.resolve();}
    return this.play();
  }
  async play(){
    if(!this.active)return;const generation=++this.generation;this.isolate();this.syncPreferences();this.notify('loading');
    if(this.video.getAttribute('src')!==this.film.src)this.video.src=this.film.src;
    else if(this.video.ended)this.video.currentTime=0;
    try{await this.video.play();if(this.active&&generation===this.generation)this.notify('playing');}
    catch{if(this.active&&generation===this.generation)this.fail();}
  }
  nativePlay(){
    // Native controls can replay an ended video or seek back and resume without
    // using our replay button. Re-isolate sound without recursively calling play.
    if(!this.active||this.video.paused)return;
    this.isolate();this.syncPreferences();this.notify('playing');
  }
  finish(){if(!this.active)return;this.generation++;this.video.pause();this.restore();this.notify('ended');}
  fail(){if(!this.active)return;this.generation++;this.video.pause();this.video.removeAttribute('src');this.video.load();this.restore();this.notify('error');}
  close(){this.generation++;this.active=false;this.video.pause();this.video.removeAttribute('src');this.video.load();this.restore();this.notify('closed');}
}
