'use strict';

const FieldGuide = (() => {
  const {h,a,$,$$,btn,modal,source}=B;
  const key=document.body.dataset.page;
  const docs=BatchFieldData[key];
  const navigation=BatchNavigation;
  const rows=docs.flatMap((group,i)=>group.rows.map((row,j)=>({...row,section:i,id:'guide-'+i+'-'+j,group:group.group})));
  const icon='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>';
  const normalize=s=>String(s||'').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g,'');
  const rich=s=>h(String(s||'')).replace(/\{\{([a-z-]+)\|([^{}]+)\}\}/g,(m,id,label)=>'<button type="button" class="guide-demo" data-guide-demo="'+a(id)+'">'+label+'</button>');
  let catalog;
  const alias={
    '更新时间起':'更新时间', '更新时间止':'更新时间', '提交时间起':'提交时间','提交时间止':'提交时间',
    '后台分类':'商品后台分类','分类树':'分类名称','类目':'商品类目', 'sku详情图':'商品详情','sku信息':'sku字段',
    '总库存':'库存','含税结算单价':'供应商含税结算单价','状态':'是否启用','规格':'规格类型名称',
    '税率':'税率','当前价':'结算价','阶段结算价':'供应商商品编码','价格及库存':'sku字段',
    '直接新增':'新增','批量上架':'上架','批量下架':'下架','批量停用':'停用','批量启用':'启用','批量删除':'删除',
    '确定并保存':'确认','保存前确认':'全部下架并保存','管理素材':'图片及视频','设置主图':'sku主图',
    '设置详情图':'商品详情','仅看已选':'选择sku','导入新增':'导入sku','编辑价格':'供应商商品编码',
    '添加价格':'供应商商品编码','主图':'sku主图','添加图片':'sku详情图','文件状态':'状态'
  };
  function nodePath(node){
    if(node.key===key)return [node];
    for(const child of node.children||[]){
      const p=nodePath(child);if(p)return [node,...p];
    }
    return null;
  }
  const trail=nodePath(navigation);
  function navLink(node,label){
    const content=h(label||node.title);
    if(node.key)return '<a href="'+a(B.url(node.key))+'" '+(node.key===key?'aria-current="page" ':'')+(node.hint?'title="'+a(node.hint)+'" ':'')+'>'+content+'</a>';
    if(node.href&&node.href.startsWith('../第'))return '<a href="'+a(node.href)+'">'+content+'</a>';
    if(node.href)return '<a class="historical-nav" href="'+a(node.href)+'" target="_blank" rel="noopener" title="打开历史原型">'+content+'<span>原版</span></a>';
    return '<span class="nav-folder-title" '+(node.hint?'title="'+a(node.hint)+'"':'')+'>'+content+(node.hint==='多个历史版本，待合并'?'<small class="nav-pending">待合并</small>':'')+'</span>';
  }
  function tree(node){
    const kids=node.children||[];
    if(!kids.length)return '<li>'+navLink(node)+'</li>';
    const open=trail.includes(node);
    return '<li><details '+(open?'open':'')+'><summary>'+navLink(node)+'</summary><ul>'+kids.map(tree).join('')+'</ul></details></li>';
  }
  function crumb(){
    const path=trail.slice(1);
    return '<nav class="page-crumb" aria-label="当前位置">'+path.map((node,i)=>
      (i?'<span class="crumb-slash">/</span>':'')+(i===path.length-1?'<span aria-current="page">'+h(node.title)+'</span>':node.key?'<a href="'+a(B.url(node.key))+'">'+h(node.title)+'</a>':'<span>'+h(node.title)+'</span>')
    ).join('')+'</nav>';
  }
  function foldersOf(row){
    return [...new Set([...row.refs.map(ref=>ref.folder),...(row.notes||[]).flatMap(note=>note.folders)])];
  }
  function sourceFolders(){
    return [...new Set(rows.flatMap(foldersOf))];
  }
  function sourceSummary(folder){
    const selected=rows.filter(r=>foldersOf(r).includes(folder));
    if(!selected.length)return '';
    const counts=new Map();
    selected.forEach(r=>{
      const title=docs[r.section].title;
      counts.set(title,(counts.get(title)||0)+1);
    });
    return '<p class="compact">'+source(folder)+' 结构化说明 '+selected.length+' 行 · '+h([...counts.entries()].map(([n,x])=>n+' '+x).join('、'))+
      ' '+guideButton('查看说明表','',folder,'text')+'</p>';
  }
  function guideButton(label,group='',term='',modifier=''){
    return '<button type="button" class="guide-open '+a(modifier)+'" data-guide-group="'+a(group)+'" data-guide-term="'+a(term)+'" aria-label="'+a(label)+'" title="'+a(label)+'">'+icon+(modifier.includes('text')?'<span>'+h(label)+'</span>':'')+'</button>';
  }
  const columns=(group)=>docs.find(d=>d.group===group)?.title;
  function headingFor(el){
    return el.closest('.surface')?.querySelector('h2')?.childNodes[0]?.textContent?.trim()||'';
  }
  function contextFor(el){
    const remote=el.closest('.batch-modal')?.querySelector('[data-guide-context]')?.dataset.guideContext;
    if(remote==='remote_jd'||remote==='remote_df')return remote;
    if(el.closest('[data-related-sku]'))return 'detail';
    if(el.closest('[data-candidates]'))return 'picker_list';
    if(el.closest('#pick-sku'))return 'picker';
    if(el.closest('[data-taxes],[data-tax-filter]'))return 'tax';
    if(el.closest('[data-price-rows]'))return 'price';
    if(el.closest('#review-rows'))return 'reviewSku';
    if(el.closest('#related-edit,#matrix'))return 'sku';
    if(el.closest('#product-list,#sku-table,#download-results'))return 'list';
    if(el.closest('#product-filter,#sku-filter,#download-filter'))return 'filter';
    const title=headingFor(el);
    if(/价格及库存/.test(title))return 'sku';
    if(/规格|商品属性/.test(title))return key==='sku'?'attributes':key==='review'?'reviewSku':'sku';
    if(/图片|视频/.test(title))return 'media';
    if(/基本信息|商品信息/.test(title))return 'base';
    if(/sku 信息/i.test(title))return 'list';
    return 'actions';
  }
  function count(term,row){
    const value=normalize(term), first=normalize(row.cells[0]);
    if(!value)return 1;
    if(foldersOf(row).some(folder=>normalize(folder).includes(value)))return 3;
    if(first===value)return 12;
    if(row.aliases?.some(label=>normalize(label)===value))return 10;
    if(first&&(first.includes(value)||value.includes(first)&&first.length>=2))return 7;
    const detail=[...row.cells.slice(1),...Object.values(row.variants||{}).flatMap(items=>items.map(item=>item.text)),
      ...(row.notes||[]).flatMap(n=>[n.title,n.rule,n.interaction,n.exception])];
    if(detail.some(c=>normalize(c).includes(value)))return 2;
    return 0;
  }
  function matches(row, term){
    const alternative=alias[normalize(term)]||alias[term]||term;
    return Math.max(count(term,row), alternative!==term?count(alternative,row)-1:0);
  }
  function topMatch(group,term){
    let best=null,score=0;
    rows.forEach(r=>{
      if((r.group==='remote_jd'||r.group==='remote_df')&&r.group!==group)return;
      const value=matches(r,term);
      const weight=value+(r.group===group?8:0)+(r.notes?.length?1:0);
      if(value>=5&&weight>score){score=weight;best=r;}
    });
    return best;
  }
  function mergedNotes(row){
    return (row.notes||[]).map(note=>{
      const context=note.tag==='演进'?'历史与现行：':note.tag==='现行'?'现行说明：':'';
      const edition=/[0-9]/.test(note.tag)?'（'+note.tag+'）':'';
      const parts=[note.rule,note.interaction,note.exception].filter(Boolean);
      const listed=[...row.cells,...Object.values(row.variants||{}).flatMap(items=>items.map(item=>item.text))];
      const detail=parts.filter(part=>!listed.some(cell=>normalize(cell).includes(normalize(part)))).join(' ');
      if(!detail)return '';
      return '<div class="guide-merged-note" data-merged-rule="'+a(note.id)+'">'+
        '<p>'+h(context+detail)+'</p>'+(edition?'<small>'+h(edition.slice(1,-1))+'</small>':'')+'</div>';
    }).join('');
  }
  function cellDetails(row,index){
    const variants=(row.variants?.[index]||[]).filter(item=>normalize(item.text)!==normalize(row.cells[index])).map(item=>{
      const label=/^\d{4}修改$/.test(item.status||'')?item.status:'';
      return '<div class="guide-merged-note"><p>'+h(item.text)+'</p>'+(label?'<small>'+h(label)+'</small>':'')+'</div>';
    }).join('');
    if(docs[row.section].columns[index]!=='规则说明')return variants;
    const examples=row.examples?.length?'<details class="guide-examples"><summary>展开原稿样例（'+row.examples.length+' 项）</summary><ul>'+
      row.examples.map(item=>'<li>'+h(item.text)+'<small>来源需求：'+h(item.folders.join('、'))+'</small></li>').join('')+'</ul></details>':'';
    return variants+mergedNotes(row)+examples;
  }
  function docRow(row,idPrefix=''){
    const refs=row.refs.map(ref=>
      '<a href="'+a(ref.href)+'" target="_blank" rel="noopener" title="'+a(ref.path+(ref.widget?' / '+ref.widget:''))+'">'+source(ref.folder)+' #'+h(ref.page)+'</a>'+(ref.confirmed?'<span class="guide-status change">2026-12-04 产品确认</span>':'')
    ).join('');
    const tag=row.status==='冲突提示'?'conflict':row.status==='基线'?'base':row.status==='2612修改'?'edit':'change';
    const badge=/^\d{4}修改$/.test(row.status||'')?'<span class="guide-row-meta"><span class="guide-status '+tag+'">'+h(row.status)+'</span></span>':'';
    return '<tr id="'+idPrefix+row.id+'" data-guide-row="'+row.id+'" data-spec-field="'+a(row.cells[0])+'"><th scope="row"><span class="guide-row-name">'+h(row.cells[0]||'—')+'</span>'+badge+'</th>'+row.cells.slice(1).map((x,i)=>{
      const more=cellDetails(row,i+1);
      return '<td>'+rich(x||(!more?'—':''))+more+'</td>';
    }).join('')+
      '<td><div class="guide-refs">'+refs+'</div></td></tr>';
  }
  function renderTables(subset,prefix=''){
    const used=new Map();
    for(const row of subset){
      if(!used.has(row.section))used.set(row.section,[]);
      used.get(row.section).push(row);
    }
    return [...used].map(([i,data])=>{
      const section=docs[i];
      if(section.group==='page_context'){
        const content=data.map(row=>{const primary=row.cells.slice(1).filter(Boolean).join('\n')||row.cells[0]||'';const extra=Object.values(row.variants||{}).flat().map(item=>'<p>'+h(item.text)+'</p><small>来源需求：'+h(item.folders.join('、'))+'</small>').join('');const refs=row.refs.map(ref=>'<a href="'+a(ref.href)+'" target="_blank" rel="noopener">'+source(ref.folder)+' #'+h(ref.page)+'</a>').join(' ');return '<div class="guide-overview" data-guide-row="'+a(row.id)+'"><p>'+h(primary)+'</p>'+extra+'<div class="guide-refs">'+refs+'</div></div>';}).join('');
        return '<section class="guide-block" data-guide-module="page_context"><h3>'+h(section.title)+'</h3>'+content+'</section>';
      }
      return '<section class="guide-block" data-guide-module="'+a(section.group)+'"><h3>'+h(section.title)+'</h3><div class="guide-table-scroll" tabindex="0" aria-label="'+a(section.title)+'"><table class="guide-table"><thead><tr>'+
        section.columns.map(x=>'<th scope="col">'+h(x)+'</th>').join('')+'<th scope="col">来源需求</th></tr></thead><tbody>'+data.map(row=>docRow(row,prefix)).join('')+'</tbody></table></div></section>';
    }).join('')||'<p class="guide-empty">没有匹配的说明。可改用字段名或清空筛选。</p>';
  }
  function filtered(group,term){
    let subset=rows.filter(row=>!group||row.group===group);
    if(term)subset=subset.filter(row=>matches(row,term));
    return subset;
  }
  function renderCatalog(active){
    const group=$('[data-guide-category]',catalog).value,term=$('[data-guide-search]',catalog).value.trim();
    const result=filtered(group,term);
    $('[data-guide-count]',catalog).textContent=result.length+' 行';
    $('[data-guide-tables]',catalog).innerHTML=renderTables(result);
    if(active) highlight(catalog,active);
  }
  function highlight(host,row){
    const target=$('[data-guide-row="'+row.id+'"]',host);
    if(!target)return;
    $$('[data-guide-row].guide-here',host).forEach(el=>el.classList.remove('guide-here'));
    target.classList.add('guide-here');
    requestAnimationFrame(()=>target.scrollIntoView({block:'nearest',inline:'nearest'}));
  }
  function open(group,term,fromDialog=false){
    if(!catalog)return;
    const hit=term?topMatch(group,term):null;
    const targetGroup=hit?.group||(columns(group)?group:'');
    if(fromDialog){
      const dialog=modal('说明表 · '+(columns(targetGroup)||'全部栏目'),renderTables(filtered(targetGroup),'overlay-'),{wide:true,dismiss:'关闭'});
      if(hit)highlight(dialog,hit);
      return;
    }
    Workbench.openRulePanel();
    $('[data-guide-category]',catalog).value=targetGroup;
    $('[data-guide-search]',catalog).value=hit?'':term||'';
    renderCatalog(hit);
    if(!hit)catalog.scrollTop=0;
  }
  function contextualHelp(host){
    if(!host)return;
    $$('label.field, fieldset.spec-editor, #business th, .batch-modal th, .asset-card > strong',host).forEach(el=>{
      if(el.closest('.guide-block')||el.dataset.guideScanned)return;
      el.dataset.guideScanned='1';
      const title=el.querySelector(':scope > span,:scope > legend')?.textContent||el.firstChild?.textContent||'';
      const term=title.replace(/[*＊:：]\s*$/,'').trim();
      const group=contextFor(el);
      if(!term||!topMatch(group,term))return;
      el.insertAdjacentHTML('beforeend',guideButton('查看说明：'+term,group,term));
    });
    $$('#business > .surface > h2',host).forEach(el=>{
      if(el.dataset.guideScanned)return;
      el.dataset.guideScanned='1';
      const title=el.firstChild?.textContent||'';
      const group=/筛选/.test(title)?'filter':/列表|下载任务/.test(title)?'list':/校验/.test(title)?'reviewSku':contextFor(el);
      if(columns(group))el.insertAdjacentHTML('beforeend',guideButton(columns(group),group,'','text'));
    });
  }
  function dialogDoc(dialog){
    if(dialog.querySelector('.guide-block')||dialog.querySelector('.sheet-example'))return null;
    const explicit=dialog.querySelector('[data-guide-context]')?.dataset.guideContext;
    if(explicit&&columns(explicit))return {group:explicit,term:''};
    const title=dialog.querySelector('.modal-head h2')?.textContent.trim()||'';
    if(/^示例/.test(title))return null;
    const patterns=[[/保存前确认/,'dialog_rules','全部下架并保存'],[/供应商运费明细/,'freight_detail',''],[/发货明细|发货数量/,'shipping_popup','发货数量'],[/退货明细|退货数量/,'return_popup','退货数量'],[/冲减/,'offset_popup','冲减数量'],[/税收分类/,'tax',''],[/导入编辑对账单|批量导入编辑/,'dialog_rules','批量导入编辑']];
    for(const [test,group,term] of patterns){
      if(columns(group)&&test.test(title))return {group,term};
    }
    const rule=rows.filter(r=>r.group==='dialog_rules').find(r=>{
      const value=normalize(r.cells[0]);
      return value.length>=2&&(normalize(title).includes(value)||value.includes(normalize(title)));
    });
    if(rule)return {group:'dialog_rules',term:rule.cells[0]};
    for(const el of dialog.querySelectorAll('label.field > span, th')){
      const term=el.textContent.trim().replace(/[*＊:：]\s*$/,'');
      const hit=term?topMatch('',term):null;
      if(hit)return {group:hit.group,term};
    }
    return null;
  }
  function decorateDialogs(host){
    if(!host)return;
    $$('.batch-modal',host).forEach(dialog=>{
      const head=dialog.querySelector('.modal-head');
      if(!head||head.dataset.guideDecorated)return;
      head.dataset.guideDecorated='1';
      const doc=dialogDoc(dialog);
      if(!doc)return;
      const button='<button type="button" class="guide-open text dialog-guide-open" data-dialog-guide="'+a(doc.group)+'" data-dialog-term="'+a(doc.term)+'" aria-label="弹窗说明" title="弹窗说明">'+icon+'<span>弹窗说明</span></button>';
      const close=head.querySelector('[data-close]');
      if(close)close.insertAdjacentHTML('beforebegin',button);
      else head.insertAdjacentHTML('beforeend',button);
    });
  }
  function panelHtml(){
    const groups=[...new Map(docs.map(t=>[t.group,t.title]))];
    return '<aside class="wb-spec-panel" aria-label="字段与操作说明"><div class="wb-spec-header"><h2 class="wb-spec-title">'+icon+'<span>字段与操作说明</span></h2></div>'+
      '<section class="field-guide"><div class="guide-tools">'+
      '<label><span>说明栏目</span><select data-guide-category><option value="">全部</option>'+groups.map(([key,title])=>'<option value="'+a(key)+'">'+h(title)+'</option>').join('')+'</select></label>'+
      '<label><span>在说明表中搜索</span><input data-guide-search placeholder="字段名、操作或需求"></label><div class="inline"><span class="muted" data-guide-count></span><button type="button" class="btn text" data-guide-full>宽表查看</button></div></div><div data-guide-tables></div></section></aside>';
  }
  // Explicit business branches only. Simulations use isolated examples and never write business data.
  const simulations={
    sku:[
      {name:'保存 SKU',group:'actions',term:'全部下架并保存',success:'校验通过且没有关联上架商品，SKU 保存成功。',exception:'编辑的 SKU 已关联上架商品，需要先确认下架后再保存。',kind:'offline'},
      {name:'SKU 编码校验',group:'sku',term:'SKU 编码',success:'编码格式正确且未被占用，校验通过。',exception:'SKU 编码已存在，请修改编码后再保存。'},
      {name:'东风商城结算价查询',group:'sku',term:'供应商商品编码',success:'商品已上架，查询到结算价，可确认使用。',exception:'商品状态异常，请检查此供应商的商品状态。'},
      {name:'分阶段结算价',group:'price',term:'首次新增结算价',success:'价格和生效日期符合规则，已暂存设置。',exception:'不同价格的生效时间至少相差1天。'},
      {name:'编辑库存',group:'sku',term:'库存',success:'输入库存不低于当前库存，可以保存。',exception:'编辑库存不能小于当前库存。'}
    ],
    skus:[
      {name:'停用 SKU',group:'actions',term:'停用',success:'SKU 未关联上架商品，确认后停用成功。',exception:'SKU 有正在上架的关联商品，无法停用。'},
      {name:'删除 SKU',group:'actions',term:'删除',success:'SKU 未关联商品，确认后删除成功。',exception:'SKU 已关联商品，无法删除。'},
      {name:'导入 SKU',group:'actions',term:'导入SKU',success:'文件校验通过，显示导入结果。',exception:'文件格式不正确或文件超过 50 MB。'}
    ],
    products:[
      {name:'商品上架',group:'actions',term:'上架',success:'商品符合上架条件，确认后上架成功。',exception:'商品关联已停用 SKU，无法上架。'},
      {name:'删除商品',group:'actions',term:'查看／去审核／编辑／复制新增／删除',success:'商品未产生订单，确认后删除成功。',exception:'当前商品已产生订单数据，不可删除。'},
      {name:'批量审核',group:'actions',term:'批量审核通过／不通过',success:'所选商品符合条件，确认后审核成功。',exception:'商品包含需处理的 SKU 编码，请先逐单审核。'},
      {name:'导入商品',group:'actions',term:'导入商品',success:'上传成功，导入结果可在下载列表查看。',exception:'文件格式不正确或文件超过 50 MB；逐行校验失败的原因可在结果中查看。'}
    ],
    product:[
      {name:'选择 SKU',group:'picker',term:'选择 SKU',success:'已选择符合条件的 SKU，可以确认添加。',exception:'请选择 SKU；未选择可售商城时请先选择商城。'},
      {name:'保存商品',group:'actions',term:'确认',success:'必填信息与关联 SKU 校验通过，商品保存成功。',exception:'必填信息缺失或关联 SKU 不可用，请修改后再保存。'},
      {name:'设置上架库存',group:'sku',term:'日产商城上架库存',success:'分配库存未超过可分配库存，可以保存。',exception:'各商城上架库存合计超出 SKU 可分配库存，输入值会限制在允许范围内。'},
      {name:'批量设置建议零售价',group:'sku',term:'批量设置建议零售价',success:'设置值有效且具备计算条件，设置成功。',exception:'请输入有效正数；按利润率计算时，SKU 需要有供应商结算价。'}
    ],
    review:[
      {name:'审核 SKU 编码',group:'reviewSku',term:'复用编码／修改编码／保存并校验',success:'编码唯一，校验通过；完全一致的已有编码也可确认复用。',exception:'SKU 编码已存在且关键信息不一致，需要修改编码并重新校验。'},
      {name:'审核通过',group:'actions',term:'审核通过',success:'必填项及 SKU 校验通过，确认后审核成功。',exception:'仍有异常 SKU 或必填项未完成，请先处理后再审核。'},
      {name:'审核不通过',group:'actions',term:'审核不通过',success:'已填写审核不通过原因，可以确认提交。',exception:'请填写审核不通过原因。'}
    ],
    downloads:[{name:'下载任务文件',group:'actions',term:'下载／生成任务',success:'任务生成成功，可点击文件名下载。',exception:'任务生成中或生成失败，暂无可下载文件。'}]
  };
  function mountSimulations(){
    const cases=simulations[key];
    if(!cases?.length)return;
    const lead=$('.page-lead');
    lead.insertAdjacentHTML('beforeend','<details class="scenario-simulator"><summary>操作场景模拟</summary><p class="muted">使用独立示例查看成功与异常分支，不修改当前数据。</p><div class="scenario-controls"><label>操作 <select data-sim-case>'+cases.map((c,i)=>'<option value="'+i+'">'+h(c.name)+'</option>').join('')+'</select></label><label>模拟情况 <select data-sim-result><option value="success">成功</option><option value="exception">异常／需处理</option></select></label><button type="button" class="btn primary" data-sim-run>开始模拟</button></div></details>');
    const host=$('.scenario-simulator',lead);
    $('[data-sim-run]',host).onclick=()=>{
      const c=cases[+$('[data-sim-case]',host).value],exception=$('[data-sim-result]',host).value==='exception';
      const rule=guideButton('查看对应规则',c.group,c.term,'text');
      const list=c.kind==='offline'&&exception?B.table(['商品名称','可售商城','包含当前SKU'],[['示例商品','日产商城、南方商城','SKU001']]):'';
      const confirm=c.kind==='offline'&&exception?'全部下架并保存':exception?'':'确认';
      modal(c.kind==='offline'&&exception?'保存前确认':(exception?'异常／需处理 · ':'成功 · ')+c.name,'<p>'+h(exception?c.exception:c.success)+'</p>'+list+'<p>'+rule+'</p><p class="muted">模拟示例，不会修改业务数据。</p>',{wide:!!list,confirm,dismiss:exception&&!confirm?'关闭':'取消',onConfirm:()=>B.toast(c.kind==='offline'&&exception?'模拟成功：关联商品已下架并保存':'模拟操作成功')});
    };
  }
  let connected=false;
  function mount(){
    const nav=$('.app-sidebar');
    nav.innerHTML='<div class="nav-search"><label class="nav-search-label" for="menu-search">搜索菜单</label><input id="menu-search" type="search" data-menu-search placeholder="搜索页面名称" autocomplete="off"><div class="nav-search-empty" data-menu-empty role="status" hidden>没有匹配的菜单</div></div><ul class="branch-nav">'+navigation.children.map(tree).join('')+'</ul>';
    const menuSearch=nav.querySelector('[data-menu-search]'), menuTree=nav.querySelector('.branch-nav'), menuEmpty=nav.querySelector('[data-menu-empty]');
    let savedOpen=null;
    function filterMenu(){
      const term=menuSearch.value.trim().toLowerCase();
      if(!term){
        menuTree.querySelectorAll('li').forEach(li=>li.hidden=false);
        if(savedOpen){savedOpen.forEach((open,details)=>{details.open=open;});savedOpen=null;}
        menuEmpty.hidden=true;
        return;
      }
      if(!savedOpen)savedOpen=new Map(Array.from(menuTree.querySelectorAll('details'),details=>[details,details.open]));
      function visit(li,showAll){
        const details=li.querySelector(':scope > details');
        const label=details?details.querySelector(':scope > summary'):li.querySelector(':scope > a, :scope > span');
        const own=!!label&&label.textContent.toLowerCase().includes(term);
        const list=details&&details.querySelector(':scope > ul');
        const children=list?Array.from(list.children).map(child=>visit(child,showAll||own)):[];
        const match=showAll||own||children.some(Boolean);
        li.hidden=!match;
        if(details)details.open=match;
        return match;
      }
      menuEmpty.hidden=Array.from(menuTree.children).map(li=>visit(li,false)).some(Boolean);
    }
    menuSearch.addEventListener('input',filterMenu);
    menuSearch.addEventListener('keydown',ev=>{if(ev.key==='Escape'){menuSearch.value='';filterMenu();}});
    catalog=$('.field-guide');
    catalog.closest('.wb-admin-stage').classList.add('guide-wide');
    renderCatalog();
    $('[data-guide-category]',catalog).onchange=()=>renderCatalog();
    $('[data-guide-search]',catalog).oninput=()=>renderCatalog();
    $('[data-guide-full]',catalog).onclick=()=>{
      const group=$('[data-guide-category]',catalog).value,term=$('[data-guide-search]',catalog).value.trim();
      modal('字段与操作说明',renderTables(filtered(group,term),'fullscreen-'),{wide:true,dismiss:'关闭'});
    };
    const lead=$('.page-lead');
    lead.insertAdjacentHTML('beforeend','<div class="guide-page-tools">'+guideButton('字段与操作说明','','','text')+'<button class="guide-open text" type="button" data-guide-pick aria-pressed="false">'+icon+'<span>定位到说明行</span></button><button class="guide-open text" type="button" data-page-revisions>'+icon+'<span>页面修订记录</span></button></div>');
    lead.querySelector('[data-page-revisions]').addEventListener('click',()=>document.querySelector('#revisions')?.scrollIntoView({behavior:'smooth',block:'start'}));
    mountSimulations();
    contextualHelp($('#business'));
    decorateDialogs($('#dialogs'));
    if(connected)return;
    connected=true;
    let pickMode=false;
    const toggle=()=>{
      pickMode=!pickMode;
      $('[data-guide-pick]').setAttribute('aria-pressed',String(pickMode));
      document.body.classList.toggle('guide-pick-mode',pickMode);
    };
    document.addEventListener('click',ev=>{
      const el=ev.target.closest('[data-guide-group],[data-guide-pick]');
      if(el?.matches('[data-guide-pick]')){toggle();return;}
      const demo=ev.target.closest('[data-guide-demo]');
      if(demo){ev.preventDefault();ev.stopPropagation();document.dispatchEvent(new CustomEvent('guide:demo',{detail:{id:demo.dataset.guideDemo}}));return;}
      if(el?.matches('[data-guide-group]')){
        ev.preventDefault();ev.stopPropagation();
        open(el.dataset.guideGroup,el.dataset.guideTerm,Boolean(el.closest('.batch-modal')));return;
      }
      if(!pickMode)return;
      const interact=ev.target.closest('label.field, th, [data-action], #business a, #business button:not(.guide-open), .batch-modal [data-ok]');
      if(!interact||interact.closest('.guide-block'))return;
      const term=interact.querySelector(':scope > span')?.textContent.trim()||interact.textContent.trim();
      const targetGroup=interact.matches('[data-action],button,a')?'actions':contextFor(interact);
      if(!term)return;
      ev.preventDefault();ev.stopImmediatePropagation();toggle();open(targetGroup,term,Boolean(interact.closest('.batch-modal')));
    },true);
    document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&pickMode)toggle();});
    document.addEventListener('click',ev=>{
      const el=ev.target.closest('[data-dialog-guide]');
      if(!el)return;
      ev.preventDefault();ev.stopPropagation();
      open(el.dataset.dialogGuide,el.dataset.dialogTerm,true);
    },true);
    // Business lists and dialogs render after filtering. Attach help to the replacement DOM.
    const observer=new MutationObserver(list=>{
      if(list.some(m=>[...m.addedNodes].some(e=>e.nodeType===1&&!e.matches('.guide-open')))){
        contextualHelp($('#business'));
        contextualHelp($('#dialogs'));
        decorateDialogs($('#dialogs'));
      }
    });
    ['#business','#dialogs'].forEach(s=>observer.observe($(s),{childList:true,subtree:true}));
  }
  return {crumb, panelHtml, mount, sourceFolders, sourceSummary};
})();
