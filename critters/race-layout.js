// A race uses one real, measured arena viewport. Full-size lanes are the
// largest readable equal lanes that can fit above the controls and stats;
// Focus retains its 2:1 lane ratio. No layout clips or scrolls the canvas.
export function raceArenaHeight({cardHeight, width, chromeHeight, footerHeight, gap=0, units, mode='full', wide=false}){
 const height=Math.max(0,Number(cardHeight)||0),w=Math.max(0,Number(width)||0),lanes=Math.max(1,Number(units)||1);
 const remaining=Math.max(0,height-chromeHeight-footerHeight-gap*(wide?1:2));
 const wantedStats=wide?0:mode==='fit'?Math.min(210,Math.max(66,height*.28)):Math.min(120,Math.max(45,height*.16));
 // On short screens the arena and stats can share what remains, instead of
 // forcing the wallet/exit underneath the navigation bar.
 const reserve=Math.min(wantedStats,Math.max(0,remaining-48));
 const capacity=Math.max(0,remaining-reserve);
 const few=lanes<=2.1;
 const base=mode==='fit'?Math.max(45,Math.min(104,w*(wide?.15:.18))):few?Math.max(100,Math.min(208,w*(wide?.29:.43))):Math.max(68,Math.min(wide?152:116,w*(wide?.19:.25)));
 const desired=mode==='fit'?Math.max(136,base*lanes):base*lanes;
 const limit=wide?(mode==='fit'?height*.46:capacity):height*(mode==='fit'?.35:mode==='focus'?.48:.53);
 return Math.max(1,Math.floor(Math.min(capacity,limit,desired)));
}

export function mountRaceSizer(card,{mode,units}){
 const frame=card.querySelector('.game-arena-frame'),watch=card.querySelector('.race-watch'),footer=card.querySelector('.race-actionbar');
 const win=card.ownerDocument?.defaultView;
 if(!frame||!watch||!footer||!win?.getComputedStyle)return ()=>{};
 let last=0,observer,scheduled=0,disposed=false;
 const px=value=>parseFloat(value)||0;
 const measure=()=>{
   scheduled=0;
   if(disposed)return;
   const style=win.getComputedStyle(card);
   // The watch contains both the frame and the stable top/controls/HUD; its
   // measured height minus the actual current frame gives the real chrome.
   const cardHeight=Math.max(0,card.clientHeight-px(style.paddingTop)-px(style.paddingBottom));
   const chromeHeight=Math.max(0,watch.offsetHeight-frame.offsetHeight);
   const height=raceArenaHeight({cardHeight,width:frame.clientWidth,chromeHeight,footerHeight:footer.offsetHeight,gap:px(style.rowGap),units,mode,wide:style.display==='grid'});
   if(height!==last){frame.style.setProperty('--arena-height',height+'px');last=height;}
 };
 const schedule=()=>{if(!disposed&&!scheduled)scheduled=win.requestAnimationFrame(measure);};
 // Measure synchronously before starting the canvas, then reflow on rotation,
 // fullscreen, navigation/safe-area changes, or wrapped controls.
 measure();
 if(typeof win.ResizeObserver==='function'){
   observer=new win.ResizeObserver(schedule);
   observer.observe(card);observer.observe(footer);
   for(const node of watch.children)if(node!==frame)observer.observe(node);
 }
 win.addEventListener('resize',schedule);
 win.visualViewport?.addEventListener('resize',schedule);
 return ()=>{disposed=true;observer?.disconnect();if(scheduled)win.cancelAnimationFrame(scheduled);win.removeEventListener('resize',schedule);win.visualViewport?.removeEventListener('resize',schedule);};
}
