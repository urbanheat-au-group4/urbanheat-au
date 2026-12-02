// Test daily-chart rendering using labelled synthetic fixtures, not weather evidence.
const {chromium} = require('@playwright/test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

async function main() {
  const browser = await chromium.launch({headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/static/daily/*.json', async route => {
      const id = new URL(route.request().url()).pathname.split('/').pop().replace('.json','');
      const days = Array.from({length:365}, (_, i) => {
        const date = new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10);
        return [date, 30 + i % 7, 15 + i % 5];
      });
      await route.fulfill({json:{id,name:'Synthetic test location '+id,model:'era5',days}});
    });
    await page.goto(process.env.URBANHEAT_URL || 'http://127.0.0.1:8000/');
    await page.waitForFunction(() => document.querySelector('#place').options.length > 1);
    const ids = await page.locator('#place option').evaluateAll(options => options.map(o=>o.value).filter(Boolean));
    await page.locator('#place').selectOption(ids[0]);
    await page.locator('#tab-historical').click();
    const chart = page.locator('#daily-chart');
    await chart.waitFor({state:'visible'});
    await page.waitForFunction(() => document.querySelector('#daily-chart')?.textContent.includes('Temperature (°C)'));
    assert.match(await page.locator('#daily-legend').innerText(), /Daily maximum.*Daily minimum/s);
    assert.match(await chart.textContent(), /Temperature \(°C\).*Date/s);
    assert.match(await page.locator('#daily-reading').innerText(), /high 30 °C, low 15 °C/);
    for (const width of [1440,390]) {
      await page.setViewportSize({width,height:900});
      await page.waitForFunction(() => {
        const chart = document.querySelector('#daily-chart');
        return Math.abs(chart.viewBox.baseVal.width-chart.clientWidth) <= 2;
      });
      const dimensions = await chart.evaluate(el => ({
        chart:el.clientWidth, plot:el.parentElement.clientWidth,
        viewBox:el.viewBox.baseVal.width
      }));
      assert.ok(dimensions.chart >= dimensions.plot-2);
      assert.ok(Math.abs(dimensions.chart-dimensions.viewBox)<=2);
      assert.ok(await chart.locator('text').count() >= 5);
      const output = path.join(__dirname,'..','artifacts','national-map');
      fs.mkdirSync(output,{recursive:true});
      await chart.screenshot({path:path.join(output,'daily-fixture-'+width+'.png')});
    }
    await page.locator('[data-daily-range="month"]').click();
    assert.equal(await page.locator('#daily-start').inputValue(),'2025-12-01');
    assert.match(await page.locator('#daily-status').innerText(),/31 days/);
    await page.locator('#daily-day').fill('2025-12-02');
    await page.locator('#daily-day').dispatchEvent('change');
    assert.match(await page.locator('#daily-reading').innerText(),/2025-12-02/);
    await page.locator('.daily-temperatures details summary').click();
    const table = page.locator('#daily-values');
    await page.waitForFunction(() => document.querySelectorAll('#daily-values tbody tr').length === 31);
    assert.ok(await table.evaluate(el => el.scrollHeight > el.clientHeight), 'Daily table must have scrollable rows');
    await table.focus();
    assert.ok(await table.evaluate(el => document.activeElement === el));
    await table.press('End');
    await page.waitForFunction(() => document.querySelector('#daily-values').scrollTop > 0);
    assert.deepEqual(errors,[]);
    console.log('PASS: daily chart axes, legends, responsive width, and exact date inspection (synthetic fixture)');
  } finally {
    await browser.close();
  }
}
main().catch(error => {console.error(error);process.exitCode=1;});
