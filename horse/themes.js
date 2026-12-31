// Appearance is separate from progression. Existing saves need no migration.
export const THEMES={woodland:'Woodland Lodge',crystal:'Crystal League',journal:'Adventurer’s Journal'};
const labels={page:'Background',paper:'Panels',ink:'Text',accent:'Primary buttons',wash:'Secondary buttons',line:'Borders',gold:'Highlights',progress:'XP & progress'};
export const PALETTES={
 forest:{name:'Enchanted Forest',page:'#efe8d5',paper:'#fff9e9',ink:'#2c4236',accent:'#365b43',wash:'#dce2c4',line:'#b3a37a',gold:'#d6a74c',progress:'#60936e'},
 lavender:{name:'Lavender Grove',page:'#eee8f5',paper:'#fffaff',ink:'#413651',accent:'#69508f',wash:'#e0d6ed',line:'#b9a8cd',gold:'#c089b7',progress:'#9473bd'},
 autumn:{name:'Autumn Harvest',page:'#f2e2cb',paper:'#fff5df',ink:'#563c2d',accent:'#92502e',wash:'#efd5b4',line:'#c79d72',gold:'#e7b04d',progress:'#bd793e'},
 ocean:{name:'Ocean Sanctuary',page:'#dceef0',paper:'#f4fcfc',ink:'#244752',accent:'#286b79',wash:'#c9e3e8',line:'#85b4bd',gold:'#e1b867',progress:'#45a3a7'},
 moonlight:{name:'Moonlit Meadow',page:'#171c32',paper:'#222a45',ink:'#f0f0ff',accent:'#8ce3d5',wash:'#303d62',line:'#56648b',gold:'#ffd47c',progress:'#8ce3d5'}
};
const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return c[0]*.2126+c[1]*.7152+c[2]*.0722};
const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
const on=h=>contrast(h,'#ffffff')>=contrast(h,'#17251e')?'#ffffff':'#17251e';
const mix=(a,b,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');
const readable=(fg,bg)=>contrast(fg,bg)>=4.5?fg:on(bg);
const clean=(raw,base=PALETTES.forest)=>Object.fromEntries(Object.keys(labels).map(k=>[k,hex(raw?.[k])?raw[k]:base[k]]));
export function appearance(settings){
 const raw=settings?.appearance||{},theme=Object.hasOwn(THEMES,raw.theme)?raw.theme:'woodland',saved=Array.isArray(raw.saved)?raw.saved.filter(x=>typeof x?.id==='string'&&typeof x.name==='string').slice(0,12).map(x=>({id:x.id,name:x.name.slice(0,28),colors:clean(x.colors)})):[];
 const palette=Object.hasOwn(PALETTES,raw.palette)||raw.palette==='custom'||saved.some(x=>x.id===raw.palette)?raw.palette:'forest';
 const custom=clean(raw.custom,PALETTES.forest);
 const colors=clean(PALETTES[palette]||saved.find(x=>x.id===palette)?.colors||custom);
 return {theme,palette,custom,saved,colors};
}
export function applyAppearance(settings,root=document.documentElement){
 const a=appearance(settings),c=a.colors,ink=readable(c.ink,c.paper),headerBg=c.accent,headerInk=on(headerBg),dark=lum(c.paper)<.25;
 root.dataset.theme=a.theme;root.dataset.palette=a.palette;root.dataset.appearance=dark?'dark':'light';
 const v={page:c.page,'page-ink':readable(c.ink,c.page),paper:c.paper,ink,muted:readable(mix(ink,c.paper,.22),c.paper),accent:c.accent,'accent-text':readable(c.accent,c.paper),'button-ink':headerInk,wash:c.wash,'wash-ink':readable(c.ink,c.wash),soft:mix(c.wash,c.paper,.45),line:c.line,gold:c.gold,'gold-ink':on(c.gold),progress:c.progress,'header-bg':headerBg,'header-ink':headerInk,'frame-dark':mix(c.line,'#392c23',.48),'frame-light':mix(c.line,c.gold,.3)};
 for(const [key,val] of Object.entries(v))root.style.setProperty('--'+key,val);
 root.style.colorScheme=dark?'dark':'light';
 return a;
}
const options=(items,value)=>items.map(([v,n])=>'<option value="'+escape(v)+'"'+(v===value?' selected':'')+'>'+escape(n)+'</option>').join('');
export function appearancePanel(settings){
 const a=appearance(settings),paletteList=[...Object.entries(PALETTES).map(([k,v])=>[k,v.name]),...a.saved.map(x=>[x.id,x.name]),['custom','Custom colors']];
 return '<section class="panel appearance-panel"><h2>Game appearance</h2><label>Interface theme<select data-appearance="theme">'+options(Object.entries(THEMES),a.theme)+'</select></label><label>Color palette<select data-appearance="palette">'+options(paletteList,a.palette)+'</select></label><div class="palette-swatch" aria-label="Palette preview">'+Object.entries(a.colors).map(([k,v])=>'<span title="'+labels[k]+'" style="background:'+v+'"></span>').join('')+'</div><details'+(a.palette==='custom'?' open':'')+'><summary>Customize colors</summary><div class="color-editor">'+Object.entries(labels).map(([k,l])=>'<label>'+l+'<input type="color" data-appearance-color="'+k+'" value="'+a.colors[k]+'"></label>').join('')+'</div><div class="palette-save"><input id="palette-name" maxlength="28" placeholder="Name your color palette" aria-label="Custom palette name"><button type="button" data-appearance-action="save">Save palette</button></div>'+(a.saved.some(s=>s.id===a.palette)?'<button type="button" class="secondary" data-appearance-action="delete">Delete saved palette</button>':'')+'</details><button type="button" class="secondary" data-appearance-action="reset">Restore appearance defaults</button></section>';
}
export function updateAppearance(settings,field,value){
 const a=appearance(settings);
 if(field==='theme'&&Object.hasOwn(THEMES,value))a.theme=value;
 else if(field==='palette'&&(Object.hasOwn(PALETTES,value)||a.saved.some(x=>x.id===value)||value==='custom')){if(value==='custom'&&a.palette!=='custom')a.custom={...a.colors};a.palette=value;}
 else if(Object.hasOwn(labels,field)&&hex(value)){a.custom={...a.colors,[field]:value};a.palette='custom';}
 settings.appearance={theme:a.theme,palette:a.palette,custom:a.custom,saved:a.saved};
}
export function appearanceAction(settings,action,name){
 const a=appearance(settings);
 if(action==='reset'){settings.appearance={theme:'woodland',palette:'forest',custom:a.custom,saved:a.saved};return;}
 if(action==='delete'){a.saved=a.saved.filter(x=>x.id!==a.palette);a.palette='forest';}
 if(action==='save'){const label=String(name||'').trim().slice(0,28);if(!label)throw Error('Give your palette a name first.');const old=a.saved.find(x=>x.name.toLowerCase()===label.toLowerCase());if(!old&&a.saved.length>=12)throw Error('Delete an old palette before saving another.');const id=old?.id||'saved-'+Date.now().toString(36);a.saved=[...a.saved.filter(x=>x.id!==id),{id,name:label,colors:{...a.colors}}];a.palette=id;}
 settings.appearance={theme:a.theme,palette:a.palette,custom:a.custom,saved:a.saved};
}
