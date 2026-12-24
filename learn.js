(() => {
  'use strict';
  const C=window.Wenyuan, $=id=>document.getElementById(id);
  const show=(id,yes)=>{$(id).hidden=!yes;};
  const text=(id,v)=>{$(id).textContent=v;};
  const sessionKey='wenyuan.session.v31';
  const target=k=>k===sessionKey?sessionStorage:localStorage;
  const read=k=>{try{return JSON.parse(target(k).getItem(k)||'null');}catch(e){return null;}};
  function write(k,v) {
    try{target(k).setItem(k,JSON.stringify(v));}
    catch(e){throw Error('浏览器未允许保存，本次更改未保存。');}
  }
  async function request(body,token) {
    const ctrl=new AbortController();
    const stop=setTimeout(()=>ctrl.abort(),body&&body.action==='tutor'?55000:8000);
    try{
      const headers={'Content-Type':'application/json'};
      if(token)headers['X-Wenyuan-Token']=token;
      const res=await fetch('api.php',{method:body?'POST':'GET',headers,cache:'no-store',
        body:body?JSON.stringify(body):undefined,signal:ctrl.signal});
      const j=await res.json();
      if(!res.ok){
        const err=Error(j.error||'请检查本地服务。');err.status=res.status;err.payload=j;throw err;
      }
      return j;
    }catch(e){
      if(e.status)throw e;
      throw Error('本机服务无法连接。请检查启动窗口，重新连接后先刷新进度。');
    }finally{clearTimeout(stop);}
  }
  const client=C.connect({client:'web',request,get:read,put:write,del:k=>{try{target(k).removeItem(k);}catch(e){}},
    legacy:()=>read('linguaverse.learning.v2')});
  let who=null,dirty=false,lastTasks='',timer,priorWarning='',authPending=false;
  function note(msg,bad=false){
    clearTimeout(timer);show('banner',!!msg);text('banner',msg);
    $('banner').classList.toggle('error',bad);
    if(msg&&!bad)timer=setTimeout(()=>show('banner',false),3500);
  }
  async function act(fn,msg){
    try{await fn();note(msg||'');return true;}catch(e){note(e.message,true);return false;}
  }
  function el(type,content,cls){
    const node=document.createElement(type);
    if(content!==undefined)node.textContent=content;if(cls)node.className=cls;return node;
  }
  function getProfile(){
    return Object.fromEntries(Object.keys(C.options).map(k=>[k,$(k).value]));
  }
  function limit(){
    const age=$('age').value,mins=Number($('minutes').value);
    text('limit',['6–9岁','10–12岁','6–12岁'].includes(age)&&mins>20?'按儿童计划，每天安排 20 分钟。':'更改学习目标或基础会开启新一周，保留累计记录。');
  }
  C.fields(C.defaults).forEach(field=>{
    const label=el('label',field.label);const input=el('select');input.id=field.key;
    C.options[field.key].forEach((value,i)=>input.add(new Option(field.items[i],value)));
    input.onchange=()=>{dirty=true;limit();};
    label.append(input);$('fields').append(label);
  });
  C.quiz.forEach((q,i)=>{
    const fs=el('fieldset');fs.append(el('legend',(i+1)+' · '+q.kind+'　'+q.text));
    q.choices.forEach((item,j)=>{
      const lab=el('label'),radio=el('input');radio.type='radio';radio.value=String(j);radio.name='q'+i;radio.required=true;
      lab.append(radio,document.createTextNode(item));fs.append(lab);
    });
    $('questions').append(fs);
  });
  function drawTasks(v){
    const key=JSON.stringify(v.tasks);
    if(key===lastTasks)return;
    lastTasks=key;
    $('tasks').replaceChildren(...v.tasks.map((task,i)=>{
      const card=el('article',undefined,'task'+(task.done?' done':''));
      const label=el('div');label.append(el('b',task.title),el('p',task.detail));
      const button=el('button',task.done?'已完成 ✓':'打卡','ghost');
      button.id='day'+i;
      button.setAttribute('aria-pressed',String(task.done));
      button.setAttribute('aria-label','第'+(i+1)+'日'+(task.done?'撤销打卡':'打卡'));
      button.onclick=async()=>{
        const ok=await act(()=>client.commit({type:'check',id:task.id,done:!task.done}),task.done?'已撤销这次打卡':'已保存本次打卡');
        if(ok&&$(button.id))$(button.id).focus({preventScroll:true});
      };
      card.append(el('span',String(task.day).padStart(2,'0'),'day'),label,button);
      return card;
    }));
  }
  function connected(ok){
    text('health',ok?'本机已连接':'本机未连接');
    $('health').classList.toggle('bad',!ok);$('toAccount').classList.toggle('connected',ok);
  }
  function render(s){
    const v=C.inspect(s.state),logged=!!s.user,pending=s.pendingLogin,hasPlan=!!s.state.profile;
    if(who!==s.user){
      who=s.user;dirty=false;$('accountForm').reset();$('quiz').reset();$('deleteForm').reset();$('tutorForm').reset();
      text('feedback','');text('answer','');$('storage').open=false;
    }
    if(!dirty){
      const p=s.state.profile||C.defaults;
      Object.keys(C.options).forEach(k=>{$(k).value=p[k];});limit();
    }
    text('identity',s.user||'访客模式');
    show('session',logged||pending);show('loginPanel',!logged&&!pending);
    show('guestTools',!logged&&!pending);show('deleteForm',logged);show('import',s.canImport);
    text('accountName',s.user||'等待重新连接');
    text('source',s.source ? (s.source==='web'?'网页':'小程序') : hasPlan && logged?'原有存档':'暂无更新');
    text('peer',s.peerRecent?'刚刚在线':'等待连接');
    text('revision','第 '+s.revision+' 版');
    const t=s.probe;
    const waiting=t&&t.status==='waiting';
    $('probe').disabled=s.busy||!logged||!!waiting;
    text('probe',waiting?'正在等待小程序回执…':'验证双端连接');
    let m='打开同机小程序的“我的”页，登录相同账号即可验证，不会改动进度。';
    if(waiting)m='请保持小程序在前台，约 5–10 秒后查看结果。';
    if(t&&t.status==='expired')m='30 秒内没有收到回执。请核对账号与本机地址，打开“我的”页后重试。';
    if(t&&t.status==='ok')m='验证通过 · 小程序已读到第 '+t.revision+' 版。'+new Date(t.finished*1000).toLocaleString('zh-CN',{hour12:false});
    text('probeInfo',m);
    text('saving',logged?'保存后会同步到此账号。':'访客进度保存在此浏览器。');
    if(s.offline)connected(false);else if(logged)connected(true);
    if(s.warning!==priorWarning){if(s.warning)note(s.warning,true);else if($('banner').textContent===priorWarning)note('');priorWarning=s.warning;}
    ['stats','planBox','diagnose'].forEach(id=>show(id,hasPlan));
    show('tutor',logged);
    text('welcome',hasPlan?'今日功课':'今日宜读书');
    text('motif',hasPlan?(v.next?v.next.title:'本周七项功课已完成'):'学而时习之，不亦说乎？');
    text('heroMeta',hasPlan?v.subtitle:'《论语》 · 学而');
    text('profileTitle',hasPlan?'调整学习档案':'定一份学习计划');
    text('generate',hasPlan?'保存档案':'生成七日计划　→');
    text('week','第 '+v.day+' 周');
    text('track',v.subtitle);text('progressCount',v.count+' / 7');$('meter').value=v.count;
    text('sample',v.sample);text('practice',v.practice);
    drawTasks(v);
    text('total',v.total+' 项');text('score',v.score);text('focus','复习重点 · '+v.focus);
    $('duration').value=String(v.duration);
    $('roadmap').replaceChildren(...v.stages.map(stage=>el('p',stage)));
    ['generate','login','register','refresh','delete','logout','reset','submitQuiz','duration','import','file'].forEach(k=>{$(k).disabled=s.busy;});
    $('generate').disabled=s.busy||pending;
    $('next').disabled=s.busy||!v.count;
    $('tasks').querySelectorAll('button').forEach(btn=>{btn.disabled=s.busy;});
  }
  client.subscribe(render);
  function login(action){
    if(!$('accountForm').reportValidity()||authPending)return;
    authPending=true;
    return act(()=>client.auth(action,$('account').value,$('password').value),action==='login'?'已读取账号进度。':'注册成功，请在小程序登录同一账号。')
      .finally(()=>{authPending=false;$('password').value='';});
  }
  $('register').onclick=()=>login('register');
  $('accountForm').onsubmit=e=>{e.preventDefault();login('login');};
  $('logout').onclick=()=>act(()=>client.leave(false),'已退出，显示本机访客进度。');
  $('probe').onclick=()=>act(()=>client.probe(),'已发出本次验证请求。');
  $('refresh').onclick=()=>act(()=>client.refresh(),'已刷新账号进度。');
  $('import').onclick=()=>{if(confirm('将本浏览器访客进度导入当前空账号？访客副本会保留。'))act(()=>client.commit({type:'import'}),'已导入访客计划。');};
  $('profileForm').onsubmit=async e=>{
    e.preventDefault();
    const profile=getProfile(),p=client.snapshot().state.profile;
    if(p&&(p.goal!==profile.goal||p.level!==profile.level)&&!confirm('更改目标或基础会另开一周，保留累计打卡。是否继续？'))return;
    if(await act(()=>client.commit({type:'plan',profile}),'已保存学习计划。')){
      dirty=false;render(client.snapshot());$('planBox').scrollIntoView({block:'start'});
    }
  };
  $('next').onclick=()=>{if(confirm('开启下一周？未完成项将优先安排复习。'))act(()=>client.commit({type:'next'}),'下一周已生成。');};
  $('duration').onchange=()=>{const days=Number($('duration').value);return act(()=>client.commit({type:'duration',days}),'学习周期已保存。');};
  $('quiz').onsubmit=async e=>{
    e.preventDefault();const data=new FormData(e.target);
    const answers=C.quiz.map((q,i)=>Number(data.get('q'+i)));
    if(await act(()=>client.commit({type:'quiz',answers}),'小测已保存。')){
      const notes=C.quiz.filter((q,i)=>q.right!==answers[i]).map(q=>q.note);
      text('feedback','本次 '+(100-25*notes.length)+' 分　'+(notes.join('\n')||'全部答对了。'));
    }
  };
  $('tutorForm').onsubmit=async e=>{
    e.preventDefault();const t=$('ask'),active=who;t.disabled=true;text('answer','正在请求本地模型…');
    try{const answer=await client.ask($('question').value);if(active===who)text('answer',answer);}
    catch(e){if(active===who)text('answer',e.message);}
    finally{t.disabled=false;}
  };
  $('deleteForm').onsubmit=e=>{
    e.preventDefault();
    if(confirm('永久删除本机数据库中的账号、学习进度和所有登录会话？此操作无法撤销。')){
      act(()=>client.leave(true,$('confirmPassword').value),'账号已删除。');
    }
    $('confirmPassword').value='';
  };
  $('reset').onclick=()=>{if(confirm('清空本浏览器的访客进度？不影响登录账号及 V3 的历史原件。'))act(()=>client.resetGuest(),'已清空访客进度。');};
  $('export').onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(client.snapshot().state,null,2)],{type:'application/json'}));
    const a=el('a');a.href=url;a.download='wenyuan-learning.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  $('file').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    await act(async()=>{
      if(f.size>250000||client.snapshot().user||client.snapshot().pendingLogin)throw Error('仅访客可导入 250 KB 以内的学习存档。');
      const raw=JSON.parse((await f.text()).replace(/^\uFEFF/,''));
      const v=raw.tasks?C.fromMini(raw):C.restore(raw);
      if(!v.profile)throw Error('文件没有学习计划。');
      if(!confirm('用文件替换本机访客进度？请先保存原访客存档。'))return;
      write('wenyuan.guest.v31',v);location.reload();
    });
  };
  async function check(){
    const j=await request(null,'');
    if(!j.ready||j.service!=='wenyuan-local'||j.protocol!==1)throw Error('请启动 3.1 联调版服务。');
    connected(true);await client.refresh();
  }
  $('test').onclick=()=>act(check,'文渊接口与数据库已连接。').then(ok=>{if(!ok)connected(false);});
  connected(false);
  const refresh=()=>{if(!document.hidden)client.refresh().catch(()=>{});};
  window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);setInterval(refresh,5000);
})();
