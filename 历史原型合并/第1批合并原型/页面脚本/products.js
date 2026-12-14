'use strict';
(() => {
  const {h, $, $$, btn, link, field, input, select, table, badge, panel, thumb, sample, toast, modal, ask, actions,  state, save, go, date, CATALOG, SYNC, OPT, PM} = B;
  let filters={}, page=1, size=10, selected=new Set();
  const statuses=['待审核','上架','已下架','审核不通过'];
  function filtered(data) {
    return data.products.filter(p =>
      (!filters.name||p.name.includes(filters.name))&&(!filters.types?.length||filters.types.includes(p.type))&&(!filters.statuses?.length||filters.statuses.includes(p.status))
      &&(!filters.supplier||[p.supplier,...p.skus.map(id=>data.skus.find(s=>s.id===id)?.supplier)].some(name=>name?.includes(filters.supplier.trim())))&&(!filters.from||p.updated.slice(0,10)>=filters.from)
      &&(!filters.to||p.updated.slice(0,10)<=filters.to)
    ).sort((x,y)=>y.updated.localeCompare(x.updated));
  }
  const entry = (label, action, p, type='text') => btn(label,action,type,{id:p.id});
  function op(p) {
    const view=entry('查看','view',p);
    const edit=link('编辑','product',{id:p.id,mode:'edit'},'text');
    if(p.status==='待审核')return view+link('去审核','review',{id:p.id},'text');
    if(p.status==='上架')return edit+entry('下架','down',p)+link('复制新增','product',{id:p.id,mode:'copy'},'text');
    if(p.status==='审核不通过')return edit;
    return edit+entry('上架','up',p)+entry('删除','delete',p,'text danger');
  }
  function line(p, i) {
    const host=p.main?.[0]||sample(p.name,p.color);
    return ['<input type="checkbox" aria-label="选择 '+h(p.name)+'" data-row="'+h(p.id)+'" '+(selected.has(p.id)?'checked':'')+'>',i,h(p.id),h(p.name),'<button class="btn text" type="button" data-action="picture" data-id="'+h(p.id)+'">'+thumb(host,p.name)+'</button>',h(p.type),h(p.supplier),badge(p.status),h(p.reason||'—'),h(p.updated),h(p.created),entry('查看 '+p.skus.length+' 项','related',p),'<div class="action-cell">'+op(p)+'</div>'];
  }
  function render() {
    const all=filtered(state());
    page=Math.max(1,Math.min(page,Math.ceil(all.length/size)));
    const rows=all.slice((page-1)*size,page*size);
    $('#product-list').innerHTML=table(['<input aria-label="全选本页" type="checkbox" data-all '+(rows.length&&rows.every(p=>selected.has(p.id))?'checked':'')+'>','序号','商品ID','商品名称','商品主图','商品种类','供应商','状态','原因','更新时间','创建时间','关联SKU','操作'],rows.map((p,i)=>line(p,(page-1)*size+i+1)))+B.pagination(all.length,page,size);
  }
  function showRelated(p) {
    const ds=state();
    const rows=p.skus.map((id,i)=>{
      const s=ds.skus.find(item=>item.id===id);
      if(!s)return [i+1,h(id),'—','—','—','—','—','—','—','—','—','—','—'];
      const active=(s.prices||[]).filter(x=>!x.date||x.date<=B.date().slice(0,10)).sort((x,y)=>(y.date||'').localeCompare(x.date||''))[0];
      const present=value=>value!==undefined&&value!==null&&value!=='';
      const fromSku=(value,fallback)=>present(value)?value:present(fallback)?fallback:'—';
      const specs=Object.entries(s.dims||{}).map(([k,v])=>k+'（'+v+'）').join('、');
      const malls=Array.isArray(s.malls)&&s.malls.length?s.malls:p.malls||[];
      const image=Array.isArray(s.images)&&s.images.length?s.images[0]:p.skuImages?.[id]?.[0];
      return [i+1,h(s.id),h(fromSku(active?.external??s.external,p.skuExternal?.[id])),h(fromSku(s.name,p.skuNames?.[id])),thumb(image),h(fromSku(specs,p.skuSpecs?.[id])),h(fromSku(s.supplier,p.supplier)),h(fromSku(s.retail,p.skuRetail?.[id])),h(fromSku(active?.price??s.price,p.skuPrices?.[id])),h(fromSku(s.inventory,p.skuInventory?.[id])),h(malls.join('、')||'—'),h(Object.entries(p.stocks?.[id]||{}).map(([m,n])=>m+' '+n).join('、')||'—'),badge(s.status)];
    });
    modal('关联 SKU · '+p.name,'<div data-related-sku>'+table(['序号','SKU编码','供应商SKU编码','SKU名称','主图','商品规格','供应商','建议零售价','含税结算单价','库存','可上架商城','各商城上架库存','状态'],rows)+'</div>',{wide:true,folder:CATALOG,dismiss:'关闭'});
  }
  function transition(which, ids) {
    if(!ids.length){toast('请先选择商品');return;}
    const ds=state();
    const current=ds.products.filter(p=>ids.includes(p.id));
    const targets=current.filter(p=>({up:p.status==='已下架',down:p.status==='上架',pass:p.status==='待审核',reject:p.status==='待审核',delete:p.status==='已下架'})[which]);
    if(!targets.length){toast('所选商品没有符合此操作状态的数据');return;}
    const release=targets.some(p=>p.skus.some(id=>ds.skus.find(s=>s.id===id)?.status==='停用'));
    if(which==='up'&&release){toast('商品关联已停用 SKU，无法上架');return;}
    if(which==='pass'&&targets.some(p=>p.reviewCodes?.length)){toast('商品包含需处理的 SKU 编码，请先逐单审核');return;}
    if(which==='delete'&&targets.some(p=>p.orders)){modal('无法删除','<p>当前商品已产生订单数据，不可删除。</p>',{folder:CATALOG,dismiss:'知道了'});return;}
    const targetStatus={up:'上架',down:'已下架',pass:'上架',reject:'审核不通过'}[which];
    const title={up:'确认上架',down:'确认下架',delete:'确认删除',pass:'批量审核通过',reject:'批量审核不通过'}[which];
    modal(title,'<p>'+h(which==='down'?'请确认其他商城没有使用此商品。':'已选择 '+targets.length+' 个商品。')+'</p><details class="batch-scenario"><summary>操作场景模拟</summary><label>提交结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details>'+
      (which==='reject'?field('审核不通过原因','<textarea name="reason" maxlength="200" required autofocus></textarea>'):''),
      {confirm:'确定',folder:CATALOG,onConfirm:d=>{
        const reason=$('[name=reason]',d)?.value.trim();
        if(which==='reject'&&!reason){toast('请填写审核不通过原因');return false;}
        if($('[name=scenario]',d).value==='failure'){toast('模拟操作失败，请重试');return false;}
        if(which==='delete')ds.products=ds.products.filter(p=>!targets.some(target=>target.id===p.id));
        else targets.forEach(p=>{p.status=targetStatus;p.reason=reason||'';p.updated=date();});
        save(ds);selected.clear();render();toast('操作成功');
      }});
  }
  function draftEntry() {
    if(!B.read('product-draft',null)){go('product');return;}
    const dlg=modal('是否继续编辑？','<p>当前有上次未保存的内容。</p><div class="toolbar">'+btn('直接新增','fresh')+link('继续编辑','product',{draft:'1'},'primary')+'</div>',{folder:CATALOG});
    actions(dlg,{fresh:()=>{B.write('product-draft',null);go('product');}});
  }
  const query='<form id="product-filter"><div class="form-grid">'+field('商品名称',input('name','','placeholder="输入商品名称"'))+field('商品种类',select('type',B.types,[],{multiple:true}))+field('商品上架状态',select('status',statuses,[],{multiple:true}))+'</div><details open><summary class="muted compact">供应商与更新时间</summary><div class="form-grid">'+field('供应商',input('supplier','','placeholder="输入供应商名称"'))+field('更新时间起',input('from','','type="date"'))+field('更新时间止',input('to','','type="date"'))+'</div></details><div class="toolbar"><button class="btn primary" type="submit">搜索</button><button class="btn" type="reset">重置</button></div></form>';
  const flow='<div class="toolbar">'+btn('新增商品','new','primary')+btn('导入商品','import')+btn('异步导出','export')+'</div>'+
    '<div class="toolbar"><details class="batch-menu"><summary class="btn">批量操作</summary><div class="batch-menu-items">'+btn('批量上架','up')+btn('批量下架','down')+btn('批量审核通过','pass')+btn('批量审核不通过','reject')+'</div></details></div><div id="product-list"></div>';
  B.mount('商品池','查询平台商品，管理上架状态、审核与导入导出。',panel('筛选条件',query)+panel('商品列表',flow)+panel('评审样例',link('第三方商品查看','external-product',{from:'products'})),root=>{
    render();
    const form=$('#product-filter');
    form.onsubmit=e=>{e.preventDefault();const fields=new FormData(form);filters={...B.values(form),types:fields.getAll('type'),statuses:fields.getAll('status')};page=1;selected.clear();render();};
    form.onreset=()=>{filters={};page=1;selected.clear();render();};
    root.addEventListener('change',ev=>{
      const t=ev.target;
      if(t.dataset.row){if(t.checked)selected.add(t.dataset.row);else selected.delete(t.dataset.row);render();}
      if(t.hasAttribute('data-all')){$$('[data-row]',root).forEach(x=>{if(t.checked)selected.add(x.dataset.row);else selected.delete(x.dataset.row);});render();}
      if(t.name==='pageSize'){size=+t.value;page=1;render();}
    });
    const get=t=>state().products.find(p=>p.id===t.dataset.id);
    const ids=t=>t.dataset.id?[t.dataset.id]:[...selected];
    actions(root,{
      related:t=>showRelated(get(t)),
      picture:t=>{const p=get(t);Media.preview(p.main?.[0]||sample(p.name,p.color),p.name);},
      view:t=>{const p=get(t);modal('查看商品','<p>'+h(p.name)+'　'+badge(p.status)+'</p><p>商品类目：'+h(p.category)+'</p><p>商品种类：'+h(p.type)+'</p><p>供应商：'+h(p.supplier)+'</p><p>可售商城：'+h(p.malls.join('、'))+'</p>'+thumb(p.main?.[0]||sample(p.name,p.color))+ '<div class="toolbar">'+link('查看上架信息','product',{id:p.id,mode:'view'})+'</div>',{folder:CATALOG,dismiss:'关闭'});},
      new:draftEntry,
      import:()=>Importer.open('product'),
      export:()=>{
        const ds=state(), rows=filtered(ds);
        if(!rows.length){toast('没有可导出的商品');return;}
        modal('异步导出','<p>按当前筛选条件导出 '+rows.length+' 个商品及其 SKU，是否继续？</p><details class="batch-scenario"><summary>操作场景模拟</summary><label>提交结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details>',{folder:OPT,confirm:'确定',onConfirm:el=>{
          if($('[name=scenario]',el).value==='failure'){toast('模拟导出失败，请重试');return false;}
          const data=[['商品ID','商品名称','商品状态','一级分类','二级分类','三级分类','可售商城','编码','SKU名称','规格及规格值','供应商','供应商SKU编码','供应商结算价（元）','建议零售价（元）','库存','税率','税收分类编码']];
          rows.forEach(p=>(p.skus.length?p.skus:['']).forEach(id=>{
            const s=ds.skus.find(r=>r.id===id)||{};
            const [l1,l2,l3]=p.category.split(' / ');
            const active=(s.prices||[]).filter(x=>!x.date||x.date<=B.date().slice(0,10)).sort((x,y)=>y.date.localeCompare(x.date))[0];
            data.push([p.id,p.name,p.status,l1,l2,l3,p.malls.join('、'),id,s.name,Object.entries(s.dims||{}).map(([k,v])=>k+':'+v).join('；'),s.supplier||p.supplier,active?.external??s.external,active?.price??s.price,s.retail,s.inventory,s.tax,s.taxCode]);
          }));
          B.enqueue('商品导出','商品导出',data);toast('操作成功，请到下载列表查看并下载文件');
        }});
      },
      up:t=>transition('up',ids(t)),down:t=>transition('down',ids(t)),pass:t=>transition('pass',ids(t)),reject:t=>transition('reject',ids(t)),delete:t=>transition('delete',ids(t)),
      prev:()=>{page--;render();},next:()=>{page++;render();},jump:()=>{page=+($('[name=jump]',root).value||1);render();}
    });
    document.addEventListener('batch-data',render);
  });
})();
