'use strict';

const B = (() => {
  const meta = BatchSources[document.body.dataset.page];
  const key = document.body.dataset.page;
  const freightRevision = [
    {date:'2026-12-08',content:'增加按 SKU 汇总的供应商运费明细，支持通过数量查看订单级运费。',author:'林茹'}
  ];
  const billRevision = [
    {date:'2026-12-08',content:'增加供应商运费结算总额及字段说明。',author:'林茹'}
  ];
  const checkRevision = [
    {date:'2026-12-08',content:'增加 SKU 维度的供应商运费汇总和订单明细示例。',author:'林茹'}
  ];
  const revisions = {
    adminBills:billRevision,
    merchantBills:billRevision,
    adminDetails:freightRevision,
    merchantDetails:freightRevision,
    adminCheck:checkRevision,
    merchantCheck:checkRevision,
    adminIssue:checkRevision,
    merchantIssue:checkRevision
  };
  const params = new URLSearchParams(location.search);
  const PM = '产品确认（2026-12-04）';
  const CATALOG = '商品库';
  const PLATFORM = '原型';
  const SYNC = '商品导入+第三方商品同步+履约';
  const OPT = '供应商优化项';
  const DF = '对接东风商城';
  const ORDER = '导入订单、售后、结算';
  const malls = ['日产商城','南方商城','启辰商城','ToB商城','DFS商城','东风商城'];
  const suppliers = ['供应商A','供应商B','东风商城','京东','无供应商'];
  const cats = ['汽车用品 / 外饰 / 尾翼','汽车用品 / 内饰 / 脚垫','虚拟服务 / 充值 / 话费','汽车用品 / 外饰 / 贴膜'];
  const types = ['实物商品', '虚拟商品'];
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const h = (value = '') => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const a = h;
  const dialogs = [];
  const storeKey = '供应商合并原型-第2批-v1/';
  const date = () => new Date().toLocaleString('sv-SE', {timeZone:'Asia/Shanghai',hour12:false}).slice(0, 16);
  const tab = (i) => String(i).padStart(2, '0');

  const seed = () => {
    const standard = { category:cats[0], type:types[0], brand:'示例品牌', attributes:{产地:'广州',品牌:'示例品牌',适用人群:'通用'}, updated:'2026-12-04 09:20', created:'2026-11-30 14:20', tax:13, taxCode:'1090131', status:'启用', inventory:82, price:'109.00', retail:'189.00', malls:malls.slice(0,4), channel:'小程序', account:'汽车用品', dims:{颜色:'黑色',版本:'标准'}, detail:[] };
    const skus = [
      {...standard, id:'SKU001', name:'朋克风尾翼 / 黑色', supplier:'供应商A', external:'A10001', product:'P1002', images:[sample('尾翼',0)], color:0},
      {...standard, id:'SKU002', name:'朋克风尾翼 / 红色', supplier:'供应商A', dims:{颜色:'红色',版本:'标准'}, external:'A10002', product:'P1002', images:[sample('尾翼',1)], color:1},
      {...standard, id:'SKU003', name:'车用贴膜', supplier:'供应商B', category:cats[3], external:'B05001', dims:{}, product:'P1003', color:2},
      {...standard, id:'SKU004', name:'充值卡 50 元', supplier:'供应商B', category:cats[2], type:types[1], external:'B10004', dims:{}, status:'停用', product:'', inventory:0},
      {...standard, id:'DF1001', name:'东风商城尾翼', supplier:DF.replace('对接',''), external:'DF1001', color:3, malls:['东风商城']},
      {...standard, id:'SKU006', name:'耐磨脚垫', supplier:'供应商B', category:cats[1], external:'B05006', dims:{}, product:'', color:4},
    ];
    const base = { created:'2026-11-30 14:20', updated:'2026-12-04 09:10', category:cats[0], type:types[0], malls:malls.slice(0,4), retail:'199.00', account:'汽车用品', gallery:[], detail:[], flags:{} };
    const products = [
      {...base, id:'P1001', name:'暗夜运动尾翼', supplier:'供应商B', status:'待审核', skus:[], reviewCodes:['SKU001','SKU002'], color:3},
      {...base, id:'P1002', name:'朋克风尾翼', supplier:'供应商A', status:'上架', skus:['SKU001','SKU002'], stocks:{SKU001:{日产商城:36,南方商城:24}}, color:0, orders:true},
      {...base, id:'P1003', name:'车用贴膜', category:cats[3], supplier:'供应商B', status:'审核不通过', reason:'商品主图与实物描述不符', skus:['SKU003'], color:2, updated:'2026-12-03 15:32'},
      {...base, id:'P1004', name:'座舱轻量脚垫', category:cats[1], supplier:'供应商B', status:'已下架', skus:['SKU006'], color:4, updated:'2026-12-02 12:33'},
      {...base, id:'P1005', name:'竞速尾翼（重新提交）', supplier:'供应商A', status:'待审核', skus:['SKU001'], reviewCodes:['SKU001'], color:1, updated:'2026-12-02 10:02',
        previousListing:{name:'竞速尾翼',malls:malls.slice(0,4),skus:['SKU001'],main:[sample('竞速尾翼',1)]}},
    ];
    const jobs = [
      {id:'J201',type:'商品导入结果',name:'新增商品-2612040900.csv',who:'赵一一',time:'2026-12-04 09:00',status:'生成成功',data:[['商品编码','SKU编码','处理结果','说明'],['P1003','SKU003','成功','已使用系统已有 SKU']]},
      {id:'J202',type:'订单导入结果',name:'导入外部订单-2612040850.csv',who:'赵一一',time:'2026-12-04 08:50',status:'生成成功',data:[['订单号','处理结果','说明'],['DD26120401','成功','样例记录']]},
      {id:'J203',type:'订单统计',name:'订单统计-2612040840.csv',who:'钱一一',time:'2026-12-04 08:40',status:'生成中'},
      {id:'J204',type:'发货单',name:'发货单-2612040830.csv',who:'孙一一',time:'2026-12-04 08:30',status:'生成失败'},
      {id:'J205',type:'售后单',name:'售后单-2612040820.csv',who:'钱一一',time:'2026-12-04 08:20',status:'生成成功',data:[['售后单号','状态'],['SH26120401','已退款']]},
    ];
    return {products, skus, jobs};
  };
  function read(name, fallback) { try { return JSON.parse(localStorage.getItem(storeKey+name)) ?? fallback; } catch { return fallback; } }
  function write(name, data) { try { localStorage.setItem(storeKey+name,JSON.stringify(data)); } catch { toast('浏览器存储不可用或已满，本次会话仍可继续'); } }
  function state() { return read('data', seed()); }
  function save(data) { write('data',data); }
  function sample(label, index = 0) {
    const colors = ['#476480','#963e45','#598479','#576094','#946c4a'];
    const tone = colors[index % colors.length];
    return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 176"><rect width="240" height="176" rx="18" fill="#edf2f8"/><path d="M42 106h156l-20-52H64z" fill="'+tone+'"/><path d="M48 108h145" stroke="#293f5d" stroke-width="8" stroke-linecap="round"/><text x="120" y="143" font-size="18" text-anchor="middle" fill="#293f5d">'+h(label)+'</text></svg>');
  }
  function source(folder) { return '<span class="source-note" data-source="'+a(folder)+'">来源需求：'+h(folder)+'</span>'; }
  function url(page, query={}) {
    const str=new URLSearchParams(query).toString();
    return encodeURI(BatchSources[page].file)+(str?'?'+str:'');
  }
  function go(page, query) { location.href=url(page,query); }
  function btn(label, action, type='', data={}) {
    const attrs=Object.entries(data).map(([k,v])=>k==='disabled'?(v?' disabled':''):' data-'+k+'="'+a(v)+'"').join('');
    return '<button type="button" class="btn '+a(type)+'" data-action="'+a(action)+'"'+attrs+'>'+h(label)+'</button>';
  }
  function link(label,page,query={},type='') { return '<a class="btn '+a(type)+'" href="'+a(url(page,query))+'">'+h(label)+'</a>'; }
  function field(label, input) {
    if(input.includes('data-multi-select')){
      return '<div class="field"><span>'+h(label)+'</span>'+input.replace('data-multi-summary','data-multi-summary aria-label="'+a(label)+'"')+'</div>';
    }
    return '<label class="field"><span>'+h(label)+'</span>'+input+'</label>';
  }
  function input(name,value='',attrs='') { return '<input name="'+a(name)+'" value="'+a(value)+'" '+attrs+'>'; }
  function select(name, options, value='', {all='',multiple=false,disabled=false,required=false}={}) {
    const opts=all?[['',all],...options]:options;
    const chosen=Array.isArray(value)?value:[String(value)];
    if(multiple){
      return '<details class="multi-select" data-multi-select><summary data-multi-summary aria-haspopup="true"><span data-multi-label>全部</span><span class="multi-arrow" aria-hidden="true"></span></summary><div class="multi-options">'+opts.filter(opt=>(Array.isArray(opt)?opt[0]:opt)!=='').map(opt=>{
        const [v,l]=Array.isArray(opt)?opt:[opt,opt];
        return '<label class="multi-option"><input type="checkbox" name="'+a(name)+'" value="'+a(v)+'" '+(chosen.includes(v)?'checked ':'')+(disabled?'disabled ':'')+'><span>'+h(l)+'</span></label>';
      }).join('')+'</div></details>';
    }
    return '<select name="'+a(name)+'" '+(multiple?'multiple ':'')+(disabled?'disabled ':'')+(required?'required ':'')+'>'+opts.map(opt=>{
      const [v,l]=Array.isArray(opt)?opt:[opt,opt];
      return '<option value="'+a(v)+'" '+(chosen.includes(v)?'selected':'')+'>'+h(l)+'</option>';
    }).join('')+'</select>';
  }
  function checkset(name, options, chosen) {
    return '<div class="checkbox-set">'+options.map(o=>'<label><input type="checkbox" name="'+a(name)+'" value="'+a(o)+'" '+(chosen.includes(o)?'checked':'')+'> '+h(o)+'</label>').join('')+'</div>';
  }
  function values(form) { return Object.fromEntries(new FormData(form)); }
  function checked(name, root) { return $$('input[name="'+name+'"]:checked',root).map(x=>x.value); }
  function table(headers, rows, empty='没有符合条件的数据') {
    return '<div class="table-scroll"><table><thead><tr>'+headers.map(s=>'<th scope="col">'+s+'</th>').join('')+'</tr></thead><tbody>'+
      (rows.length?rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join(''):'<tr><td class="empty" colspan="'+headers.length+'">'+h(empty)+'</td></tr>')+'</tbody></table></div>';
  }
  function badge(status) {
    const type=/不通过|失败|停用/.test(status)?'bad':/待|生成中|已下架/.test(status)?'warn':/上架|成功|启用|通过|复用/.test(status)?'good':'';
    return '<span class="badge '+type+'">'+h(status)+'</span>';
  }
  function panel(title, body, cls) { const isFilter=/^筛选条件/.test(title||''); return '<section class="surface'+(isFilter?' filter-surface':'')+(cls?' '+cls:'')+'">'+(title?'<h2>'+h(title)+'</h2>':'')+body+'</section>'; }
  function thumb(src,label='主图') { return src?'<img class="thumb" src="'+a(src)+'" alt="'+a(label)+'">':'—'; }
  function toast(message) {
    const el=$('#toast');
    el.textContent=message;
    el.hidden=false;
    clearTimeout(toast.timer);
    toast.timer=setTimeout(()=>{el.hidden=true;},2800);
  }
  function modal(title, body, {confirm,onConfirm,onCancel,wide=false, dismiss='取消'}={}) {
    const wrap=document.createElement('div');
    const before=document.activeElement;
    const no=dialogs.length+1;
    wrap.className='batch-modal';
    wrap.style.zIndex=10600+no;
    wrap.innerHTML='<section class="dialog-card '+(wide?'wide':'')+'" role="dialog" aria-modal="true" aria-labelledby="dialog-title-'+no+'"><header class="modal-head"><h2 id="dialog-title-'+no+'">'+h(title)+'</h2><button type="button" class="btn text" data-close aria-label="关闭">×</button></header><div class="modal-body">'+body+'</div><footer class="modal-actions"><button type="button" class="btn" data-close>'+h(dismiss)+'</button>'+(confirm?'<button type="button" class="btn primary" data-ok>'+h(confirm)+'</button>':'')+'</footer></section>';
    const close = () => { if(dialogs.at(-1)?.el!==wrap)return; dialogs.pop();wrap.remove();before?.focus?.(); };
    const cancel=()=>{ onCancel?.();close(); };
    dialogs.push({el:wrap,cancel,close});
    $('#dialogs').append(wrap);
    $$('[data-close]',wrap).forEach(el=>el.onclick=cancel);
    const ok=$('[data-ok]',wrap);
    if(ok) ok.onclick=async()=>{ if (ok.disabled) return; ok.disabled=true; try { if(await onConfirm?.(wrap,close)!==false) close(); } finally { ok.disabled=false; } };
    ( $('[autofocus]',wrap)||$('[data-close]',wrap) ).focus();
    return wrap;
  }
  function ask(title,message,onConfirm,folder) {
    return modal(title,'<p>'+h(message)+'</p>',{confirm:'确定',onConfirm,folder});
  }
  function actions(root, handlers) {
    root.addEventListener('click',ev=>{
      const target=ev.target.closest('[data-action]');
      if(target && root.contains(target)) handlers[target.dataset.action]?.(target, ev);
    });
  }
  function pagination(total, page, size) {
    return '<div class="pagination"><span class="muted">共 '+total+' 条</span>'+select('pageSize',[['5','5 条/页'],['10','10 条/页'],['20','20 条/页']],String(size))+btn('上一页','prev','',{disabled:page<=1})+
    '<span>第 '+page+' / '+Math.max(1,Math.ceil(total/size))+' 页</span>'+btn('下一页','next','',{disabled:page>=Math.ceil(total/size)})+
    input('jump',page,'type="number" min="1" aria-label="页码"')+btn('跳至','jump')+'</div>';
  }
  function file(name, content, mime='text/plain;charset=utf-8') {
    const obj=URL.createObjectURL(content instanceof Blob?content:new Blob([content],{type:mime}));
    const el=document.createElement('a');
    el.href=obj;el.download=name;document.body.append(el);el.click();el.remove();
    setTimeout(()=>URL.revokeObjectURL(obj),3000);
  }
  function csv(rows) {
    return '\uFEFF'+rows.map(r=>r.map(val=>{
      let s=String(val??'');
      if(/^[=+@\-]/.test(s)&&!/^[-+]?\d+(\.\d+)?$/.test(s)) s="'"+s;
      return '"'+s.replaceAll('"','""')+'"';
    }).join(',')).join('\r\n');
  }
  function enqueue(type, title, data, format='csv') {
    const ds=state();const id='J'+Date.now();
    const time=date();
    ds.jobs.unshift({id,type,name:title+'-'+time.replace(/[- :]/g,'').slice(2)+'.'+format,format,who:'平台运营',time,status:'生成中',data,readyAt:Date.now()+1400});
    save(ds);
    return id;
  }
  function completeJobs() {
    const ds=state();
    const ready=ds.jobs.filter(j=>j.status==='生成中'&&j.readyAt&&Date.now()>=j.readyAt);
    ready.forEach(j=>j.status=j.data?'生成成功':'生成失败');
    if(ready.length)save(ds);
    return ds.jobs;
  }
  function renderRevisions() {
    const folders=[...new Set([...meta.sources.map(s=>s.folder),...FieldGuide.sourceFolders()])].filter(folder=>!/供应商运费/.test(folder));
    const items=[...(revisions[key]||[]),...folders.map(folder=>({date:'2026-12-04',content:'合并「'+folder+'」需求来源，按本页当前口径校准页面字段与交互。',author:'林茹'}))].map((item,index)=>({...item,index})).sort((a,b)=>b.date.localeCompare(a.date)||b.index-a.index);
    const groups=[];
    items.forEach(item=>{
      const freight=/供应商运费/.test(item.content);
      const group=groups.find(g=>g.date===item.date&&g.freight===freight);
      if(group)group.contents.push(item.content);
      else groups.push({date:item.date,author:item.author,freight,contents:[item.content]});
    });
    const body=groups.length?'<table class="revision-table"><thead><tr><th>序号</th><th>修订日期</th><th>修订内容</th><th>修订人</th></tr></thead><tbody>'+
      groups.map((group,i)=>'<tr><td>'+(i+1)+'</td><td>'+h(group.date)+'</td><td>'+group.contents.map((content,j)=>(j+1)+'、'+h(content)).join('<br>')+'</td><td>'+h(group.author)+'</td></tr>').join('')+
      '</tbody></table>':'<p class="muted">暂无修订记录</p>';
    return '<section class="revisions" id="revisions"><h2>页面修订记录</h2>'+body+'</section>';
  }
  function mount(title, description, body, setup) {
    const opts={pageTitle:title,sourceFile:'资产/settlement.js',specPanelHtml:FieldGuide.panelHtml(),bodyHtml:'<div class="page-lead">'+FieldGuide.crumb()+'<h1>'+h(title)+'</h1><p>'+h(description)+'</p></div><div id="business">'+body+'</div>'+renderRevisions()};
    window.Pages={[key]:opts};
    window.navigateTo=()=>{
      $('#app').innerHTML=Workbench.renderAdminShell(opts);Workbench.bindStage();
      setup?.($('#business'));
      FieldGuide.mount();
    };
    Workbench.init({title:'供应商管理系统',version:'结算管理',inlinePins:false,surfaces:[{key:'admin',label:document.body.dataset.role==='merchant'?'商家端':'平台端',mode:'admin',defaultPage:key}]});
    function updateMulti(dropdown){
      const selected=$$('input:checked',dropdown);
      $('[data-multi-label]',dropdown).textContent=selected.length?selected.map(el=>el.nextElementSibling.textContent).join('、'):'全部';
    }
    $$('[data-multi-select]').forEach(updateMulti);
    document.addEventListener('change',ev=>{
      const dropdown=ev.target.closest('[data-multi-select]');
      if(dropdown)updateMulti(dropdown);
    });
    document.addEventListener('toggle',ev=>{
      if(!ev.target.matches?.('[data-multi-select]')||!ev.target.open)return;
      $$('[data-multi-select][open]').forEach(el=>{if(el!==ev.target)el.open=false;});
    },true);
    document.addEventListener('click',ev=>{
      $$('[data-multi-select][open]').forEach(el=>{if(!el.contains(ev.target))el.open=false;});
    });
    document.addEventListener('reset',ev=>{
      setTimeout(()=>$$('[data-multi-select]',ev.target).forEach(el=>{el.open=false;updateMulti(el);}),0);
    });
    $('.delivery-bar a[href="#app"]').addEventListener('click',ev=>{ev.preventDefault();$('.app-main').scrollTo({top:0,behavior:'smooth'});});
    document.addEventListener('keydown',ev=>{
      if(ev.key==='Escape'&&!dialogs.length){
        const opened=$('[data-multi-select][open]');
        if(opened){opened.open=false;$('summary',opened).focus();return;}
      }
      if(ev.key==='Escape' && dialogs.length){ev.preventDefault();dialogs.at(-1).cancel();}
    });
  }
  return {meta,params,PM,CATALOG,PLATFORM,SYNC,OPT,DF,ORDER,malls,suppliers,cats,types,$,$$,h,a,source,btn,link,field,input,select,checkset,values,checked,table,badge,panel,thumb,sample,toast,modal,ask,actions,pagination,file,csv,enqueue,completeJobs,mount,url,go,date,tab,read,write,state,save,seed};
})();
