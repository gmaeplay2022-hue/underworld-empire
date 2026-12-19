let ctx:AudioContext|null=null,timer:any=null,step=0;
const notes=[392,440,523,587,659,587,523,440,392,330,392,440,523,659,784,659];
export function toggleMusic(on:boolean){
 if(!on){if(timer)clearInterval(timer);timer=null;return}
 if(!ctx)ctx=new AudioContext();
 if(timer)return;
 const play=()=>{if(!ctx)return;const t=ctx.currentTime;
  const o=ctx.createOscillator(),g=ctx.createGain();o.type="triangle";o.frequency.value=notes[step%notes.length];
  g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.45);
  o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.5);
  if(step%4===0){const d=ctx.createOscillator(),dg=ctx.createGain();d.type="sine";d.frequency.setValueAtTime(90,t);d.frequency.exponentialRampToValueAtTime(45,t+.25);
   dg.gain.setValueAtTime(.25,t);dg.gain.exponentialRampToValueAtTime(.001,t+.3);d.connect(dg).connect(ctx.destination);d.start(t);d.stop(t+.3)}
  step++};
 play();timer=setInterval(play,460)}
