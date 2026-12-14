'use strict';
(() => {
  const {h,a,$,$$,btn,link,field,input,select,checkset,table,badge,panel,thumb,toast,modal,ask,actions,state,save,date,params,CATALOG,PM}=B;
  const ds=state();
  const product=ds.products.find(p=>p.id===params.get('id'))||(!params.has('id')&&ds.products.find(p=>p.status==='待审核'));
  if(!product||product.status!=='待审核'){
    B.mount('审核商品','从商品池进入需要审核的商品。',panel('暂无待审核商品','<p>当前商品不存在或已完成审核。</p>'+link('返回商品池','products')),()=>{});
    return;
  }
  const model=structuredClone(product);
  model.main=model.main?.length?model.main:[B.sample(product.name,product.color)];
  model.account=model.account||model.category.split(' / ')[0];
  const find=id=>state().skus.find(s=>s.id.toLowerCase()===id.toLowerCase());
  const rows=(model.reviewCodes||model.skus).map((code,i)=>{
    const exist=find(code)||{name:model.name,external:'',price:'',retail:'',inventory:0,tax:'',taxCode:'',dims:{},malls:model.malls,supplier:model.supplier};
    const submitted={...structuredClone(exist),supplier:exist.supplier||model.supplier,external:i===1?'B10002':exist.external};
    return {code,submitted,phase:'unverified',editing:false,images:exist.images||[],detail:exist.detail||[],stock:{...model.stocks?.[code]},differences:[]};
  });
  const compare=(r,s)=> {
    const normalize=obj=>JSON.stringify(Object.entries(obj||{}).sort(([a],[b])=>a.localeCompare(b)));
    return [
      r.submitted.external!==s.external?'供应商SKU编码':'',
      normalize(r.submitted.dims)!==normalize(s.dims)?'商品规格':'',
      r.submitted.supplier!==s.supplier?'供应商':'',
      Number(r.submitted.price)!==Number(s.price)?'结算价':'',
      [...model.malls].sort().join('|')!==[...s.malls].sort().join('|')?'可售商城':''
    ].filter(Boolean);
  };
  function classify(row){
    if(!/^[a-z0-9]+$/i.test(row.code)){row.phase='invalid';row.differences=[];return;}
    if(rows.filter(x=>x.code.toLowerCase()===row.code.toLowerCase()).length>1){row.phase='duplicate';row.differences=[];return;}
    const found=find(row.code);
    row.differences=found?compare(row,found):[];
    row.phase=!found?'valid':row.differences.length?'conflict':'identical';
  }
  rows.forEach(classify);
  const resolved=r=>!r.editing&&['valid','reused'].includes(r.phase);
  function matrix(){
    return table(['序号','SKU编码','供应商SKU编码','SKU名称','规格及规格值','主图','供应商','含税结算价','建议零售价','库存','税率','税收分类编码',...model.malls.map(m=>h(m)+'上架库存'),'SKU详情图','备注','操作'],rows.map((r,i)=>{
      const ex='data-review-row="'+i+'"';
      return [i+1,input('reviewCode',r.code,ex+' aria-label="审核SKU编码 '+(i+1)+'" '+(r.editing?'':'readonly')),
        input('external',r.submitted.external,ex+' aria-label="供应商SKU编码"'),h(r.submitted.name),h(Object.entries(r.submitted.dims||{}).map(([k,v])=>k+'：'+v).join('；')||'—'),thumb(r.images[0]),h(r.submitted.supplier),h(r.submitted.price||'—'),h(r.submitted.retail||'—'),h(r.submitted.inventory),
        input('tax',r.submitted.tax,ex+' type="number" aria-label="税率"'),input('taxCode',r.submitted.taxCode,ex+' aria-label="税收分类编码"'),
        ...model.malls.map(m=>input('stock',r.stock[m]||'',ex+' data-mall="'+a(m)+'" type="number" min="0" step="1" aria-label="'+a(m)+'上架库存"')),btn('添加图片','sku-asset','text',{i}),
        badge(({unverified:'待校验',valid:'校验通过',reused:'已确认复用',identical:'SKU编码已存在，其他信息完全一致',conflict:'SKU编码已存在，关键信息不一致',invalid:'请填写有效编码',duplicate:'审核行编码重复'})[r.phase])+(r.differences.length?'<p class="compact" style="color:#9d2842">差异：'+h(r.differences.join('、'))+'</p>':''),
        r.editing?btn('保存并校验','validate','primary',{i})+btn('取消','code-cancel','text',{i}):(r.phase==='identical'?btn('复用编码','reuse','text',{i}):'')+btn('修改编码','code-edit','text',{i})
      ];
    }));
  }
  const media=[['main','商品主图',1],['gallery','商品轮播图',9],['detail','商品详情图',50],['video','视频',1],['cover','视频封面',1],['poster','宣传图',1]];
  function graphics(){
    return '<div class="form-grid">'+media.map(([k,n])=>'<div class="asset-card"><strong>'+h(n)+'</strong><div class="inline">'+(model[k]?.[0]&&k!=='video'?thumb(model[k][0],n):'<span class="muted">'+(model[k]?.length?'已添加':'未添加')+'</span>')+btn('管理素材','asset','text',{key:k})+'</div></div>').join('')+'</div>';
  }
  function refresh(){
    $('#review-rows').innerHTML=matrix();
    $('[data-action="pass"]').disabled=!rows.length||rows.some(r=>!resolved(r));
  }
  function record(status, reason=''){
    const latest=state();
    const actual=latest.products.find(p=>p.id===product.id);
    if(!actual||actual.status!=='待审核'){toast('商品已处理，请返回刷新列表');return false;}
    if(status!=='审核不通过'){
      for(const r of rows){
        if(r.phase==='reused')continue;
        latest.skus.push({...r.submitted,id:r.code,images:r.images,detail:r.detail,malls:model.malls,category:model.category,type:model.type,status:'启用',updated:date(),created:date()});
      }
      Object.assign(actual,model,{skus:rows.map(r=>r.code),stocks:Object.fromEntries(rows.map(r=>[r.code,r.stock])),reviewCodes:[]});
    }
    actual.status=status;actual.reason=reason;actual.updated=date();save(latest);B.go('products',{saved:actual.id});
    return true;
  }
  function approve(){
    if(rows.some(r=>!resolved(r))){toast('请先处理异常 SKU');return;}
    if(!model.name.trim()||!model.type){toast('请填写商品名称及商品种类');return;}
    if(!model.malls.length||!model.account.trim()){toast('请选择可售商城并填写对账商务项目');return;}
    if(rows.some(r=>!String(r.submitted.external||'').trim())){toast('请填写供应商 SKU 编码');return;}
    if(rows.some(r=>![0,6,9,11,13,16,17].includes(+r.submitted.tax)||!r.submitted.taxCode)){toast('请检查税率或税收分类编码');return;}
    const existingPublication=product.previousListing;
    const updatedKeys=existingPublication&&(['name','type','main','gallery','detail','malls'].some(k=>JSON.stringify(existingPublication[k]||[])!==JSON.stringify(model[k]||[]))||JSON.stringify(existingPublication.skus||[])!==JSON.stringify(rows.map(r=>r.code)));
    modal('确认审核通过','<p>'+h(updatedKeys?'历史上架信息或 SKU 已变化，通过后商品将下架，确认继续？':'审核通过后，商品将上架并写入通过的新 SKU。')+'</p><details class="batch-scenario"><summary>操作场景模拟</summary><label>提交结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details>',{folder:CATALOG,confirm:'确定',onConfirm:d=>{if($('[name=scenario]',d).value==='failure'){toast('模拟提交失败，请重试');return false}return record(updatedKeys?'已下架':'上架')}});
  }
  function reject(){
    modal('审核不通过','<details class="batch-scenario"><summary>操作场景模拟</summary><label>提交结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details>'+field('审核不通过原因','<textarea name="reason" required maxlength="200" autofocus></textarea>'),{folder:CATALOG,confirm:'确定',onConfirm:d=>{
      const reason=$('[name=reason]',d).value.trim();if(!reason){toast('请填写审核不通过原因');return false;}
      if($('[name=scenario]',d).value==='failure'){toast('模拟提交失败，请重试');return false;}
      return record('审核不通过',reason);
    }});
  }
  const info='<div class="form-grid">'+field('商品类目',input('category',product.category,'readonly'))+field('商品名称',input('product',model.name,'maxlength="100" required'))+field('商品种类',select('type',B.types,model.type,{required:true}))+field('对账商务项目 *',input('account',model.account,'required'))+'</div><fieldset class="spec-editor"><legend>可售商城</legend>'+checkset('mall',B.malls,model.malls)+'</fieldset>';
  const context=rows[0]?.submitted;
  const attrs='<p>规格：'+h(Object.keys(context?.dims||{}).join('、')||'无规格')+'</p><p>商品属性：'+h(Object.entries(context?.attributes||{}).map(([k,v])=>k+'：'+v).join('；')||'—')+'</p>';
  B.mount('审核商品','核对供应商提交的信息，处理异常 SKU 后给出审核结论。',panel('基本信息','<p>'+badge(product.status)+'　'+h(product.id)+'</p>'+info)+
    panel('图片及视频信息','<div id="review-media">'+graphics()+'</div>')+panel('规格及属性',attrs)+panel('SKU 校验及上架库存','<div id="review-rows"></div>')+
    panel('审核结论','<div class="toolbar">'+link('返回商品池','products')+btn('审核通过','pass','primary')+btn('审核不通过','reject','danger')+'</div>'),root=>{
      refresh();
      root.addEventListener('input',ev=>{
        const t=ev.target;if(t.name==='account')model.account=t.value;
        if(t.name==='product')model.name=t.value;
        if(t.name==='type')model.type=t.value;
        if(t.dataset.reviewRow===undefined)return;
        const r=rows[+t.dataset.reviewRow];
        if(t.name==='reviewCode')r.code=t.value.trim();
        else if(t.name==='stock'){
          const other=Object.entries(r.stock).filter(([key])=>key!==t.dataset.mall).reduce((n,[,v])=>n+(+v||0),0);
          const n=Math.min(Math.max(0,(+r.submitted.inventory||0)-other),Math.max(0,Math.floor(+t.value||0)));
          const clamped=t.value!==''&&Number(t.value)!==n;
          r.stock[t.dataset.mall]=n;if(clamped){t.value=n;toast('各商城上架库存不能超过 SKU 库存');}
        }else r.submitted[t.name]=t.value;
      });
      root.addEventListener('change',ev=>{
        const t=ev.target;
        if(t.name==='mall'){
          model.malls=B.checked('mall',root);
          rows.forEach(r=>{if(!r.editing)classify(r);});refresh();
        }
        if(t.name==='external'&&t.dataset.reviewRow!==undefined){
          const r=rows[+t.dataset.reviewRow];if(!r.editing){classify(r);refresh();}
        }
      });
      actions(root,{
        pass:approve,reject,
        reuse:t=>{const r=rows[+t.dataset.i];r.phase='reused';refresh();},
        'code-edit':t=>{const i=+t.dataset.i,r=rows[i];r.previous=r.code;r.editing=true;refresh();$('[name=reviewCode][data-review-row="'+i+'"]').focus();},
        'code-cancel':t=>{const r=rows[+t.dataset.i];r.code=r.previous;r.editing=false;classify(r);refresh();},
        validate:t=>{
          const r=rows[+t.dataset.i];classify(r);
          r.editing=false;refresh();
          if(r.phase==='invalid'||r.phase==='duplicate')toast('请检查 SKU 编码');
        },
        asset:t=>{
          const [k,name,limit]=media.find(([k])=>k===t.dataset.key);
          Media.gallery(name,model[k]||[],arr=>{model[k]=arr;$('#review-media').innerHTML=graphics();},{limit,video:k==='video',jd:k!=='video',df:k!=='video',transparentRequired:k==='poster'});
        },
        'sku-asset':t=>{const r=rows[+t.dataset.i];Media.gallery('SKU 详情图',r.detail,arr=>{r.detail=arr;refresh();},{df:true});}
      });
    });
})();
