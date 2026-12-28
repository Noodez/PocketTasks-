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
      front:climb?'front-climber':run?'front-runner':swim?'front-swimmer':'front-canine',
      rear:jump?'rear-jumper':run?'rear-runner':climb?'rear-climber':swim?'rear-swimmer':'rear-standard',
      paw:climb&&swim?'paw-mixed':climb?'paw-feline':swim?'paw-paddle':run?'paw-runner':'paw-canine',
      tail:climb&&swim?'tail-mixed':climb?'tail-climber':swim?'tail-swimmer':'tail-standard',
      wing:fly?'wing':null,
      frontLength:run?122:climb?77:swim?66:91,
      rearLength:run?(jump?125:119):jump?105:climb?84:swim?70:93,
      frontWidth:climb?1.12:run?.90:swim?1.06:1,
      rearWidth:jump?1.12:run?.88:climb?1.12:swim?1.09:1,
      tailY:run&&!climb&&!swim?.72:1,
      pawSize:swim?45:climb?40:run?32:34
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
          if(name==='wing')mask*=.83;if(name==='paw-runner'&&y/h>.72)mask*=.5;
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
        if(far){for(let k=0;k<3;k++)d[i+k]*=.76;}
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
      const bodyName=meta['body-'+stage]?'body-'+stage:'body',B=meta[bodyName],bs=252/B.w;
      const bodyWidth=1+(traits.includes('swimmer')?.12:0)+(traits.includes('climber')?.045:0)-(traits.includes('runner')?.045:0);
      const bodyHeight=1-(traits.includes('swimmer')?.08:0)+(traits.includes('runner')?.045:0)-(traits.includes('climber')?.035:0);
      const bw=B.w*bs*bodyWidth,bh=B.h*bs*bodyHeight;
      const phase=opts.phase||0,mode=opts.mode||(opts.walk?'walk':'idle'),t=phase,ground=FLOOR;
      const moving=mode!=='idle',running=mode==='run',swimming=mode==='swim',flying=mode==='fly';
      ctx.save();ctx.translate(WIDTH/2,FLOOR);ctx.scale(age[0],age[0]);ctx.translate(-WIDTH/2,-FLOOR);
      const step=(offset,front)=>{const q=((t/(2*Math.PI)+offset)%1+1)%1;
        if(!moving){const q2=((t/(2*Math.PI))%1+1)%1;return [front&&offset===.25&&q2>.79?4*Math.sin((q2-.79)/.21*Math.PI):0,front&&offset===.25&&q2>.79?7*Math.sin((q2-.79)/.21*Math.PI):0];}
        if(swimming){
          // Backward power stroke, forward recovery close to body.
          const f=q<.58 ? 1-2*q/.58 : -1+2*((q-.58)/.42);
          const recovery=q>.58?Math.sin(Math.PI*(q-.58)/.42):0;
          return [f*(front?31:23)*age[1], 8+23*recovery];
        }
        if(flying)return [Math.sin(q*2*Math.PI)*7,Math.max(0,Math.cos(q*2*Math.PI))*15+12];
        const stride=(running?43:20)*(traits.includes('runner')?1.24:1)*age[1],stance=running?.36:.65;
        if(q<stance)return [stride*(1-2*q/stance),0];
        const k=(q-stance)/(1-stance),v=k*k*(3-2*k);
        return [stride*(-1+2*v),Math.sin(Math.PI*k)*(running?30:17)*age[1]];
      };
      const fallback={'front-swimmer':'front-standard','front-canine':'front-standard','rear-climber':'rear-standard','rear-swimmer':'rear-standard','paw-feline':'paw-climber','paw-paddle':'paw-swimmer','paw-runner':'paw-standard','paw-canine':'paw-standard'};
      for(const k of ['front','rear','paw'])if(!meta[a[k]])a[k]=fallback[a[k]];
      const pawKind=front=>{
        const r=traits.includes('runner'),c=traits.includes('climber'),s=traits.includes('swimmer');
        const chosen=front?(c?'paw-feline':r?'paw-runner':s?'paw-paddle':'paw-canine'):(s?'paw-paddle':r?'paw-runner':c?'paw-feline':'paw-canine');
        return meta[chosen]?chosen:(fallback[chosen]||a.paw);
      };
      const pawMetrics=front=>{const paw=pawKind(front),pm=meta[paw],size=paw==='paw-runner'?30:paw==='paw-paddle'?42:paw==='paw-feline'?35:34,ps=size*(.83+.17*age[1])/pm.w,pivot=pm.p44||pm.p18;return {paw,pm,ps,pivot,footH:(pm.h-pivot[1])*ps}};
      const footH=(pawMetrics(true).footH+pawMetrics(false).footH)/2;
      // One silhouette. Both gait and proportion variants reference these fixed coordinates.
      const anchors=(stage==='baby'?{hip:[.23,.80],shoulder:[.69,.83],tail:[.08,.79],wing:[.56,.70]}:stage==='juvenile'?{hip:[.23,.78],shoulder:[.70,.80],tail:[.075,.77],wing:[.55,.70]}:stage==='adolescent'?{hip:[.23,.78],shoulder:[.70,.76],tail:[.075,.755],wing:[.55,.665]}:{hip:[.23,.77],shoulder:[.70,.73],tail:[.075,.755],wing:[.55,.665]});
      const ax=anchors.hip[0]*bw,fx=anchors.shoulder[0]*bw,hy=anchors.hip[1]*bh,fy=anchors.shoulder[1]*bh;
      const ankleY=ground-footH,frontLen=a.frontLength*age[1]*(swimming?.58:1),rearLen=a.rearLength*age[1]*(swimming?.59:1);
      const ang=clamp((rearLen-frontLen-(fy-hy))/Math.max(1,fx-ax),-.11,.11)+(running?.047*Math.sin(t):swimming?-.05+.02*Math.sin(t):moving?.012*Math.sin(t):0),cos=Math.cos(ang),sin=Math.sin(ang);
      const bob=running?Math.sin(t*2)*4+5:swimming?Math.sin(t)*2-14:flying?Math.sin(t)*4+22:moving?Math.cos(t*2)*1.4:Math.sin(phase)*.45;
      const x0=(WIDTH-bw)/2+23, y0=ankleY-(frontLen+rearLen)/2-(hy+fy)/2-bob;
      const center=[x0+bw/2,y0+bh/2];
      const T=(x,y)=>{const xx=x-bw/2,yy=y-bh/2;return [center[0]+xx*cos-yy*sin,center[1]+xx*sin+yy*cos]};
      const at=n=>T(anchors[n][0]*bw,anchors[n][1]*bh);
      const rootRear=at('hip'),rootFront=at('shoulder'),tailRoot=at('tail'),wingRoot=at('wing');
      const diagnostic=[];
      // A single tail root, including the combined climber-swimmer shape.
      const tm=meta[a.tail],tailScale=(a.tail==='tail-mixed'?145:a.tail==='tail-climber'?135:a.tail==='tail-swimmer'?138:122)/tm.w*(.68+.32*age[2]);
      const tailPivot=tm.p94x;
      drawPart(ctx,a.tail,tailRoot,tailPivot,tailScale,tailScale*a.tailY,swimming?.17*Math.sin(t-.9):moving?.065*Math.sin(t-.9):.035*Math.sin(phase),hue,neutral);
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
        const {paw,pm,ps,pivot,footH}=pawMetrics(front),localAnkleY=ground-footH;
        const base=front?rootFront:rootRear,root=[base[0]+(far?(front?6:-5):0),base[1]+(far?-3:0)];
        const widthScale=.55*(236/m.h)*(front?a.frontWidth:a.rearWidth)*(far?.94:1);
        const p0=m.p18,p1=m.p64,p2=m.p86,cut=Math.min(m.h,Math.round(p2[1]+m.h*.035));
        const off=running?(front?(far?.65:.53):(far?.12:0)):(front?(far?.75:.25):(far?.50:0)),cycle=t+off*2*Math.PI;
        const [swing,lift]=step(off,front);
        // Support the torso on the paw pads, not on the tips of the toes.
        // Stagger opposite-side feet in opposite directions for a four-point stance.
        const padOffset=(pm.w*.54-pivot[0])*ps;
        const rest=front?-padOffset-2:-padOffset-(swimming?5:23);
        const spread=far?(front?12:-9):(front?-3:3);
        const footX=root[0]+rest+spread+swing-(swimming?(front?10:27):0);
        const footY=swimming?Math.max(root[1]+15,root[1]+(front?43:35)*age[1]-lift*.55-(far?3:0)):localAnkleY-(far?5:0)-lift-(flying?14:0);
        const elbow=front?(traits.includes('climber')?-13:traits.includes('runner')?-4:-8):0;
        const knee=[root[0]+elbow+swing*.54-lift*.39,lerp(root[1],footY,swimming?.48:.57)];
        const ankle=[footX,footY];
        // Three distinct hind bones: thigh moves forward, hock turns back,
        // metatarsus returns toward the ground. Root/foot remain attached.
        const stifle=front?null:[root[0]+(traits.includes('jumper')?18:traits.includes('runner')?4:12)+swing*.30+lift*.15,lerp(root[1],footY,swimming?.30:.35)];
        const hock=front?knee:[root[0]-(traits.includes('jumper')?37:traits.includes('runner')?27:31)+swing*.68-lift*.22,lerp(root[1],footY,swimming?.66:.70)];
        const points=front?[p0,p1,p2]:[p0,m.p44,p1,p2],targets=front?[root,knee,ankle]:[root,stifle,hock,ankle];
        function map(y){
          let j=0;while(j<points.length-2&&y>points[j+1][1])j++;const p=points[j],q=points[j+1],u=(y-p[1])/Math.max(1,q[1]-p[1]);
          const X=lerp(p[0],q[0],u),ty=lerp(targets[j][1],targets[j+1][1],u),tx=lerp(targets[j][0],targets[j+1][0],u);
          return [tx-X*widthScale,ty];
        }
        // Pixel-sized strips make one continuous deforming skin.
        for(let y=0;y<cut;y++){
          const q=map(y),r=map(y+1),dh=r[1]-q[1];if(dh<=0)continue;
          ctx.drawImage(src,0,y,m.w,1,q[0],q[1],m.w*widthScale,dh+.55);
        }
        // Paw cuff overlaps the ankle. Claw + webbing is a single blended anatomy.
        drawPart(ctx,paw,ankle,pivot,ps*(far?.94:1),ps,swimming?-.32*Math.sin(cycle):moving?-.09*Math.sin(cycle):0,hue,neutral,far,true);
        diagnostic.push({n:(front?'front':'rear')+(far?' far':' near'),p:root,knee:hock,stifle,ankle});
      }
      wing(true);leg(false,true);leg(true,true);
      ctx.save();ctx.translate(center[0],center[1]);ctx.rotate(ang);ctx.drawImage(tinted(bodyName,hue,neutral),-bw/2,-bh/2,bw,bh);ctx.restore();
      leg(false,false);leg(true,false);wing(false);
      if(opts.debug){
        ctx.save();ctx.lineWidth=1.5;ctx.font='11px sans-serif';
        const dot=(p,label,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(p[0],p[1],4,0,Math.PI*2);ctx.fill();ctx.fillText(label,p[0]+5,p[1]-5);};
        for(const d of diagnostic){if(d.knee){ctx.strokeStyle='rgba(35,104,99,.75)';ctx.beginPath();ctx.moveTo(...d.p);if(d.stifle)ctx.lineTo(...d.stifle);ctx.lineTo(...d.knee);ctx.lineTo(...d.ankle);ctx.stroke();dot(d.knee,'', '#398c90');dot(d.ankle,'','#398c90')}dot(d.p,d.n,d.n.includes('wing')?'#9b59b6':'#1a8675')}
        dot(tailRoot,'tail','#e07930');ctx.restore();
      }
      ctx.restore();return {parts:{...a,frontPaw:pawKind(true),rearPaw:pawKind(false)},joints:{hip:rootRear,shoulder:rootFront,tail:tailRoot,wing:wingRoot,limbs:diagnostic},hue,traitCount:traits.length};
    }
    return {render,anatomy};
  }
  const api={createRig,anatomy,TRAITS,HUES,inheritedHue,WIDTH,HEIGHT,FLOOR};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else global.CreatureRig=api;
})(typeof window!=='undefined'?window:this);
