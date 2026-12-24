import {test,expect} from '@playwright/test'
test('overview and invalid links',async({page})=>{
 await page.goto('/#S99')
 await expect(page.getByRole('alert')).toBeVisible()
 for(const [width,height] of [[340,680],[390,844],[520,920],[844,390],[1366,768]]){
 await page.setViewportSize({width,height})
 expect(await page.evaluate(()=>document.body.scrollWidth)).toBeLessThanOrEqual(width)
 }
 await page.goto('/#S01')
 await page.reload()
 await page.getByRole('button',{name:'Enquire'}).click()
 await expect(page.getByText('Request alternatives',{exact:true})).toBeVisible()
})
test('plot belongs to list, calculator and share URL',async({page})=>{
 await page.goto('/')
 await page.getByRole('button',{name:'Explore estate plan'}).click()
 await page.getByRole('button',{name:'List',exact:true}).click()
 await page.getByRole('button',{name:/L05/}).first().click()
 await page.keyboard.press('Escape')
 await page.getByRole('button',{name:'Payment calculator'}).click()
 await expect(page.getByRole('dialog')).toContainText('KSh 13,500,000')
 await page.keyboard.press('Escape')
 await page.getByRole('button',{name:'Share',exact:true}).click()
 await expect(page.getByRole('textbox')).toHaveValue(/#L05$/)
})
test('walkthrough and all exterior cameras',async({page})=>{
 await page.goto('/')
 await page.getByRole('button',{name:'360° walkthrough'}).click()
 if(process.env.NEXT_PUBLIC_LOCAL_MEDIA==='true'){
 await page.getByLabel('Previous stop').click()
 await expect(page.getByRole('dialog')).toContainText('12 / 12')
 await page.getByLabel('Next stop').click()
 await expect(page.getByRole('dialog')).toContainText('1 / 12')
 await page.getByText('3D exterior').click()
 }
 await expect(page.locator('canvas')).toBeVisible()
 await expect(page.locator('.fallback')).toHaveCount(0,{timeout:12000})
 await page.getByLabel('Full screen').click()
 for(const value of ['Front','Garden','Rear','Above','Poolside'])await page.getByLabel('Camera view').selectOption(value)
 await page.getByRole('button',{name:'Spin'}).click()
 await page.getByRole('button',{name:'Reset'}).click()
 await page.keyboard.press('Escape')
 await expect(page.getByLabel('Full screen')).toBeFocused()
})
