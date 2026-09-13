(async () => {
  const checks=[],test=(name,ok)=>checks.push({name,pass:Boolean(ok)}),get=s=>document.querySelector(s);
  const scenario=window.fixtureScenario,report=window.fixtureReport;
  const until=async predicate=>{for(let n=0;n<100;n++){if(predicate())return;await new Promise(resolve=>setTimeout(resolve,20))}throw Error('Fixture timeout')};
  try {
    const form=get('[data-original-song-form]');await until(()=>report.events.some(e=>e.name==='original_song_form_view'));
    const unavailable=['preparing','closed','status-error','unverified'].includes(scenario);
    if(unavailable) {
      test('Input stays hidden and disabled',form.hidden&&[...form.querySelectorAll('input,textarea,button')].every(f=>f.disabled));
      test('No POST or successful submission',!report.calls.some(c=>c.method==='POST')&&!report.events.some(e=>e.params.result==='success'));
      if(scenario==='preparing')test('No request without receiver configuration',report.calls.length===0);
    } else {
      test('Only verified receiver enables form',!form.hidden);
      for(const [name,value] of Object.entries({ownerName:'Test Owner',email:'qa@example.test',catName:'Test Cat',personality:'Test personality',memory:'Test memory'})) form.elements.namedItem(name).value=value;
      form.querySelector('[name=mood]').checked=true;form.querySelector('[name=plan]').checked=true;form.querySelector('[name=publishPermission]').checked=true;form.elements.namedItem('termsAgreement').checked=true;
      form.elements.namedItem('ownerName').focus();form.elements.namedItem('catName').focus();form.requestSubmit();
      test('Review does not send or claim acceptance',report.calls.filter(c=>c.method==='POST').length===0&&get('[data-confirmation-message]').textContent.includes('まだ送信していません'));
      test('Form start occurs once',report.events.filter(e=>e.name==='original_song_form_start').length===1);
      const send=get('[data-send-submission]');send.click();send.click();await until(()=>report.events.some(e=>e.name==='original_song_submit_result'));
      test('Double click creates one request',report.calls.filter(c=>c.method==='POST').length===1);
      const success=scenario==='success';test('Only accepted response yields success',report.events.filter(e=>e.name==='original_song_submit_result'&&e.params.result==='success').length===(success?1:0));
      test('Receipt copy matches response',success?get('[data-confirmation-message]').textContent.includes('NSS-TEST-123456'):!get('[data-confirmation-message]').textContent.includes('NSS-TEST-123456'));
      test('Analytics excludes private fields',!JSON.stringify(report.events).includes('qa@example.test')&&!JSON.stringify(report.events).includes('Test memory'));
      if(!success&&scenario!=='full') {
        const original=JSON.parse(report.calls.find(c=>c.method==='POST').body).submissionId;send.click();await until(()=>report.calls.filter(c=>c.method==='POST').length===2);
        test('Retry retains idempotency key',JSON.parse(report.calls.filter(c=>c.method==='POST')[1].body).submissionId===original);
        await until(()=>report.events.filter(e=>e.name==='original_song_submit_result').length===2);
      }
      if(success){send.click();test('Success cannot be resubmitted',report.calls.filter(c=>c.method==='POST').length===1)}
    }
  } catch(error){checks.push({name:error.message,pass:false})}
  const pre=document.createElement('pre');pre.id='qa-report';pre.style='white-space:pre-wrap;padding:16px;background:white;font:13px monospace';
  pre.textContent=JSON.stringify({scenario,passed:checks.filter(c=>c.pass).length,total:checks.length,checks},null,2);document.body.append(pre);
})();
