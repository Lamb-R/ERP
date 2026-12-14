'use strict';
(()=>{const {h,$,field,input,select,panel,btn,link,table,modal,actions,toast}=B;const today=B.date().slice(0,10),dateBack=n=>{let d=new Date(today+'T12:00:00');d.setDate(d.getDate()-n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};let current='待系统审单',filters={from:dateBack(2),to:today},selected=new Set(),expanded=new Set();
 function list(){return OrderDemo.get().orders.filter(o=>o.review===current&&Object.entries(filters).every(([k,v])=>!v||Array.isArray(v)&&!v.length||(Array.isArray(v)?v.includes(String(o[k]??'')):k==='handling'?(o.hold?'hold':'pending')===v:k==='from'?String(o.paid).slice(0,10)>=v:k==='to'?String(o.paid).slice(0,10)<=v:k==='exception'?Boolean(o.exception)===(v==='yes'):(['recipient','product'].includes(k)?String(o[k]??'').includes(v):String(o[k]??'')===v))))}
 function draw(){
  const orders=list(),cols=OrderColumns.pending.filter(x=>x!=='操作');
  $('#pending').innerHTML=table(['选择',...cols.map(h),'异常原因','处理状态','操作'],orders.map((o,i)=>{
   const items=o.items?.length?o.items:[{sku:o.sku,product:o.product,supplier:o.supplier,quantity:1}];
   return ['<input type="checkbox" data-order="'+B.a(o.id)+'" '+(selected.has(o.id)?'checked':'')+'>',...cols.map(c=>h(OrderDemo.value(c,o,i))),h(o.exception||'无'),h(o.review),link(current==='待系统审单'?'审核':'处理','review',{id:o.id},'text')+(items.length>2?btn(expanded.has(o.id)?'收起':'展开全部 '+items.length+' 件商品','expand','text',{id:o.id}):'')];
  }));
  const mainRows=[...$('#pending').querySelectorAll('tbody tr')];let skuStore;
  try{skuStore=JSON.parse(localStorage.getItem('供应商合并原型-第1批-v1/data'))||B.seed()}catch(_){skuStore=B.seed()}
  orders.forEach((o,i)=>{
   const items=o.items?.length?o.items:[{sku:o.sku,product:o.product,supplier:o.supplier,quantity:1}],shown=expanded.has(o.id)?items:items.slice(0,2),tr=document.createElement('tr'),td=document.createElement('td');
   td.colSpan=mainRows[i].cells.length;td.innerHTML=table(['商品详情','单价 × 数量','实付现金 + 积分','供应商结算价','利润率'],shown.map(item=>{
    const x={...o,...item,should:item.quantity},code=item.sku||o.sku||'—',sku=(skuStore.skus||[]).find(s=>s.id===code&&s.status==='启用'),name=item.product||item.name||o.product||'—',spec=item.spec||(sku?Object.entries(sku.dims||{}).map(([k,v])=>k+'：'+v).join('；'):'')||'—',external=o.matched?(item.external||sku?.external||o.external||'—'):'无对应sku',supplier=o.matched?(item.supplier||sku?.supplier||o.supplier||'—'):'无对应供应商',cost=o.matched?(item.cost??(sku?OrderDemo.costAt(sku,o.paid):o.cost??'—')):'—';
    const detail=h(name)+'<br>商品规格：'+h(spec)+'<br>sku编码：'+h(code)+'<br>供应商sku编码：'+h(external)+'<br>供应商：'+h(supplier);
    return [detail,h(OrderDemo.value('商品原价',x))+' × '+h(item.quantity??1),h(OrderDemo.value('商品实付现金',x))+' + '+h(OrderDemo.value('商品实付积分',x)),h(cost),h(item.profitRate??'—')];
   }));tr.append(td);mainRows[i].after(tr);
  });
  $('#current-tab').textContent=current;
 }

 function batch(){
  if(!selected.size){toast('请选择订单');return}
  const scenario='<details class="batch-scenario"><summary>操作场景模拟</summary><label>提交结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details>';
  modal(current==='待系统审单'?'批量审核':'批量处理',field('审核意见',select('op',[['normal','正常发货'],['hold','暂不发货']],'normal'))+field('审核备注','<textarea name="remark" maxlength="1000"></textarea>')+scenario,{confirm:'确定',onConfirm:(el,close)=>{
   let ids=[...selected],d=OrderDemo.get(),targets=d.orders.filter(o=>ids.includes(o.id)),remark=$('[name=remark]',el).value;
   if($('[name=scenario]',el).value==='failure'){toast('模拟操作失败，请重试');return false}
   if($('[name=op]',el).value==='hold'){targets.forEach(o=>{o.review='待人工处理';o.hold=true;o.auditRemark=remark});OrderDemo.save(d);selected.clear();draw();toast('操作成功');return}
   if(targets.some(o=>!o.matched)){toast('存在未匹配 SKU，请先逐单处理');return false}
   let commit=()=>{targets.forEach(o=>{o.review='已审核';o.exception='';o.state='待发货';o.auditRemark=remark;OrderDemo.makeShipment(d,o)});OrderDemo.save(d);selected.clear();draw();toast('操作成功')};
   const exceptions=targets.filter(o=>o.exception);
   if(exceptions.length){close();modal('异常订单确认','<p>订单编号 '+h(exceptions.map(o=>o.id).join('、'))+' 有异常项未处理，是否确认此订单可正常发货？</p>'+scenario,{confirm:'确定',onConfirm:d2=>{if($('[name=scenario]',d2).value==='failure'){toast('模拟操作失败，请重试');return false}commit()}});return false}
   commit()
  }})
 }
 const sf=field('订单编号',input('id'))+field('订单来源',select('source',['日产商城','南方商城','启辰商城','外部导入'],'',{all:'全部'}))+field('支付时间起',input('from',dateBack(2),'type="date"'))+field('支付时间止',input('to',today,'type="date"'))+field('收货人姓名',input('recipient'))+field('收货人电话',input('phone'))+field('供应商',select('supplier',['供应商A','供应商B'],[],{multiple:true}))+field('商品名称',input('product'))+field('SKU编码',input('sku'))+field('供应商SKU编码',input('external'))+field('处理状态',select('handling',[['pending','待处理'],['hold','暂不发货']],'',{all:'全部'}))+field('是否异常',select('exception',[['yes','是'],['no','否']],'',{all:'全部'}));
 B.mount('人工审核订单','按审单状态查看订单及异常商品。',panel('筛选条件','<form id="filter"><div class="form-grid">'+sf+'</div><div class="toolbar"><button class="btn primary">搜索</button><button class="btn" type="reset">重置</button></div></form>')+panel('订单列表','<div class="toolbar">'+btn('待系统审单','system')+btn('待人工处理','manual')+'<strong id="current-tab"></strong>'+btn('批量审核／处理','batch','primary')+btn('异步导出','export')+'</div><div id="pending"></div>'),root=>{draw();let f=$('#filter');f.onsubmit=e=>{e.preventDefault();let v=B.values(f);if(v.from&&v.to&&(new Date(v.to)-new Date(v.from))/86400000>99){toast('支付时间最多选择100天');return}filters={...v,supplier:new FormData(f).getAll('supplier')};selected.clear();draw()};f.onreset=()=>{filters={from:dateBack(2),to:today};selected.clear();setTimeout(draw,0)};root.addEventListener('change',e=>{if(e.target.dataset.order){e.target.checked?selected.add(e.target.dataset.order):selected.delete(e.target.dataset.order)}});actions(root,{system:()=>{current='待系统审单';selected.clear();draw()},manual:()=>{current='待人工处理';selected.clear();draw()},batch,expand:t=>{const id=t.dataset.id;expanded.has(id)?expanded.delete(id):expanded.add(id);draw()},export:()=>{if(!filters.from||!filters.to){toast('请选择支付时间');return}OrderDemo.enqueue('订单统计',current+'订单',[['订单号','订单来源','支付时间','异常原因'],...list().map(o=>[o.id,o.source,o.paid,o.exception])]);toast('操作成功，请到下载列表查看并下载文件')}})});
 function showOpinion(){modal('审核意见',field('审核意见',select('op',[['normal','正常发货'],['hold','暂不发货']],'normal'))+field('审核备注','<textarea name="remark" maxlength="1000"></textarea>')+'<p class="muted">示例数据，不会修改业务数据。</p>',{confirm:'确定',onConfirm:(el,close)=>{close();toast('模拟提交成功')}})}
 function showOpinionAsk(){modal('异常订单确认','<p>订单编号 DEMO20261211001、DEMO20261211002 有异常项未处理，是否确认此订单可正常发货？</p><p class="muted">示例数据，不会修改业务数据。</p>',{confirm:'确定',onConfirm:(el,close)=>{close();toast('模拟提交成功')}})}
 function showOpinionExample(){modal('示例：审核意见','<p>示例：批量处理 2 笔订单，其中 1 笔存在未处理异常。</p>'+table(['字段','示例值','说明'],[['审核意见','正常发货','必填，默认正常发货；枚举：正常发货、暂不发货'],['审核备注','请核对收货地址','非必填，最多1000字'],['异常订单编号','DEMO20261211002','选择正常发货且存在异常项时，二次确认弹窗中展示']])+'<p class="muted">示例数据，不会修改业务数据。</p>',{wide:true,dismiss:'关闭'})}
 document.addEventListener('guide:demo',event=>{const id=event.detail.id;if(id==='review-opinion')showOpinion();else if(id==='review-opinion-ask')showOpinionAsk();else if(id==='review-opinion-example')showOpinionExample()});
})();
