// 首页卡片与详情页共用科学图景，坐标单位为 320 × 210 的局部视口。所有运动共用卡片传入的场景时间。
(() => {
  'use strict';
  const { sin, cos, PI, exp, pow, sqrt, max, min } = Math;
  const tau = 2 * PI;
  // 固定采样序列，缩放或重新进入页面时不改变形态。
  function sampler(seed) {
    return () => {
      seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function glow(c, x, y, w, h, color, strength) {
    c.save();
    c.translate(x,y);
    c.scale(w,h);
    c.globalAlpha = strength;
    const g = c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);
    g.addColorStop(1,'transparent');
    c.fillStyle = g;
    c.fillRect(-1,-1,2,2);
    c.restore();
  }

  function stroke(c, color, weight, opacity) {
    c.strokeStyle = color;
    c.lineWidth = weight;
    c.globalAlpha = opacity;
    c.stroke();
  }

  function point(c,x,y,r,alpha=1) {
    c.fillStyle='#c4d9ff';
    c.globalAlpha=alpha;
    c.beginPath();
    c.arc(x,y,r,0,tau);
    c.fill();
  }

  // 01 立方体与动平面 x + y + z = d。由三位二进制数编码八个顶点。
  const cube = Array.from({length:8}, (_,i)=>[1,2,4].map(bit=>i & bit ? 1 : -1));
  const cubeEdges = [];
  cube.forEach((_,i)=>{
    for (const bit of [1,2,4]) if (!(i & bit)) cubeEdges.push([i,i | bit]);
  });
  function cubeSection(c,t,m,scale) {
    // 小图限制最细笔画的屏幕宽度，避免缩放后切面消失。
    const pen=max(1,.62/scale);
    const yaw=.66+.13*sin(.52*t)+.12*m.x;
    const pitch=.4+.045*cos(.6*t)-.085*m.y;
    const d=1.65*sin(1.22*t-.35);
    const halfEdge=55;
    const project=(x,y,z)=>({
      x:halfEdge*(x*cos(yaw)-z*sin(yaw)),
      y:halfEdge*((x*sin(yaw)+z*cos(yaw))*sin(pitch)-y*cos(pitch))
    });
    const corners=cube.map(([x,y,z])=>({...project(x,y,z),distance:x+y+z-d}));
    const section=[];
    // 视点始终在正八分体，只有从远角 0 出发的三条棱需要虚线。
    for (const [i,j] of cubeEdges) {
      const a=corners[i], b=corners[j];
      if (a.distance>0 || b.distance<=0) continue;
      const u=-a.distance/(b.distance-a.distance);
      section.push({x:a.x+(b.x-a.x)*u, y:a.y+(b.y-a.y)*u});
    }
    const cx=section.reduce((sum,p)=>sum+p.x,0)/section.length;
    const cy=section.reduce((sum,p)=>sum+p.y,0)/section.length;
    section.sort((a,b)=>Math.atan2(a.y-cy,a.x-cx)-Math.atan2(b.y-cy,b.x-cx));
    function polygon(points,fill) {
      c.beginPath();
      for(const p of points) c.lineTo(p.x,p.y);
      c.closePath();
      c.globalAlpha=1;
      c.fillStyle=fill;
      c.fill();
    }
    function edges(rear) {
      c.setLineDash(rear ? [4,5] : []);
      c.beginPath();
      for(const [i,j] of cubeEdges) {
        if((i===0)!==rear) continue;
        c.moveTo(corners[i].x,corners[i].y);
        c.lineTo(corners[j].x,corners[j].y);
      }
      stroke(c,'#b1ceff',(rear ? .58 : .76)*pen,rear ? .38 : .74);
      c.setLineDash([]);
    }
    c.lineJoin='round';
    edges(true);
    polygon([2,3,7,6].map(i=>corners[i]),'#93b8ff11');
    polygon([1,3,7,5].map(i=>corners[i]),'#4e79d708');
    polygon([4,5,7,6].map(i=>corners[i]),'#7da8ff0b');
    const ink=c.createLinearGradient(-40,-62,46,58);
    ink.addColorStop(0,'#82b7ff32');
    ink.addColorStop(1,'#285dff16');
    polygon(section,ink);
    stroke(c,m.ink,.9*pen,.94);
    // 等高截线满足 x + z = d - y，两端都落在立方体表面。
    c.beginPath();
    const slices=scale<.62 ? 24 : 34;
    for(let i=1;i<slices;i++){
      const y=2*i/slices-1, sum=d-y;
      if(Math.abs(sum)>=2) continue;
      const lo=max(-1,sum-1), hi=min(1,sum+1);
      const a=project(lo,y,hi), b=project(hi,y,lo);
      c.moveTo(a.x,a.y);
      c.lineTo(b.x,b.y);
    }
    stroke(c,m.ink,.62*pen,.62);
    edges(false);
    for(const p of section) point(c,p.x,p.y,1.32,.9);
  }

  // 02 三组连续流线向风眼卷入。用径向渐变淡出远端，避免短粒子叠加闪烁。
  function wind(c,t,m) {
    c.save();
    c.rotate(-.26+.065*m.x);
    c.scale(1,.56+.045*m.y);
    const ink=c.createRadialGradient(0,0,12,0,0,149);
    ink.addColorStop(0,'#59a7e200');
    ink.addColorStop(.13,'#6cc4f8');
    ink.addColorStop(.38,'#c3ecff');
    ink.addColorStop(.67,m.ink);
    ink.addColorStop(1,'#408ace00');
    const phase=-.29*t;
    for(let arm=0;arm<3;arm++) {
      const origin=arm*tau/3+phase;
      for(let row=0;row<10;row++) {
        const layer=row/9;
        const offset=layer-.5;
        c.beginPath();
        for(let step=0;step<=100;step++) {
          const u=step/100;
          const radius=16+134*u**1.45+offset*(9+24*u);
          const angle=origin+4.25*Math.log(1+2.3*u)-offset*(.16+.33*u);
          const lift=(1-u)*(13+5*sin(t*.56+arm)) - 6;
          c.lineTo(radius*cos(angle),radius*sin(angle)+lift);
        }
        const weight=sin(PI*layer);
        const drift=.5+.5*cos(5*layer+arm*2-.94*t);
        stroke(c,ink,.92+.52*weight,(.22+.39*weight+.19*drift)*(.35+.65*m.enter));
      }
    }
    c.restore();
  }

  // 03 分层矩阵计算。三个平面共用同一投影，沿行列移动的高光在计算单元相交。
  const gridSize=14;
  const matrixSample=sampler(5913);
  const values=Array.from({length:3},()=>Array.from({length:gridSize**2},matrixSample));
  function matrix(c,t,m) {
    const angle=PI/4+.105*sin(.35*t-.5)+.12*m.x;
    const dx=104*cos(angle), dy=46*sin(angle);
    const bx=-104*sin(angle), by=46*cos(angle);
    const gap=15+20*m.enter+3*sin(t*.72)+3*m.y;
    const sweep=gridSize*(.5+.46*sin(.91*t));
    const column=gridSize*(.5+.46*cos(.74*t));
    c.lineJoin='round';
    for(let k=0;k<3;k++) {
      const y=(1-k)*gap;
      if(k>0) {
        // 上下层之间的投影连线，沿着矩阵前侧边缘传递高光。
        c.save();
        for(let i=0;i<gridSize;i++) {
          const f=(i+.5)/gridSize-.5;
          const x=dx*f+bx*.5, z=y+dy*f+by*.5;
          const weight=exp(-((i+.5-column)**2)*.52);
          c.beginPath();
          c.moveTo(x,z);
          c.lineTo(x,z+gap);
          stroke(c,m.ink,.78,.08+.38*weight);
          if(weight>.1)point(c,x,z+gap*(1-(t*.54+k*.38)%1),1,weight*.86);
        }
        c.restore();
      }
      const left=[(bx-dx)/2,y+(by-dy)/2];
      const front=[(dx+bx)/2,y+(dy+by)/2];
      const right=[(dx-bx)/2,y+(dy-by)/2];
      c.save();
      c.translate(0,y);
      c.transform(dx,dy,bx,by,0,0);
      c.fillStyle='#101e31';
      c.globalAlpha=.96;
      c.fillRect(-.5,-.5,1,1);
      c.restore();
      c.save();
      c.translate(0,y);
      c.transform(dx/gridSize,dy/gridSize,bx/gridSize,by/gridSize,0,0);
      c.translate(-gridSize/2,-gridSize/2);
      for(let row=0;row<gridSize;row++) for(let col=0;col<gridSize;col++) {
        const v=values[k][row*gridSize+col];
        const dr=row+.5-sweep, dc=col+.5-column;
        const rowLight=exp(-dr*dr*.73), colLight=exp(-dc*dc*.73);
        const pulse=k===0?rowLight:k===1?colLight:.42*(rowLight+colLight)+rowLight*colLight;
        c.fillStyle='#80a9d7';
        c.globalAlpha=.035+v**4*.28;
        c.fillRect(col+.06,row+.06,.88,.88);
        c.fillStyle='#d4e7ff';
        c.globalAlpha=min(.88,.025+pulse*(.34+v*.48));
        c.fillRect(col+.15,row+.15,.7,.7);
      }
      c.restore();
      c.beginPath();
      c.moveTo(...left);
      c.lineTo(-front[0],2*y-front[1]);
      c.lineTo(...right);
      c.lineTo(...front);
      c.closePath();
      stroke(c,m.ink,.75,.86);
      if(k===2) {
        const x=dx*(column/gridSize-.5)+bx*(sweep/gridSize-.5);
        const z=dy*(column/gridSize-.5)+by*(sweep/gridSize-.5)+y;
        point(c,x,z,1.4);
      }
      // 两侧逐层延伸的信号通道。
      for(const side of [-1,1]) {
        c.save();
        c.scale(side,1);
        const anchor=side===1?right:left;
        c.translate(Math.abs(anchor[0]),anchor[1]);
        for(let i=-3;i<=3;i++) {
          const offset=i*3.6, bend=k===1?0:(1-k)*10;
          const start=19+Math.abs(i)*3;
          const length=(68-Math.abs(i)*4)*(.72+.28*m.enter);
          const light=c.createLinearGradient(0,0,length,0);
          light.addColorStop(0,'#8ab8ed');
          light.addColorStop(1,'#5488c200');
          c.beginPath();
          c.moveTo(-Math.abs(offset)*1.9,offset);
          c.lineTo(start,offset);
          c.lineTo(start+12,offset+bend);
          c.lineTo(length,offset+bend);
          stroke(c,light,.69,.52);
          if((i+k)%3===0) {
            const u=(t*.37+side*.1+i*.347+k*.21+3)%1;
            const x=length*(side===1?u:1-u);
            const y=offset+bend*min(1,max(0,(x-start)/12));
            point(c,x,y,1.15,.86*sin(PI*u));
          }
        }
        c.restore();
      }
    }
  }

  // 04 倾斜吸积盘与透镜弧。远侧盘面沿黑洞上缘弯曲，下缘保留暗弱的次级像。
  function diskPoint(r,a) {
    const x=r*cos(a), y=sin(a);
    if(y>=0)return [x,r*.164*y];
    const width=47+(r-47)*.26;
    const bend=sqrt(max(0,1-x*x/(width*width)));
    const deflection=(.18*r+42)*bend;
    return [x,-Math.hypot(.164*r*y,deflection)];
  }
  function diskArc(c,r,a,span,n) {
    c.beginPath();
    for(let j=0;j<=n;j++) {
      const [x,y]=diskPoint(r,a+span*j/n);
      c.lineTo(x,y);
    }
  }
  function makeDisk(ink) {
    const cv=document.createElement('canvas');
    cv.width=1080;
    cv.height=720;
    const c=cv.getContext('2d');
    c.scale(3,3);
    c.translate(180,120);
    c.fillStyle='#06090f';
    c.beginPath();
    c.arc(0,0,46,0,tau);
    c.fill();
    const light=c.createLinearGradient(-158,0,158,0);
    for(const [x,color] of [[0,'#7967ee00'],[.2,'#8b84fa'],[.35,'#dedfff'],[.55,ink],[.8,'#8077f0'],[1,'#7967ee00']])light.addColorStop(x,color);
    // 等距细线在透镜弧上自然收束，避免叠加白色高光。
    for(let i=0;i<32;i++) {
      const r=48+i*3.65;
      diskArc(c,r,0,tau,360);
      stroke(c,light,.76,.72*exp((48-r)/90));
      if(i%2===0) {
        c.beginPath();
        c.ellipse(0,0,46+(r-47)*.33,46+(r-47)*.16,0,.13,PI-.13);
        stroke(c,light,.69,.51*exp((47-r)/53));
      }
    }
    c.beginPath();
    c.arc(0,0,46,0,tau);
    stroke(c,light,.95,.82);
    const feather=c.createRadialGradient(0,0,70,0,0,164);
    feather.addColorStop(0,'black');
    feather.addColorStop(1,'transparent');
    c.globalCompositeOperation='destination-in';
    c.globalAlpha=1;
    c.fillStyle=feather;
    c.fillRect(-180,-120,360,240);
    return cv;
  }
  let disk;
  const randArc=sampler(736);
  const arcs=Array.from({length:260},()=>({
    r:47+randArc()**1.35*100, a:randArc()*tau, span:.04+randArc()*.47, opacity:.04+randArc()*.42
  }));
  function blackHole(c,t,m) {
    disk ||= makeDisk(m.ink);
    c.rotate(-.235+.04*sin(t*.43)+.09*m.x);
    c.scale(1,.86+.14*m.enter+.05*m.y);
    c.globalAlpha=.25+.75*m.enter;
    c.drawImage(disk,-180,-120,360,240);
    c.globalAlpha=1;
    for(const p of arcs) {
      const a=p.a+t*1.1*pow(47/p.r,1.5);
      const intensity=p.opacity*(.61-.37*cos(a))*exp((47-p.r)/54);
      diskArc(c,p.r,a,p.span,14);
      stroke(c,'#dedbff',.86,intensity*1.8);
    }
  }

  const scenes=[cubeSection,wind,matrix,blackHole];
  window.drawTrackScene=(index,c,w,h,t,m)=>{
    const scene=scenes[index];
    if(!scene || !w || !h)return;
    const scale=min(w/320,h/210);
    const zoom=scale*(m.detail ? .84 : .88+.12*m.enter);
    c.save();
    c.translate(w*(m.detail ? .54 : .5),h*.5);
    c.scale(zoom,zoom);
    // 共享首屏的缓慢柔光，光源独立于描线，不给轮廓增加亮边。
    const phase=.63*t+index*1.6;
    glow(c,32*sin(phase)+17*m.x,16*cos(phase)+12*m.y,144,101,`rgb(${m.tone})`,.18+.06*m.active);
    c.translate(4*m.x,3*m.y);
    scene(c,t,m,scale);
    c.restore();
  };
})();
