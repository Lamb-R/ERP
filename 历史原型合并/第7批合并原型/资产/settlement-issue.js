'use strict';
window.addEventListener('DOMContentLoaded',()=>{
 if(!document.body.dataset.page.endsWith('Issue'))return;
 const root=document.querySelector('#business'),parts=[...root.querySelectorAll('.surface')],goods=parts.find(x=>x.querySelector('h2')?.textContent.includes('商品结算明细')),decision=parts.find(x=>x.querySelector('h2')?.textContent.includes('对账结论'));if(!goods||!decision)return;
 const table=goods.querySelector('table'),head=table?.querySelector('thead tr'),row=table?.querySelector('tbody tr'),radios=decision.querySelectorAll('input[name=decision]');if(!row||!head)return;
 if(radios[1])radios[1].checked=true;let approved=false,modified=false,diff=2;row.cells[2].insertAdjacentHTML('afterbegin','<span class="neutral-change" data-issue>差异：2</span>');head.insertAdjacentHTML('beforeend','<th>操作</th>');const cell=document.createElement('td');row.append(cell);
 const draw=()=>{cell.innerHTML=approved?B.btn('取消确认','issueCancel','text'):B.btn('确认差异','issueConfirm','text')+' '+B.btn('修改','issueEdit','text')};draw();
 const originalCells=[...row.cells].slice(0,11).map(x=>x.innerHTML),originalExtra=row.dataset.extraRecords;
 function acceptDifference(){
   const shipButton=row.cells[2].querySelector('button'),oldShip=Number(shipButton?.textContent)||0,back=Number(row.cells[3].querySelector('button')?.textContent)||0,offset=Number(row.cells[4].textContent)||0;
   if(shipButton)shipButton.textContent=String(diff);
   const quantity=diff-back-offset;row.cells[5].textContent=String(quantity);row.cells[6].textContent=((Number(row.cells[1].textContent)||0)*quantity).toFixed(2);
   if(diff!==oldShip){const extra=JSON.parse(row.dataset.extraRecords||'[]');extra.push({kind:diff>oldShip?'发货':'退货',qty:String(Math.abs(diff-oldShip)),date:'2026-12-01',remark:'商家补充发货数据'});row.dataset.extraRecords=JSON.stringify(extra)}
   approved=true;row.querySelector('[data-issue]')?.remove();draw();
 }
 function cancelDifference(){originalCells.forEach((html,i)=>row.cells[i].innerHTML=html);if(originalExtra===undefined)delete row.dataset.extraRecords;else row.dataset.extraRecords=originalExtra;approved=false;modified=false;radios[1].checked=true;draw()}
 B.actions(goods,{issueConfirm:acceptDifference,issueCancel:cancelDifference,issueEdit:()=>{
   const originalShip=row.cells[2].querySelector('button')?.textContent.trim()||'1',originalBack=row.cells[3].querySelector('button')?.textContent.trim()||'0',originalAmount=row.cells[6].textContent.trim();
   const form='<details class="batch-scenario"><summary>操作场景模拟</summary><label>保存结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details>'+B.field('发货数量',B.input('ship',originalShip))+B.field('退货数量',B.input('back',originalBack))+B.field('结算金额',B.input('amount',originalAmount))+B.field('备注',B.input('remark'));
   B.modal('修改差异','<div class="form-grid">'+form+'</div>',{confirm:'确定',onConfirm:box=>{
     const v=box.querySelector('[name=ship]').value.trim(),back=box.querySelector('[name=back]').value.trim(),amount=box.querySelector('[name=amount]').value.trim();
     if(!v&&!back&&!amount){B.toast('发货、退货数量和结算金额不可都为空');return false}
     if((v&&!/^\d+$/.test(v))||(back&&!/^\d+$/.test(back))||(amount&&!/^\d+(\.\d{1,2})?$/.test(amount))){B.toast('请填写非负数量及正确的金额');return false}
     if((!v||Number(v)===Number(originalShip))&&(!back||Number(back)===Number(originalBack))&&(!amount||Number(amount)===Number(originalAmount))){B.toast('差异的数据不可与原数据相等');return false}
     if(box.querySelector('[name=scenario]').value==='failure'){B.toast('模拟保存失败，请重试');return false}
     const ship=v===''?Number(originalShip):Number(v),returned=back===''?Number(originalBack):Number(back),offset=Number(row.cells[4].textContent)||0,actual=ship-returned-offset;
     row.cells[2].querySelector('button').textContent=String(ship);row.cells[3].querySelector('button').textContent=String(returned);row.cells[5].textContent=String(actual);row.cells[6].textContent=amount||((Number(row.cells[1].textContent)||0)*actual).toFixed(2);
     diff=ship;modified=true;approved=true;row.querySelector('[data-issue]')?.remove();row.cells[2].insertAdjacentHTML('afterbegin','<span class="neutral-change" data-issue>已修改：'+B.h(diff)+'</span>');draw();B.toast('保存成功');
   }});
 }});
 radios[0]?.addEventListener('change',()=>{if(confirm('确认所有差异？')){acceptDifference()}else radios[1].checked=true});
 decision.addEventListener('click',e=>{if(!e.target.closest('[data-action="submit"]'))return;e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();if(!approved){B.toast('请处理所有的异常数据');return}B.toast('模拟操作成功');setTimeout(()=>B.go(document.body.dataset.page.startsWith('merchant')?'merchantBills':'adminBills'),350)},true)
});
