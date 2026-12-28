// Adult prototype. All body joints are author-defined in one fixed local coordinate system.
// Asset sprites are actual painted cutouts. Combinations share this geometry, not finished models.
(function(global){
  const TRAITS=['runner','jumper','climber','flier','swimmer'];
  const HUES={runner:0,jumper:115,climber:28,flier:282,swimmer:214};
  const WIDTH=640,HEIGHT=440,FLOOR=382;
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const lerp=(a,b,t)=>a+(b-a)*t;
  function smooth(a,b,v){const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
  const rad=Math.PI/180;
  function hsl(h,s,l){
    h=((h%360)+360)%360/360;
    const a=s*Math.min(l,1-l);
    function f(n){let k=(n+h*12)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1))}
    return [f(0)*255,f(8)*255,f(4)*255]
  }
  function inheritedHue(traits){
    if(!traits.length)return 34;
    let x=0,y=0;for(const t of traits){x+=Math.cos(HUES[t]*rad);y+=Math.sin(HUES[t]*rad)}
    if(Math.hypot(x,y)<.1)return HUES[traits[0]];
    return (Math.atan2(y,x)/rad+360)%360;
  }
  function anatomy(traits){
    const s=new Set(traits),run=s.has('runner'),jump=s.has('jumper'),climb=s.has('climber'),swim=s.has('swimmer'),fly=s.has('flier');
    return {
      front:climb?'front-climber':run?'front-runner':'front-standard',
      rear:jump?'rear-jumper':run?'rear-runner':'rear-standard',
      paw:climb&&swim?'paw-mixed':climb?'paw-climber':swim?'paw-swimmer':'paw-standard',
      tail:climb&&swim?'tail-mixed':climb?'tail-climber':swim?'tail-swimmer':'tail-standard',
      wing:fly?'wing':null,
      frontLength:run?117:climb?88:swim?75:93,
      rearLength:run?(jump?123:117):jump?105:swim?79:93,
      frontWidth:climb?1.12:run?.82:1,
      rearWidth:jump?1.03:run?.84:1,
      tailY:run&&!climb&&!swim?.72:1,
      pawSize:swim?49:climb?43:34
    };
  }
  function createRig(images,meta,canvasFactory) {
    const cache=new Map();let activeMarking="plain";
    const tinted=(name,hue,neutral,far=false,fadeRoot=false)=>{
      const key=[name,Math.round(hue),neutral,far,fadeRoot,activeMarking].join(':');if(cache.has(key))return cache.get(key);
      const im=images[name],{w,h}=meta[name],c=canvasFactory(w,h),ctx=c.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(im,0,0,w,h);const px=ctx.getImageData(0,0,w,h),d=px.data;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        let i=(y*w+x)*4,a=d[i+3];if(!a)continue;
        const l=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255;
        if(!neutral){
          const v=hsl(hue,.52,clamp(.08+l*.77,.09,.91));
          let mask=.9*smooth(.19,.54,l);
          // Pale underfur and cheek/face remain recognizable at every coat hue.
          if(name.startsWith('body')){
            const chin=smooth(.66,.90,x/w)*smooth(.21,.43,y/h);
            const belly=smooth(.69,.99,y/h)*.75;
            const eye=(x/w-.86)**2+(y/h-.39)**2<.010;
            mask*=1-.66*Math.max(chin,belly);
            if(eye&&l<.5)mask*=.2;
          }
          if(name==='wing')mask*=.83;
          let white=0;
          if(name.startsWith('body')){
            const xx=x/w,yy=y/h;
            if(activeMarking==='blaze')white=.72*Math.exp(-((xx-.91)**2/.008+(yy-.45)**2/.013));
            if(activeMarking==='freckles')for(const [cx,cy,rx,ry] of [[.22,.62,.022,.029],[.31,.69,.017,.022],[.36,.58,.015,.021],[.42,.66,.021,.024],[.29,.79,.012,.018]])white=Math.max(white,.85*Math.exp(-3*((xx-cx)**2/rx**2+(yy-cy)**2/ry**2)));
          }
          if(activeMarking==='socks'&&(name.startsWith('paw')||name.startsWith('front')||name.startsWith('rear')))white=name.startsWith('paw')?.9:smooth(.62,.83,y/h)*.8;
          mask*=1-white;
          for(let k=0;k<3;k++)d[i+k]=lerp(d[i+k],v[k],mask);
        }
        if(far){for(let k=0;k<3;k++)d[i+k]*=.79;}
        if(fadeRoot){
          const fade=name.startsWith('paw')?smooth(-.02,.28,y/h):smooth(.05,.37,y/h);
          d[i+3]=a*fade;
        }
      }
      ctx.putImageData(px,0,0);
      if(cache.size>450)cache.clear();cache.set(key,c);return c;
    };
    function drawPart(ctx,name,root,pivot,sx,sy,angle,hue,neutral,far=false,fade=false){
      const im=tinted(name,hue,neutral,far,fade);ctx.save();ctx.translate(root[0],root[1]);ctx.rotate(angle);ctx.scale(sx,sy);ctx.drawImage(im,-pivot[0],-pivot[1]);ctx.restore();
    }
    function render(ctx,traits,opts={}){
      traits=[...new Set(traits.filter(x=>TRAITS.includes(x)))];activeMarking=opts.marking||"plain";
      let a=anatomy(traits),hue=Number.isFinite(opts.hue)?opts.hue:inheritedHue(traits),neutral=!!opts.neutral;
      const stage=opts.stage||'adult',age={baby:[.49,.52,.30],juvenile:[.70,.77,.55],adolescent:[.87,.91,.80],adult:[1,1,1]}[stage]||[1,1,1];
      const bodyName=meta['body-'+stage]?'body-'+stage:'body',B=meta[bodyName],bs=252/B.w,bw=B.w*bs,bh=B.h*bs;
      const phase=opts.phase||0,mode=opts.mode||(opts.walk?'walk':'idle'),t=phase,ground=FLOOR;
      const moving=mode!=='idle',running=mode==='run',swimming=mode==='swim',flying=mode==='fly';
      ctx.save();ctx.translate(WIDTH/2,FLOOR);ctx.scale(age[0],age[0]);ctx.translate(-WIDTH/2,-FLOOR);
      const step=(offset,front)=>{const q=((t/(2*Math.PI)+offset)%1+1)%1;
        if(!moving){const q2=((t/(2*Math.PI))%1+1)%1;return [front&&offset===.25&&q2>.79?4*Math.sin((q2-.79)/.21*Math.PI):0,front&&offset===.25&&q2>.79?7*Math.sin((q2-.79)/.21*Math.PI):0];}
        if(swimming||flying)return [Math.sin(q*2*Math.PI)*(flying?7:18),Math.max(0,Math.cos(q*2*Math.PI))*(flying?15:22)+12];
        const stride=(running?43:20)*(traits.includes('runner')?1.24:1)*age[1],stance=running?.43:.65;
        if(q<stance)return [stride*(1-2*q/stance),0];
        const k=(q-stance)/(1-stance),v=k*k*(3-2*k);
        return [stride*(-1+2*v),Math.sin(Math.PI*k)*(running?30:17)*age[1]];
      };
      const paw=a.paw,pm=meta[paw],ps=a.pawSize*(.83+.17*age[1])/pm.w,pivot=pm.p18,footH=(pm.h-pivot[1])*ps;
      // One silhouette. Both gait and proportion variants reference these fixed coordinates.
      const anchors=(stage==='baby'?{hip:[.23,.80],shoulder:[.69,.83],tail:[.08,.79],wing:[.56,.70]}:stage==='juvenile'?{hip:[.23,.78],shoulder:[.70,.80],tail:[.075,.77],wing:[.55,.70]}:stage==='adolescent'?{hip:[.23,.78],shoulder:[.70,.76],tail:[.075,.755],wing:[.55,.665]}:{hip:[.23,.77],shoulder:[.70,.73],tail:[.075,.755],wing:[.55,.665]});
      const ax=anchors.hip[0]*bw,fx=anchors.shoulder[0]*bw,hy=anchors.hip[1]*bh,fy=anchors.shoulder[1]*bh;
      const ankleY=ground-footH,frontLen=a.frontLength*age[1],rearLen=a.rearLength*age[1];
      const ang=clamp((rearLen-frontLen-(fy-hy))/Math.max(1,fx-ax),-.11,.11)+(running?.047*Math.sin(t):swimming?-.05+.02*Math.sin(t):moving?.012*Math.sin(t):0),cos=Math.cos(ang),sin=Math.sin(ang);
      const bob=running?Math.sin(t*2)*4+5:swimming?Math.sin(t)*2-10:flying?Math.sin(t)*4+22:moving?Math.cos(t*2)*1.4:Math.sin(phase)*.45;
      const x0=(WIDTH-bw)/2+23, y0=ankleY-(frontLen+rearLen)/2-(hy+fy)/2-bob;
      const center=[x0+bw/2,y0+bh/2];
      const T=(x,y)=>{const xx=x-bw/2,yy=y-bh/2;return [center[0]+xx*cos-yy*sin,center[1]+xx*sin+yy*cos]};
      const at=n=>T(anchors[n][0]*bw,anchors[n][1]*bh);
      const rootRear=at('hip'),rootFront=at('shoulder'),tailRoot=at('tail'),wingRoot=at('wing');
      const diagnostic=[];
      // A single tail root, including the combined climber-swimmer shape.
      const tm=meta[a.tail],tailScale=(a.tail==='tail-mixed'?145:a.tail==='tail-climber'?135:a.tail==='tail-swimmer'?138:122)/tm.w*(.68+.32*age[2]);
      const tailPivot=tm.p94x;
      drawPart(ctx,a.tail,tailRoot,tailPivot,tailScale,tailScale*a.tailY,moving?.065*Math.sin(t-.9):.035*Math.sin(phase),hue,neutral);
      function wing(far){
        if(!a.wing)return;
        const wm=meta.wing,root=[wingRoot[0]+(far?-1:3),wingRoot[1]-(far?7:0)],sc=(far?.51:.57)*age[2];
        const angle=(far?.22:-.08)+(flying?.32*Math.sin(t):moving?.045*Math.sin(t):.018*Math.sin(phase));
        drawPart(ctx,'wing',root,[wm.p94x[0]-6,wm.p94x[1]+9],sc,sc,angle,hue,neutral,far);
        diagnostic.push({n:far?'far wing':'near wing',p:root});
      }
      // Each full leg is skinned across two connected bones. Continuous horizontal
      // strips preserve the painted joint and knee shading, rather than pasting
      // two hard-outlined upper/lower pieces next to one another.
      function leg(front,far){
        const name=front?a.front:a.rear,m=meta[name],src=tinted(name,hue,neutral,far,!far);
        const base=front?rootFront:rootRear,root=[base[0]+(far?8:0),base[1]+(far?-2:0)];
        const widthScale=.55*(front?a.frontWidth:a.rearWidth)*(far?.94:1);
        const p0=m.p18,p1=m.p64,p2=m.p86,cut=Math.min(m.h,Math.round(p2[1]+m.h*.035));
        const off=running?(front?(far?.21:0):(far?.71:.50)):(front?(far?.75:.25):(far?.50:0)),cycle=t+off*2*Math.PI;
        const [swing,lift]=step(off,front);
        const footX=root[0]+(p2[0]-p0[0])*widthScale+swing+(far?9:0);
        const footY=ankleY-(far?5:0)-lift-(flying?14:0);
        const knee=[root[0]+(p1[0]-p0[0])*widthScale+swing*.55-(lift*(front?.45:-.33)),lerp(root[1],footY,.67)];
        const ankle=[footX,footY];
        const points=[p0,p1,p2],targets=[root,knee,ankle];
        function map(y){
          const j=y<=p1[1]?0:1,p=points[j],q=points[j+1],u=(y-p[1])/Math.max(1,q[1]-p[1]);
          const X=lerp(p[0],q[0],u),ty=lerp(targets[j][1],targets[j+1][1],u),tx=lerp(targets[j][0],targets[j+1][0],u);
          return [tx-X*widthScale,ty];
        }
        // Pixel-sized strips make one continuous deforming skin.
        for(let y=0;y<cut;y++){
          const q=map(y),r=map(y+1),dh=r[1]-q[1];if(dh<=0)continue;
          ctx.drawImage(src,0,y,m.w,1,q[0],q[1],m.w*widthScale,dh+.55);
        }
        // Paw cuff overlaps the ankle. Claw + webbing is a single blended anatomy.
        drawPart(ctx,paw,ankle,pivot,ps*(far?.94:1),ps,moving?-.09*Math.sin(cycle):0,hue,neutral,far,true);
        diagnostic.push({n:(front?'front':'rear')+(far?' far':' near'),p:root,knee,ankle});
      }
      wing(true);leg(false,true);leg(true,true);
      ctx.save();ctx.translate(center[0],center[1]);ctx.rotate(ang);ctx.drawImage(tinted(bodyName,hue,neutral),-bw/2,-bh/2,bw,bh);ctx.restore();
      leg(false,false);leg(true,false);wing(false);
      if(opts.debug){
        ctx.save();ctx.lineWidth=1.5;ctx.font='11px sans-serif';
        const dot=(p,label,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(p[0],p[1],4,0,Math.PI*2);ctx.fill();ctx.fillText(label,p[0]+5,p[1]-5);};
        for(const d of diagnostic){if(d.knee){ctx.strokeStyle='rgba(35,104,99,.75)';ctx.beginPath();ctx.moveTo(...d.p);ctx.lineTo(...d.knee);ctx.lineTo(...d.ankle);ctx.stroke();dot(d.knee,'', '#398c90');dot(d.ankle,'','#398c90')}dot(d.p,d.n,d.n.includes('wing')?'#9b59b6':'#1a8675')}
        dot(tailRoot,'tail','#e07930');ctx.restore();
      }
      ctx.restore();return {parts:a,joints:{hip:rootRear,shoulder:rootFront,tail:tailRoot,wing:wingRoot,limbs:diagnostic},hue,traitCount:traits.length};
    }
    return {render,anatomy};
  }
  const api={createRig,anatomy,TRAITS,HUES,inheritedHue,WIDTH,HEIGHT,FLOOR};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else global.CreatureRig=api;
})(typeof window!=='undefined'?window:this);
