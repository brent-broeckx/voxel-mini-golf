import assert from 'node:assert/strict'
import {chromium} from 'playwright'

const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH,
  args:['--enable-unsafe-swiftshader']
})
try {
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(process.env.GOLF_URL || 'http://localhost:5186')
  const shoot=async (dx,dy)=>{
    await page.mouse.move(450,400)
    await page.mouse.down()
    await page.mouse.move(450+dx,400+dy)
    assert.match(await page.innerText('#instruction'),/Power/)
    await page.mouse.up()
    await page.waitForSelector('dialog[open]',{timeout:18000})
    assert.equal(await page.innerText('h2'),'Hole in one!')
    assert.equal(await page.innerText('#strokes'),'1')
  }
  await page.waitForSelector('#name:not(:empty)')
  await shoot(144,-65)
  await page.click('#confirm')
  assert.equal(await page.innerText('#name'),'Turbo Trail')
  await page.click('#next')
  await shoot(116,-30)
  await page.click('#close')
  await page.click('#prev')
  await page.click('#build')
  await page.click('#clear')
  await page.click('#test')
  assert.match(await page.innerText('#toast'),/tee/)
  const cell=async offset=>{
    const scale=(800-85-150)/9.5
    await page.mouse.click(640+offset*scale*.922,367.5-offset*scale*.242)
  }
  for(let i=-2;i<=2;i++)await cell(i)
  await page.locator('#tools button').filter({hasText:'Tee'}).click()
  await cell(-2)
  await page.locator('#tools button').filter({hasText:'Cup'}).click()
  await cell(2)
  await page.selectOption('select','4')
  await page.click('#play')
  await page.click('#prev')
  await page.click('#build')
  assert.equal(await page.inputValue('select'),'2')
  await page.click('#play')
  await page.click('#next')
  await page.click('#build')
  assert.equal(await page.inputValue('select'),'4')
  await page.click('#test')
  await shoot(101,-27)
  await page.click('#confirm')
  await page.click('#share')
  const url=await page.inputValue('input')
  assert.match(url,/#putt1-4\d{117}$/)
  const other=await browser.newPage({viewport:{width:390,height:844}})
  other.on('pageerror',error=>errors.push(error.message))
  await other.goto(url)
  await other.waitForSelector('#name:not(:empty)')
  assert.equal(await other.innerText('#name'),'Shared hole')
  assert.equal(await other.innerText('#par'),'4')
  await other.mouse.move(100,380)
  await other.mouse.down()
  await other.mouse.move(175,360)
  await other.mouse.up()
  await other.waitForSelector('dialog[open]',{timeout:18000})
  assert.equal(await other.innerText('h2'),'Hole in one!')
  assert.deepEqual(errors,[])
  console.log('Opening hole, progression, editor, playtest and shared mobile hole passed')
} finally {
  await browser.close()
}
