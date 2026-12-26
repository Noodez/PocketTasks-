const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||chromium.executablePath(),headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:412,height:915},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/#hybrids');
 await page.locator('[data-hybrid-parent="0"]').selectOption('Arabian');await page.locator('[data-hybrid-parent="1"]').selectOption('Plains Zebra');
 await page.waitForFunction(()=>document.querySelector('.hybrid-sprite .pony')?.dataset.artLoading==='false',{},{timeout:120000});
 await page.screenshot({path:'/tmp/paper-doll-qa/hybrids-mobile.png',fullPage:true});
 for(const [first,second] of [['Moose','White-tailed Deer'],['Bactrian Camel','Llama']]){
  await page.locator('[data-hybrid-parent="0"]').selectOption(first);
  await page.locator('[data-hybrid-parent="1"]').selectOption(second);
  await page.waitForFunction(()=>document.querySelector('.hybrid-sprite .pony')?.dataset.artLoading==='false',{},{timeout:120000});
  const key=await page.locator('.hybrid-sprite .pony').getAttribute('data-pony-art');
  for(const pose of ['walk','run','jump','strokeA','stride','stand']){
   await page.locator('[data-preview-motion]').waitFor();
   await page.locator('[data-hybrid-parent="0"]').waitFor();
   await page.locator('[data-action="hybrid-pose"][data-pose="'+pose+'"]').click();
   assert.equal(await page.locator('.hybrid-sprite .pony').getAttribute('data-pony-art'),key);
   await page.waitForTimeout(250);
  }
  await page.locator('[data-action="hybrid-flag"]').click();
  const report=JSON.parse(await page.locator('#hybrid-diagnostic').inputValue());assert.equal(report.group,first==='Moose'?'Cervid':'Camelid');assert([first,second].includes(report.anatomyBreed));assert(report.heightCm>0);
 }
 await page.locator('[data-hybrid-parent="1"]').selectOption('Clydesdale');
 await page.waitForFunction(()=>document.querySelector('.hybrid-sprite .pony')?.dataset.artLoading==='false',{},{timeout:120000});
 await page.locator('[data-action="hybrid-flag"]').click();
 assert.equal(JSON.parse(await page.locator('#hybrid-diagnostic').inputValue()).group,'Equine');
 assert.deepEqual(errors,[]);console.log('Mobile Hybrids: parent selection, cross-group auto-repair, render completion, animation controls and debug report passed.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
