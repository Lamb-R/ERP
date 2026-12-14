'use strict';
(() => {
  const {h,a,$,btn,link,field,input,select,table,badge,panel,toast,actions,params,PLATFORM,SYNC,OPT,ORDER,PM}=B;
  const types=['订单统计','售后单','发货单','优惠券统计','优惠券商品','财务账单','商品导入结果','订单导入结果','导入结果','导入模板','商品导出','SKU导出'];
  let filters={type:types.includes(params.get('type'))?params.get('type'):''},page=1,size=10,lastSignature='';
  function allJobs(){
    const own=B.completeJobs();
    try{
      const key='供应商合并原型-第2批-v1/data',other=JSON.parse(localStorage.getItem(key)||'null');
      if(!Array.isArray(other?.jobs))return own;
      let changed=false;other.jobs.forEach(job=>{if(job.status==='生成中'&&job.readyAt&&Date.now()>=job.readyAt){job.status=job.data?'生成成功':'生成失败';changed=true}});
      if(changed)localStorage.setItem(key,JSON.stringify(other));
      return own.concat(other.jobs.filter(job=>!own.some(item=>item.id===job.id)));
    }catch(_){return own}
  }
  function draw(force=false){
    const list=allJobs().filter(j=>(!filters.type||j.type===filters.type)&&(!filters.from||j.time.slice(0,10)>=filters.from)&&(!filters.to||j.time.slice(0,10)<=filters.to)).sort((a,b)=>b.time.localeCompare(a.time));
    page=Math.min(Math.max(1,page),Math.max(1,Math.ceil(list.length/size)));
    const sig=JSON.stringify([page,size,list]);
    if(!force&&sig===lastSignature)return;
    lastSignature=sig;
    $('#download-results').innerHTML=table(['序号','文件类型','文件名称','创建人','提交时间','状态','下载'],list.slice((page-1)*size,page*size).map((j,i)=>[
      (page-1)*size+i+1,h(j.type),h(j.name),h(j.who),h(j.time),badge(j.status),
      j.status==='生成成功'&&j.data?btn(j.name,'download','text',{id:j.id}):'—'
    ]))+B.pagination(list.length,page,size);
  }
  const form='<form id="download-filter"><div class="form-grid">'+field('文件类型',select('type',types,filters.type,{all:'全部'}))+field('提交时间起',input('from','','type="date"'))+field('提交时间止',input('to','','type="date"'))+'</div>'+
    '<div class="toolbar"><button class="btn primary" type="submit">搜索</button><button class="btn" type="reset">重置</button></div></form>';
  B.mount('平台下载列表','查询下载任务，生成完成后下载文件。',panel('筛选条件',form)+panel('下载任务','<div id="download-results"></div>'),root=>{
    draw();
    const f=$('#download-filter');
    f.onsubmit=ev=>{ev.preventDefault();filters=B.values(f);page=1;draw(true);};
    f.onreset=()=>{setTimeout(()=>{$('[name=type]',f).value='';filters={};page=1;draw(true);},0);};
    root.addEventListener('change',ev=>{if(ev.target.name==='pageSize'){size=+ev.target.value;page=1;draw(true);}});
    actions(root,{
      download:t=>{const j=allJobs().find(j=>j.id===t.dataset.id);if(!j?.data||j.status!=='生成成功'){toast('文件尚不可下载');return;}if(j.format==='xlsx')B.file(j.name,ExportWorkbook.make(j.data));else B.file(j.name,B.csv(j.data),'text/csv;charset=utf-8');},
      prev:()=>{page--;draw(true);},next:()=>{page++;draw(true);},jump:()=>{page=+($('[name=jump]',root).value||1);draw(true);}
    });
    setInterval(()=>draw(),650);
  });
})();
