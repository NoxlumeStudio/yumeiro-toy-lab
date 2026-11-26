let audio, loop, nextBeat=0;
export const defaults={music:24,sfx:55,reduce:false,mute:false};
const melodies={
 title:[72,76,79,81,79,76,74,71,72,76,79,84,83,79,76,74],
 lab:[67,72,76,79,76,72,69,74,71,74,77,81,77,74,72,67],
 map:[69,72,76,79,76,74,72,69,67,71,74,77,74,72,71,67]
};
function note(midi,time,duration,volume){
 const tone=audio.createOscillator(), overtone=audio.createOscillator(), bell=audio.createGain(), upper=audio.createGain();
 tone.type='sine';overtone.type='sine';
 tone.frequency.value=440*2**((midi-69)/12);
 overtone.frequency.value=tone.frequency.value*3;
 upper.gain.value=.13;
 tone.connect(bell);overtone.connect(upper);upper.connect(bell);bell.connect(audio.destination);
 bell.gain.setValueAtTime(.0001,time);
 bell.gain.exponentialRampToValueAtTime(Math.max(.001,volume),time+.024);
 bell.gain.exponentialRampToValueAtTime(.0001,time+duration);
 for(const oscillator of [tone,overtone]){oscillator.start(time);oscillator.stop(time+duration+.03);}
}
export function wake(){
 try {audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended') audio.resume().catch(()=>{});}
 catch{audio=undefined;}
}
export function music(screen,settings){
 clearInterval(loop);
 if(!audio||settings.mute||!settings.music)return;
 const tune=melodies[screen]??melodies.lab;
 loop=setInterval(()=>{
  if(document.hidden||audio.state!=='running')return;
  const beat=nextBeat++;
  note(tune[beat%tune.length],audio.currentTime,.82,settings.music/1600);
  if(beat%4===0)note(tune[beat%tune.length]-12,audio.currentTime,.98,settings.music/2500);
 },470);
}
export function sound(type,settings){
 if(!audio||settings.mute||!settings.sfx||audio.state!=='running')return;
 const tune=({tap:[75],gather:[74,81],magic:[72,76,79,84],rare:[67,74,79,83,91],goal:[72,76,81,84,88],toy:[74,80,86]})[type]??[75];
 tune.forEach((midi,i)=>note(midi,audio.currentTime+i*.09,.38,settings.sfx/(tune.length===1?560:750)));
}
