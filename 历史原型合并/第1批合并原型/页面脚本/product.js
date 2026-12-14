'use strict';
(() => {
  const {h,a,$,$$,btn,link,field,input,select,checkset,table,badge,panel,thumb,toast,modal,ask,actions,state,save,go,date,params,CATALOG,SYNC,DF,PM}=B;
  const ds=state(), mode=params.get('mode')||'new';
  const base=ds.products.find(p=>p.id===params.get('id'));
  const readonly=mode==='view', editing=mode==='edit', copying=mode==='copy';
  const defaults={name:'',malls:B.malls.slice(),skus:[],stocks:{},category:'',type:'',supplier:'',account:'',skuImages:{},skuDetails:{},skuRetail:{},main:[],transparent:[],gallery:[],detail:[],video:[],cover:[],poster:[]};
  const doc=Object.assign({},defaults,structuredClone(base||{}),params.get('draft')?B.read('product-draft',{}):{});
  if(doc.transparent?.length&&!doc.transparentMigrated){
    if(!doc.poster?.length)doc.poster=[...doc.transparent];
    doc.transparentMigrated=true;
  }
  if(copying){delete doc.id;doc.name+='（复制）';doc.stocks={};}
  if(base&&!doc.main.length)doc.main=[B.sample(doc.name,doc.color)];
  let dirty=false;
  const confirmAction=(title,message,callback)=>modal(title,'<p>'+h(message)+'</p><details class="batch-scenario"><summary>操作场景模拟</summary><label>操作结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details>',{folder:CATALOG,confirm:'确定',onConfirm:el=>{if($('[name=scenario]',el).value==='failure'){toast('模拟操作失败，请重试');return false;}callback();}});
  const mediaFields=[['main','商品主图',1],['gallery','商品轮播图',9],['detail','商品详情图',50],['video','视频',1],['cover','视频封面',1],['poster','宣传图',1]];
  const sku = id => state().skus.find(s=>s.id===id);
  const currentPrice=s=>(s.prices||[]).filter(p=>p.date&&p.date<=date().slice(0,10)).sort((x,y)=>y.date.localeCompare(x.date))[0]||s;
  function compatible(s,chosen){
    const ref=chosen.map(sku).find(Boolean);
    return !ref||(ref.supplier===s.supplier&&ref.category===s.category&&ref.type===s.type&&Object.keys(ref.dims||{}).sort().join('|')===Object.keys(s.dims||{}).sort().join('|'));
  }
  function picker(){
    if(!doc.malls.length){toast('请先选择可售商城');return;}
    const picked=new Set(doc.skus);
    let q={}, only=false;
    const dlg=modal('选择 SKU','<form id="pick-sku"><div class="form-grid">'+field('后台分类',select('category',B.cats,'',{all:'全部'}))+field('商品种类',select('type',B.types,'',{all:'全部'}))+field('SKU名称',input('name','','placeholder="SKU名称"'))+field('SKU编码',input('code','','placeholder="SKU编码"'))+field('商品规格','<span data-spec-filter><button type="button" class="btn" data-action="choose-category-first">请先选择商品后台分类</button></span>')+field('更新时间起',input('from','','type="date"'))+field('更新时间止',input('to','','type="date"'))+'</div><div class="toolbar"><button class="btn primary" type="submit">搜索</button><button class="btn" type="reset">重置</button>'+btn('全选可选','all')+btn('仅看已选','only')+'<span data-picked></span></div></form><div data-candidates></div>',{wide:true,folder:SYNC,confirm:'确定',onConfirm:()=>{
      if(!picked.size){toast('请选择 SKU');return false;}
      doc.skus=[...picked];
      const first=sku(doc.skus[0]);
      if(first){doc.category=first.category;doc.type=first.type;doc.supplier=first.supplier;doc.account=doc.account||first.category.split(' / ')[0];}
      dirty=true;renderAssoc();toast('操作成功');
    }});
    const pool=()=>state().skus.filter(s=>!s.hidden&&s.status==='启用'&&s.malls.some(m=>doc.malls.includes(m))&&(!q.category||s.category===q.category)&&(!q.type||s.type===q.type)&&(!q.name||s.name.includes(q.name))&&(!q.code||s.id.includes(q.code))&&(!q.spec?.length||(q.spec.includes('无规格')?!Object.keys(s.dims||{}).length:Object.keys(s.dims||{}).sort().join('|')===q.spec.slice().sort().join('|')))&&(!q.from||s.updated.slice(0,10)>=q.from)&&(!q.to||s.updated.slice(0,10)<=q.to)).sort((x,y)=>y.updated.localeCompare(x.updated));
    const shown=()=>only?[...picked].map(sku).filter(Boolean):pool();
    function draw(){
      $('[data-picked]',dlg).textContent='已选 '+picked.size+' 条';
      $('[data-action=only]',dlg).textContent=only?'返回全部候选':'仅看已选';
      $('[data-candidates]',dlg).innerHTML=table(['序号','SKU编码','后台分类','SKU名称','SKU主图','商品规格','商品种类','供应商','供应商含税结算单价','建议零售价','更新时间','操作'],shown().map((s,i)=>[
        i+1,h(s.id),h(s.category),h(s.name),s.images?.[0]?'<button class="btn text" type="button" data-action="candidate-img" data-id="'+a(s.id)+'">'+thumb(s.images[0])+'</button>':'—',h(Object.entries(s.dims||{}).map(([k,v])=>k+'：'+v).join('；')||'无规格'),h(s.type),h(s.supplier),h(currentPrice(s).price??'—'),h(s.retail||'—'),h(s.updated),picked.has(s.id)?btn('已选 · 取消选择','pick','text',{id:s.id}):btn(compatible(s,[...picked])?'选择':'供应商或商品性质不一致','pick','text',{id:s.id,disabled:!compatible(s,[...picked])})
      ]));
    }
    const pickerForm=$('#pick-sku',dlg),specHost=$('[data-spec-filter]',dlg);
    function refreshSpecs(){const category=$('[name=category]',pickerForm).value;if(!category){specHost.innerHTML='<button type="button" class="btn" data-action="choose-category-first">请先选择商品后台分类</button>';return}const matches=state().skus.filter(s=>!s.hidden&&s.category===category),values=[...new Set(matches.flatMap(s=>Object.keys(s.dims||{})))].sort();if(matches.some(s=>!Object.keys(s.dims||{}).length))values.unshift('无规格');specHost.innerHTML=select('spec',values,[],{multiple:true});const label=$('[data-multi-label]',specHost);if(label)label.textContent='请选择';}
    pickerForm.addEventListener('change',ev=>{if(ev.target.name==='category'){refreshSpecs();return}if(ev.target.name==='spec'){const boxes=$$('input[name=spec]',specHost),none=boxes.find(x=>x.value==='无规格');if(ev.target.checked&&ev.target.value==='无规格')boxes.filter(x=>x!==none).forEach(x=>x.checked=false);else if(ev.target.checked&&none)none.checked=false;const label=$('[data-multi-label]',specHost),chosen=boxes.filter(x=>x.checked).map(x=>x.value);if(label)label.textContent=chosen.join('、')||'请选择';}});
    function lockEditingFilters(){if(!editing||!doc.category)return;const category=$('[name=category]',pickerForm),type=$('[name=type]',pickerForm);category.value=doc.category;category.disabled=true;type.value=doc.type;type.disabled=true;refreshSpecs();const keys=Object.keys(sku(doc.skus[0])?.dims||{}),chosen=keys.length?keys:['无规格'];$$('input[name=spec]',specHost).forEach(x=>{x.checked=chosen.includes(x.value);x.disabled=true});const label=$('[data-multi-label]',specHost);if(label)label.textContent=chosen.join('、');q={...q,category:doc.category,type:doc.type,spec:chosen};}
    pickerForm.onsubmit=ev=>{ev.preventDefault();const values=B.values(ev.target);q={...values,category:editing?doc.category:values.category,type:editing?doc.type:values.type,spec:editing?(Object.keys(sku(doc.skus[0])?.dims||{}).length?Object.keys(sku(doc.skus[0]).dims):['无规格']):new FormData(ev.target).getAll('spec')};draw();};
    pickerForm.onreset=()=>{q={};setTimeout(()=>{refreshSpecs();lockEditingFilters();draw()},0);};
    lockEditingFilters();
    actions(dlg,{
      'choose-category-first':()=>toast('请先选择商品后台分类'),
      pick:t=>{const id=t.dataset.id;if(picked.has(id))picked.delete(id);else if(compatible(sku(id),[...picked]))picked.add(id);draw();},
      only:()=>{only=!only;draw();},
      all:()=>{
        const candidates=pool();
        if(!candidates.length){toast('当前页无可添加的 SKU');return;}
        if(!picked.size&&!candidates.every(s=>compatible(s,[candidates[0].id]))){toast('供应商或商品性质不一致，无法全部添加');return;}
        candidates.filter(s=>compatible(s,[...picked])).forEach(s=>picked.add(s.id));draw();
      },
      'candidate-img':t=>{const s=sku(t.dataset.id);Media.preview(s.images[0],s.name);}
    });
    draw();
  }
  function mediaHtml(){
    return '<div class="form-grid">'+mediaFields.map(([key,name])=>'<div class="asset-card"><strong>'+h(name)+'</strong><div class="inline">'+
      (doc[key]?.length?(key==='video'?'<video controls width="120" src="'+a(doc[key][0])+'"></video>':'<button type="button" class="btn text" data-action="preview" data-key="'+key+'">'+thumb(doc[key][0],name)+'</button><span class="muted">'+doc[key].length+' 项</span>'):'<span class="muted">未添加</span>')+
      (readonly?'':btn(doc[key]?.length?'管理':'添加','asset','',{key}))+'</div></div>').join('')+'</div>';
  }
  function assoc(){
    const available=doc.skus.map(sku).filter(Boolean);
    return '<p class="muted">后台分类 '+h(doc.category||'—')+'　商品种类 '+h(doc.type||'—')+'　规格 '+h(Object.keys(available[0]?.dims||{}).join('、')||'无规格')+'</p>'+
      table(['序号','SKU编码','供应商SKU编码','SKU名称','规格属性','供应商','含税结算单价','税率','税收分类编码','建议零售价','总库存',...doc.malls.map(m=>h(m)+'上架库存'),'SKU主图','SKU详情图','操作'],available.map((s,i)=>[
        i+1,h(s.id),h(currentPrice(s).external??s.external??'—'),h(s.name),h(Object.entries(s.dims||{}).map(([k,v])=>k+'：'+v).join('；')||'—'),h(s.supplier),h(currentPrice(s).price??'—'),h(s.tax??'—'),h(s.taxCode||'—'),
        input('skuRetail',doc.skuRetail[s.id]??s.retail??'','type="number" min="0" step="0.01" data-sku="'+a(s.id)+'" '+(readonly?'readonly':'')),h(s.inventory),
        ...doc.malls.map(m=>input('stock',doc.stocks?.[s.id]?.[m]??'','type="number" min="0" step="1" aria-label="'+a(m+'上架库存 '+s.id)+'" data-mall="'+a(m)+'" data-sku="'+a(s.id)+'" placeholder="最大 '+limit(s,m)+'" '+(readonly?'readonly':''))),
        (readonly?thumb(doc.skuImages[s.id]?.[0]||s.images?.[0]):btn('设置主图','sku-main','text',{id:s.id})+thumb(doc.skuImages[s.id]?.[0]||s.images?.[0])),
        readonly?h((doc.skuDetails[s.id]||s.detail||[]).length)+' 张':btn('设置详情图','sku-detail','text',{id:s.id}),
        readonly?'—':btn('删除','remove','danger text',{id:s.id})]),'请选择 SKU');
  }
  function limit(s,m){
    const allocations=Object.entries(doc.stocks[s.id]||{}).filter(([shop])=>shop!==m).reduce((n,[,v])=>n+Number(v||0),0);
    const others=state().products.filter(p=>p.id!==doc.id).reduce((n,p)=>n+Object.values(p.stocks?.[s.id]||{}).reduce((sum,v)=>sum+Number(v||0),0),0);
    return Math.max(0,s.inventory-allocations-others);
  }
  function renderAssoc(){ $('#related-edit').innerHTML=assoc(); }
  function cancel(){
    if(!dirty || readonly || editing){go('products');return;}
    const dlg=modal('离开新增商品？','<p>可保留草稿，下次新增时继续编辑。</p><div class="toolbar">'+btn('直接退出','discard')+'</div>',{folder:CATALOG,confirm:'保存草稿',onConfirm:()=>{B.write('product-draft',doc);go('products');}});
    actions(dlg,{discard:()=>{B.write('product-draft',null);go('products');}});
  }
  function commit(down=false) {
    const now=state();
    const previous=editing?now.products.find(p=>p.id===doc.id):null;
    const product={...doc,id:previous?.id||'P'+Date.now(),created:previous?.created||date(),updated:date(),status:down?'已下架':(previous?.status==='审核不通过'?'待审核':previous?.status||'上架'),reason:'',color:doc.color||0};
    if(previous)now.products=now.products.map(p=>p.id===product.id?product:p);
    else now.products.unshift(product);
    save(now);B.write('product-draft',null);go('products',{saved:product.id});
  }
  function submit(){
    if(!doc.name.trim()){const n=$('[name=productName]');n.setAttribute('aria-invalid','true');n.focus();toast('请填写商品名称');return;}
    if(!doc.malls.length){toast('请先选择可售商城');return;}
    if(!doc.skus.length){toast('请选择 SKU');return;}
    if(doc.skus.some(id=>!sku(id)||sku(id).status!=='启用')){toast('存在不可用 SKU，请修改后再保存');return;}
    if(!doc.main?.length){toast('请添加商品主图');return;}
    if(doc.video?.length&&!doc.cover?.length){toast('请添加视频封面');return;}
    const changes=base&&['malls','skus'].some(k=>JSON.stringify([...(base[k]||[])].sort())!==JSON.stringify([...(doc[k]||[])].sort()));
    if(editing&&base?.status==='上架'&&changes){
      confirmAction('下架并保存','若保存当前修改信息，将商品下架。保存后需手动恢复上架，是否确认保存？',()=>commit(true));
    }else commit();
  }
  const label=readonly?'查看商品上架详情':editing?'编辑商品上架':copying?'复制新增商品':'新增商品上架';
  const baseBody='<div class="form-grid">'+field('商品名称 *',input('productName',doc.name,'maxlength="100" required '+(readonly?'readonly':'')))+field('对账商务项目',input('account',doc.account,(readonly?'readonly':'')))+'</div><div class="toolbar"><strong>可售商城 *</strong></div><fieldset '+(readonly?'disabled':'')+' class="spec-editor"><legend>可售商城</legend>'+checkset('mall',B.malls,doc.malls)+'</fieldset>';
  B.mount(label,'维护商品基础信息、素材、关联 SKU 和各商城上架库存。',panel('基本信息',baseBody)+
    panel('图片及视频信息','<div id="prod-media">'+mediaHtml()+'</div>')+
    panel('规格、属性与上架库存','<div class="toolbar">'+(readonly?'':btn('选择 SKU','choose','primary')+' '+btn('批量设置建议零售价','batch-retail')+btn('批量设置建议售卖库存','batch-stock'))+'</div><div id="related-edit">'+assoc()+'</div>')+
    panel(null,'<div class="toolbar">'+btn(readonly?'返回':'取消','cancel')+(readonly?'':btn('确定并保存','save','primary'))+'</div>'),root=>{
      root.addEventListener('input',ev=>{
        const t=ev.target;
        if(t.name==='productName'){doc.name=t.value;t.removeAttribute('aria-invalid');dirty=true;}
        if(t.name==='account'){doc.account=t.value;dirty=true;}
      });
      root.addEventListener('change',ev=>{
        const t=ev.target;const id=t.dataset.sku;
        if(t.name==='mall'){doc.malls=B.checked('mall',root);dirty=true;renderAssoc();}
        if(t.name==='skuRetail'){doc.skuRetail[id]=t.value.trim()===''?'':Math.max(0,Number(t.value)||0).toFixed(2);dirty=true;renderAssoc();}
        if(t.name==='stock'){
          const s=sku(id),m=t.dataset.mall;
          const low=editing?Number(base?.stocks?.[id]?.[m]||0):0;
          const max=limit(s,m), wanted=Math.max(0,Math.floor(Number(t.value)||0));
          if(low>max){t.value=doc.stocks[id]?.[m]??'';toast('现有分配超出可分配库存，请检查其他商城');return;}
          const value=Math.max(low,Math.min(max,wanted));
          if(value!==wanted)toast('可输入库存范围 '+low+'～'+max);
          doc.stocks[id]??={};doc.stocks[id][m]=value;dirty=true;renderAssoc();
        }
      });
      actions(root,{
        choose:picker,save:submit,cancel,
        asset:t=>{
          const [key,name,limit]=mediaFields.find(([k])=>k===t.dataset.key);
          Media.gallery(name,doc[key],arr=>{doc[key]=arr;dirty=true;$('#prod-media').innerHTML=mediaHtml();},{limit,video:key==='video',df:key!=='video',jd:key!=='video',transparentRequired:key==='poster'});
        },
        preview:t=>Media.preview(doc[t.dataset.key][0],mediaFields.find(([k])=>k===t.dataset.key)[1]),
        'sku-main':t=>{const id=t.dataset.id;Media.gallery('SKU 主图',doc.skuImages[id]??sku(id).images??[],arr=>{doc.skuImages[id]=arr;dirty=true;renderAssoc();},{limit:1,df:true,jd:true});},
        'sku-detail':t=>{const id=t.dataset.id;Media.gallery('SKU 详情图',doc.skuDetails[id]??sku(id).detail??[],arr=>{doc.skuDetails[id]=arr;dirty=true;renderAssoc();},{limit:50,df:true,jd:true});},
        remove:t=>confirmAction('删除关联','是否确认删除此 SKU？',()=>{doc.skus=doc.skus.filter(id=>id!==t.dataset.id);delete doc.stocks[t.dataset.id];dirty=true;renderAssoc();}),
        'batch-retail':()=>modal('批量设置建议零售价',field('设置方式',select('retailMode',[['fixed','固定金额（元）'],['rate','按利润率（%）']],'fixed'))+field('金额或利润率',input('retailValue','','type="number" min="0" step="0.01" autofocus'))+'<details class="batch-scenario"><summary>操作场景模拟</summary><label>设置结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details>',{folder:CATALOG,confirm:'设置',onConfirm:el=>{
          const raw=$('[name=retailValue]',el).value, mode=$('[name=retailMode]',el).value;
          if(!doc.skus.length){toast('请先选择 SKU');return false;}
          if(!/^\d+(\.\d{1,2})?$/.test(raw)||Number(raw)<=0){toast('请输入最多两位小数的正数');return false;}
          const targets=doc.skus.map(sku).filter(Boolean);
          if(mode==='rate'&&targets.some(s=>currentPrice(s).price===''||currentPrice(s).price==null)){toast('部分 SKU 未设置供应商结算价');return false;}
          if($('[name=scenario]',el).value==='failure'){toast('模拟设置失败，请重试');return false;}
          targets.forEach(s=>{doc.skuRetail[s.id]=(mode==='fixed'?Number(raw):Number(currentPrice(s).price)*(1+Number(raw)/100)).toFixed(2);});
          dirty=true;renderAssoc();toast('操作成功');
        }}),
        'batch-stock':()=>modal('批量设置建议售卖库存',field('库存',input('qty','','type="number" min="0" step="1" autofocus'))+field('商城',select('mall',doc.malls,'',{all:'选择商城'}))+'<details class="batch-scenario"><summary>操作场景模拟</summary><label>设置结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details>',{folder:CATALOG,confirm:'设置',onConfirm:el=>{
          const qty=$('[name=qty]',el).value,m=$('[name=mall]',el).value;
          if(!doc.skus.length){toast('请先选择 SKU');return false;}
          if(!m||qty===''||!/^\d+$/.test(qty)){toast('请选择商城并输入非负整数');return false;}
          if($('[name=scenario]',el).value==='failure'){toast('模拟设置失败，请重试');return false;}
          doc.skus.forEach(id=>{const s=sku(id);if(!s)return;doc.stocks[id]??={};const low=editing?Number(base?.stocks?.[id]?.[m]||0):0;const max=limit(s,m);if(low<=max)doc.stocks[id][m]=Math.max(low,Math.min(+qty,max));});
          dirty=true;renderAssoc();toast('操作成功');
        }})
      });
    });
})();
