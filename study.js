/* Shared by the website and WeChat. Edit this file, then run tools/copy-core.php. */
(function (root, create) {
  if (typeof module === 'object' && module.exports) module.exports = create();
  else root.Wenyuan = create();
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const options = {
    age: ['6–9岁','10–12岁','13–17岁','18–59岁','60岁以上','6–12岁'],
    native: ['英语','韩语','日语','马来语','意大利语','中文','其他'],
    level: ['0','1','2','3'],
    goal: ['日常汉语','HSK','文学与典籍','商务汉语','TMT汉语','金融汉语','游戏翻译','影视翻译'],
    minutes: ['10','15','20','30','45','60']
  };
  const labels={age:'年龄段',native:'母语',level:'汉语基础',goal:'学习目标',minutes:'每日时长'};
  const levels=['零基础','初级','中级','高级'];
  const defaults={age:'18–59岁',native:'韩语',level:'1',goal:'日常汉语',minutes:'20'};
  const display=(key,value)=>key==='level'?levels[Number(value)]:key==='minutes'?value+' 分钟':value;
  const fields=p=>Object.keys(options).map(key=>({
    key,label:labels[key],choice:options[key].indexOf(p[key]),items:options[key].map(v=>display(key,v))
  }));
  const quiz=[
    {kind:'词汇',text:'对方说“谢谢”，怎样回应更自然？',choices:['明天见','不客气','没关系吗'],right:1,note:'回应感谢，可以说“不客气”。'},
    {kind:'语法',text:'哪句话能自然地叙述昨天的行程？',choices:['我昨天去了学校。','昨天去学校我了。','我去了昨天学校。'],right:0,note:'“昨天”作时间状语，可以放在动词前。'},
    {kind:'阅读',text:'“虽然下着雨，她还是来了。” 哪个说法符合原文？',choices:['她没来','雨停了','她来了'],right:2,note:'“还是”表示下雨并未改变她的行动。'},
    {kind:'语用',text:'请初次见面的客户等候，哪句话更合适？',choices:['你给我等着。','请您稍等一下。','等一下不行吗？'],right:1,note:'“请、您、一下”能让请求更委婉。'}
  ];
  const themes = {
    日常汉语:['认识新朋友','在街角问路','借一把伞','请问，去书店怎么走？','把“书店”换成两个你常去的地方，再各问一次。'],
    HSK:['时间词的位置','读懂比较句','因果与转折','虽然下雨了，我们还是准时到了。','先说事情的结果，再用“虽然……还是……”讲一次。'],
    文学与典籍:['读出诗中的颜色','古今词义对读','反问的语气','学而时习之，不亦说乎？','《论语·学而》中“说”读 yuè。把反问改成陈述，再比较语气。'],
    商务汉语:['初次见面的称谓','确认会议时间','写一封委婉的邮件','请问您周五下午方便开会吗？','加上一个备选时间，写一条不催促对方的邀请。'],
    TMT汉语:['把技术术语讲清楚','读懂更新说明','介绍一项软件功能','这次更新缩短了页面的加载时间。','向工程师和第一次使用软件的人各解释一次“加载时间”。'],
    金融汉语:['认识同比与环比','读懂财报动词','区分预期与事实','公司预计下季度收入将增长。','找出表示预测的词，把这句话和“上季度收入已增长”对读。'],
    游戏翻译:['角色称谓与关系','对白里的言外之意','界面按钮的动词','旅人，请留步。','把同一句话分别译成守卫的命令与朋友的挽留，再说明取舍。'],
    影视翻译:['人物关系与语气','字幕里的省略','用上下文判断反讽','哟，你可真早啊。','分别设定对方提前和迟到的场景，为两句对白各写一条字幕。']
  };
  const contrast={韩语:'比较汉韩语序，再试一次敬语表达。',英语:'圈出时间词，比较它在中英文中的位置。',日语:'找一个中日同形词，核对两种语言中的用法。',马来语:'对照马来语表达，留意数量和量词。',意大利语:'对照意大利语，观察汉语如何表示时间。',中文:'比较口语和书面语，说说哪些词可以省略。',其他:'先用熟悉的语言复述，再用中文表达。'};
  const empty=()=>({week:0,profile:null,done:[],results:[],duration:7,carry:[]});
  const clone=o=>JSON.parse(JSON.stringify(o));
  function cleanProfile(p) {
    if (!p) return null;
    const out={};
    Object.keys(options).forEach(k=>{
      if (!options[k].includes(String(p[k]))) throw new Error('无法识别学习档案中的'+labels[k]+'。');
      out[k]=String(p[k]);
    });
    return out;
  }
  function restore(raw) {
    if (!raw) return empty();
    if (typeof raw!=='object'||!Array.isArray(raw.done)||!Array.isArray(raw.results)||!Number.isInteger(raw.week)||raw.week<0) throw new Error('无法读取记录，原存档已保留。');
    const state=empty();
    state.profile=cleanProfile(raw.profile);state.week=raw.week;
    state.done=Array.from(new Set(raw.done.filter(id=>typeof id==='string'&&/^(0|[1-9][0-9]{0,4}):[0-6]$/.test(id)&&parseInt(id,10)<=state.week)));
    state.duration=[7,30,90,365].includes(raw.duration)?raw.duration:7;
    state.results=raw.results.slice(-500).map(r=>{
      if (!r || !Array.isArray(r.wrong) || !r.wrong.every(v=>quiz.some(q=>q.kind===v)) || r.wrong.length>4) throw new Error('无法读取测验，原存档已保留。');
      return {score:100-r.wrong.length*25,wrong:r.wrong.slice(),at:Number.isSafeInteger(r.at)?r.at:0};
    });
    state.carry=Array.isArray(raw.carry)?raw.carry.slice(0,7).map(x=>String(x).slice(0,60)):[];
    return state;
  }
  function fromMini(v) {
    if (!v||!Array.isArray(v.tasks)||!v.tasks.length) return empty();
    const s=empty();
    s.profile=cleanProfile({
      age:['6–12岁','13–17岁','18–59岁','60岁以上'][v.a],
      level:String(v.l),minutes:[15,30,45,60][v.m],
      native:['韩语','英语','日语','马来语','意大利语','其他'][v.n],
      goal:['日常汉语','HSK','商务汉语','TMT汉语','金融汉语','文学与典籍','游戏翻译','影视翻译'][v.g]
    });
    s.done=v.tasks.slice(0,7).map((t,i)=>t.done?'0:'+i:null).filter(Boolean);
    s.carry=v.tasks.slice(0,7).map(t=>String(t.text).slice(0,60));
    return s;
  }
  function inspect(state) {
    const p=state.profile||defaults, t=themes[p.goal], child=['6–9岁','10–12岁','6–12岁'].includes(p.age);
    const last=state.results[state.results.length-1];
    const focus=last && last.wrong.length ? last.wrong.join('、'):'综合巩固';
    const minutes=Math.min(Number(p.minutes),child?20:60);
    const segment=child?'短时朗读，画图复述。':p.age==='60岁以上'?'分两段学习，第二段先复述。':p.age==='13–17岁'?'先读短句，再和同伴轮流改写。':'读完例句，独立完成一次表达。';
    const first=['拼音与声调','基础词句','段落理解','专业语篇与语用'][Number(p.level)];
    const method=['先听读或跟读，挑两个字标出读音。','替换一个关键词，仿写两个句子。','改写成一段两轮对话，保留原意。','比较措辞、语域和隐含立场，写一则短评。'][Number(p.level)];
    const names=[first,t[0],t[1],t[2],child?'画图讲故事':'情景表达练习','错题与复述','本周自测'];
    const acts=[method,'圈出例句中的关键词，说说换词后语气有什么变化。',contrast[p.native],t[4],segment+'换一个说话对象，再练一次。','从最近的练习中选一句容易出错的话，先复述，再订正。','完成四题诊断，根据解析改写一个例句。'];
    const tasks=state.profile?names.map((text,i)=>{
      const id=state.week+':'+i,done=state.done.includes(id);
      const review=!done && last && last.wrong.length && (i===5||(i===3&&last.score<75));
      const carried=state.carry[i];
      return {id,day:i+1,title:carried || (review?'重点复习 · '+focus:text),
        detail:(carried?'回看这一项原来的练习，试着独立重做。':review?'先看诊断解析，针对'+focus+'各写一个例句。':acts[i]),
        done,minutes};
    }):[];
    const count=tasks.filter(t=>t.done).length;
    const n=state.duration,phases=n===7?['完成本周七项任务']:['基础诊断与核心词句','主题阅读与场景练习','主动表达与错题订正','阶段测验与复盘'];
    const stages=phases.map((x,i)=>'第 '+(Math.floor(i*n/phases.length)+1)+'–'+Math.floor((i+1)*n/phases.length)+' 天 · '+x);
    return {tasks,count,total:state.done.length,minutes,day:state.week+1,percent:Math.round(count*100/7),
      score:last?last.score+'%':'未测',focus,segment,stages,duration:n,sample:t[3],practice:t[4],
      profile:state.profile,subtitle:p.goal+' · '+levels[Number(p.level)]+' · 每天 '+minutes+' 分钟',
      next:tasks.find(v=>!v.done)||null,results:state.results.length};
  }
  function transition(previous,event) {
    if(event.type==='import'){
      if(previous.profile||previous.results.length||previous.done.length)throw Error('账号已有进度，未覆盖。');
      const imported=restore(event.state);
      if(!imported.profile)throw Error('请先建立访客计划。');
      return imported;
    }
    const state=clone(previous);
    if(event.type==='plan'){
      const p=cleanProfile(event.profile);
      if(!p)throw Error('请设置学习档案。');
      if(state.profile && (p.goal!==state.profile.goal||p.level!==state.profile.level)){
        state.week++; state.carry=[];
      }
      state.profile=p;
      return state;
    }
    if(!state.profile)throw Error('请先生成计划。');
    if(event.type==='check'){
      if(!inspect(state).tasks.some(t=>t.id===event.id))throw Error('周计划已变化，请核对后再打卡。');
      state.done=state.done.filter(id=>id!==event.id);
      if(event.done)state.done.push(event.id);
    }else if(event.type==='next'){
      const pending=inspect(state).tasks.filter(t=>!t.done);
      if(pending.length===7)throw Error('本周还没有打卡，请先完成一项任务。');
      state.carry=pending.map(t=>'复习 · '+t.title.replace(/^复习 · /,'').slice(0,52));state.week++;
    }else if(event.type==='quiz'){
      if(!Array.isArray(event.answers)||event.answers.length!==quiz.length||quiz.some((q,i)=>![0,1,2].includes(event.answers[i])))throw Error('请答完全部四题。');
      const wrong=quiz.filter((q,i)=>event.answers[i]!==q.right).map(q=>q.kind);
      state.results=state.results.slice(-499).concat({wrong,score:100-25*wrong.length,at:Date.now()});
    }else if(event.type==='duration'&&[7,30,90,365].includes(event.days))state.duration=event.days;
    else throw Error('无法识别这项操作。');
    return state;
  }
  // A single active writer per client. Remote writes are conditional and never queued as guest data.
  function connect(io) {
    const gkey='wenyuan.guest.v31', tkey='wenyuan.session.v31';
    let guest,warning='',token=io.get(tkey)||'',user='',revision=0,source='',peerRecent=false;
    try{guest=restore(io.get(gkey)||io.legacy());}catch(e){guest=empty();warning=e.message;}
    let probe=null,acknowledged=false;
    let state=guest,busy=false,fetching=null,epoch=0,listener=()=>{},offline=false;
    const snapshot=()=>({state:clone(state),user,revision,source,peerRecent,offline,warning,busy,probe,acknowledged,
      pendingLogin:!!token&&!user,canImport:!!(user && guest.profile && !state.profile && !state.results.length && !state.done.length)});
    function notify(){listener(snapshot());}
    function accept(data) {
      if (user===data.user && data.revision<revision)return;
      const next=restore(data.state);
      state=next;user=data.user;revision=data.revision;source=data.source||'';
      peerRecent=!!data.peerRecent;offline=false;probe=data.probe||null;
    }
    function detach() {
      epoch++;token='';user='';revision=0;probe=null;acknowledged=false;source='';state=guest;peerRecent=false;offline=false;
      io.del(tkey);
    }
    async function request(body) {
      const sent=token;
      try{return await io.request(body,sent);}
      catch(e){
        if(sent===token && sent && e.status===401){
          detach();warning='登录已失效，请重新登录。';notify();
        }
        if(sent===token&&!e.status){offline=true;peerRecent=false;notify();}
        throw e;
      }
    }
    async function lock(work){
      if(busy)throw Error('上一项操作尚未完成，请稍候。');
      busy=true;warning='';epoch++;notify();
      try{return await work();}finally{busy=false;notify();}
    }
    function refresh(){
      if(!token||busy)return Promise.resolve();
      if(fetching)return fetching;
      const before=epoch;
      fetching=request({action:'load'}).then(async data=>{
        if(before===epoch){
          accept(data);warning='';notify();
          if(io.client==='mini'&&data.challenge){
            const ack=await request({action:'ack',nonce:data.challenge,revision:data.revision});
            if(before===epoch&&ack.ok){acknowledged=true;notify();}
          }
        }
      }).catch(e=>{if(before===epoch){warning=e.message;notify();}throw e;}).finally(()=>{fetching=null;});
      return fetching;
    }
    return {
      snapshot,refresh,
      subscribe(fn){listener=fn;notify();return ()=>{if(listener===fn)listener=()=>{};};},
      probe(){return lock(async()=>{
        if(!user||io.client!=='web')throw Error('请先在网页登录。');
        accept(await request({action:'probe'}));
      });},
      auth(action,name,password){return lock(async()=>{
        if(token)throw Error('请先退出当前账号。');
        const data=await request({action,name:name.trim(),password,client:io.client});
        accept(data);token=data.token;
        try{io.put(tkey,token);}catch(e){warning='本次登录仅在当前页面生效。';}
      });},
      leave(remove,password){return lock(async()=>{
        try{if(token)await request({action:remove?'delete':'logout',password});}
        catch(e){if(remove)throw e;warning='已退出本机，离线会话将在服务端到期。';}
        detach();
      });},
      resetGuest(){return lock(async()=>{
        if(token)throw Error('请切换到访客后清除。');
        const fresh=empty();io.put(gkey,fresh);guest=fresh;state=guest;
      });},
      commit(event){return lock(async()=>{
        if(token&&!user)throw Error('正在恢复登录。请先连接服务或退出。');
        if(event.type==='import')event={type:'import',state:guest};
        let next=transition(state,event);
        if(!user){io.put(gkey,next);guest=state=next;return;}
        const write=()=>request({action:'save',revision,state:next});
        try{accept(await write());}catch(e){
          if(e.status!==409||!e.payload||!e.payload.user)throw e;
          const week=state.week;
          accept(e.payload);
          if(event.type!=='check'||state.week!==week)throw e;
          // Only a set-to-boolean on an unchanged week is safe to replay.
          if(state.done.includes(event.id)===event.done)return;
          next=transition(state,event);
          try{accept(await write());}catch(second){
            if(second.status===409&&second.payload)accept(second.payload);
            throw second;
          }
        }
      });},
      async ask(question){
        if(!user)throw Error('请先登录。');
        const sent=token, result=await request({action:'tutor',question:question.trim()});
        if(sent!==token)throw Error('登录状态已变化。');
        return result.answer;
      }
    };
  }
  return {options,defaults,levels,display,fields,quiz,cleanProfile,empty,inspect,restore,fromMini,transition,connect};
});
