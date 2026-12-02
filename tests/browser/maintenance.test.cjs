const {chromium,firefox,webkit}=require(process.env.CLAMP_PLAYWRIGHT_MODULE ?? '@playwright/test');
const assert=require('node:assert/strict');
const {createServer} = require('vite');
const path=require('node:path');
const engines={
  chromium:[chromium,process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE],
  firefox:[firefox,process.env.PLAYWRIGHT_FIREFOX_EXECUTABLE],
  webkit:[webkit,process.env.PLAYWRIGHT_WEBKIT_EXECUTABLE],
};
const long='A long text that wraps a lot. '.repeat(5);
const testCases=[
  ['initial expanded',async(p)=>{ const s=await p.evaluate(t=>mount({text:t,expanded:true,maxLines:2}),long);assert.equal(s.text,long);}],
  ['changed expanded text',async(p)=>{ await p.evaluate(()=>mount({text:'previous',maxLines:2}));await p.evaluate(()=>patch({expanded:true}));const s=await p.evaluate(()=>patch({text:'replacement'}));assert.equal(s.text,'replacement');assert.equal(s.aria,'replacement');}],
  ['clear and refill',async(p)=>{ await p.evaluate(()=>mount({text:'previous',maxLines:2}));const a=await p.evaluate(()=>patch({text:''}));assert.equal(a.text,'');const b=await p.evaluate(()=>patch({text:'restored'}));assert.equal(b.text,'restored');}],
  ['missing/null async text does not throw and can fill, clear and reinitialize',async(p)=>{
    const exceptions=[];p.on('pageerror',e=>exceptions.push(e.message));
    const a=await p.evaluate(()=>mount({maxLines:2,autoResize:true}));
    assert.equal(a.text,'');assert.equal(a.observed,0);
    const b=await p.evaluate(()=>patch({text:'Loaded'}));
    assert.equal(b.text,'Loaded');assert.equal(b.observed,1);
    const c=await p.evaluate(()=>patch({text:null}));
    assert.equal(c.text,'');assert.equal(c.observed,0);
    const d=await p.evaluate(()=>patch({text:'Reloaded'}));
    assert.equal(d.text,'Reloaded');assert.equal(d.observed,1);
    assert.deepEqual(exceptions,[]);
  }],
  ['collapse with maxHeight',async(p)=>{await p.evaluate(t=>mount({text:t,maxHeight:20}),long); const expanded=await p.evaluate(()=>patch({expanded:true}));assert.equal(expanded.text,long);const s=await p.evaluate(()=>patch({expanded:false}));assert.match(s.text,/…$/); assert.equal(s.scroll,s.height);}],
  ['unobserve on disable plus empty',async(p)=>{const a=await p.evaluate(()=>mount({text:'short',autoResize:true,maxLines:2}));assert.equal(a.observed,1);const b=await p.evaluate(()=>patch({text:'',autoResize:false}));assert.equal(b.observed,0);}],
  ['unobserve on unmount',async(p)=>{const a=await p.evaluate(()=>mount({text:'short',autoResize:true,maxLines:2}));assert.equal(a.observed,1);const b=await p.evaluate(()=>unmount());assert.equal(b.observed,0);}],
  ['no spurious initial clamp-change',async(p)=>{const s=await p.evaluate(()=>mount({text:'short',maxLines:2}));assert.deepEqual(s.events,[false]);}],
  ['grapheme cut, combining marks',async(p)=>{const s=await p.evaluate(()=>mount({text:'x\u0301'.repeat(200),maxLines:1,style:{width:'120px'}}));assert.match(s.text,/^(x\u0301)+…$/u);}],
  ['grapheme cut, emoji modifier',async(p)=>{const s=await p.evaluate(()=>mount({text:'👍🏽'.repeat(60),maxLines:1,style:{width:'120px'}}));assert.match(s.text,/^(👍🏽)+…$/u);}],
  ['zero retention at start/middle',async(p)=>{const text='WWWWWWWWWWWWWW';for(const location of ['start','middle']){
    await p.goto(p.url());
    const s=await p.evaluate(({location,text})=>mount({text,location,ellipsis:'.',maxHeight:20,style:{width:'11px',wordBreak:'break-all'}}),{location,text}); assert.equal(s.text,'.');}}],
  ['maxHeight compares content box, not border box',async(p)=>{
    const s=await p.evaluate(()=>mount({text:'1234567890 1234567890',maxHeight:38,style:{border:'2px solid black'}}));
    assert.match(s.text,/…$/);
    assert.equal(s.scroll,s.clientHeight);
  }],
  ['both global registration forms',async(p)=>{
    for(const global of ['TextClamp','text-clamp']){
      await p.goto(p.url());
      const s=await p.evaluate(global=>mount({text:'short',maxLines:2},{global}),global);assert.equal(s.text,'short');
    }
  }],
  ['controlled expanded, global registration and slot',async(p)=>{ const a=await p.evaluate(t=>mount({text:t,maxLines:2},{global:'text-clamp',after:true}),long); assert.equal(a.slot,'!'); assert.match(a.text,/…$/);const b=await p.evaluate(()=>patch({expanded:true}));assert.equal(b.slot,'!');assert.equal(b.text,long);assert.deepEqual(b.expandedEvents,[]);}],
  ['ref refresh remeasures after an external width change',async(p)=>{
    const a=await p.evaluate(t=>mount({text:t,maxLines:2,style:{width:'170px'}}),long);
    const stale=await p.evaluate(()=>patch({style:{width:'90px'}}));
    assert.equal(a.text,stale.text);
    const b=await p.evaluate(()=>refresh());
    assert.ok(b.text.length<a.text.length);
  }],
  ['mutation inside a slot while the measured height stays capped',async(p)=>{
    const a=await p.evaluate(()=>mount({text:'1234567890 1234567890', maxHeight:40, style:{minHeight:'40px'}}, {slotMode:'dynamic'}));
    assert.equal(a.height,40);assert.equal(a.scroll,40);assert.doesNotMatch(a.text,/…$/);
    const b=await p.evaluate(()=>changeSlot(92));
    assert.equal(b.height,40);assert.equal(b.scroll,40);assert.match(b.text,/…$/);
    assert.deepEqual(b.events,[false,true]);
    const c=await p.evaluate(()=>changeSlot(0));
    assert.equal(c.text,a.text);assert.deepEqual(c.events,[false,true,false]);
  }],
  ['contradictory conditional slot settles on a measured cut',async(p)=>{
    const a=await p.evaluate(()=>mount({text:'1234567890 1234567890', maxHeight:40}, {slotMode:'cycle'}));
    assert.match(a.text,/…$/);assert.deepEqual(a.events,[true]);
    const b=await p.evaluate(async()=>{ await new Promise(r=>setTimeout(r,180)); return getWindowState(); });
    assert.deepEqual(a,b);assert.equal(b.scroll,b.height);
  }],
  ['rapid slot changes and controlled props finish on the latest input',async(p)=>{
    await p.evaluate(()=>mount({text:'1234567890 1234567890',maxHeight:40,style:{minHeight:'40px'},autoResize:true},{slotMode:'dynamic'}));
    const final=await p.evaluate(async()=>{
      const running=changeSlot(92,{text:'irrelevant initial update text',style:{width:'160px',minHeight:'40px'}});
      await Promise.resolve();
      await changeSlot(0,{text:'latest',style:{width:'75px',minHeight:'40px'}});
      await running;
      return getWindowState();
    });
    assert.equal(final.text,'latest');assert.equal(final.aria,'latest');assert.equal(final.observed,1);
  }],
  ['slow resize still uses active observer',async(p)=>{const a=await p.evaluate(t=>mount({text:t,maxLines:2,autoResize:true,style:{width:'170px'}}),long);const b=await p.evaluate(()=>patch({style:{width:'90px'}}));assert.equal(b.observed,1);assert.ok(b.text.length<a.text.length);}],
];
(async()=>{let failures=0, count=0; const kind=process.argv[2]??'patch'; const service = await createServer({cacheDir: '../node_modules/.vite-maintenance-' + kind, root:__dirname, configFile:path.join(__dirname,'vite.config.mjs'), server:{host:'127.0.0.1',port:0,watch:null}});
 await service.listen();
 const port=service.httpServer.address().port;
 try {
 for(const name of (process.env.ENGINES||'chromium,firefox,webkit').split(',')){
 const [engine,executablePath]=engines[name];const browser=await engine.launch({executablePath});try{
 for(const [title,fn] of testCases){
  const p=await browser.newPage();
  try{await p.goto('http://127.0.0.1:'+port+'/'+(kind==='stock'?'?stock':'?patch'));await p.waitForFunction(()=>!!window.mount,null,{timeout:6000});await fn(p);console.log(name,'PASS',title);}
  catch(e){console.log(name,'FAIL',title,String(e));failures++;}
  finally{count++; await p.close();}
 }
 }finally{await browser.close();}
 }console.log({failures,count});if(failures)process.exitCode=1;
 } finally { await service.close(); }
})().catch(e=>{console.error(e);process.exit(1);});
