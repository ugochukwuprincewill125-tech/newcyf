const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', headless: true });
  const base='http://127.0.0.1:3000';
  const snap = async (page,name)=>{ await page.screenshot({ path: `C:\\Users\\USER\\AppData\\Local\\Temp\\opencode\\${name}.png`, fullPage: false }); };
  const result = {pages:{}, consoleErrors:[], pageErrors:[], apiBad:[]};

  const ctx = await browser.newContext({ viewport:{width:1365,height:900} });
  const page = await ctx.newPage();
  page.on('pageerror',e=>result.pageErrors.push(String(e).slice(0,300)));
  page.on('console',m=>{ if(m.type()==='error') result.consoleErrors.push(m.text().slice(0,300)); });
  page.on('requestfailed',r=>{ if(r.url().includes('/api/')) result.apiBad.push(`FAIL ${r.method()} ${r.url()} :: ${r.failure()?.errorText}`); });
  page.on('response',r=>{ if(r.status()>=400 && r.url().includes('/api/')) result.apiBad.push(`${r.status()} ${r.request().method()} ${r.url()}`); });

  await page.goto(base+'/login',{waitUntil:'networkidle',timeout:30000});
  await page.fill('#login-email','smokemember@example.com');
  await page.fill('#login-password','Passw0rd!123');
  await page.locator('button[type="submit"]').click();
  await page.waitForTimeout(3000);
  result.pages.memberLogin = {url: page.url(), ok: page.url().includes('/dashboard')};
  await snap(page,'final-member-login');

  const checks = [['dashboard','/dashboard'],['attendance','/dashboard/attendance'],['games','/dashboard/games'],['directory','/dashboard/directory'],['profile','/dashboard/profile'],['notifications','/dashboard/notifications'],['spiritual','/dashboard/spiritual']];
  for (const [name,path] of checks){
    await page.goto(base+path,{waitUntil:'domcontentloaded',timeout:30000});
    await page.waitForTimeout(1500);
    const body=(await page.locator('body').innerText()).replace(/\s+/g,' ').slice(0,250);
    result.pages[name] = {url:page.url(), boundary: body.includes('Something went wrong'), blank: body.trim().length < 20, snippet: body};
    await snap(page,`final-${name}`);
  }

  await page.goto(base+'/dashboard/attendance',{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForTimeout(1500);
  const attText=(await page.locator('body').innerText()).replace(/\s+/g,' ');
  result.pages.attendanceDetail = {hasHistory: attText.toLowerCase().includes('smoke sunday'), hasSession: attText.includes('Smoke Sunday'), snippet: attText.slice(0,500)};
  await snap(page,'final-attendance');

  await page.goto(base+'/dashboard/games',{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForTimeout(2500);
  const gamesText=(await page.locator('body').innerText()).replace(/\s+/g,' ');
  result.pages.gamesDetail = {hasPuzzle: gamesText.includes('Faith Puzzle'), hasLeaderboard: gamesText.toLowerCase().includes('leaderboard'), hasWordSearch: gamesText.toLowerCase().includes('word search'), boundary: gamesText.includes('Something went wrong'), snippet: gamesText.slice(0,700)};
  await snap(page,'final-games');

  const play = page.getByRole('button', {name:/play puzzle/i}).first();
  if(await play.count()){
    await play.click(); await page.waitForTimeout(1200);
    const inputs = page.locator('input[type="text"]');
    const n = await inputs.count();
    for(let i=0;i<n;i++){ try{ await inputs.nth(i).fill('NOAH'); }catch{} }
    await snap(page,'final-puzzle-open');
    const submit = page.getByRole('button',{name:/submit|check|finish/i}).first();
    if(await submit.count()){ await submit.click(); await page.waitForTimeout(2000); await snap(page,'final-puzzle-submitted'); }
    result.pages.puzzleSubmit = {snippet:(await page.locator('body').innerText()).replace(/\s+/g,' ').slice(0,500)};
  } else {
    result.pages.puzzleSubmit = {skipped:true, reason:'no play button'};
  }

  await page.goto(base+'/dashboard/games',{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForTimeout(2000);
  result.pages.gamesAfterSubmit = {snippet:(await page.locator('body').innerText()).replace(/\s+/g,' ').slice(0,700)};
  await snap(page,'final-games-after');

  const navSeq=['/dashboard','/dashboard/attendance','/dashboard/games','/dashboard/profile','/dashboard/notifications','/dashboard'];
  let white=false;
  for(const p of navSeq){ await page.goto(base+p,{waitUntil:'domcontentloaded',timeout:30000}); await page.waitForTimeout(350); const t=(await page.locator('body').innerText()).trim(); if(t.length<10 || t.includes('Something went wrong')) white=true; }
  result.pages.navCheck = {whiteScreenOrBoundary: white, finalUrl: page.url()};
  await ctx.close();

  const ctx2 = await browser.newContext({ viewport:{width:1365,height:900} });
  const page2 = await ctx2.newPage();
  page2.on('pageerror',e=>result.pageErrors.push('ADMIN:'+String(e).slice(0,300)));
  page2.on('response',r=>{ if(r.status()>=400 && r.url().includes('/api/')) result.apiBad.push(`ADMIN ${r.status()} ${r.request().method()} ${r.url()}`); });
  await page2.goto(base+'/login',{waitUntil:'networkidle',timeout:30000});
  await page2.fill('#login-email','smokeadmin@example.com');
  await page2.fill('#login-password','Passw0rd!123');
  await page2.locator('button[type="submit"]').click();
  await page2.waitForTimeout(3000);
  result.pages.adminLogin = {url: page2.url()};
  await page2.goto(base+'/admin',{waitUntil:'domcontentloaded',timeout:30000});
  await page2.waitForTimeout(2000);
  const adminText=(await page2.locator('body').innerText()).replace(/\s+/g,' ');
  result.pages.admin = {url:page2.url(), boundary: adminText.includes('Something went wrong'), hasStats: adminText.includes('Members'), hasUsers: adminText.includes('Users'), hasSessions: adminText.includes('Create Attendance Session'), snippet: adminText.slice(0,700)};
  await snap(page2,'final-admin');
  const sel = page2.locator('select').nth(1);
  if(await sel.count()>0 && await sel.locator('option').count()>1){ await sel.selectOption({index:1}); await page2.waitForTimeout(1500); await snap(page2,'final-admin-records'); result.pages.adminRecords={snippet:(await page2.locator('body').innerText()).replace(/\s+/g,' ').slice(0,500)}; }
  await ctx2.close();

  const ctx3 = await browser.newContext({ viewport:{width:1365,height:900} });
  const page3 = await ctx3.newPage();
  for(const p of ['/', '/about','/events','/families','/announcements','/resources','/contact']){
    await page3.goto(base+p,{waitUntil:'domcontentloaded',timeout:30000}); await page3.waitForTimeout(500);
    const t=(await page3.locator('body').innerText()).trim();
    result.pages['public:'+p] = {ok: t.length>30 && !t.includes('Something went wrong'), url: page3.url()};
  }
  await snap(page3,'final-public-contact');
  await ctx3.close();

  result.consoleErrors = result.consoleErrors.filter(x=>!x.includes('favicon') && !x.includes('DevTools') && !x.includes('React Router Future Flag'));
  result.apiBad = result.apiBad.filter(x=>!x.includes('favicon') && !x.includes('hot-update'));
  console.log(JSON.stringify(result));
  await browser.close();
})().catch(e=>{ console.error('SCRIPT_ERR', e); process.exit(1); });
