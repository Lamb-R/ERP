'use strict';
(() => {
  const {h,$,$$,btn,link,field,input,select,table,badge,panel,thumb,toast,ask,actions,state,save,date,PLATFORM,CATALOG,SYNC,PM}=B;
  let q={},page=1,size=10,selected=new Set();
  const list=()=>state().skus.filter(s=>!s.hidden&&(!q.id||s.id.toLowerCase()===q.id.trim().toLowerCase())&&(!q.name||s.name.includes(q.name))&&(!q.categoryName||s.category.includes(q.categoryName.trim()))&&(!q.type||s.type===q.type)&&(!q.suppliers?.length||q.suppliers.includes(s.supplier))&&(!q.status||s.status===q.status)&&(!q.malls?.length||s.malls.some(m=>q.malls.includes(m)))).sort((a,b)=>b.updated.localeCompare(a.updated));
  function draw(){
    const all=list();page=Math.min(Math.max(1,page),Math.max(1,Math.ceil(all.length/size)));
    const rows=all.slice((page-1)*size,page*size);
    $('#sku-table').innerHTML=table(['<input type="checkbox" aria-label="全选本页" data-all '+(rows.length&&rows.every(s=>selected.has(s.id))?'checked':'')+'>','序号','后台分类','SKU名称','SKU编码','SKU主图','商品规格','商品种类','可售商城','供应商','供应商SKU编码','供应商结算价（元）','库存','税率','税收分类编码','状态','更新时间','创建时间','关联SKU','操作'],rows.map((s,i)=>{
      const current=(s.prices||[]).filter(p=>p.date<=date().slice(0,10)).sort((a,b)=>b.date.localeCompare(a.date))[0];
      const related=s.groupId&&state().skus.filter(x=>!x.hidden&&x.groupId===s.groupId).length>1;
      return ['<input type="checkbox" aria-label="选择 '+h(s.id)+'" data-row="'+h(s.id)+'" '+(selected.has(s.id)?'checked':'')+'>',(page-1)*size+i+1,h(s.category),link(s.name,'sku',{id:s.id,mode:'view'},'text'),h(s.id),s.images?.[0]?'<button type="button" class="btn text" data-action="picture" data-id="'+h(s.id)+'">'+thumb(s.images[0])+'</button>':'—',h(Object.entries(s.dims||{}).map(([k,v])=>k+'（'+v+'）').join('、')||'无规格'),h(s.type),h(s.malls.join('、')),h(s.supplier),h(current?.external??s.external??'—'),h(current?.price??s.price??'—'),h(s.inventory),h(s.tax??'—'),h(s.taxCode||'—'),badge(s.status),h(s.updated||'—'),h(s.created||'—'),related?btn('查看同批','related','text',{id:s.id}):'—','<div class="action-cell">'+link('查看','sku',{id:s.id,mode:'view'},'text')+link('编辑','sku',{id:s.id,mode:'edit'},'text')+btn(s.status==='启用'?'停用':'启用',s.status==='启用'?'stop':'enable','text',{id:s.id})+btn('删除','delete','text danger',{id:s.id})+'</div>'];
    }))+B.pagination(all.length,page,size);
  }
  function mutate(act,ids){
    if(!ids.length){toast('请先选择 SKU');return;}
    const ds=state();
    const operation={stop:'停用',enable:'启用',delete:'删除'}[act];
    const linked=ds.products.filter(p=>p.skus.some(id=>ids.includes(id)));
    if(act==='delete'&&linked.length){B.modal('无法删除','<p>该 SKU 关联了商品，不可删除</p>',{folder:PLATFORM,dismiss:'关闭'});return;}
    if(act==='stop'&&linked.some(p=>p.status==='上架')){B.modal('无法停用','<p>该 SKU 关联了上架中的商品，不可停用</p>',{folder:PLATFORM,dismiss:'关闭'});return;}
    B.modal('确认'+operation,'<p>是否'+h(operation)+'选中的 '+ids.length+' 个 SKU？</p><details class="batch-scenario"><summary>操作场景模拟</summary><label>提交结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label>'+(act==='enable'?'<label>后台分类状态 <select name="category-status"><option value="active">正常</option><option value="disabled">停用</option></select></label>':'')+'</details>',{folder:PLATFORM,confirm:'确定',onConfirm:el=>{
      if(act==='enable'&&($('[name=category-status]',el).value==='disabled'||ds.skus.some(s=>ids.includes(s.id)&&s.categoryStatus==='停用'))){toast('该后台分类已停用，无法启用此sku');return false;}
      if($('[name=scenario]',el).value==='failure'){toast('模拟操作失败，请重试');return false;}
      if(act==='delete')ds.skus=ds.skus.filter(s=>!ids.includes(s.id));
      else ds.skus.filter(s=>ids.includes(s.id)).forEach(s=>{s.status=operation;s.updated=date();});
      save(ds);selected.clear();draw();toast('操作成功');
    }});
  }
  const form='<form id="sku-filter"><div class="form-grid">'+field('SKU名称',input('name','','placeholder="输入名称"'))+field('SKU编码',input('id','','placeholder="输入编码"'))+field('状态',select('status',['启用','停用'],'',{all:'全部'}))+'</div><details><summary class="muted compact">展开筛选</summary><div class="form-grid">'+field('分类名称',input('categoryName','','placeholder="输入分类名称"'))+field('商品种类',select('type',B.types,'',{all:'全部'}))+field('供应商',select('supplier',B.suppliers,[],{multiple:true}))+field('可售商城',select('mall',B.malls,[],{multiple:true}))+'</div></details><div class="toolbar"><button class="btn primary" type="submit">搜索</button><button class="btn" type="reset">重置</button></div></form>';
  B.mount('SKU 池管理','分类查看 SKU、供应商价格、库存及启停状态。',panel('筛选条件',form)+panel('SKU 列表','<div class="toolbar">'+btn('直接新增','new','primary')+btn('刷新','refresh')+btn('异步导出','export')+btn('导入新增','import')+'<details class="batch-menu"><summary class="btn">批量操作</summary><div class="batch-menu-items">'+btn('批量启用','enable')+btn('批量停用','stop')+btn('批量删除','delete')+'</div></details></div><div id="sku-table"></div>')+panel('评审样例',link('第三方 SKU 查看','external-sku',{from:'skus'})),root=>{
    draw();
    const f=$('#sku-filter');
    f.onsubmit=ev=>{ev.preventDefault();const fields=new FormData(f);q={...B.values(f),suppliers:fields.getAll('supplier'),malls:fields.getAll('mall')};page=1;selected.clear();draw();};
    f.onreset=()=>{q={};page=1;selected.clear();draw();};
    root.addEventListener('change',ev=>{
      const t=ev.target;
      if(t.dataset.row){if(t.checked)selected.add(t.dataset.row);else selected.delete(t.dataset.row);draw();}
      if(t.hasAttribute('data-all')){$$('[data-row]',root).forEach(x=>{if(t.checked)selected.add(x.dataset.row);else selected.delete(x.dataset.row);});draw();}
      if(t.name==='pageSize'){size=+t.value;page=1;draw();}
    });
    const ids=t=>t.dataset.id?[t.dataset.id]:[...selected];
    actions(root,{
      new:()=>{
        if(!B.read('sku-draft',null)){B.go('sku');return;}
        const box=B.modal('是否继续编辑？','<p>当前有上次未保存的内容。</p><div class="toolbar">'+btn('直接新增','fresh')+link('继续编辑','sku',{draft:'1'},'primary')+'</div>',{folder:PLATFORM});
        actions(box,{fresh:()=>{B.write('sku-draft',null);B.go('sku');}});
      },
      refresh:()=>{draw();toast('列表已刷新');},
      related:t=>{
        const ds=state();const s=ds.skus.find(x=>x.id===t.dataset.id);
        if(!s)return;
        const group=s.groupId?ds.skus.filter(x=>x.groupId===s.groupId&&!x.hidden):[s];
        B.modal('关联 SKU · 同批新增',table(['序号','SKU编码','SKU名称','规格','状态','库存'],group.map((x,i)=>[i+1,h(x.id),h(x.name),h(Object.entries(x.dims||{}).map(([k,v])=>k+'（'+v+'）').join('、')||'—'),badge(x.status),h(x.inventory)])),{folder:PLATFORM,wide:true,dismiss:'关闭'});
      },
      export:()=>{
        const hits=list();
        if(!hits.length){toast('没有可导出的 SKU');return;}
        const active=s=>(s.prices||[]).filter(p=>p.date<=date().slice(0,10)).sort((x,y)=>y.date.localeCompare(x.date))[0]||s;
        const data=[['序号','SKU编码','SKU名称','所属分类','规格','供应商','供应商商品编码','供应商含税结算单价（元）','库存','可售商城','税务编码','税率','状态','创建时间'],
          ...hits.map((s,i)=>[i+1,s.id,s.name,s.category,Object.entries(s.dims||{}).map(([k,v])=>k+'（'+v+'）').join('、'),s.supplier,active(s).external,active(s).price,s.inventory,s.malls.join('、'),s.taxCode,s.tax,s.status,s.created])];
        B.enqueue('SKU导出','sku数据',data,'xlsx');toast('操作成功，请到下载列表查看并下载文件');
      },
      import:()=>Importer.open('sku'),stop:t=>mutate('stop',ids(t)),enable:t=>mutate('enable',ids(t)),delete:t=>mutate('delete',ids(t)),
      picture:t=>{const s=state().skus.find(x=>x.id===t.dataset.id);Media.preview(s.images[0],s.name,PLATFORM);},
      prev:()=>{page--;draw();},next:()=>{page++;draw();},jump:()=>{page=+($('[name=jump]',root).value||1);draw();}
    });
    document.addEventListener('batch-data',draw);
  });
})();
