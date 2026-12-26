(()=>{
const faces = ['Off', 'Baseline', 'Casual', 'Professional', 'Leadership'];
const css = document.createElement('style');
css.textContent = faces.map((face, i) =>
  '@font-face {font-family:Meter' + face + ';src:url("/slop-sleuth/SlopSleuthWeighted.ttf");' +
  (i ? 'font-feature-settings:"ss0' + (i + 3) + '" 1;' : '') + '}'
).join('\n');
document.head.append(css);
const meter = document.createElement('canvas').getContext('2d');
if (meter) meter.textRendering = "optimizeLegibility";
const fontSpec = face => '62.5px Meter' + face;
const loaded = Promise.all(faces.map(face => document.fonts.load(fontSpec(face))))
  .then(matches => matches.every(list => list.length > 0), () => false);

let measuredProfile;
let measuredLines = new Map();
function fontPoints(text, profile) {
  function width(face, line) {
    meter.font = fontSpec(face);
    return meter.measureText(line).width;
  }
  // At 62.5 px per 1000 units, 64 font units equal four pixels.
  const points = line => (width(profile, line) - width('Off', line)) / 4;
  const probe = profile === 'Casual' ? 1 : 2;
  if (!meter || points('in order to') !== probe) return null;
  // Keep only the current draft's line measurements for the next edit.
  const next = new Map();
  let total = 0;
  for (const line of text.split('\n')) {
    const prior = profile === measuredProfile ? measuredLines.get(line) : undefined;
    const value = prior ?? next.get(line) ?? points(line);
    next.set(line, value);
    total += value;
  }
  measuredProfile = profile;
  measuredLines = next;
  return Number.isInteger(total) && total >= 0 ? total : null;
}
const el=id=>document.getElementById(id);
const ink=()=>getComputedStyle(document.documentElement).getPropertyValue("--ink").trim();
const draft=el('draftText'), profile=el('persona');
// Shape each complete line before wrapping so a break cannot change the score.
function draw(id,face,text){
 const out=el(id), width=Math.floor(out.clientWidth*62.5/22);
 if(width<40)return;
 const rows=[];
 for(const line of text.split('\n')){
   const src=document.createElement('canvas');
   meter.font=fontSpec(face);
   src.width=Math.ceil(meter.measureText(line).width)+20;
   src.height=104;
   const ctx=src.getContext('2d');
   ctx.font=fontSpec(face);
   ctx.textRendering='optimizeLegibility';
   ctx.fillStyle=ink();
   ctx.fillText(line,10,73);
   const pixels=ctx.getImageData(0,0,src.width,104).data;
   function blank(x){
     for(let i=x*4+3;i<pixels.length;i+=4*src.width)if(pixels[i])return false;
     return true;
   }
   for(let start=0;start<src.width;){
     let end=Math.min(start+width,src.width);
     if(end<src.width){
       // Prefer word spaces, falling back to the gap between letters.
       let best=0;
       for(let x=end-1,run=0;x>start+width*.65;x--){
         run=blank(x)?run+1:0;
         if(run>best){best=run;end=x+Math.floor(run/2)}
       }
     }
     rows.push([src,start,end-start]);
     start=end;
   }
 }
 out.width=width;
 out.height=104*rows.length;
 out.setAttribute('aria-label',text);
 const ctx=out.getContext('2d');
 rows.forEach(([src,x,w],i)=>ctx.drawImage(src,x,0,w,104,0,i*104,w,104));
}
// Shape the whole phrase so its contextual spacing rule fires, then crop to “in”.
function zoom(text,face,points){
 const phrase='in order to';
 el('zoom').hidden=!(points>0 && /\bin order to\b/.test(text));
 if(el('zoom').hidden)return;
 const extra=4*fontPoints(phrase,face);
 for(const [id,style] of [['offZoom','Off'],['onZoom',face]]){
   const canvas=el(id), ctx=canvas.getContext('2d');
   ctx.clearRect(0,0,280,218);
   ctx.textRendering='optimizeLegibility';
   ctx.font='200px MeterOff';
   const edge=12+ctx.measureText('i').width;
   const gap=style==='Off'?0:extra*200/62.5;
   ctx.save();
   ctx.beginPath();
   ctx.rect(0,0,20+ctx.measureText('in').width+gap,218);
   ctx.clip();
   ctx.fillStyle='#e58338a8';
   ctx.fillRect(edge,24,gap,164);
   ctx.font='200px Meter'+style;
   ctx.fillStyle=ink();
   ctx.fillText(phrase,12,180);
   ctx.restore();
 }
 el('zoomLabel').textContent=face+' · +'+extra+' px';
 el('zoomText').textContent='Orange shows the extra space after the “i” in one “in order to.” The widths below are for your full text.';
}
function render(){
 const text=draft.value;
 el('drawn').textContent=text;
 const width=face=>{
   meter.font=fontSpec(face);
   return text.split('\n').reduce((sum,line)=>sum+meter.measureText(line).width,0)
 };
 const points=fontPoints(text,profile.value);
 if(points===null){
   el('zoom').hidden=true;
   el('result').textContent='This browser could not measure the four-pixel calibration. Try Safari.';
   el('normal').textContent=el('weighted').textContent='';
   return
 }
 const a=width('Off'), b=width(profile.value);
 el('which').textContent=profile.value;
 draw('plain','Off',text);
 draw('adjusted',profile.value,text);
 zoom(text,profile.value,points);
 for(const [id,label,w] of [['normal','Off',a],['weighted',profile.value,b]]){
   const value=document.createElement('span');
   value.textContent=Number(w.toFixed(2))+' px';
   el(id).replaceChildren(label+' · ',value);
 }
 el('result').textContent=(b-a).toFixed(0)+' extra px ÷ 4 = '+points+' font point'+(points===1?'':'s');
}
loaded.then(ok=>{
 if(!ok){el('result').textContent='Font unavailable. Reload to try again.';return}
 let lastWidth;
 new ResizeObserver(([entry])=>{
   if(lastWidth!==entry.contentRect.width){lastWidth=entry.contentRect.width;render()}
 }).observe(el('plain').parentElement);
 new MutationObserver(render).observe(document.documentElement,{attributeFilter:['class']});
 draft.oninput=profile.onchange=render;
 el('restore').onclick=()=>{draft.value=draft.defaultValue;profile.selectedIndex=0;render()};
 render();
});
})();
