'use strict';
window.addEventListener('DOMContentLoaded',()=>{
 const page=document.body.dataset.page;if(!page.endsWith('Bills'))return;
 const root=document.querySelector('#business'),merchant=page.startsWith('merchant'),tabs=root?.querySelector('#bill-tabs'),host=root?.querySelector('#rows');if(!host||!tabs)return;
 const selected=new Set(),tools=document.createElement('div');tools.className='toolbar';host.before(tools);
 function currentState(){return tabs.querySelector('[aria-selected="true"]')?.dataset.state||'全部'}
 function currentRows(){return [...host.querySelectorAll('tbody tr')].filter(row=>row.cells.length>=10)}
 function confirmPayment(supplier,amount){
   const dialog=B.modal('确认打款','<details class="batch-scenario"><summary>操作场景模拟</summary><label>打款结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details><p>结算金额：¥'+B.h(amount)+'</p><p>收款账号：XXXXXXXXXXXXXXXXXXX</p><p>账户名称：XXXX有限公司</p><label>备注：<textarea name="remark" maxlength="300"></textarea> <small data-count>0/300</small></label>',{confirm:'确认打款',onConfirm:(box,close)=>{
     B.ask('确认打款','当前为演示环境，将模拟打款结果，不会修改账单数据，是否继续？',()=>{
       if(box.querySelector('[name="scenario"]').value==='failure'){B.toast('模拟打款失败，请重试');return}
       setTimeout(()=>{close();B.toast('模拟打款成功')},0);
     });return false;
   }});
   const remark=dialog.querySelector('[name="remark"]');remark.addEventListener('input',()=>dialog.querySelector('[data-count]').textContent=remark.value.length+'/300');
 }
 function downloadBill(supplier){
   B.modal('下载账单','<p>请选择下载格式：</p><div class="bill-format"><label><input type="radio" name="billFormat" value="xlsx" checked> Excel（.xlsx）</label><label><input type="radio" name="billFormat" value="pdf"> PDF</label></div><p class="muted">Excel 含本期账单、商品订单数据、补充数据 3 个 sheet；PDF 取账单首页横向排版，表头在同一页显示。</p>',{confirm:'下载',dismiss:'取消',onConfirm:(el,close)=>{
     const format=el.querySelector('[name="billFormat"]:checked').value;
     B.enqueue('对账单','供应商对账单2026-12-'+supplier,[['账单周期','供应商','结算金额'],['2026-12',supplier,'100.00']],format);
     close();B.toast('操作成功，请到下载列表查看并下载文件');
   }});
 }
 function openBatchPay(items){
   const cards=items.map((item,i)=>'<section class="batch-payment-card" data-payment-supplier="'+B.a(item.supplier)+'"><h3>'+(i+1)+' - '+B.h(item.supplier)+'</h3><div class="batch-payment-grid"><div>账期：'+B.h(item.period)+'</div><div>结算金额：¥'+B.h(item.amount)+'</div><div>收款账号：XXXXXXXXXXXXXXXXXXX</div><div>账户名称：XXXX有限公司</div></div><label>备注：<textarea name="remark" maxlength="300" placeholder="请输入备注"></textarea><small data-count>0/300</small></label></section>').join('');
   const body='<details class="batch-scenario"><summary>操作场景模拟</summary><label>打款结果 <select name="paymentScenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details>'+cards;
   const dialog=B.modal('确认打款',body,{wide:true,confirm:'批量打款',onConfirm:(box,close)=>{
     B.ask('确认打款','当前为演示环境，将模拟批量打款结果，不会修改账单数据，是否继续？',()=>{
       if(box.querySelector('[name="paymentScenario"]').value==='failure'){B.toast('模拟打款失败，请重试');return}
       setTimeout(()=>{close();B.toast('模拟打款成功')},0);
     });return false;
   }});
   dialog.querySelectorAll('textarea[name="remark"]').forEach(input=>input.addEventListener('input',()=>{input.parentElement.querySelector('[data-count]').textContent=input.value.length+'/300'}));
 }
 function showXlsxExample(){
   const note=text=>'<span class="sheet-note">'+B.h(text)+'</span>';
   const band=cols=>'<tr class="band">'+cols.map(col=>'<th>'+B.h(col)+'</th>').join('')+'</tr>';
   const blankRow=cols=>'<tr>'+cols.map(()=>'<td></td>').join('')+'</tr>';
   const skuRow=code=>'<tr><td>'+code+'</td>'+'<td></td>'.repeat(12)+'</tr>';
   const bare=(cols,body,cls)=>'<table class="wide '+(cls||'')+'">'+band(cols)+body+'</table>';
   const skuCols=['sku编码','供应商sku编码','sku名称','sku规格','一级分类','二级分类','三级分类','供应商结算价','结算价生效时间','税率','税务编码','实际应结算商品数','实际应结算总额'];
   const orderCols=['序号','订单编号','商品名称','sku编码','供应商sku编码','sku名称','sku规格','实际发货数量','供应商含税结算单价','结算总额','发货单号','订单状态','发货单状态','订单来源','所属项目','收货人姓名','收货人电话','收货地址','下单时间','支付时间','用户备注','结算完成时间','一级分类','二级分类','三级分类','原价','商品数量','商品总价','商品活动优惠','商品卡券优惠','商品实付现金','商品实付积分','商品运费','商品已退款现金','商品已退款积分','卡券名称','卡券ID','活动名称','活动类型','退货数量','换货数量','税率','税务编码','商品状态','物流单号','承运公司','发货时间'];
   const extraCols=['订单编号','订单来源','对应项目','*供应商名称','sku名称','sku编码','供应商sku编码','发货/退货时间','*供应商结算价','*数量','结算总额','备注'];
   const summary='<table class="wide summary-table">'+
       '<tr><td class="sheet-title" colspan="6">佛山市伴熊供应链管理有限公司对账单 '+note('显示供应商公司正式名称+对账单')+'</td></tr>'+
       '<tr><th>结算月份：</th><td colspan="5">2025年4月</td></tr>'+
       '<tr class="band"><th>订单来源</th><th>所属项目</th><th>结算商品数</th><th>结算商品总额</th><th>主担</th><th class="note-cell">'+note('增加“主担”字段，为空')+'</th></tr>'+
       '<tr><td>日产商城</td><td>XXX</td><td>100</td><td>10000</td><td></td><td class="note-cell"></td></tr>'+
       '<tr><td>启辰商城</td><td>XXX</td><td>50</td><td>2000</td><td></td><td class="note-cell"></td></tr>'+
       '<tr><td></td><td>XXX项目</td><td>10</td><td>1000</td><td></td><td class="note-cell"></td></tr>'+
       '<tr><td></td><td>合计</td><td>160</td><td>13000</td><td></td><td class="note-cell"></td></tr>'+
       '</table>';
   const skuTable='<table class="wide">'+band(skuCols)+skuRow('A')+skuRow('B')+skuRow('C')+skuRow('D')+
       '<tr><td>合计</td>'+'<td></td>'.repeat(10)+'<td>160</td><td>13000</td></tr></table>';
   const sign='<table class="sign-table">'+
       '<tr><td colspan="2">佛山市伴熊供应链管理有限公司</td><td class="note-cell">'+note('显示供应商公司正式名称')+'</td><td colspan="2">东风日产数据服务有限公司</td><td class="note-cell">'+note('默认显示')+'</td></tr>'+
       '<tr><th>意见：</th><td>同意验收</td><td class="note-cell">'+note('意见：商家确认以后显示意见，否则为空')+'</td><th>意见：</th><td>同意验收</td><td></td></tr>'+
       '<tr><th>签字：</th><td>张三</td><td class="note-cell">'+note('签字：商家确认以后显示操作确认的账号对应的姓名，否则为空')+'</td><th>签字：</th><td></td><td></td></tr>'+
       '<tr><th>日期：</th><td>2025年5月15日</td><td class="note-cell">'+note('时间：商家确认账单的时间，否则为空')+'</td><th>日期：</th><td></td><td></td></tr>'+
       '</table>';
   const body='<div class="sheet-example">'+
     '<p>1）下载xlsx文件时：生成当前对账单的下载文件并加入异步下载列表，toast 提示“操作成功，请到下载列表查看并下载文件”，文件名称为“供应商对账单yyyymm-供应商名称”，名称中的时间为账单对应的账期，供应商名称为账单对应的供应商名称。</p>'+
     '<p>导出的文件分为 3 个 sheet，第一个 sheet 为本期账单数据，第二个 sheet 为结算商品对应的订单数据和发货单数据，第三个 sheet 为对账单处理的补充数据（如有）具体字段如下：</p>'+
     '<h4 class="sheet-name">Sheet1 · 本期账单数据</h4>'+
     '<div class="sheet-scroll sheet-canvas">'+summary+skuTable+sign+'</div>'+
     '<p class="sheet-tip"><strong>按项目汇总：</strong>若有订单来源的数据，显示渠道名称和对应项目名称；若为补充数据，补充时若对应了已有的来源和项目则合并入已有来源，若为新的来源或项目则按补充时显示。</p>'+
     '<p class="sheet-tip"><strong>按商品汇总：</strong>当前供应商发货商品统计，非当前供应商的商品不显示；同一 sku 的不同结算价分别显示，具体取值见查看明细页面；若某个 sku 为导入编辑的，则规格、分类、结算价生效时间、税务相关为空。</p>'+
     '<h4 class="sheet-name">Sheet2 · 商品订单数据</h4>'+
     '<p class="sheet-tip">发货单中的商品对应的订单和发货单，不属于当前发货单的商品不显示，非供应商发货的不显示；具体取值同发货单、订单的同名字段。</p>'+
     '<div class="sheet-scroll sheet-canvas">'+bare(orderCols,blankRow(orderCols))+'</div>'+
     '<h4 class="sheet-name">Sheet3 · 补充数据</h4>'+
     '<p class="sheet-tip">对账单处理时若有则显示此 sheet，字段取值同导入或编辑时的取值。</p>'+
     '<div class="sheet-scroll sheet-canvas">'+bare(extraCols,blankRow(extraCols))+'</div>'+
     '<p class="sheet-tip">粉色标注为导出文件中的字段说明。</p></div>';
   const dialog=B.modal('示例：下载账单（XLSX）',body,{wide:true,dismiss:'关闭'});
   dialog.querySelector('.dialog-card').style.width='min(1320px,100%)';
 }
 // 列表行操作先在捕获阶段处理，避免落入早期的占位弹窗。
 root.addEventListener('click',event=>{
   const button=event.target.closest('[data-action="billAction"]');if(!button)return;
   const kind=button.dataset.kind,row=button.closest('tr');if(!row)return;
   const cells=[...row.cells].filter(cell=>!cell.querySelector('input[type="checkbox"]'));
   const period=cells[1]?.textContent.trim(),supplier=cells[2]?.textContent.trim(),amount=cells[5]?.textContent.trim();
   if(merchant&&kind==='更新'){
     event.stopImmediatePropagation();
     const previous={account:'示例收款账号',holder:'示例账户名称',invoices:[]};
     const body='<div class="form-grid">'+B.field('收款账号',B.input('account',previous.account))+B.field('账户名称',B.input('holder',previous.holder))+'</div><p>更新发票：</p><input type="file" name="invoices" accept=".jpg,.jpeg,.png,.pdf" multiple><p class="muted">上传 JPG、PNG、JPEG 图片或 PDF，最多上传 10 个文件，每个文件不超过 5M。</p><div data-invoice-list>'+B.table(['发票文件','开票日期','发票号码','发票种类','发票金额','税额','查验状态'],[['示例发票.pdf','2026-12-01','示例号码','电子普通发票','88.00','4.98','已验证']])+'</div><p>已上传发票合计金额：<strong data-invoice-total>88.00</strong></p><details class="batch-scenario"><summary>操作场景模拟</summary><label>发票查验结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details>';
     const dialog=B.modal('更新',body,{wide:true,confirm:'确认更新',onConfirm:el=>{
       if(el.querySelector('[name="scenario"]').value==='failure'){B.toast('发票有误，请确认');return false}
       B.toast('模拟更新成功');
     }});
     ['account','holder'].forEach(name=>{const input=dialog.querySelector('[name="'+name+'"]');input.addEventListener('blur',()=>{if(!input.value.trim())input.value=previous[name]})});
     let uploaded=Array.isArray(previous.invoices)?previous.invoices.map(name=>({name})):[];
     function renderInvoices(){
       if(!uploaded.length)return;
       const failed=dialog.querySelector('[name="scenario"]').value==='failure';
       dialog.querySelector('[data-invoice-list]').innerHTML=B.table(['发票文件','开票日期','发票号码','发票种类','发票金额','税额','查验状态'],uploaded.map(f=>[B.h(f.name),failed?'—':'2026-12-01',failed?'—':'示例号码',failed?'—':'电子普通发票',failed?'—':'88.00',failed?'—':'4.98',failed?'不通过':'已验证']));
       dialog.querySelector('[data-invoice-total]').textContent=failed?'待核验':(uploaded.length*88).toFixed(2);
     }
     dialog.querySelector('[name="scenario"]').addEventListener('change',renderInvoices);
     dialog.querySelector('[name="invoices"]').onchange=e=>{
       const files=[...e.target.files];if(files.length>10){B.toast('最多上传10个文件');e.target.value='';return}
       if(files.some(f=>!/\.(jpe?g|png|pdf)$/i.test(f.name))){B.toast('请选择 JPG、PNG 或 PDF 文件');e.target.value='';return}
       if(files.some(f=>f.size>5*1024*1024)){B.toast('每个文件不能超过5M');e.target.value='';return}
       if(files.length){uploaded=files;renderInvoices()}
     };
     renderInvoices();
     return;
   }
   if(kind==='下载账单'){event.stopImmediatePropagation();downloadBill(supplier);return}
   if(kind!=='确认打款')return;
   event.stopImmediatePropagation();
   confirmPayment(supplier,amount);
 },true);
 function markRows(){for(const row of currentRows()){if(row.dataset.batchReady)continue;row.dataset.batchReady='1';const supplier=row.cells[2].textContent.trim();const cell=document.createElement('td');cell.innerHTML='<input type="checkbox" aria-label="选择账单" '+(selected.has(supplier)?'checked':'')+'>';row.prepend(cell);cell.querySelector('input').onchange=e=>{if(e.target.checked)selected.add(supplier);else selected.delete(supplier)}}const head=host.querySelector('thead tr');if(head&&!head.dataset.batchReady){head.dataset.batchReady='1';head.insertAdjacentHTML('afterbegin','<th><input type="checkbox" aria-label="选择当前列表全部账单"></th>');head.querySelector('input').onchange=e=>{currentRows().forEach(row=>{const box=row.querySelector('input[type=checkbox]');box.checked=e.target.checked;box.dispatchEvent(new Event('change',{bubbles:true}))})}}}
 function asyncExport(){
   const rows=currentRows().map(row=>[row.cells[2],row.cells[3],row.cells[4],row.cells[5],row.cells[6],row.cells[7],row.cells[8]].map(cell=>cell.textContent.trim()));
   if(!rows.length){B.toast('当前没有可导出的数据');return}
   B.enqueue('对账单','供应商对账单-'+currentState(),[['账单周期','供应商','账单状态','供应商运费结算总额','结算总额','结算商品种类','结算商品数'],...rows],'xlsx');
   B.toast('操作成功，请到下载列表查看并下载文件');
 }
 function renderTools(){const state=currentState();const items=(!merchant&&['全部','待平台确认','异常待平台确认'].includes(state)?B.btn('导入编辑','batchImport','text'):'')+(!merchant&&['全部','待打款'].includes(state)?B.btn('批量确认打款','batchPay','text'):'');tools.innerHTML=B.btn('异步导出','asyncExport')+(items?'<details class="batch-menu"><summary class="btn primary">批量操作</summary><div class="batch-menu-items">'+items+'</div></details>':'')}
 const observer=new MutationObserver(()=>{markRows();renderTools()});observer.observe(host,{childList:true});tabs.addEventListener('click',()=>setTimeout(renderTools,0));markRows();renderTools();
 const importHeaders=['订单编号','订单来源','对应项目','供应商名称','sku名称','sku编码','供应商sku编码','类型','发货/退货时间','供应商结算价','数量','结算总额','备注'];
 function showImportExample(){
   const sample=[['DD2026120001','日产商城','示例项目','供应商B','示例商品','SKU001','B10001','发货','2026-12-01','99.00','2','198.00','示例数据'],['DD2026120002','南方商城','示例项目','供应商B','示例商品','SKU001','B10001','退货','2026-12-02','99.00','-1','-99.00','示例数据']];
   const grid='<div class="table-scroll"><table><thead><tr>'+importHeaders.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+sample.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
   B.modal('示例：批量导入编辑对账单',grid+'<h3>示例字段说明</h3><ul><li>【订单编号、订单来源、sku名称、发货时间、退货时间、备注】：自由文本，不校验格式，仅用于查看。</li><li>【供应商名称】：需与系统供应商名称匹配，不匹配视为错误。</li><li>【sku编码/供应商sku编码】：英文字符+数字，不允许空格。</li><li>【类型】：仅允许“发货”或“退货”。</li><li>【供应商结算价】：正数，最多两位小数。</li><li>【数量】：发货为正、退货为负，仅允许整数。</li><li>【结算总额】：填写则以填写值为准，未填写按数量×结算价计算。</li></ul>',{dismiss:'关闭',wide:true});
 }
 function showImportSuccess(){
   B.modal('上传成功','<p>文件上传成功，请到下载列表下载导入结果查看。</p>',{dismiss:'去下载'});
 }
 function showImportResultExample(){
   const heads=['订单编号','订单来源','对应项目','*供应商名称','sku名称','*sku编码','*供应商sku编码','类型','发货/退货时间','*供应商结算价','*数量','结算总额','备注','导入结果'];
   const rows=[
     ['DD2026120001','日产商城','示例项目','供应商B','示例商品','SKU001','B10001','发货','2026-12-01','99.00','2','198.00','示例数据','导入成功'],
     ['DD2026120002','南方商城','示例项目','','示例商品','SKU002','B10002','发货','2026-12-02','99.00','2','198.00','示例数据','必填项未填写'],
     ['DD2026120003','日产商城','示例项目','不存在的供应商','示例商品','SKU003','B10003','退货','2026-12-03','99.00','-1','-99.00','示例数据','供应商不存在'],
     ['DD2026120004','日产商城','示例项目','供应商A','示例商品','SKU004','B10004','发货','2026-12-04','99.00','1','99.00','示例数据','此供应商无可修改的账单'],
     ['DD2026120005','南方商城','示例项目','供应商B','示例商品','SKU 005','B10005','发货','2026-12-05','99.0','1.5','148.50','示例数据','数据不正确']
   ];
   const grid='<div class="table-scroll"><table><thead><tr>'+heads.map(x=>'<th>'+B.h(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+B.h(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
   const notes='<h3>导入结果说明</h3><ul><li>列表展示导入文件的数据与导入结果，每行数据独立判断，单条失败不影响其他条导入。</li><li>【导入成功】：必填项齐全且校验通过，数据正常导入。</li><li>【必填项未填写】：供应商名称、sku编码或供应商sku编码、类型（发货或退货）、数量、供应商结算价未填写。</li><li>【供应商不存在】：供应商名称与当前系统的供应商名称不匹配。</li><li>【此供应商无可修改的账单】：供应商归属的账单不是待平台确认或异常待处理状态。</li><li>【数据不正确】：sku编码或供应商sku编码非英文字符+数字、类型不是发货或退货、供应商结算价非正数或超过两位小数、数量不是整数或正负与类型不符。</li><li>【与模板字段不一致】：导入文件的表头与模板不一致时，在表格上方增加一行显示“与模板字段不一致”，该文件所有数据均不导入。</li></ul>';
   B.modal('示例：导入结果',grid+notes,{dismiss:'关闭',wide:true});
 }
 function showPayConfirm(){
   B.ask('确认打款','确认打款后账单将变为已结算且不可修改，是否确认？',()=>B.toast('模拟打款成功'));
 }
 function importDialog(){
   const headers=importHeaders;
   let chosen=null;
   const showResult=(output,done,close)=>{
     B.enqueue('导入结果','批量编辑发货单',output,'xlsx');close();
     B.modal('上传成功','<p>文件上传成功，请到下载列表下载导入结果查看。</p><p>成功 '+done+' 条，失败 '+(output.length-1-done)+' 条。</p><p class="muted">演示环境仅模拟导入结果，不会修改对账单数据。</p><p><a class="btn primary" href="../第1批合并原型/平台下载列表.html">去下载</a></p>',{dismiss:'关闭'});
   };
   const body='<div class="bill-import-rules"><p>批量导入编辑说明：</p><p>1、只能编辑当期待平台确认或异常待处理的账单，若供应商归属的账单不是这两种状态则无法编辑</p><p>2、模板中的供应商名称、sku编码或供应商sku编码、编辑类型（发货或退货）、数量、供应商结算价必填，其余字段非必填，每个商品一条数据，导入后修改供应商对账单内的对应商品结算数量</p><p>3、发货类型将增加结算数量，退货类型将减少结算数量。</p><p>4、【供应商名称】：用于匹配对账单，需与当前系统的供应商名称匹配；【sku编码/供应商sku编码】：英文字符+数字；【供应商结算价】：仅允许填写正数，最多到小数点后两位；【数量】：发货为正，退货为负，仅允许填写整数，其余格式认为错误</p></div><div class="bill-import-upload"><button type="button" class="bill-upload-label" aria-label="选择上传文件">上传文件：</button><button type="button" class="bill-upload-trigger" aria-label="选择上传文件"><svg class="bill-upload-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18a4 4 0 1 1 .6-7.96A6 6 0 0 1 19 11a3.5 3.5 0 0 1-.5 7H7Z"/><path d="M12 16V9m0 0-3 3m3-3 3 3"/></svg></button><span data-import-file>文件名称.csv</span><input type="file" name="sheet" accept=".xlsx,.xls,.csv" hidden></div><p class="muted">支持xlsx、xls、csv格式，不超过50M</p>';
   const box=B.modal('导入编辑对账单',body,{wide:true,confirm:'确认导入',onConfirm:async(el,close)=>{
     if(!chosen){B.toast('请选择文件');return false}
     try{
       const matrix=await Importer.read(chosen),head=(matrix[0]||[]).map(x=>String(x).replace(/^\*/,'').trim());
       if(head.length!==headers.length||headers.some((x,i)=>head[i]!==x)){
         showResult([head.concat('导入结果'),...matrix.slice(1).map(row=>row.concat('与模板字段不一致'))],0,close);return false;
       }
       const output=[headers.concat('导入结果')];let done=0;
       for(const line of matrix.slice(1)){
         const r=Object.fromEntries(headers.map((x,i)=>[x,String(line[i]??'').trim()]));let reason='';
         // Excel 日期单元格以 1899-12-30 起的天数保存；普通文本保持原样。
         if(/\.xlsx?$/i.test(chosen.name)&&/^\d{5}(\.\d+)?$/.test(r['发货/退货时间'])){
           const serial=Number(r['发货/退货时间']);
           if(serial>=20000&&serial<=80000){const date=new Date(Math.round((serial-25569)*86400000));r['发货/退货时间']=date.toISOString().slice(0,serial%1?19:10).replace('T',' ')}
         }
         if(!r['供应商名称']||(!r['sku编码']&&!r['供应商sku编码'])||!r['类型']||!r['供应商结算价']||!r['数量'])reason='必填项未填写';
         else if(!['东风供应商','供应商B','供应商C','供应商D','供应商E','供应商F','供应商G'].includes(r['供应商名称']))reason='供应商不存在';
         else if(!['供应商B','供应商D'].includes(r['供应商名称']))reason='此供应商无可修改的账单';
         else if((r['sku编码']&&!/^[a-z\d]+$/i.test(r['sku编码']))||(r['供应商sku编码']&&!/^[a-z\d]+$/i.test(r['供应商sku编码']))||!['发货','退货'].includes(r['类型'])||!/^\d+(\.\d{1,2})?$/.test(r['供应商结算价'])||!Number(r['供应商结算价'])||!(/^-?\d+$/.test(r['数量']))||(r['类型']==='发货'&&Number(r['数量'])<=0)||(r['类型']==='退货'&&Number(r['数量'])>=0))reason='数据不正确';
         else done++;
         output.push(headers.map(x=>r[x]).concat(reason||'导入成功'));
       }
       if(output.length===1){B.toast('文件未填写数据');return false}
       showResult(output,done,close);return false;
     }catch(error){B.toast(error.message||'文件读取失败');return false}
   }});
   const input=box.querySelector('[name=sheet]');box.querySelectorAll('.bill-upload-trigger,.bill-upload-label').forEach(el=>el.onclick=()=>input.click());
   input.onchange=e=>{const f=e.target.files[0];if(!f)return;if(!/\.(xlsx|xls|csv)$/i.test(f.name)){B.toast('请选择正确的文件格式');input.value='';return}if(f.size>50*1024*1024){B.toast('文件不能超过50M');input.value='';return}chosen=f;box.querySelector('[data-import-file]').textContent=f.name};
   const footer=box.querySelector('.modal-actions'),template=footer.querySelector('[data-close]');template.removeAttribute('data-close');template.textContent='下载模板';template.onclick=()=>B.file('批量编辑对账单模板.xlsx',ExportWorkbook.make([headers]));
   footer.insertAdjacentHTML('afterbegin','<button type="button" class="btn text" data-import-example>查看示例</button>');
   footer.querySelector('[data-import-example]').onclick=showImportExample;
 }
 B.actions(tools,{asyncExport:()=>asyncExport(),batchImport:()=>{const state=currentState();if(!['全部','待平台确认','异常待平台确认'].includes(state)){B.toast('当前无可以编辑的账单');return}importDialog()},batchPay:()=>{
   const eligible=currentRows().filter(row=>selected.has(row.cells[3].textContent.trim())&&row.cells[4].textContent.trim()==='待打款').map(row=>({supplier:row.cells[3].textContent.trim(),period:row.cells[2].textContent.trim(),amount:row.cells[6].textContent.trim()}));
   if(!selected.size||eligible.length!==selected.size){B.toast('请选择待打款的对账单');return}
   if(selected.size>10){B.toast('最多同时选择10个对账单');return}
   openBatchPay(eligible);
 }});
 document.addEventListener('guide:demo',event=>{
   const id=event.detail.id;
   if(id==='download')downloadBill('供应商G');
   else if(id==='confirm-pay')confirmPayment('供应商G','100.00');
   else if(id==='confirm-pay-ask')showPayConfirm();
   else if(id==='batch-pay')openBatchPay([{supplier:'供应商G',period:'2026-12',amount:'100.00'}]);
   else if(id==='import')importDialog();
   else if(id==='example-import')showImportExample();
   else if(id==='import-success')showImportSuccess();
   else if(id==='import-result-example')showImportResultExample();
   else if(id==='import-flow')window.open('../流程说明.html#import','_blank');
   else if(id==='example-download')showXlsxExample();
 });
});
