// Interactive presentation driver. Enter advances, b goes back, r repeats, q exits.
const {chromium} = require('@playwright/test');
const readline = require('node:readline/promises');
const {stdin,stdout} = require('node:process');
const base = process.env.URBANHEAT_URL || 'https://urbanheat-au-group4.github.io/urbanheat-au/';
const url = process.env.URBANHEAT_PRESENTATION_URL || new URL(
  /localhost|127\.0\.0\.1/.test(new URL(base).hostname) ? 'static/presentation.html' : 'presentation.html',
  base.endsWith('/') ? base : base+'/'
).href;
(async()=>{
  const browser=await chromium.launch({headless:false,args:['--start-maximized']});
  const rl=readline.createInterface({input:stdin,output:stdout});
  try{
    const page=await browser.newPage({viewport:null});
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.UrbanHeatPresentation);
    const slides=await page.evaluate(()=>window.UrbanHeatPresentation.getSlides());
    let index=0;await page.locator('#start-clock').click();
    while(true){
      await page.evaluate(i=>window.UrbanHeatPresentation.show(i),index);
      await page.bringToFront();
      const s=slides[index];
      console.log('\n'+(index+1)+'/'+slides.length+' | '+s.time+' | '+s.title+'\nSAY: '+s.cue);
      const command=(await rl.question('Enter: next | b: back | r: repeat | q: quit > ')).trim().toLowerCase();
      if(command==='q')break;
      if(command==='b')index=Math.max(0,index-1);
      else if(command!=='r')index=Math.min(slides.length-1,index+1);
    }
  }finally{rl.close();await browser.close();}
})().catch(e=>{console.error('Presentation could not start:',e.message);process.exitCode=1;});
