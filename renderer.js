// Adapted from the user supplied 数学交互背景.html; geometry and interaction retained.
window.mountMathSpace = function mountMathSpace(scene,interactionTarget=scene,options={}){
const transparent=options.transparent===true;
const formulasOnly=options.formulasOnly===true;
// Older exported configs used enhancedEdges; enhancement now applies only to formulas.
const enhanced=options.enhancedFormulas===true||options.enhancedEdges===true;
scene.dataset.renderer="math-tunnel";
scene.dataset.formulaClarity=enhanced?"enhanced":"original";
scene.dataset.perspective=formulasOnly?"formulas-only":"source-subtle";
scene.dataset.formulaSizeLimit="24-desktop/18-mobile";

const canvas=scene.querySelector('[data-math-field]');
const ctx=canvas.getContext('2d',{alpha:transparent});
const formulaCanvas=scene.querySelector('[data-math-formulas]')||canvas;
const sharedCanvas=formulaCanvas===canvas;
const formulaCtx=sharedCanvas?ctx:formulaCanvas.getContext('2d',{alpha:true});
scene.dataset.canvasLayers=sharedCanvas?'1':'2';
if(!ctx||!formulaCtx)return ()=>{};
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
let inView=false,disposed=false;
const TAU=Math.PI*2,FAR=4400,NEAR=75,RANGE=FAR-NEAR,SPEED=100;
const formulas=['∫','∑','π','∞','∂','λ','Δ','θ','∇','φ','√','∀','∈','α','β','ℝ','∫ f(x) dx','eⁱπ + 1 = 0','∇²φ = 0','f(x) = sin x','Ax = b','lim n → ∞','∑ aₙ','∂f / ∂x','x² + y²','P(A | B)','λv = Av','ℒ(θ)','∫₀¹ x² dx','min f(x)','dS / dt','σ²','sin²θ + cos²θ = 1','∮ F · dr','det(A − λI) = 0','∇ · E = ρ/ε₀'];
const configs=[{glyphs:90,stars:130,rings:18,sides:40,rails:12,steps:24,pixels:1400000,dpr:1.15},{glyphs:70,stars:100,rings:15,sides:32,rails:10,steps:20,pixels:1000000,dpr:1},{glyphs:50,stars:70,rings:12,sides:24,rails:8,steps:16,pixels:700000,dpr:1}];
let w=0,h=0,dpr=1,formulaDpr=1,time=0,last=0,visible=true,raf=0,travel=0,quality=0,config=configs[0],glyphs=[],stars=[];
let sampleStart=0,sampleCount=0,cpuSum=0,gapSum=0,slowWindows=0,resizeRaf=0,cpuSamples=[],gapSamples=[],visibleEdges=[0,0,0,0];
const pointer={x:0,y:0,tx:0,ty:0,active:false},camera={x:0,y:0,f:1};
const rand=(a,b)=>a+Math.random()*(b-a),mod=(v,n)=>(v%n+n)%n;
// Cache matching texture sizes once; avoid shrinking oversized textures every frame.
const tileSizes=[96];
const tiles=formulas.map(formula=>tileSizes.map(size=>{
 const image=document.createElement('canvas');
 const ink=image.getContext('2d');
 const font=`${formula.length<4?'italic ':''}${size}px Georgia,"Times New Roman",serif`;
 ink.font=font;
 image.width=Math.ceil(ink.measureText(formula).width+size*.5);
 image.height=Math.ceil(size*248/128);
 ink.font=font;
 ink.fillStyle=enhanced?'#99b3c7':'#dcecf7';
 ink.fillText(formula,size*24/128,size*172/128);
 return image;
}));

let meshInk=null,starInk=null;
const light=document.createElement('canvas');light.width=light.height=64;const lc=light.getContext('2d'),lg=lc.createRadialGradient(32,32,0,32,32,32);lg.addColorStop(0,'rgba(239,249,255,1)');lg.addColorStop(.12,'rgba(223,242,252,.5)');lg.addColorStop(1,'rgba(200,225,240,0)');lc.fillStyle=lg;lc.fillRect(0,0,64,64);
let ringTable=[],railTable=[],zTable=[];
function geometry(){ringTable=Array.from({length:config.sides+1},(_,j)=>{const a=j/config.sides*TAU;return{c:Math.cos(a),s:Math.sin(a),s3:Math.sin(a*3),c3:Math.cos(a*3)};});railTable=Array.from({length:config.rails},(_,j)=>{const a=j/config.rails*TAU;return{a,s3:Math.sin(a*3),c3:Math.cos(a*3)};});zTable=Array.from({length:config.steps+1},(_,i)=>NEAR+Math.pow(i/config.steps,1.3)*RANGE);}
function particle(i,star){return{a:rand(0,TAU),r:star?rand(100,1700):rand(340,1400),z:rand(NEAR,FAR),s:rand(17,25),alpha:rand(.6,.9),tile:i%formulas.length,ox:0,oy:0,vx:0,vy:0,x:0,y:0,k:1,fade:0};}
function peripheralCount(){return enhanced ? (w>0&&w<640 ? 8 : [24,20,12][quality]) : 0;}
function allocate(){const base=configs[quality];const edgeCount=peripheralCount();
const baseGlyphs=formulasOnly?Math.round(base.glyphs*.65):base.glyphs;
config={...base,baseGlyphs,glyphs:baseGlyphs+edgeCount,edgeCount,stars:formulasOnly?0:base.stars};
if(!formulasOnly)geometry();
while(glyphs.length<config.glyphs)glyphs.push(particle(glyphs.length,false));
while(stars.length<config.stars)stars.push(particle(stars.length,true));
}
// Seed additional formulas into four peripheral bands, then use the ORIGINAL projection,
// forward speed and pointer physics. They do not replace the original depth particles.
function seedPeripheral(p,index,instant=false){
 const edge=index%4,slot=Math.floor(index/4),slots=Math.ceil(config.edgeCount/4);
 const t=(slot+rand(.15,.85))/slots;
 const lane=slot%2,column=Math.floor(slot/2),columns=Math.ceil(slots/2);
 let x,y;
 if(edge===0){x=w*rand(.025,.15);y=h*(.10+t*.80);}
 if(edge===1){x=w*rand(.85,.975);y=h*(.10+t*.80);}
 if(edge===2){x=w*(.12+(column+rand(.3,.7))/columns*.76);y=h*(.035+lane*.075+rand(0,.012));}
 if(edge===3){x=w*(.10+(column+rand(.3,.7))/columns*.80);y=h*(.87+lane*.075+rand(0,.012));}
 p.z=camera.f*p.s/rand(w<640?10:13,w<640?15:19);
 const k=camera.f/p.z,dx=(x-camera.x)/k,dy=(y-camera.y)/(.76*k);
 p.a=Math.atan2(dy,dx)-time*.025-p.z*.00013;p.r=Math.hypot(dx,dy);
 p.ox=p.oy=p.vx=p.vy=0;p.edge=edge;p.bornAt=instant?time-.8:time;
 // Prefer complete expressions for the foreground, rather than single symbols alone.
 p.tile=16+(index*7+Math.floor(index/4)*3)%(formulas.length-16);
}
function resize(force=false){
const width=scene.clientWidth,height=scene.clientHeight;
if(!width||!height)return;
if(!force&&width===w&&height===h)return;
w=width;h=height;
if(config.edgeCount!==peripheralCount())allocate();
// Keep the source field budget: sharper formulas must not enlarge the mesh canvas.
const sharedBudgets=formulasOnly?[550000,400000,280000]:[640000,435000,300000];
const pixelBudget=sharedCanvas?sharedBudgets[quality]:config.pixels;
dpr=Math.min(devicePixelRatio||1,2);
canvas.width=Math.max(1,Math.floor(w*dpr));canvas.height=Math.max(1,Math.floor(h*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);
formulaDpr=dpr;
if(!sharedCanvas){
 formulaDpr=Math.min(devicePixelRatio||1,2,Math.sqrt([5000000,3500000,2400000][quality]/(w*h)));
 formulaCanvas.width=Math.max(1,Math.floor(w*formulaDpr));
 formulaCanvas.height=Math.max(1,Math.floor(h*formulaDpr));
 formulaCtx.setTransform(formulaDpr,0,0,formulaDpr,0,0);
}
scene.dataset.rasterPixels=String(canvas.width*canvas.height+(sharedCanvas?0:formulaCanvas.width*formulaCanvas.height));
if(transparent&&!formulasOnly){const ink=(top,bottom)=>{const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,top);g.addColorStop(.58,top);g.addColorStop(1,bottom);return g;};meshInk=ink('#beddED','#8ba9c1');starInk=ink('rgba(190,212,225,.26)','rgba(170,200,225,.22)');}
setCamera();for(let i=config.baseGlyphs;i<config.glyphs;i++)seedPeripheral(glyphs[i],i-config.baseGlyphs,true);
updateProjection();draw();
scene.dataset.glyphCount=String(config.glyphs);scene.dataset.peripheralGlyphs=String(config.edgeCount);scene.dataset.geometrySamples=String(formulasOnly?0:config.sides);
}
function setCamera(){camera.x=w*.64;camera.y=h*.46;camera.f=Math.max(w*.67,h*.85);}
function fade(z){return Math.min(1,(FAR-z)/650)*Math.min(1,(z-NEAR)/180);}
function projectParticle(p){const a=p.a+time*.025+p.z*.00013;p.k=camera.f/p.z;p.x=camera.x+Math.cos(a)*p.r*p.k;p.y=camera.y+Math.sin(a)*p.r*.76*p.k;p.fade=fade(p.z);}
function updateProjection(){setCamera();for(let i=0;i<config.glyphs;i++)projectParticle(glyphs[i]);for(let i=0;i<config.stars;i++)projectParticle(stars[i]);}
function glow(x,y,r,a){if(a<=.01)return;ctx.globalAlpha=a;ctx.drawImage(light,x-r,y-r,r*2,r*2);ctx.globalAlpha=1;}
function symbol(tile,x,y,size,alpha){if(alpha<.015||size<7.5)return;const sizeFade=Math.min(1,(size-7.5)/5);const a=alpha*sizeFade;if(a<.015)return;const t=tiles[tile][0],base=tileSizes[0],k=size/base;formulaCtx.imageSmoothingEnabled=true;formulaCtx.imageSmoothingQuality='high';formulaCtx.globalAlpha=a;formulaCtx.drawImage(t,x-12*(size/64),y-86*(size/64),t.width*k,t.height*k);formulaCtx.globalAlpha=1;}
function tunnel(){const c=camera,rotation=time*.025,warp=time*.055;
const farthest=Math.hypot(Math.max(c.x,w-c.x),Math.max(c.y,h-c.y)/.76);
// Geometry and depth calculations below are from the supplied HTML. Keep its fine,
// faint contours; formula enhancement never changes their shape, width or opacity.
for(let i=0;i<config.rings;i++){const z=NEAR+mod(i*RANGE/config.rings-travel,RANGE),k=c.f/z,f=fade(z);if(555*k>farthest+2||f<=0)continue;const a=rotation+z*.00013,ca=Math.cos(a),sa=Math.sin(a),rphase=warp+z*.0004,rs=Math.sin(rphase),rc=Math.cos(rphase);ctx.beginPath();for(let j=0;j<ringTable.length;j++){const b=ringTable[j],r=610+55*(b.s3*rc+b.c3*rs),x=c.x+(b.c*ca-b.s*sa)*r*k,y=c.y+(b.s*ca+b.c*sa)*r*.76*k;j?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.strokeStyle=meshInk||`rgba(190,212,225,${f*(.055+Math.min(k,2)*.08)})`;ctx.globalAlpha=transparent?f*(.055+Math.min(k,2)*.08)*.5:1;ctx.lineWidth=.8;ctx.stroke();ctx.globalAlpha=1;
if(i%2===0&&f>.06)for(let n=0;n<2;n++){const angle=n*Math.PI+a+Math.PI*.13,x=c.x+Math.cos(angle)*610*k,y=c.y+Math.sin(angle)*610*.76*k;if(x>0&&x<w&&y>0&&y<h)glow(x,y,Math.min(14,3+k*4),f*.48);}}
ctx.beginPath();for(const b of railTable){for(let i=0;i<zTable.length;i++){const z=zTable[i],a=b.a+rotation+z*.00013,r=610+55*Math.sin(b.a*3+warp+z*.0004),k=c.f/z,x=c.x+Math.cos(a)*r*k,y=c.y+Math.sin(a)*r*.76*k;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}}ctx.strokeStyle=meshInk||'rgba(192,215,232,.14)';ctx.globalAlpha=transparent?.14*.4:1;ctx.lineWidth=.75;ctx.stroke();ctx.globalAlpha=1;
ctx.beginPath();for(let i=0;i<18;i++){const z=NEAR+mod(i*RANGE/18-travel,RANGE),k=c.f/z;for(let sign=-1;sign<=1;sign+=2){const y=c.y+sign*610*k;if(y<0||y>h)continue;ctx.moveTo(c.x-1600*k,y);ctx.lineTo(c.x+1600*k,y);}}ctx.strokeStyle=meshInk||'rgba(200,218,229,.085)';ctx.globalAlpha=transparent?.085*.35:1;ctx.stroke();ctx.globalAlpha=1;}

function draw(){if(!sharedCanvas)formulaCtx.clearRect(0,0,w,h);ctx.globalAlpha=1;if(transparent)ctx.clearRect(0,0,w,h);else{ctx.fillStyle='#020305';ctx.fillRect(0,0,w,h);}const c=camera;
if(!formulasOnly){
tunnel();
// Batch star streaks instead of stroking each star separately.
ctx.beginPath();for(let i=0;i<config.stars;i++){const p=stars[i];if(p.x<0||p.x>w||p.y<0||p.y>h||p.fade<.05)continue;const ratio=p.z/(p.z+12);ctx.moveTo(c.x+(p.x-c.x)*ratio,c.y+(p.y-c.y)*ratio);ctx.lineTo(p.x,p.y);}ctx.strokeStyle=starInk||'rgba(222,240,252,.43)';ctx.lineWidth=.8;ctx.stroke();
for(let i=0;i<config.stars;i+=9){const p=stars[i];if(p.x<0||p.x>w||p.y<0||p.y>h)continue;glow(p.x,p.y,Math.min(14,2+p.k*3),p.fade*p.alpha*.55);}
}
visibleEdges.fill(0);
for(let i=0;i<config.glyphs;i++){const g=glyphs[i],x=g.x+g.ox,y=g.y+g.oy;if(x<-260||x>w+200||y<-100||y>h+100)continue;const dx=x-pointer.x,dy=y-pointer.y,near=pointer.active?Math.max(0,1-(dx*dx+dy*dy)/36100):0;const alpha=Math.min(1,g.fade*Math.min(.96,.32+g.k*.44)*g.alpha+near*.25);const edge=Math.min(1,Math.hypot((x-w*.5)/(w*.5),(y-h*.45)/(h*.6)));const clarity=enhanced?1.15+edge*.6:1;
const central=Math.abs((x-w*.5)/(w*.5))<.43&&y>h*.17&&y<h*.84;
let focus=enhanced&&central?.24:1;
if(sharedCanvas&&w<640){
 const radius=Math.hypot((x/w-.5)/.5,(y/h-.45)/.45);
 focus*=Math.min(1,Math.max(.08,(radius-.42)/.58));
}
// Keep the light end of the reference gradient clear of decorative glyphs.
if(formulasOnly)focus*=Math.max(0,Math.min(1,(.96-y/h)/.22));
if(i>=config.baseGlyphs&&x>0&&x<w&&y>0&&y<h)visibleEdges[g.edge]++;
symbol(g.tile,x,y,Math.min(enhanced?(w<640?18:24):68,Math.max(enhanced?9:10,g.s*g.k)),Math.min(enhanced?.52:1,alpha*clarity*focus)*(i>=config.baseGlyphs?Math.min(1,Math.max(0,(time-g.bornAt)/.8)):1));}
if(!formulasOnly){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(-.4+time*.03);ctx.scale(1,.38);ctx.beginPath();for(let i=0;i<5;i++){const q=mod(time*.05+i/5,1),r=18+q*q*112;ctx.moveTo(r,0);ctx.arc(0,0,r,0,TAU);}ctx.strokeStyle='rgba(205,228,245,.085)';ctx.lineWidth=.7;ctx.stroke();ctx.restore();}
}
function advance(p,dt){p.z-=dt*SPEED;if(p.z<NEAR){p.z=NEAR+mod(p.z-NEAR,RANGE);p.ox=p.oy=p.vx=p.vy=0;}}
function update(dt){time+=dt;travel=mod(travel+dt*SPEED,RANGE);if(pointer.active){const smooth=1-Math.exp(-dt*9);pointer.x+=(pointer.tx-pointer.x)*smooth;pointer.y+=(pointer.ty-pointer.y)*smooth;}setCamera();for(let i=0;i<config.stars;i++){advance(stars[i],dt);projectParticle(stars[i]);}
for(let i=0;i<config.glyphs;i++){const g=glyphs[i];advance(g,dt);projectParticle(g);
if(i>=config.baseGlyphs&&(g.x<-50||g.x>w+50||g.y<-40||g.y>h+40||g.z>FAR-100)){seedPeripheral(g,i-config.baseGlyphs);projectParticle(g);}if(!pointer.active&&Math.abs(g.ox)+Math.abs(g.oy)+Math.abs(g.vx)+Math.abs(g.vy)<.05){g.ox=g.oy=g.vx=g.vy=0;continue;}const dx=g.x+g.ox-pointer.x,dy=g.y+g.oy-pointer.y,d2=dx*dx+dy*dy;let fx=0,fy=0;if(pointer.active&&d2<36100){const d=Math.sqrt(d2)||1,force=(1-d/190)*100;fx=(dx-dy*.5)/d*force;fy=(dy+dx*.5)/d*force;}g.vx+=(fx-g.ox*5-g.vx*5)*dt;g.vy+=(fy-g.oy*5-g.vy*5)*dt;g.ox+=g.vx*dt;g.oy+=g.vy*dt;}
}
function frame(now){
 raf=0;
 if(!visible||disposed)return;
 if(reducedMotion.matches){scene.dataset.motion='reduced';return;}
 raf=requestAnimationFrame(frame);
 // One draw per browser refresh. A second timing gate can skip otherwise usable frames.
 const start=performance.now();
 const gap=last?now-last:1000/60;
 last=now;
 update(Math.min(gap/1000,.04));
 draw();
// Back off after sustained slow frames, never from a single transient stall.
if(!sampleStart)sampleStart=now;
const cpu=performance.now()-start;sampleCount++;cpuSum+=cpu;gapSum+=gap;cpuSamples.push(cpu);gapSamples.push(gap);
if(now-sampleStart>=1000){
 const percentile=(values,p)=>values.sort((a,b)=>a-b)[Math.min(values.length-1,Math.floor(values.length*p))]||0;
 scene.dataset.frameCpuMs=(cpuSum/sampleCount).toFixed(2);scene.dataset.frameCpuP95Ms=percentile(cpuSamples,.95).toFixed(2);
 scene.dataset.frameGapP95Ms=percentile(gapSamples,.95).toFixed(2);scene.dataset.fps=(1000*sampleCount/gapSum).toFixed(1);
 scene.dataset.visiblePeripheral=visibleEdges.join('+');scene.dataset.quality=String(quality);
 if(cpuSum/sampleCount>8||gapSum/sampleCount>21)slowWindows++;else slowWindows=0;
 if(slowWindows>=2&&quality<2){quality++;allocate();resize(true);slowWindows=0;}
 sampleStart=now;sampleCount=0;cpuSum=gapSum=0;cpuSamples=[];gapSamples=[];
}}

function resumeLoop(){if(!raf&&visible&&!reducedMotion.matches&&!disposed){last=sampleStart=0;sampleCount=0;cpuSum=gapSum=0;cpuSamples=[];gapSamples=[];slowWindows=0;raf=requestAnimationFrame(frame);}}
const move=e=>{const r=scene.getBoundingClientRect();pointer.tx=e.clientX-r.left;pointer.ty=e.clientY-r.top;if(!pointer.active){pointer.x=pointer.tx;pointer.y=pointer.ty;}pointer.active=true;};
const leave=()=>{pointer.active=false;};
const syncVisibility=()=>{visible=!document.hidden&&inView;if(!visible||reducedMotion.matches){cancelAnimationFrame(raf);raf=0;last=0;}else resumeLoop();scene.dataset.motion=reducedMotion.matches?'reduced':visible?'running':'paused';};
const onMotionChange=()=>{syncVisibility();draw();};
const onResize=()=>{if(resizeRaf)cancelAnimationFrame(resizeRaf);resizeRaf=requestAnimationFrame(()=>{resizeRaf=0;if(!disposed)resize();});};
interactionTarget.addEventListener('pointermove',move,{passive:true});
interactionTarget.addEventListener('pointerleave',leave);
document.addEventListener('visibilitychange',syncVisibility);
reducedMotion.addEventListener('change',onMotionChange);
const resizeObserver=new ResizeObserver(onResize);resizeObserver.observe(scene);
const intersectionObserver=new IntersectionObserver(entries=>{inView=entries[0]?.isIntersecting!==false;syncVisibility();},{rootMargin:'80px'});intersectionObserver.observe(scene);
if(matchMedia('(pointer:coarse)').matches)quality=1;
allocate();resize();syncVisibility();
return ()=>{disposed=true;cancelAnimationFrame(raf);cancelAnimationFrame(resizeRaf);resizeObserver.disconnect();intersectionObserver.disconnect();interactionTarget.removeEventListener('pointermove',move);interactionTarget.removeEventListener('pointerleave',leave);document.removeEventListener('visibilitychange',syncVisibility);reducedMotion.removeEventListener('change',onMotionChange);};
};
