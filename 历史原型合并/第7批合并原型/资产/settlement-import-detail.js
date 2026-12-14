'use strict';
window.addEventListener('DOMContentLoaded',()=>{
 const supplier=B.params.get('supplier');if(!supplier)return;const root=document.querySelector('#business');if(!root)return;
 const items=[...root.querySelectorAll('.bill-info-item')];const set=(name,value)=>{const item=items.find(x=>x.querySelector('.bill-info-label')?.textContent.includes(name));if(item)item.querySelector('.bill-info-value').textContent=value};set('供应商名称',supplier);
 let records=[];try{records=JSON.parse(sessionStorage.getItem('settlement-import-records')||'[]').filter(r=>r[3]===supplier)}catch(_){}if(!records.length)return;
 const section=[...root.querySelectorAll('.surface')].find(x=>x.querySelector('h2')?.textContent.includes('商品结算明细')),tbody=section?.querySelector('tbody');if(!tbody)return;
 for(const r of records){const tr=document.createElement('tr');const quantity=Number(r[10]),price=Number(r[9]),amount=r[11]!==''?Number(r[11]):price*quantity;const info='<div class="settlement-sku"><strong>'+B.h(r[4]||'—')+'</strong><div>sku编码：'+B.h(r[5]||'—')+'　供应商sku编码：'+B.h(r[6]||'—')+'</div><div>导入补充数据</div></div>';tr.innerHTML=[info,B.h(r[9]),quantity>0?String(quantity):'0',quantity<0?String(-quantity):'0','0',String(quantity),amount.toFixed(2),'—','—','—','—'].map(v=>'<td>'+v+'</td>').join('');tbody.append(tr)}
 const amount=records.reduce((sum,r)=>sum+(r[11]!==''?Number(r[11]):Number(r[9])*Number(r[10])),0),quantity=records.reduce((sum,r)=>sum+Number(r[10]),1);set('结算总额',(100+amount).toFixed(2));set('结算商品数',String(quantity));set('结算商品种类',String(1+records.length));
});
