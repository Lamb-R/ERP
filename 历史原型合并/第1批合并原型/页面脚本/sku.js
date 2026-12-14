'use strict';
(() => {
  const {h,a,$,$$,btn,link,field,input,select,checkset,table,badge,panel,thumb,toast,modal,ask,actions,state,save,go,date,params,PLATFORM,CATALOG,OPT,DF,PM}=B;
  const ds=state();
  const mode=params.get('mode')||'new';
  const origin=ds.skus.find(s=>s.id===params.get('id'));
  const edit=!!origin&&mode==='edit', view=mode==='view';
  const idSet=new Set();
  const context={category:'',supplier:'',type:'',malls:B.malls.slice(),channel:'小程序',shopType:'',account:'',attributes:{产地:'',品牌:'',适用人群:''}};
  const blank=(dims={})=>({id:'',external:'',name:'',inventory:'',price:'',retail:'',tax:'',taxCode:'',prices:[],history:[],images:[],detail:[],status:'启用',dims});
  const planned=(groupId)=>groupId?ds.skus.filter(s=>!s.hidden&&s.groupId===groupId):[];
  const originalGroup=origin?(planned(origin.groupId).length?planned(origin.groupId):[origin]):[];
  const draft=params.get('draft')?B.read('sku-draft',null):null;
  const model=Object.assign({},context,draft?.base||origin||{});
  let [categoryFirst='',categorySecond='']=(model.category||'').split(' / ');
  model.attributes={...context.attributes,...model.attributes};
  let rows=draft?.rows|| (originalGroup.length?originalGroup.map(s=>({...blank(),...structuredClone(s),formerId:s.id})): [blank()]);
  if(rows.some(s=>!s.prices.length&&s.price)){
    rows.forEach(s=>{if(!s.prices.length&&s.price)s.prices=[{external:s.external,price:s.price,date:s.updated?.slice(0,10)||date().slice(0,10)}];});
  }
  rows.forEach(s=>{const current=(s.prices||[]).filter(p=>p.date&&p.date<=date().slice(0,10)).sort((a,b)=>b.date.localeCompare(a.date))[0];if(current){s.price=current.price;s.external=current.external;}});
  let dims=draft?.dims||[...new Set(rows.flatMap(r=>Object.keys(r.dims)))].map(name=>({name,values:[...new Set(rows.map(r=>r.dims[name]).filter(Boolean))]}));
  const initialDimensions=structuredClone(dims);
  let dirty=false, uid=0;
  const readonly=view?'readonly':'';
  const disabled=view?'disabled':'';
  const taxes=[['1090131','汽车用品','车辆配件',13,'无','是','汽车用品及配件'],['1010101','稻谷','谷物',9,'免税','是','税收分类样例'],['3040201','通信服务','充值',6,'无','是','虚拟服务']];
  const dateOnly=()=>date().slice(0,10);
  const recommended=['颜色','版本','尺码','尺寸','款式','材质'];
  const hints={'颜色':['黑色','红色','白色'],'版本':['标准','进阶'],'尺码':['S','M','L']};
  const changeScenario='<details class="batch-scenario"><summary>操作场景模拟</summary><label>操作结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details>';
  const succeedChange=el=>{if($('[name=scenario]',el).value==='failure'){toast('模拟操作失败，请重试');return false;}return true;};
  const askChange=(title,message,callback,folder=CATALOG)=>modal(title,'<p>'+h(message)+'</p>'+changeScenario,{folder,confirm:'确定',onConfirm:el=>{if(!succeedChange(el))return false;callback();}});

  function basicHtml(){
    const paths=B.cats.map(c=>c.split(' / '));
    const first=[...new Set(paths.map(p=>p[0]))], second=[...new Set(paths.filter(p=>p[0]===categoryFirst).map(p=>p[1]))];
    const third=B.cats.filter(c=>{const p=c.split(' / ');return p[0]===categoryFirst&&p[1]===categorySecond;});
    const locked=view||edit;
    const category=select('category-first',first,categoryFirst,{all:'请选择一级分类',disabled:locked})+select('category-second',second,categorySecond,{all:'请选择二级分类',disabled:locked||!categoryFirst})+select('category',third,model.category,{all:'请选择三级分类',disabled:locked||!categorySecond});
    return '<div class="form-grid">'+field('商品类目 *','<div class="category-cascade">'+category+'</div>')+field('商品种类 *',select('type',B.types,model.type,{all:'请选择',disabled:locked}))+field('供应商 *',select('supplier',B.suppliers,model.supplier,{all:'请选择',disabled:view}))+field('对账商务项目',input('account',model.account,readonly))+field('可售渠道',select('channel',['小程序','H5','APP'],model.channel,{disabled:view}))+'</div><fieldset class="spec-editor" '+disabled+'><legend>可售商城</legend>'+checkset('mall',B.malls,model.malls)+'</fieldset>';
  }
  function attrsHtml(){
    return '<div class="form-grid">'+field('产地',input('attr-产地',model.attributes.产地,readonly+' placeholder="输入"'))+field('品牌',input('attr-品牌',model.attributes.品牌,readonly+' list="brands"')+'<datalist id="brands"><option value="示例品牌"><option value="品牌 A"><option value="品牌 B"></datalist>')+field('适用人群',select('attr-适用人群',['通用','车主','会员'],model.attributes.适用人群,{all:'请选择',disabled:view}))+'</div>';
  }
  function specsHtml(){
    return (dims.length?dims.map(d=>'<div class="spec-editor"><div class="toolbar"><strong>'+h(d.name)+'</strong>'+d.values.map(v=>'<span class="badge">'+h(v)+(view?'':btn('删除','remove-val','text',{dimension:d.name,value:v}))+'</span>').join('')+'</div>'+
      (view?'':'<div class="toolbar">'+input('specValue','','aria-label="新增'+a(d.name)+'规格值" data-dim="'+a(d.name)+'" placeholder="输入规格值"')+btn('添加规格值','add-val','',{dimension:d.name})+btn('删除规格类型','remove-dim','danger',{dimension:d.name})+'</div>')+'</div>').join(''):'<p class="muted">无规格。</p>')+
      (view?'':'<div class="toolbar">'+btn('添加规格类型','add-dim','primary')+'</div>');
  }
  function rowHtml(){
    return table(['序号',...dims.map(d=>h(d.name)),'SKU编码','SKU名称','SKU主图','供应商SKU编码','供应商结算价（元）','建议零售价（元）','库存','税率（%）','税收分类编码','SKU详情图','状态','操作'],rows.map((r,i)=>{
      const extras='data-row="'+i+'" '+readonly;
      return [i+1,...dims.map(d=>h(r.dims[d.name]||'—')),input('id',r.id,extras+' aria-label="SKU编码 '+(i+1)+'"'),input('name',r.name,extras+' aria-label="SKU名称 '+(i+1)+'"'),
        thumb(r.images[0])+ (view?(r.images[0]?btn('放大','main-preview','text',{i}):''):btn('主图','main','text',{i})),input('external',r.external,extras+(edit?' readonly':'')+' aria-label="供应商SKU编码 '+(i+1)+'"'),h(r.price||'—')+' '+(view?btn('历史价格','history','text',{i}):btn(r.price?'编辑价格':'添加价格','price','text',{i})),
        input('retail',r.retail,extras+' type="number" min="0" step=".01" aria-label="建议零售价"'),input('inventory',r.inventory,extras+' type="number" min="0" step="1" aria-label="库存 '+(i+1)+'"'),input('tax',r.tax,extras+' type="number" min="0" max="100" step="1" aria-label="税率 '+(i+1)+'"'),input('taxCode',r.taxCode,extras+' aria-label="税收分类编码 '+(i+1)+'"')+(view?'':btn('选择','tax','text',{i})),view?btn('查看 '+r.detail.length+' 张','detail-view','text',{i,disabled:!r.detail.length}):btn(r.detail.length?'已添加 '+r.detail.length+' 张':'添加图片','detail','text',{i}),
        view?badge(r.status):'<select name="status" data-row="'+i+'" aria-label="SKU状态"><option '+(r.status==='启用'?'selected':'')+'>启用</option><option '+(r.status==='停用'?'selected':'')+'>停用</option></select>',view?'—':btn('删除','remove-row','danger text',{i,disabled:dims.length>0})
      ];
    }));
  }
  const renderMatrix=()=>{$('#matrix').innerHTML=rowHtml();};
  function redraw(){ $('#sku-specs').innerHTML=specsHtml();renderMatrix(); }
  function refreshBase(){ $('#sku-base').innerHTML=basicHtml();$('#sku-attributes').innerHTML=attrsHtml(); }
  function combination(list) {
    if(!list.length)return [{}];
    if(list.some(s=>!s.values.length))return [];
    return list.reduce((acc,d)=>acc.flatMap(values=>d.values.map(val=>({...values,[d.name]:val}))),[{}]);
  }
  const dimKey = values=>Object.entries(values||{}).sort().map(([k,v])=>k+'='+v).join('|');
  function recompose(next, clear){
    const matched=new Map(rows.map(r=>[dimKey(r.dims),r]));
    const combos=combination(next);
    if(combos.length>150){toast('本地评审一次最多展示 150 个规格组合');return;}
    dims=next;
    rows=combos.map(d=>clear?blank(d):(matched.get(dimKey(d))||blank(d)));
    dirty=true;redraw();
  }
  function addDim(){
    if(!model.category){toast('请先选择分类');return;}
    if(dims.length>=3){toast('最多可添加 3 个规格类型');return;}
    modal('添加规格类型','<div class="form-grid">'+field('规格类型',input('spec-name','','autofocus list="specs-names"')+'<datalist id="specs-names">'+recommended.map(x=>'<option value="'+a(x)+'">').join('')+'</datalist>')+field('规格值',input('spec-values','','placeholder="例如 黑色、红色"'))+'</div><p class="muted">多个规格值以逗号或顿号分隔。</p>'+changeScenario,{folder:OPT,confirm:'添加',onConfirm:(el,close)=>{
      const name=$('[name=spec-name]',el).value.trim();
      const values=$('[name=spec-values]',el).value.split(/[、,，]/).map(x=>x.trim()).filter(Boolean);
      if(!name||dims.some(d=>d.name===name)){toast('请输入不同的规格类型');return false;}
      if(!values.length){toast('请输入规格值');return false;}
      if(!succeedChange(el))return false;
      const next=[...dims,{name,values:[...new Set(values)]}];
      close();
      if(rows.some(r=>r.id||r.name||r.price)){askChange('变更规格类型','变更规格类型后，所有已填写的 SKU 信息将清空，是否确认？',()=>recompose(next,true),OPT);}
      else recompose(next,true);
      return false;
    }});
  }
  function removeDim(name){
    askChange('删除规格类型','删除规格后已填写的 SKU 信息将清空，是否确认删除此规格？',()=>recompose(dims.filter(d=>d.name!==name),true),OPT);
  }
  function addVal(name){
    const box=$$('input[name=specValue]').find(n=>n.dataset.dim===name);
    const value=box.value.trim();
    const dim=dims.find(x=>x.name===name);
    if(!value||dim.values.includes(value)){toast('请输入不同的规格值');return;}
    recompose(dims.map(d=>d.name===name?{...d,values:[...d.values,value]}:d),false);
  }
  function removeVal(name,value){
    const dim=dims.find(x=>x.name===name);
    if(dim.values.length===1){removeDim(name);return;}
    askChange('移除规格值','将清空“'+name+'：'+value+'”对应的 SKU，其他组合已填写内容保留。是否继续？',()=>recompose(dims.map(d=>d.name===name?{...d,values:d.values.filter(v=>v!==value)}:d),false),OPT);
  }
  function taxPicker(i){
    const dlg=modal('选择税收分类编码','<form data-tax-filter><div class="form-grid">'+field('税收分类编码',input('code'))+field('税收分类名称',input('name'))+field('税收分类简称',input('alias'))+'</div><div class="toolbar"><button class="btn primary" type="submit">搜索</button><button class="btn" type="reset">重置</button></div></form><div data-taxes></div>',{folder:CATALOG,wide:true});
    const f=$('[data-tax-filter]',dlg);
    const render=(code='',name='',alias='')=>$('[data-taxes]',dlg).innerHTML=table(['税收分类编码','税收分类名称','简称','税率','优惠政策','是否可用','说明','操作'],taxes.filter(r=>r[5]==='是'&&r[0].includes(code)&&r[1].includes(name)&&r[2].includes(alias)).sort((x,y)=>x[0].localeCompare(y[0])).map(r=>[...r.map(h),btn('选择','select-tax','text',{code:r[0]})]));
    f.onsubmit=ev=>{ev.preventDefault();const v=B.values(f);render(v.code,v.name,v.alias);};
    f.onreset=()=>render();
    actions(dlg,{'select-tax':t=>{const r=taxes.find(x=>x[0]===t.dataset.code);rows[i].taxCode=r[0];rows[i].tax=r[3];dirty=true;renderMatrix();$('[data-close]',dlg).click();}});
    render();
  }
  function prices(i,historyOnly=false) {
    const row=rows[i];
    const priceEdit=edit&&!!(row.formerId||originalGroup.some(s=>s.id===row.id));
    if(model.supplier==='东风商城'&&!historyOnly){
      if(!row.id){toast('请先填写 SKU 编码');return;}
      if(!/^DF(?:1001|2001)$/i.test(row.id)){
        modal('商品状态异常','<p>商品状态异常，请检查此供应商的商品状态。可用演示编码为 DF1001 或 DF2001。</p>',{folder:DF,dismiss:'关闭'});return;
      }
      const price=row.id.toUpperCase()==='DF1001'?'109.00':'129.00';
      modal('东风商城结算价','<p>商品编码：'+h(row.id)+'　商品状态：已上架</p><p>查询价格：<strong>'+price+' 元</strong></p><p>此价格仅用于展示，实际结算以下单时实时查询结果为准。</p>',{folder:DF,confirm:'确定',onConfirm:()=>{row.price=price;row.external=row.external||row.id;row.prices=[{external:row.external,price,date:dateOnly(),...(!priceEdit?{startsOnSkuSave:true}:{})}];dirty=true;renderMatrix();}});return;
    }
    let drafts=(row.prices||[]).filter(p=>!priceEdit||!p.date||p.date>dateOnly()).map(p=>({...p}));
    if(!priceEdit&&!drafts.length)drafts=[{external:row.external,price:row.price,date:''}];
    if(priceEdit&&!drafts.length)drafts=[{external:row.external,price:'',date:''}];
    const current=priceEdit?[...(row.prices||[])].filter(p=>p.date&&p.date<=dateOnly()).sort((x,y)=>y.date.localeCompare(x.date))[0]:undefined;
    const history=[...(row.history||[]),...(row.prices||[]).filter(p=>p.date&&p.date<dateOnly()&&p!==current)].sort((x,y)=>x.date.localeCompare(y.date));
    const dlg=modal(historyOnly?'历史价格':'设置供应商结算价',
      (priceEdit&&!historyOnly?'<div class="toolbar">'+btn('编辑价格','price-tab','',{tab:'edit'})+btn('历史价格','price-tab','',{tab:'history'})+'</div>':'')+
      '<div data-price-history '+(!historyOnly&&priceEdit?'hidden':'')+'>'+(historyOnly||priceEdit?table(['供应商SKU编码','结算价（元）','开始生效时间'],history.map(p=>[h(p.external),h(p.price),h(p.date)]),'暂无历史价格'):'')+'</div>'+
      (historyOnly?'':'<div data-price-edit>'+(current?'<p>当前编码：'+h(current.external)+'　当前价：'+h(current.price)+' 元　生效时间：'+h(current.date)+'</p>':'')+'<div class="toolbar">'+btn('添加阶段','add-phase')+'</div><div data-price-rows></div><details class="batch-scenario"><summary>操作场景模拟</summary><label>保存结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details></div>'),
      {folder:CATALOG,confirm:historyOnly?'':'确定',onConfirm:()=>{
        const valid=[]; const dates=new Set();
        for(const [index,p] of drafts.entries()){
          if(!p.price||((priceEdit||index>0)&&!p.date))continue;
          const effective=p.date||dateOnly();
          if(!/^[a-z0-9]+$/i.test(p.external||'')||!/^\d+(\.\d{1,2})?$/.test(p.price)){toast('编码仅英文或数字，价格非负且最多两位小数');return false;}
          if((priceEdit&&effective<=dateOnly())||(!priceEdit&&index>0&&effective<=dateOnly())||dates.has(effective)){toast('不同价格的生效时间至少相差1天');return false;}
          dates.add(effective);valid.push({...p,date:effective,...(!priceEdit&&index===0?{startsOnSkuSave:true}:{})});
        }
        if(!valid.length&&!current){toast('请填写结算价和生效日期');return false;}
        if($('[name=scenario]',dlg).value==='failure'){toast('模拟保存失败，请重试');return false;}
        row.prices=current?[current,...valid]:valid;
        row.history=history;
        const active=row.prices.filter(p=>p.date<=dateOnly()).sort((x,y)=>y.date.localeCompare(x.date))[0];
        row.price=active?.price||'';row.external=active?.external||row.external;
        dirty=true;renderMatrix();
      }});
    if(historyOnly)return;
    const draw=()=>{
      $('[data-price-rows]',dlg).innerHTML=table(['阶段','供应商SKU编码','结算价（元）','生效日期','操作'],drafts.map((p,k)=>[
        k+1,input('external',p.external,'data-phase="'+k+'" aria-label="阶段编码"'),input('price',p.price,'data-phase="'+k+'" type="number" min="0" step=".01" aria-label="阶段结算价"'),
        !priceEdit&&!k?'立即生效':input('date',p.date,'data-phase="'+k+'" type="date" aria-label="生效日期"'),btn('删除','remove-phase','text danger',{k,disabled:!priceEdit&&k===0})
      ]));
    };
    dlg.addEventListener('input',ev=>{const t=ev.target;if(t.dataset.phase!==undefined)drafts[+t.dataset.phase][t.name]=t.value;});
    dlg.addEventListener('focusout',ev=>{const t=ev.target,k=Number(t.dataset.phase);if(t.name!=='price'||!t.value||k!==drafts.length-1||drafts.length+(current?1:0)>=3)return;drafts.push({external:drafts[k].external||row.external,price:'',date:''});draw();});
    actions(dlg,{'price-tab':t=>{const hist=t.dataset.tab==='history';$('[data-price-history]',dlg).hidden=!hist;$('[data-price-edit]',dlg).hidden=hist;},'add-phase':()=>{
      if(drafts.length+(current?1:0)>=3){toast('最多设置 3 个阶段价格');return;}
      if(drafts.at(-1)&&!drafts.at(-1).price){toast('请先填写当前阶段的价格');return;}
      drafts.push({external:drafts.at(-1)?.external||row.external,price:'',date:''});draw();
    },'remove-phase':t=>{drafts.splice(+t.dataset.k,1);draw();}});
    draw();
  }
  function bulk(){
    const fields=['库存','状态','供应商结算价'];
    let stages=[{price:'',date:''}];
    const dlg=modal('批量设置 SKU','<div class="form-grid">'+field('规格类型',select('dim',dims.map(x=>x.name),'',{all:'全部SKU'}))+field('规格值',select('val',[],'',{all:'全部值'}))+field('编辑字段',select('prop',fields,'库存'))+'<div data-bulk-simple>'+field('值',input('value','','autofocus placeholder="库存或启用/停用"'))+'</div></div><div data-bulk-price hidden><p>新增 SKU 的首段价格在保存 SKU 当天生效；已有 SKU 的阶段价格按所填日期生效。最多保留三个当前及未来价格阶段。</p><div data-bulk-stages></div><div class="toolbar">'+btn('添加阶段','bulk-add-phase')+'</div></div><details class="batch-scenario"><summary>操作场景模拟</summary><label>设置结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details>',{folder:CATALOG,confirm:'应用',onConfirm:el=>{
      const dim=$('[name=dim]',el).value,val=$('[name=val]',el).value,prop=$('[name=prop]',el).value,value=$('[name=value]',el).value.trim();
      if(prop==='库存'&&!/^\d+$/.test(value)||prop==='状态'&&!['启用','停用'].includes(value)){toast('请输入有效的 '+prop);return false;}
      const key={'库存':'inventory','状态':'status','供应商结算价':'price'}[prop];
      const targets=rows.filter(r=>!val||r.dims[dim]===val);
      if(!targets.length){toast('没有符合条件的 SKU');return false;}
      if(prop==='库存'&&targets.some(r=>Number(value)<Number(originalGroup.find(x=>x.id===r.formerId)?.inventory||0))){toast('库存不能小于当前库存');return false;}
      const plans=[];
      if(prop==='供应商结算价'){
        if(stages.some(p=>!/^\d+(\.\d{1,2})?$/.test(p.price))){toast('每个阶段请输入非负数价格，最多两位小数');return false;}
        for(const r of targets){
          const existing=!!(r.formerId||originalGroup.some(s=>s.id===r.id));
          const original=(r.prices||[]).map(p=>({...p}));
          if(existing&&!original.length&&r.price!=='')original.push({external:r.external,price:r.price,date:'1900-01-01'});
          const current=original.filter(p=>p.date&&p.date<=dateOnly()).sort((a,b)=>b.date.localeCompare(a.date))[0];
          const external=current?.external||r.external;
          if(!/^[a-z0-9]+$/i.test(external||'')){toast('请先为所选 SKU 填写供应商商品编码');return false;}
          const future=original.filter(p=>p.date&&p.date>dateOnly());
          if((current?1:0)+future.length+stages.length>3){toast('部分 SKU 当前及未来价格阶段超过 3 个，请分别设置');return false;}
          const added=[];
          for(const [i,p] of stages.entries()){
            const firstNew=!existing&&i===0;
            if(!firstNew&&(!p.date||p.date<=dateOnly())){toast('阶段生效日期须晚于今天');return false;}
            const effective=firstNew?dateOnly():p.date;
            if([...future,...added].some(x=>x.date===effective)){toast('价格阶段生效日期重复，请重新设置');return false;}
            added.push({external,price:p.price,date:effective,...(firstNew?{startsOnSkuSave:true}:{pendingBulkStage:true})});
          }
          plans.push({row:r,prices:[...original,...added],firstNew:!existing});
        }
      }
      if($('[name=scenario]',el).value==='failure'){toast('模拟设置失败，请重试');return false;}
      if(prop==='供应商结算价')plans.forEach(({row,prices,firstNew})=>{row.prices=prices;if(firstNew)row.price=stages[0].price;});
      else targets.forEach(r=>{r[key]=value;});
      dirty=true;renderMatrix();
    }});
    const drawStages=()=>{$('[data-bulk-stages]',dlg).innerHTML=table(['阶段','结算价（元）','生效日期','操作'],stages.map((p,i)=>[i+1,input('stage-price',p.price,'data-stage="'+i+'" type="number" min="0" step="0.01" aria-label="阶段价格"'),input('stage-date',p.date,'data-stage="'+i+'" type="date" aria-label="阶段生效日期"'),btn('删除','bulk-remove-phase','text danger',{i,disabled:stages.length===1})]));};
    drawStages();
    $('[name=prop]',dlg).onchange=ev=>{$('[data-bulk-price]',dlg).hidden=ev.target.value!=='供应商结算价';$('[data-bulk-simple]',dlg).hidden=ev.target.value==='供应商结算价';};
    dlg.addEventListener('input',ev=>{const t=ev.target;if(t.dataset.stage!==undefined)stages[+t.dataset.stage][t.name==='stage-price'?'price':'date']=t.value;});
    actions(dlg,{'bulk-add-phase':()=>{if(stages.length>=3){toast('最多设置 3 个阶段');return;}stages.push({price:'',date:''});drawStages();},'bulk-remove-phase':t=>{if(stages.length>1){stages.splice(+t.dataset.i,1);drawStages();}}});
    $('[name=dim]',dlg).onchange=ev=>{
      const next=select('val',dims.find(d=>d.name===ev.target.value)?.values||[],'',{all:'全部值'});
      $('[name=val]',dlg).outerHTML=next;
    };
  }
  function quit(){
    if(!dirty||edit||view){go('skus');return;}
    const dlg=modal('离开新增 SKU？','<div class="toolbar">'+btn('直接退出','discard')+'</div>',{folder:CATALOG,confirm:'保存草稿',onConfirm:()=>{B.write('sku-draft',{base:model,rows,dims});go('skus');}});
    actions(dlg,{discard:()=>{B.write('sku-draft',null);go('skus');}});
  }
  function findError(){
    if(!model.category||!model.supplier)return '请填写商品类目和供应商';
    if(!model.type)return '请选择商品种类';
    if(!model.account.trim())return '请填写对账商务项目';
    if(!model.malls.length)return '请选择可售商城';
    if(!rows.length)return '请填写至少一项 SKU';
    idSet.clear();
    for(const [i,r] of rows.entries()){
      const idx='第 '+(i+1)+' 行：';
      if(!r.name.trim()||!r.id&&r.status==='启用')return idx+'请填写 SKU 编码和名称';
      if(r.id&&!/^[a-z0-9]+$/i.test(r.id))return idx+'SKU 编码只允许英文字母和数字';
      if(r.id&&(idSet.has(r.id)||state().skus.some(x=>x.id===r.id&&!originalGroup.some(s=>s.id===x.id))))return idx+'SKU 编码已存在';
      if(r.id)idSet.add(r.id);
      if(r.inventory!==''&&!/^\d+$/.test(String(r.inventory)))return idx+'库存须为非负整数';
      if(r.status==='启用'&&(!r.external||r.price===''||r.price==null))return idx+'启用 SKU 须填写供应商商品编码和结算价';
      if(r.tax===''||r.tax==null)return idx+'请填写税率';
      if(r.taxCode===''||r.taxCode==null)return idx+'请填写税收分类编码';
      if(!/^\d+$/.test(String(r.taxCode)))return idx+'税收分类编码只允许数字';
      if(+r.inventory<+(originalGroup.find(s=>s.id===r.formerId)?.inventory||0))return idx+'库存不能小于当前库存';
      if(r.tax!==''&&!['0','6','9','11','13','16','17'].includes(String(r.tax)))return idx+'请输入有效税率';
      if(r.price&&!/^\d+(\.\d{1,2})?$/.test(String(r.price)))return idx+'结算价最多两位小数';
      if((r.prices||[]).some(p=>p.pendingBulkStage&&p.date<=dateOnly()))return idx+'批量设置的阶段生效日期须晚于保存当天，请重新设置';
      if((r.prices||[]).some(p=>p.startsOnSkuSave)&&(r.prices||[]).some(p=>!p.startsOnSkuSave&&p.date&&p.date<=dateOnly()))return idx+'不同价格的生效时间至少相差1天，请重新设置阶段价格';
      if(r.external&&!/^[a-z0-9]+$/i.test(r.external))return idx+'供应商 SKU 编码只允许英文字母和数字';
    }
    return '';
  }
  function persist(downIds){
    const latest=state();
    const groupId=origin?.groupId||'G'+Date.now();
    const stored=rows.map(r=>{
      const previous=originalGroup.find(s=>s.id===r.id);
      const {formerId,...fields}=r;
      fields.prices=(fields.prices||[]).map(p=>{const {startsOnSkuSave,pendingBulkStage,...rest}=p;return startsOnSkuSave?{...rest,date:dateOnly()}:rest;});
      return {...fields,id:r.id||'SKU'+Date.now()+String(++uid),groupId,hidden:false,category:model.category,type:model.type,supplier:model.supplier,malls:model.malls,channel:model.channel,account:model.account,shopType:model.shopType,attributes:model.attributes,inventory:r.inventory===''?'':Number(r.inventory),created:previous?.created||date(),updated:date()};
    });
    const storedIds=new Set(stored.map(s=>s.id));
    // Removed IDs are retained as disabled history. Product references remain until a later listing edit.
    latest.skus=latest.skus.filter(s=>!storedIds.has(s.id)).map(s=>originalGroup.some(x=>x.id===s.id)?{...s,status:'停用',hidden:true,updated:date()}:s);
    latest.skus.push(...stored);
    latest.products.filter(p=>downIds.includes(p.id)).forEach(p=>{p.status='已下架';p.updated=date();});
    save(latest);B.write('sku-draft',null);
    if(downIds.length){toast('操作成功，关联商品已下架');setTimeout(()=>go('sku',{id:stored[0].id,mode:'edit'}),550);}
    else go('skus',{saved:stored[0].id});
  }
  function submit(){
    const error=findError();
    if(error){toast(error);const match=error.match(/^第 (\d+) 行/);if(match){const row=$('[data-row="'+(+match[1]-1)+'"]');row?.setAttribute('aria-invalid','true');row?.focus();}return;}
    const originals=new Set(originalGroup.map(s=>s.id));
    const removed=originalGroup.filter(x=>!rows.some(r=>r.id===x.id)).map(s=>s.id);
    const mallChanged=edit&&JSON.stringify([...(origin?.malls||[])].sort())!==JSON.stringify([...(model.malls||[])].sort());
    const affected=new Set(removed);
    if(edit){
      const specSignature=items=>JSON.stringify(items.map(d=>[d.name,[...d.values].sort()]).sort((a,b)=>a[0].localeCompare(b[0])));
      const specChanged=specSignature(dims)!==specSignature(initialDimensions);
      if(mallChanged||specChanged)originalGroup.forEach(s=>affected.add(s.id));
      rows.forEach(r=>{const before=originalGroup.find(s=>s.id===(r.formerId||r.id));if(before&&(r.id!==before.id||r.status!==before.status||dimKey(r.dims)!==dimKey(before.dims)))affected.add(before.id);});
    }
    const targets=state().products.filter(p=>p.status==='上架'&&p.skus.some(id=>affected.has(id)));
    if(targets.length||removed.length){
      const ordered=targets.slice().sort((a,b)=>(b.listedAt||'').localeCompare(a.listedAt||''));
      modal('保存前确认','<p>'+h(targets.length?'以下商品正在上架，需要全部下架后才可保存当前修改。':'原 SKU 编码将保留在历史中，状态变为停用。')+'</p>'+
        (targets.length?table(['商品名称','可售商城','包含当前SKU'],ordered.map(p=>[h(p.name),h((p.malls||[]).join('、')),h(p.skus.filter(id=>originals.has(id)).join('、'))]))+'<p><button type="button" class="guide-open text" data-guide-group="actions" data-guide-term="全部下架并保存">查看对应规则</button></p>':'')+(removed.length?'<p>停用并隐藏：'+h(removed.join('、'))+'</p>':'')+'<details class="batch-scenario"><summary>操作场景模拟</summary><label>保存结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details>',{folder:OPT,confirm:targets.length?'全部下架并保存':'确定并保存',onConfirm:el=>{if($('[name=scenario]',el).value==='failure'){toast('模拟保存失败，请重试');return false}persist(targets.map(p=>p.id))}});
    } else persist([]);
  }
  const pageTitle=view?'查看 SKU':edit?'编辑 SKU':'新增 SKU';
  B.mount(pageTitle,'维护分类、规格组合、供应商结算价与库存。',panel('基本信息','<div id="sku-base">'+basicHtml()+'</div>')+
    panel('商品属性','<div id="sku-attributes">'+attrsHtml()+'</div>')+
    panel('商品规格','<div id="sku-specs">'+specsHtml()+'</div>')+
    panel('价格及库存','<div class="toolbar">'+(!view?btn('添加一行 SKU','add-row','',{disabled:dims.length>0})+btn('按规格批量设置','bulk'):'')+'</div><div id="matrix">'+rowHtml()+'</div>')+
    panel(null,'<div class="toolbar">'+btn(view?'返回':'取消','quit')+(!view?btn('确定并保存','save','primary'):'')+'</div>'),root=>{
      root.addEventListener('input',ev=>{
        const t=ev.target;
        t.removeAttribute('aria-invalid');
        if(t.dataset.row!==undefined&&!view&&t.name!=='status'){
          const r=rows[+t.dataset.row];if(t.name==='id')t.value=t.value.replace(/\s/g,'');r[t.name]=t.value;dirty=true;
        }
        if(t.name==='account'){model.account=t.value;dirty=true;}
        if(t.name.startsWith('attr-')){model.attributes[t.name.slice(5)]=t.value;dirty=true;}
      });
      root.addEventListener('focusin',ev=>{const t=ev.target;if(t.name==='id'&&t.dataset.row!==undefined)t.dataset.before=t.value;});
      root.addEventListener('change',ev=>{
        const t=ev.target;
        if(view)return;
        if(t.name==='category-first'||t.name==='category-second'){
          const first=t.name==='category-first'?t.value:categoryFirst;
          const second=t.name==='category-first'?'':t.value;
          const apply=()=>{categoryFirst=first;categorySecond=second;model.category='';model.account=first;model.attributes={...context.attributes};recompose([],true);refreshBase();};
          if(model.category)modal('切换分类','<p>切换分类会清空商品属性与规格，是否确认切换？</p>'+changeScenario,{folder:CATALOG,confirm:'确定',onConfirm:el=>{if(!succeedChange(el))return false;apply();},onCancel:refreshBase});
          else apply();
          return;
        }
        if(t.name==='category'){
          const old=model.category,next=t.value;
          const apply=()=>{model.category=next;model.account=next.split(' / ')[0];model.attributes={...context.attributes};recompose([],true);refreshBase();};
          if(old&&old!==next)modal('切换分类','<p>切换分类会清空商品属性与规格，是否确认切换？</p>'+changeScenario,{folder:CATALOG,confirm:'确定',onConfirm:el=>{if(!succeedChange(el))return false;apply();},onCancel:()=>{t.value=old;}});
          else if(old!==next){model.category=next;model.account=next.split(' / ')[0];dirty=true;refreshBase();}
        }
        if(t.name==='supplier'){
          const old=model.supplier,next=t.value;
          if(old==='东风商城'&&next!==old&&rows.some(r=>r.price)){
            modal('切换供应商','<p>切换供应商将清空东风商城结算价，是否确认？</p>'+changeScenario,{folder:DF,confirm:'确定',onCancel:()=>{t.value=old;},onConfirm:el=>{if(!succeedChange(el))return false;model.supplier=next;rows.forEach(r=>{r.price='';r.prices=[];});dirty=true;renderMatrix();}});
          }else{model.supplier=next;dirty=true;}
        }
        if(['type','channel'].includes(t.name)){model[t.name]=t.value;dirty=true;}
        if(t.name==='mall'){model.malls=B.checked('mall',root);dirty=true;}
        if(t.dataset.row===undefined)return;
        const row=rows[+t.dataset.row];
        if(t.name==='id'&&model.supplier==='东风商城'&&row.price&&t.dataset.before!==undefined&&t.dataset.before!==t.value){
          const old=t.dataset.before;
          modal('修改 SKU 编码','<p>修改 SKU 编码将清空当前东风结算价，是否确认？</p>'+changeScenario,{folder:DF,confirm:'确定',onCancel:()=>{row.id=old;t.value=old;},onConfirm:el=>{if(!succeedChange(el))return false;row.price='';row.prices=[];renderMatrix();}});
        }
        if(t.name==='inventory'&&t.value!==''){
          const old=Number(originalGroup.find(s=>s.id===row.formerId)?.inventory||0);
          if(+t.value<old){t.value=String(old);toast('编辑库存不能小于当前库存');}
          row.inventory=t.value;
        }
        if(t.name==='status'){row.status=t.value;dirty=true;}
        if(t.name==='taxCode'){
          const tax=taxes.find(r=>r[0]===t.value);
          if(tax){row.tax=tax[3];renderMatrix();}
        }
      });
      actions(root,{
        'add-dim':addDim,'remove-dim':t=>removeDim(t.dataset.dimension),'add-val':t=>addVal(t.dataset.dimension),'remove-val':t=>removeVal(t.dataset.dimension,t.dataset.value),
        'add-row':()=>{if(!dims.length){rows.push(blank());dirty=true;renderMatrix();}},
        'remove-row':t=>{if(rows.length<2){toast('至少保留一项 SKU');return;}askChange('删除 SKU 行','确认删除当前行？',()=>{rows.splice(+t.dataset.i,1);dirty=true;renderMatrix();},CATALOG);},
        bulk,quit,save:submit,tax:t=>taxPicker(+t.dataset.i),price:t=>prices(+t.dataset.i),history:t=>prices(+t.dataset.i,true),
        main:t=>{const r=rows[+t.dataset.i];Media.gallery('SKU 主图',r.images,arr=>{r.images=arr;dirty=true;renderMatrix();},{limit:1,df:true});},
        detail:t=>{const r=rows[+t.dataset.i];Media.gallery('添加 SKU 详情图',r.detail,arr=>{r.detail=arr;dirty=true;renderMatrix();},{limit:50,df:true});},
        'main-preview':t=>Media.preview(rows[+t.dataset.i].images[0],'SKU 主图'),
        'detail-view':t=>{const arr=rows[+t.dataset.i].detail;const box=modal('SKU 详情图',Media.render(arr),{dismiss:'关闭',folder:CATALOG});actions(box,{'preview-image':t=>Media.preview(arr[+t.dataset.index],'SKU 详情图')});}
      });
    });
  function showDownConfirm(){
    const sample=[{name:'示例商品A',malls:['日产商城','南方商城'],skus:['SKU001','SKU002']},{name:'示例商品B',malls:['启辰商城'],skus:['SKU003']}];
    modal('保存前确认','<p>以下商品正在上架，需要全部下架后才可保存当前修改。</p>'+table(['商品名称','可售商城','包含当前SKU'],sample.map(p=>[h(p.name),h(p.malls.join('、')),h(p.skus.join('、'))]))+'<p class="muted">示例数据，不会修改业务数据。</p>',{confirm:'全部下架并保存',onConfirm:(el,close)=>{close();toast('模拟成功：关联商品已下架并保存');}});
  }
  function showDownExample(){
    const body='<p>示例：编辑 SKU001 并保存时，关联的上架商品如下。</p>'+
      table(['商品名称','可售商城','包含当前SKU'],[['示例商品A','日产商城、南方商城','SKU001、SKU002'],['示例商品B','启辰商城','SKU003']])+
      '<p><strong>商品名称：</strong>关联上架商品的名称，数据来源为商品上架。</p>'+
      '<p><strong>可售商城：</strong>该商品当前上架的商城，多个商城用“、”连接。</p>'+
      '<p><strong>包含当前SKU：</strong>仅显示该商品内属于当前SKU列表的SKU，关联的其他批次SKU不显示。</p>'+
      '<p class="muted">示例数据，不会修改业务数据。</p>';
    modal('示例：全部下架并保存',body,{wide:true,dismiss:'关闭'});
  }
  document.addEventListener('guide:demo',event=>{
    const id=event.detail.id;
    if(id==='sku-down')showDownConfirm();
    else if(id==='sku-down-example')showDownExample();
  });
})();
