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
      frontLength:run?113:climb?79:swim?63:89,
      rearLength:run?(jump?105:102):jump?92:climb?73:swim?61:80,
      frontWidth:climb?1.02:run?.88:swim?1.06:.91,
      rearWidth:jump?1.08:run?.84:climb?1.03:swim?1.03:.92,
      tailY:run&&!climb&&!swim?.72:1,
      pawSize:swim?45:climb?40:run?32:34
    };
  }
  function createRig(images,meta,canvasFactory) {
    const cache=new Map();let wingLengths=null;
    // A feather fan grows outward from its shoulder attachment. Measure the
    // actual painted silhouette, so tips follow the outer feather ends rather
    // than a straight horizontal/vertical stripe across every feather.
    function wingEdges(data,w,h){
      const out=new Float32Array(180);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        if(data[(y*w+x)*4+3]<128)continue;
        const dx=x/w-.93,dy=y/h-.75,r=Math.hypot(dx,dy);
        const i=Math.min(179,Math.floor((Math.atan2(dy,dx)+Math.PI)/(2*Math.PI)*180));
        out[i]=Math.max(out[i],r);
      }
      return Array.from(out,(r,i)=>Math.max(r,out[(i+179)%180]*.98,out[(i+1)%180]*.98,.001));
    }
    const featherTip=(x,y)=>{
      const dx=x-.93,dy=y-.75,r=Math.hypot(dx,dy),i=Math.min(179,Math.floor((Math.atan2(dy,dx)+Math.PI)/(2*Math.PI)*180));
      return smooth(.72,1.00,r/wingLengths[i])*smooth(.27,.44,r);
    };
    let activeMarking="plain",activeShade=0,activeSat=.52,activeRump="standard";
    const tinted=(name,hue,neutral,far=false,fadeRoot=false)=>{
      const key=[name,Math.round(hue),neutral,far,fadeRoot,activeMarking,Math.round(activeShade*100),Math.round(activeSat*100),name.startsWith('body')?activeRump:''].join(':');if(cache.has(key))return cache.get(key);
      const im=images[name],{w,h}=meta[name],c=canvasFactory(w,h),ctx=c.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(im,0,0,w,h);const px=ctx.getImageData(0,0,w,h),d=px.data;if(name==='wing'&&!wingLengths)wingLengths=wingEdges(d,w,h);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        let i=(y*w+x)*4,a=d[i+3];if(!a)continue;
        const l=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255;
        if(!neutral){
          const v=hsl(hue,activeSat*.92,clamp(.07+l*.77+activeShade*smooth(.18,.53,l),.055,.94));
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
          // Masks use local sprite coordinates, so markings follow the painted skin.
          let white=0,dark=0;
          const xx=x/w,yy=y/h;
          const patch=(cx,cy,rx,ry,edge=.65)=>1-smooth(edge,1.15,((xx-cx)/rx)**2+((yy-cy)/ry)**2+.08*Math.sin(xx*53+yy*34)+.055*Math.sin(yy*71-xx*27));
          const patches=arr=>Math.max(0,...arr.map(e=>patch(...e)));
          // Hand-placed, tapering rib stripes follow the curve of the torso.
          const rib=(cx,top,bottom,width,bend)=>{
            const t=clamp((yy-top)/(bottom-top)),center=cx+bend*Math.sin(t*Math.PI*.8);
            const envelope=smooth(top-.018,top+.035,yy)*(1-smooth(bottom-.065,bottom,yy));
            return envelope*(1-smooth(width*.48,width,Math.abs(xx-center)))*(1-.22*t);
          };
          const rosette=(cx,cy,rx,ry)=>{
            const dx=(xx-cx)/rx,dy=(yy-cy)/ry,angle=Math.atan2(dy,dx),r=Math.hypot(dx,dy);
            const seed=cx*73+cy*39,edge=1+.14*Math.sin(angle*3+seed)+.11*Math.cos(angle*5-seed);
            const outer=1-smooth(edge*.76,edge,r);
            const inner=1-smooth(.38,.60,Math.hypot(dx+.12*Math.sin(seed),dy+.14*Math.cos(seed)));
            const gap=.86+.14*Math.cos(angle*2+seed)-.76*smooth(.65,.98,Math.cos(angle-seed));
            return outer*(.12+.88*(1-inner)*gap);
          };
          if(name.startsWith('body')){
            if(activeMarking==='blaze')white=.9*patch(.94,.43,.075,.13);
            if(activeMarking==='freckles')white=.83*patches([[.22,.62,.022,.029],[.31,.69,.017,.022],[.36,.58,.015,.021],[.42,.66,.021,.024],[.29,.79,.012,.018]]);
            if(activeMarking==='piebald')white=.95*patches([[.16,.80,.16,.22],[.45,.76,.15,.14],[.75,.60,.095,.18]]);
            if(activeMarking==='blanket')white=.9*patch(.19,.72,.27,.23)*(1-.85*patches([[.13,.69,.026,.038],[.24,.62,.022,.027],[.30,.78,.025,.038],[.09,.82,.025,.024],[.34,.69,.021,.028]]));
            if(activeMarking==='dapple')white=.32*patches([[.19,.66,.07,.07],[.32,.67,.06,.066],[.43,.71,.07,.08],[.23,.81,.055,.055],[.52,.83,.065,.065],[.39,.88,.05,.045],[.57,.62,.045,.05]]);
            if(activeMarking==='sable')dark=.45*(1-smooth(.62,.88,yy))*smooth(.04,.18,xx)*(1-smooth(.61,.83,xx));
            if(activeMarking==='countershaded')white=.69*smooth(.77,.98,yy);
            if(activeMarking==='mask')dark=.54*patch(.85,.40,.17,.19);
            if(activeMarking==='saddle')dark=.58*patch(.38,.66,.25,.18);
            if(activeMarking==='roan')white=.25*smooth(.47,.65,yy)*(1-smooth(.82,1,xx))*smooth(.27,.72,l);
            if(activeMarking==='brindle')dark=.37*Math.max(rib(.15,.57,.88,.018,.04),rib(.25,.56,.79,.014,-.018),rib(.31,.59,.91,.017,.034),rib(.43,.58,.85,.014,-.023),rib(.52,.59,.91,.019,.024),rib(.63,.54,.81,.012,.028));
            if(activeMarking==='spotted')dark=.61*patches([[.15,.65,.041,.061],[.28,.60,.035,.043],[.40,.69,.046,.062],[.18,.81,.035,.04],[.34,.83,.038,.045],[.48,.83,.032,.046],[.55,.66,.027,.036]]);
            if(activeMarking==='points')dark=.46*patch(.94,.44,.13,.12);
            if(activeMarking==='collar')white=.88*patch(.69,.66,.095,.29);
            if(activeMarking==='tobiano')white=.94*patches([[.17,.79,.15,.30],[.45,.73,.10,.26],[.77,.71,.075,.17]]);
            if(activeMarking==='overo')white=.9*patches([[.32,.86,.22,.13],[.63,.84,.11,.13],[.91,.42,.12,.11]]);
            if(activeMarking==='mealy')white=.91*patches([[.95,.46,.12,.14],[.55,.91,.35,.12]]);
            if(activeMarking==='dorsal')dark=.53*patch(.30,.60,.34,.055);
            if(activeMarking==='mottled')dark=.28*patches([[.14,.68,.065,.081],[.31,.71,.09,.05],[.46,.80,.08,.08],[.59,.68,.06,.06],[.78,.51,.05,.08]]);
            if(activeMarking==='eartips')dark=.66*(1-smooth(.02,.24,yy))*smooth(.36,.51,xx);
            if(activeMarking==='two-tone')white=.79*smooth(.59,.77,xx)*smooth(.40,.60,yy);
            if(activeMarking==='marbled')white=.57*patches([[.16,.72,.16,.08],[.39,.84,.19,.095],[.58,.65,.09,.10]]);
            if(activeMarking==='fawn')white=.84*patches([[.11,.66,.025,.028],[.20,.63,.026,.032],[.32,.66,.022,.025],[.43,.67,.025,.028],[.54,.70,.020,.027],[.17,.75,.023,.030],[.27,.73,.020,.025],[.38,.76,.025,.028],[.49,.79,.019,.023],[.30,.84,.017,.023]]);
            if(activeMarking==='rosettes')dark=.58*Math.max(rosette(.13,.69,.050,.058),rosette(.25,.64,.044,.053),rosette(.37,.70,.051,.060),rosette(.49,.68,.042,.050),rosette(.20,.81,.043,.055),rosette(.33,.82,.046,.057),rosette(.46,.84,.043,.049),rosette(.58,.77,.036,.042));
            if(activeMarking==='fox'){white=.83*patches([[.92,.47,.12,.13],[.73,.68,.11,.21],[.63,.90,.20,.09]]);dark=.42*patch(.48,.10,.13,.12);}
            if(activeMarking==='raccoon'){dark=.62*patch(.85,.37,.17,.095);white=.52*patches([[.81,.23,.15,.05],[.91,.52,.09,.10]]);}
            if(activeMarking==='badger'){white=.83*patch(.82,.37,.20,.22);dark=.57*patch(.80,.36,.155,.077);white*=1-dark;}
            if(activeMarking==='otter')white=.88*patches([[.91,.49,.115,.12],[.73,.70,.115,.22],[.67,.84,.135,.13]]);
            if(activeMarking==='tabby'){dark=.49*Math.max(rib(.14,.59,.87,.026,.057),rib(.27,.57,.83,.022,.041),rib(.39,.59,.92,.024,.034),rib(.51,.59,.85,.021,.024),rib(.65,.56,.81,.018,.024),patch(.79,.29,.045,.085));}
            if(activeMarking==='tortoiseshell'){white=.56*patches([[.14,.64,.13,.12],[.43,.78,.12,.14],[.66,.57,.10,.11],[.90,.28,.065,.08]]);dark=.46*patches([[.24,.80,.12,.14],[.51,.64,.12,.085],[.77,.49,.12,.105],[.45,.20,.11,.10]]);}
            if(activeMarking==='feather-tips'){dark=.29*patch(.48,.12,.16,.13);white=.25*patch(.71,.66,.10,.20);}
            // Preserve eyes and the fine painted outline in every face pattern.
            if((xx-.86)**2+(yy-.39)**2<.012&&l<.42){white*=.16;dark*=.16;}
          }
          if(name.startsWith('paw')||name.startsWith('front')||name.startsWith('rear')){
            if(activeMarking==='socks')white=name.startsWith('paw')?.89:smooth(.59,.83,yy)*.81;
            if(activeMarking==='points'||activeMarking==='fox')dark=name.startsWith('paw')?.48:smooth(.65,.92,yy)*.48;
            if(activeMarking==='tabby'&&name.startsWith('front'))dark=.27*patch(.47,.66,.42,.075);
          }
          if(name.startsWith('tail')){
            const curled=name==='tail-climber'||name==='tail-mixed';
            const tip=curled?patch(.77,.22,.22,.23):1-smooth(.11,.40,xx);
            if(activeMarking==='points')dark=.36*tip;
            if(activeMarking==='tipped'||activeMarking==='fox')white=.82*tip;
            if(activeMarking==='two-tone')dark=.33*tip;
            if(['ringtail','raccoon','tabby'].includes(activeMarking)){
              const t=curled?((Math.atan2(yy-.51,xx-.49)+Math.PI*2)%(Math.PI*2))/(Math.PI*2):xx;
              const band=(c,w)=>1-smooth(w*.53,w,Math.abs(t-c));
              dark=(activeMarking==='tabby'?.32:.47)*Math.max(band(.12,.052),band(.31,.060),band(.53,.045),band(.71,.062));
            }
          }
          if(name==='wing'){
            // Fur patterns never get stamped across flight feathers. Only
            // natural, soft terminal shading follows the feather fan.
            const tip=featherTip(xx,yy);
            if(['points','two-tone','sable','feather-tips'].includes(activeMarking))dark=(activeMarking==='feather-tips'?.48:.25)*tip;
            if(activeMarking==='tipped'||activeMarking==='fox')white=.66*tip;
          }
          mask*=1-white;
          for(let k=0;k<3;k++)v[k]*=1-dark*smooth(.16,.42,l);
          for(let k=0;k<3;k++)d[i+k]=lerp(d[i+k],v[k],mask);
        }
        if(name.startsWith('body')){
          const xx=x/w,yy=y/h;
          // The neutral torso already contains a rounded lower haunch. Its
          // underside is occluded by the selected upper thigh in the assembled rig.
          // Retain the back and tail attachment but don't draw a second rump.
          const edge=(activeRump==='rear-runner'?.76:.805)+.88*Math.max(0,xx-.04);
          const mask=1-(1-smooth(.16,.29,xx))*smooth(edge-.014,edge+.017,yy);
          d[i+3]*=mask;
        }
        if(far){for(let k=0;k<3;k++)d[i+k]*=.76;}
        if(fadeRoot){
          const fade=name.startsWith('paw')?smooth(-.02,.28,y/h):name.startsWith('rear')?smooth(.07,.47,y/h):smooth(.05,.37,y/h);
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
      traits=[...new Set(traits.filter(x=>TRAITS.includes(x)))];activeMarking=opts.marking||"plain";activeShade=Number.isFinite(opts.shade)?clamp(opts.shade,-.20,.22):0;activeSat=Number.isFinite(opts.saturation)?clamp(opts.saturation,.30,.83):.52;
      let a=anatomy(traits),features=opts.anatomy||{},hue=Number.isFinite(opts.hue)?opts.hue:inheritedHue(traits),neutral=!!opts.neutral;
      if(features.arms)a.front=({standard:'front-standard',runner:'front-runner',climber:'front-climber',swimmer:'front-standard'})[features.arms]||a.front;
      if(features.legs)a.rear=({standard:'rear-standard',runner:'rear-runner',jumper:'rear-jumper',springhoof:'rear-jumper',climber:'rear-climber',swimmer:'rear-swimmer'})[features.legs]||a.rear;
      if(features.tail)a.tail=({standard:'tail-standard',horsehair:'tail-standard',balance:'tail-climber',paddle:'tail-swimmer',mixed:'tail-mixed'})[features.tail]||a.tail;
      if(features.back)a.wing=features.back==='none'||features.back==='fins'?null:'wing';
      activeRump=a.rear;
      const stage=({baby:'baby',adult:'juvenile',evolved:'adolescent',ascended:'adult'})[opts.stage||'adult']||'juvenile',age={baby:[.49,.52,.30],juvenile:[.70,.77,.55],adolescent:[.87,.91,.80],adult:[1,1,1]}[stage]||[1,1,1];
      const bodyName=meta['body-'+stage]?'body-'+stage:'body',B=meta[bodyName],bs=252/B.w;
      const bodyWidth=clamp(1+(traits.includes('swimmer')?.09:0)+(traits.includes('climber')?.055:0)-(traits.includes('runner')?.02:0),.98,1.12);
      const bodyHeight=clamp(1-(traits.includes('swimmer')?.06:0)+(traits.includes('runner')?.045:0)-(traits.includes('climber')?.035:0),.94,1.045);
      const phase=opts.phase||0,mode=opts.mode||(opts.walk?'walk':'idle'),t=phase,ground=FLOOR;
      const moving=mode!=='idle',running=mode==='run',jumping=mode==='jump',swimming=mode==='swim',flying=mode==='fly';
      const idlePhase=((t/(2*Math.PI))%1+1)%1,relax=!moving,breath=relax?Math.sin(t*2)*.009:0;
      const liftPulse=relax&&idlePhase>.73&&idlePhase<.92?Math.sin(Math.PI*(idlePhase-.73)/.19)**2:0;
      const idleShift=liftPulse*1.8;
      const bw=B.w*bs*bodyWidth,bh=B.h*bs*bodyHeight*(1+breath);
      ctx.save();ctx.translate(WIDTH/2,FLOOR);ctx.scale(age[0],age[0]);ctx.translate(-WIDTH/2,-FLOOR);
      const step=(offset,front)=>{const q=((t/(2*Math.PI)+offset)%1+1)%1;
        if(!moving)return front&&offset===.25?[-3*liftPulse,10*liftPulse]:[0,0];
        if(swimming){
          // Backward power stroke, forward recovery close to body.
          const f=q<.58 ? 1-2*q/.58 : -1+2*((q-.58)/.42);
          const recovery=q>.58?Math.sin(Math.PI*(q-.58)/.42):0;
          return [f*(front?31:23)*age[1], 8+23*recovery];
        }
        if(flying)return [Math.sin(q*2*Math.PI)*18,Math.max(0,Math.cos(q*2*Math.PI))*18+24];
        if(jumping){const u=((t/(2*Math.PI))%1+1)%1,arc=Math.sin(Math.PI*u);return [(front?20:-22)*Math.cos(Math.PI*u)*age[1],arc*(front?33:27)*age[1]];}
        const stride=(running?43:20)*(traits.includes('runner')?1.24:1)*age[1],stance=running?.36:.65;
        if(q<stance)return [stride*(1-2*q/stance),0];
        const k=(q-stance)/(1-stance),v=k*k*(3-2*k);
        return [stride*(-1+2*v),Math.sin(Math.PI*k)*(running?30:17)*age[1]];
      };
      const fallback={'front-swimmer':'front-standard','front-canine':'front-standard','rear-climber':'rear-standard','rear-swimmer':'rear-standard','paw-feline':'paw-climber','paw-paddle':'paw-swimmer','paw-runner':'paw-standard','paw-canine':'paw-standard'};
      for(const k of ['front','rear','paw'])if(!meta[a[k]])a[k]=fallback[a[k]];
      const pawKind=front=>{
        const r=traits.includes('runner'),c=traits.includes('climber'),s=traits.includes('swimmer');
        const chosen=features.paws
          ?(front?({mixed:'paw-mixed',claws:'paw-climber',webbed:'paw-swimmer',hooves:'paw-runner',standard:'paw-standard'})[features.paws]:(r?'paw-runner':features.paws==='mixed'?'paw-mixed':features.paws==='webbed'?'paw-swimmer':features.paws==='claws'?'paw-climber':features.paws==='hooves'?'paw-runner':'paw-standard'))
          :front?(c&&s?'paw-mixed':c?'paw-feline':r?'paw-runner':s?'paw-paddle':'paw-canine'):(r?'paw-runner':s?'paw-paddle':c?'paw-feline':'paw-canine');
        return meta[chosen]?chosen:(fallback[chosen]||a.paw);
      };
      const pawMetrics=front=>{const paw=pawKind(front),pm=meta[paw],size=paw==='paw-runner'?30:paw==='paw-paddle'?42:paw==='paw-feline'?35:34,ps=size*(.83+.17*age[1])/pm.w*(features.details?.includes('softpaws')?1.13:1),pivot=pm.p44||pm.p18;return {paw,pm,ps,pivot,footH:(pm.h-pivot[1])*ps}};
      const footH=(pawMetrics(true).footH+pawMetrics(false).footH)/2;
      const featureGrowth=opts.stage==='ascended'?1.10:opts.stage==='evolved'?1.05:1;
      // One silhouette. Both gait and proportion variants reference these fixed coordinates.
      const anchors=(stage==='baby'?{hip:[.23,.80],shoulder:[.69,.83],tail:[.08,.79],wing:[.56,.70]}:stage==='juvenile'?{hip:[.23,.78],shoulder:[.70,.80],tail:[.075,.77],wing:[.55,.70]}:stage==='adolescent'?{hip:[.23,.78],shoulder:[.70,.76],tail:[.075,.755],wing:[.55,.665]}:{hip:[.23,.77],shoulder:[.70,.73],tail:[.075,.755],wing:[.55,.665]});
      // The femur originates at the center of the existing rump, not in front of it.
      anchors.hip[0]-=.095;anchors.hip[1]+=.008;anchors.shoulder[0]+=.014;
      const ax=anchors.hip[0]*bw,fx=anchors.shoulder[0]*bw,hy=anchors.hip[1]*bh,fy=anchors.shoulder[1]*bh;
      const ankleY=ground-footH,frontLen=a.frontLength*age[1]*featureGrowth*(swimming?.53:1),rearLen=a.rearLength*age[1]*featureGrowth*(swimming?.54:1);
      const ang=clamp((rearLen-frontLen-(fy-hy))/Math.max(1,fx-ax),-.11,.11)+(jumping?-.13*Math.cos(t/2):running?.047*Math.sin(t):swimming?-.05+.02*Math.sin(t):moving?.012*Math.sin(t):0),cos=Math.cos(ang),sin=Math.sin(ang);
      const bob=running?Math.sin(t*2)*4+5:swimming?Math.sin(t)*2-14:flying?Math.sin(t)*4+22:moving?Math.cos(t*2)*1.4:Math.sin(phase)*.45;
      const x0=(WIDTH-bw)/2+23+idleShift, y0=ankleY-(frontLen+rearLen)/2-(hy+fy)/2-bob;
      const center=[x0+bw/2,y0+bh/2];
      const T=(x,y)=>{const xx=x-bw/2,yy=y-bh/2;return [center[0]+xx*cos-yy*sin,center[1]+xx*sin+yy*cos]};
      const at=n=>T(anchors[n][0]*bw,anchors[n][1]*bh);
      const rootRear=at('hip'),rootFront=at('shoulder'),tailRoot=at('tail'),wingRoot=at('wing');
      const diagnostic=[];
      // A single tail root, including the combined climber-swimmer shape.
      const tm=meta[a.tail],tailScale=(a.tail==='tail-mixed'?145:a.tail==='tail-climber'?135:a.tail==='tail-swimmer'?138:122)/tm.w*(.68+.32*age[2])*featureGrowth*(features.tail==='horsehair'?1.14:1);
      const tailPivot=tm.p94x;
      const tailLength=features.details?.includes('bobtail')?.58:features.details?.includes('longtail')?1.23:1,tailFluff=features.details?.includes('plumetail')?1.36:1;
      drawPart(ctx,a.tail,tailRoot,tailPivot,tailScale*tailLength,tailScale*a.tailY*tailFluff*(tailLength<1?.82:1),swimming?.17*Math.sin(t-.9):moving?.065*Math.sin(t-.9):-.11+.033*Math.sin(phase),hue,neutral);
      function wing(far){
        if(!a.wing)return;
        const wm=meta.wing,wingFactor=features.back==='greatwing'?1.23:features.back==='downforce'?.53:features.back==='ornamental'?.36:1,root=[wingRoot[0]+(far?-1:3),wingRoot[1]-(far?7:0)],sc=(far?.50:.55)*age[2]*(relax?.90:1)*wingFactor*featureGrowth;
        const angle=(far?.22:-.08)+(flying?.32*Math.sin(t):moving?.045*Math.sin(t):-.37+.022*Math.sin(phase));
        drawPart(ctx,'wing',root,[wm.p94x[0]-6,wm.p94x[1]+9],sc,sc*(relax?.88:1),angle,hue,neutral,far);
        diagnostic.push({n:far?'far wing':'near wing',p:root});
      }
      // Each full leg is skinned across two connected bones. Continuous horizontal
      // strips preserve the painted joint and knee shading, rather than pasting
      // two hard-outlined upper/lower pieces next to one another.
      function leg(front,far){
        const name=front?a.front:a.rear,m=meta[name],src=tinted(name,hue,neutral,far,!far);
        const {paw,pm,ps,pivot,footH}=pawMetrics(front),localAnkleY=ground-footH;
        const base=front?rootFront:rootRear,root=[base[0]+(far?(front?7:-8):0),base[1]+(far?-4:0)];
        const widthScale=.55*(236/m.h)*(front?a.frontWidth:a.rearWidth)*(far?.94:1);
        const p0=m.p18,p1=m.p64,p2=m.p86,cut=Math.min(m.h,Math.round(p2[1]+m.h*.035));
        const off=running?(front?(far?.65:.53):(far?.12:0)):(front?(far?.75:.25):(far?.50:0)),cycle=t+off*2*Math.PI;
        const [swing,lift]=step(off,front);
        // Support the torso on the paw pads, not on the tips of the toes.
        // Stagger opposite-side feet in opposite directions for a four-point stance.
        const padOffset=(pm.w*.54-pivot[0])*ps;
        const runner=traits.includes('runner'),jumper=traits.includes('jumper'),climber=traits.includes('climber'),swimmer=traits.includes('swimmer');
        // Hind paws remain behind the hips; feet never converge beneath the belly.
        const rearSet=runner?4:jumper?6:climber?4:swimmer?3:5;
        const rest=front?-padOffset-1:-padOffset-(swimming?6:rearSet);
        const spread=far?(front?12:-8):(front?-5:2);
        const footX=root[0]+rest+spread+swing-(swimming?(front?14:19):0)-idleShift;
        const footY=swimming?Math.max(root[1]+15,root[1]+(front?43:35)*age[1]-lift*.55-(far?3:0)):localAnkleY-(far?4:0)-lift-(flying?14:0);
        const elbow=front?(relax?(runner?-2:climber?-8:-5):(climber?-13:runner?-4:-8)):0;
        const knee=[root[0]+elbow+swing*.38-lift*.18,lerp(root[1],footY,swimming?.48:.57)];
        const ankle=[footX,footY];
        // Three distinct hind bones: thigh moves forward, hock turns back,
        // metatarsus returns toward the ground. Root/foot remain attached.
        const stifle=front?null:[root[0]+(jumper?7:runner?2:climber?4:swimmer?3:3)+swing*.22+lift*.08,lerp(root[1],footY,swimming?.30:.36)];
        const hock=front?knee:[footX-(jumper?7:runner?3:climber?5:swimmer?3:5)+lift*.09,lerp(root[1],footY,swimming?.64:.73)];
        const points=front?[p0,p1,p2]:[p0,m.p44,p1,p2],targets=front?[root,knee,ankle]:[root,stifle,hock,ankle];
        function map(y){
          let j=0;while(j<points.length-2&&y>points[j+1][1])j++;const p=points[j],q=points[j+1],u=(y-p[1])/Math.max(1,q[1]-p[1]);
          const X=lerp(p[0],q[0],u),ty=lerp(targets[j][1],targets[j+1][1],u),tx=lerp(targets[j][0],targets[j+1][0],u);
          const ws=widthScale*(!front&&!far?1+.20*(1-smooth(.31,.59,y/m.h)):1);
          return [tx-X*ws,ty,ws];
        }
        // Pixel-sized strips make one continuous deforming skin.
        for(let y=far&&!front?Math.round(m.h*.30):0;y<cut;y++){
          const q=map(y),r=map(y+1),dh=r[1]-q[1];if(dh<=0)continue;
          ctx.drawImage(src,0,y,m.w,1,q[0],q[1],m.w*q[2],dh+.55);
        }
        // Paw cuff overlaps the ankle. Claw + webbing is a single blended anatomy.
        drawPart(ctx,paw,ankle,pivot,ps*(far?.94:1),ps,swimming?-.32*Math.sin(cycle):moving?-.09*Math.sin(cycle):0,hue,neutral,far,true);
        if(front&&!far&&features.details?.includes('armfins')){
          const color=hsl(hue,.42,.52).map(Math.round);ctx.fillStyle='rgba('+color.join(',')+',.80)';ctx.strokeStyle='rgba(57,76,72,.45)';ctx.lineWidth=1.1;
          ctx.beginPath();ctx.moveTo(knee[0]-3,knee[1]-5);ctx.quadraticCurveTo(knee[0]-16,knee[1]-8,knee[0]-14,knee[1]+(swimming?17:10));ctx.quadraticCurveTo(knee[0]-7,knee[1]+8,knee[0]+1,knee[1]+4);ctx.closePath();ctx.fill();ctx.stroke();
        }
        diagnostic.push({n:(front?'front':'rear')+(far?' far':' near'),p:root,knee:hock,stifle,ankle});
      }
      wing(true);leg(false,true);leg(true,true);
      ctx.save();ctx.translate(center[0],center[1]);ctx.rotate(ang);ctx.drawImage(tinted(bodyName,hue,neutral),-bw/2,-bh/2,bw,bh);ctx.restore();
      leg(false,false);leg(true,false);wing(false);
      if(features.details?.includes('mane')){
        const root=T(bw*.67,bh*.48),color=hsl(hue,.43,.44).map(Math.round);
        ctx.strokeStyle='rgba('+color.join(',')+',.78)';ctx.lineCap='round';ctx.lineWidth=3.5;
        for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(root[0]+i*2,root[1]+i*4);ctx.quadraticCurveTo(root[0]-9-i*2,root[1]+11+i*4,root[0]-8-i*3,root[1]+20+i*3);ctx.stroke();}
      }
      if(features.details?.includes('tuft')||features.details?.includes('eartips')){
        const c=hsl(hue,.37,.56).map(Math.round);ctx.strokeStyle='rgba('+c.join(',')+',.75)';ctx.lineWidth=2.4;ctx.lineCap='round';
        const root=features.details.includes('eartips')?T(bw*.80,bh*.17):T(bw*.80,bh*.73);
        for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(root[0]+i*2,root[1]+i);ctx.lineTo(root[0]+3+i*3,root[1]+(features.details.includes('eartips')?-5:7));ctx.stroke();}
      }
      if(features.back==='fins'){const root=wingRoot,color=hsl(hue,.35,.53).map(Math.round);ctx.fillStyle='rgba('+color.join(',')+',.80)';ctx.beginPath();ctx.moveTo(root[0]-8,root[1]);ctx.quadraticCurveTo(root[0]-19,root[1]-22,root[0]-30,root[1]-24);ctx.lineTo(root[0]-19,root[1]);ctx.closePath();ctx.fill();}
      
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

