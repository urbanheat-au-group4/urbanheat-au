// Verify the presentation against the real packaged dashboard, not fabricated data.
const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const base=process.env.URBANHEAT_URL||'http://127.0.0.1:8001/';
    assert.equal((await page.goto(new URL('presentation.html',base).href)).status(),200);
    await page.waitForFunction(()=>window.UrbanHeatPresentation);
    const slides=await page.evaluate(()=>window.UrbanHeatPresentation.getSlides());
    assert.equal(slides.length,11);assert.equal(slides.at(-1).time,'8:00–12:00');
    for(const [i,metric,tab] of [[2,'annual_average_max_c','overview'],[3,'hottest_day_c','overview'],[4,'annual_average_max_c','compare'],[5,'annual_average_max_c','historical']]){
      await page.evaluate(n=>window.UrbanHeatPresentation.show(n),i);
      await page.waitForFunction(()=>document.querySelector('#demo-status').textContent.startsWith('Live dashboard ready'),{},{timeout:20000});
      const frame=page.frameLocator('#live');
      assert.equal(await frame.locator('#metric').inputValue(),metric);
      assert.equal(await frame.locator('#tab-'+tab).getAttribute('aria-selected'),'true');
      if(i===4)assert.equal(await frame.locator('#compare-3').inputValue(),'hobart');
    }
    await page.evaluate(()=>window.UrbanHeatPresentation.show(10));
    assert.match(await page.locator('h1').innerText(),/Questions/);
    assert.deepEqual(errors,[]);
    console.log('PASS: 8-minute presentation and four live demo scenes, followed by Q&A');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
