// Local-only fixture: all receiver requests are intercepted. Never deploy as an active form.
(() => {
  const calls=[],events=[];
  window.fixtureReport={calls,events};
  window.NekoAnalytics={track:(name,params={})=>events.push({name,params})};
  if (window.fixtureScenario !== 'preparing') Object.assign(window.NEKO_SITE_CONFIG.reception, {
    enabled:true,receiverVerified:true,policyApproved:true,commerceHostingApproved:true,
    endpoint:'https://receiver.test/submit',statusEndpoint:'https://receiver.test/status',approvedOrigin:'https://receiver.test',privacyUrl:'https://receiver.test/privacy',timeoutMs:80
  });
  window.fetch=async (url,options={}) => {
    if (!String(url).startsWith('https://receiver.test/')) throw Error('Unexpected fixture network');
    calls.push({url:String(url),method:options.method||'GET',body:options.body});
    const response=(value,status=200,type='application/json')=>new Response(type==='application/json'?JSON.stringify(value):value,{status,headers:{'Content-Type':type}});
    if(String(url).endsWith('/status')) {
      if(window.fixtureScenario==='status-error') return response({},503);
      if(window.fixtureScenario==='unverified') return response({accepting:true,remaining:3});
      return response({receiverReady:true,capacityManaged:true,accepting:window.fixtureScenario!=='closed',remaining:window.fixtureScenario==='closed'?0:3});
    }
    if(window.fixtureScenario==='timeout') return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('Timeout','AbortError'))));
    await new Promise(resolve=>setTimeout(resolve,25));
    if(window.fixtureScenario==='error') return response({},500);
    if(window.fixtureScenario==='full') return response({code:'capacity_full'},409);
    if(window.fixtureScenario==='invalid') return response({});
    if(window.fixtureScenario==='html') return response('<html>OK</html>',200,'text/html');
    return response({accepted:true,requestId:'NSS-TEST-123456'});
  };
})();
