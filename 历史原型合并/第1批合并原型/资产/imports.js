'use strict';
const Importer = (() => {
  const PRODUCT_FIELDS=['商品编码','商品名称','SKU编码','SKU名称','一级分类','二级分类','三级分类','供应商','商品种类','供应商SKU编码','供应商结算价','建议零售价','库存','税率','税收分类编码','规格名称1','规格值1','规格名称2','规格值2','规格名称3','规格值3','可售商城'];
  const SKU_FIELDS=['SKU编码','SKU名称','一级分类','二级分类','三级分类','供应商','商品种类','供应商SKU编码','供应商结算价','库存','规格名称1','规格值1','规格名称2','规格值2','规格名称3','规格值3','可售商城','税率','税务编码'];
  const enc = new TextDecoder();
  function separated(s, sep=',') {
    const result=[];let row=[],value='',quoted=false;
    for(let i=0;i<s.length;i++){
      const c=s[i];
      if(c==='"'){
        if(quoted&&s[i+1]==='"'){value+='"';i++;}
        else if(quoted||!value)quoted=!quoted;
        else value+=c;
      } else if(!quoted&&c===sep){row.push(value);value='';}
      else if(!quoted&&(c==='\n'||c==='\r')){
        if(c==='\r'&&s[i+1]==='\n')i++;
        row.push(value);if(row.some(v=>v.trim()))result.push(row);
        value='';row=[];
      } else value+=c;
    }
    if(quoted) throw Error('文件存在未闭合的引号');
    row.push(value);if(row.some(v=>v.trim()))result.push(row);
    return result;
  }
  const xml = text => new DOMParser().parseFromString(text,'application/xml');
  const get = (doc, tag) => Array.from(doc.getElementsByTagNameNS('*',tag));
  async function readXlsx(ab) {
    const view=new DataView(ab);
    let end=ab.byteLength-22;
    while(end>=Math.max(0,ab.byteLength-65557)&&view.getUint32(end,true)!==0x06054b50)end--;
    if(end<0||view.getUint32(end,true)!==0x06054b50)throw Error('无法读取 XLSX 工作簿');
    const total=view.getUint16(end+10,true);
    let off=view.getUint32(end+16,true);
    const entries=new Map();
    for(let k=0;k<total;k++){
      if(view.getUint32(off,true)!==0x02014b50)throw Error('XLSX 目录不完整');
      const method=view.getUint16(off+10,true), len=view.getUint32(off+20,true);
      const n=view.getUint16(off+28,true), extra=view.getUint16(off+30,true), cm=view.getUint16(off+32,true), offset=view.getUint32(off+42,true);
      const name=enc.decode(new Uint8Array(ab,off+46,n));
      entries.set(name,{method,len,offset});
      off+=46+n+extra+cm;
    }
    async function entry(name) {
      const info=entries.get(name);
      if(!info)return '';
      const {method,len,offset}=info;
      const begin=offset+30+view.getUint16(offset+26,true)+view.getUint16(offset+28,true);
      const bytes=new Uint8Array(ab,begin,len);
      if(method===0)return enc.decode(bytes);
      if(method!==8)throw Error('此工作簿压缩方式无法在浏览器预览');
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Response(stream).text();
    }
    const shared=get(xml(await entry('xl/sharedStrings.xml')),'si').map(n=>get(n,'t').map(t=>t.textContent).join(''));
    const sheet=[...entries.keys()].find(k=>/^xl\/worksheets\/sheet\d+\.xml$/.test(k));
    if(!sheet)throw Error('工作簿没有可读取的数据表');
    return get(xml(await entry(sheet)),'row').map(r=>{
      const row=[];
      get(r,'c').forEach(c=>{
        const ref=c.getAttribute('r')||'';
        const index=[...(ref.match(/^[A-Z]+/)?.[0]||'A')].reduce((n,s)=>n*26+s.charCodeAt(0)-64,0)-1;
        const value=get(c,'v')[0]?.textContent||'';
        row[index]=c.getAttribute('t')==='s'?(shared[+value]||''):c.getAttribute('t')==='inlineStr'?get(c,'t').map(t=>t.textContent).join(''):value;
      });
      return row;
    }).filter(r=>r.some(Boolean));
  }
  async function read(file) {
    const ext=file.name.split('.').pop().toLowerCase();
    if(ext==='xlsx')return readXlsx(await file.arrayBuffer());
    const bytes=await file.arrayBuffer();
    const view=new DataView(bytes);
    if(ext==='xls'&&bytes.byteLength>=8&&view.getUint32(0,true)===0xe011cfd0)return LegacyWorkbook.read(bytes);
    let str=enc.decode(bytes).replace(/^\uFEFF/,'');
    if(ext==='xls'){
      if(str.includes('<Workbook')||str.includes('<ss:Workbook')){
        return get(xml(str),'Row').map(r=>get(r,'Cell').map(c=>get(c,'Data')[0]?.textContent||''));
      }
      if(str.charCodeAt(0)===0xfffd||str.includes('\0'))throw Error('无法识别 XLS 文件，可另存为 XLSX 或 CSV 后导入');
    }
    return separated(str,str.split(/\r?\n/)[0].includes('\t')?'\t':',');
  }
  function rows(matrix) {
    if(matrix.length<2)throw Error('文件未填写数据');
    const headers=matrix[0].map(v=>String(v??'').trim().replace(/\s+/g,'').toUpperCase());
    return matrix.slice(1).map(row=>Object.fromEntries(headers.map((head,i)=>[head,String(row[i]??'').trim()])));
  }
  function run(matrix, mode) {
    const ds=B.state(), outcome=[];
    const expected=mode==='product'?PRODUCT_FIELDS:SKU_FIELDS;
    const header=(matrix[0]||[]).map(v=>String(v??'').trim());
    const dataRows=rows(matrix);
    const append=(index,result)=>outcome.push([...Array.from({length:header.length},(_,i)=>String(matrix[index+1][i]??'')),result]);
    if(header.length!==expected.length||header.some((value,i)=>value!==expected[i])){
      dataRows.forEach((_,i)=>append(i,'与模板字段不一致'));
      return [header.concat('导入结果'),...outcome];
    }
    const codes=new Set(), productOwners=new Map();
    const foundGroups=new Map();
    for(const [index,x] of dataRows.entries()){
      const id=x.SKU编码||x.编码, name=x.商品名称, skuName=x.SKU名称||(mode==='product'?name:'');
      const supplier=x.供应商;
      const category=[x.一级分类,x.二级分类,x.三级分类].filter(Boolean).join(' / ')||x.分类;
      const type=x.商品种类||'实物商品';
      const rawProductId=x.商品编码||'';
      const existing=ds.skus.find(s=>s.id===id && !s.hidden);
      let issue='';
      if(!id||!skuName||!x.供应商结算价||!x.供应商SKU编码||!x.税率||!(x.税收分类编码||x.税务编码)||(mode==='product'&&(!name||!x.库存)))issue='必填项未填写';
      else if(!/^[a-z0-9]+$/i.test(id))issue='SKU编码格式错误';
      else if(codes.has(id))issue='重复SKU编码，以首条为准';
      else if(!B.cats.includes(category))issue='分类不存在';
      else if(!B.suppliers.includes(supplier))issue='供应商不存在';
      else if(!B.types.includes(type))issue='请选择实物商品或虚拟商品';
      else if(existing && mode==='sku')issue='SKU编码已存在';
      else if(existing&&existing.supplier!==supplier)issue='SKU编码与系统供应商不符';
      else if(x.库存&&!/^\d+$/.test(x.库存))issue='库存格式错误';
      else if(x.供应商结算价&&!/^\d+(\.\d{1,2})?$/.test(x.供应商结算价))issue='供应商结算价格式错误';
      else if(!['0','6','9','11','13','16','17'].includes(x.税率))issue='税率格式错误';
      else if(!/^\d+$/.test(x.税收分类编码||x.税务编码))issue='税务编码格式错误';
      else if(rawProductId&&((productOwners.has(rawProductId)&&productOwners.get(rawProductId)!==supplier+' / '+name)||ds.products.some(p=>p.id===rawProductId&&(p.supplier!==supplier||p.name!==name))))issue='商品编码重复，以首条为准';
      if(id)codes.add(id);
      if(rawProductId&&!productOwners.has(rawProductId))productOwners.set(rawProductId,supplier+' / '+name);
      if(issue){append(index,'失败：'+issue);continue;}
      const dims={};
      for(let i=1;i<=3;i++)if(x['规格名称'+i]&&x['规格值'+i])dims[x['规格名称'+i]]=x['规格值'+i];
      let sku=existing;
      if(!sku){
        sku={id,name:skuName,supplier,category,type,external:x.供应商SKU编码||'',price:x.供应商结算价||'',retail:x.建议零售价||'',inventory:+(x.库存||0),tax:x.税率||'',taxCode:x.税收分类编码||x.税务编码||'',status:'启用',malls:x.可售商城?x.可售商城.split(/[、,，]/).map(v=>v.trim()):B.malls.slice(0,4),dims,updated:B.date(),created:B.date(),color:1};
        ds.skus.push(sku);
      }
      let result=existing?'已使用系统已有 SKU 信息':'新增 SKU 信息';
      let pid=rawProductId;
      if(mode==='product'){
        const group=supplier+' / '+name;
        let p=foundGroups.get(group);
        if(!p){
          pid=rawProductId||('P'+Date.now()+String(foundGroups.size));
          const conflicting=ds.products.some(d=>d.id===pid);
          if(conflicting){append(index,'失败：商品编码已在系统存在');if(!existing)ds.skus=ds.skus.filter(s=>s!==sku);continue;}
          p={id:pid,name,supplier,category,type,status:'上架',malls:sku.malls,skus:[],created:B.date(),updated:B.date(),color:1,stocks:{}};
          foundGroups.set(group,p);
          ds.products.unshift(p);
        }
        pid=p.id;p.skus.push(id);
        if(sku.status==='停用')p.status='已下架';
        result+='，商品'+p.status;
      }
      append(index,'成功：'+result);
    }
    B.save(ds);
    return [header.concat('导入结果'),...outcome];
  }
  function open(mode) {
    const product=mode==='product';
    const folder=product?B.SYNC:B.PLATFORM;
    const title=product?'导入商品':'导入新增 SKU';
    const demo=[product?PRODUCT_FIELDS:SKU_FIELDS,
      ...(product?[
        ['','同名样例商品','DEMONEW01','示例SKU A','汽车用品','外饰','尾翼','供应商A','实物商品','EXT123','59.00','79','32','13','1090131','颜色','黑色','','','','','日产商城'],
        ['','同名样例商品','DEMONEW02','示例SKU B','汽车用品','外饰','尾翼','供应商B','实物商品','EXT127','61.00','79','22','13','1090131','颜色','黑色','','','','','南方商城'],
        ['','错误供应商示例','DEMOERR01','示例SKU','汽车用品','外饰','尾翼','未知供应商','实物商品']
      ]:[['DEMO9001','样例 SKU','汽车用品','外饰','尾翼','供应商A','实物商品','EXT123','52.00','32','颜色','黑色','','','','','日产商城','13','1090131']])];
    const instructions=product
      ?'<p>如需批量新增商品，请下载模板并填入相应信息。</p><ol><li>SKU编码只允许输入英文字符和数字。</li><li>分类请输入分类名称，若分类名称不存在则新增失败。</li><li>若商品有多个 SKU，请分别填写，每个 SKU 一行；同一供应商且商品名称相同的数据归并为同一商品，商品级字段取首行。不同供应商不归并。</li><li>供应商请填写可用的供应商名称，若供应商名称错误或不存在则新增失败。</li></ol>'
      :'<p>如需批量新增 SKU，请下载模板并填入相应信息。</p><ol><li>编码只允许输入英文字符和数字。</li><li>分类请输入分类名称，若分类名称不存在则新增失败。</li><li>若 SKU 有多个规格类型，请分别输入规格名称和规格值，最多三个规格类型。</li><li>供应商请填写可用的供应商名称，若供应商名称错误或不存在则新增失败。</li><li>每行数据都是单独的 SKU，不与其他 SKU 关联。</li><li>供应商商品编码、供应商结算价、税率和税务编码必填。</li></ol>';
    let selectedFile,demoMode=false;
    const dlg=B.modal(title,instructions+'<div class="toolbar">'+B.btn('下载模板','template')+B.btn('载入示例','demo')+'</div><div class="toolbar"><input type="file" name="sheet" accept=".xlsx,.xls,.csv" aria-label="选择导入文件"></div><p class="muted" data-filename>支持 XLSX、XLS、CSV，单个文件不超过 50 MB。</p>',{folder,confirm:'确认导入',onConfirm:async (wrap,close)=>{
      if(!selectedFile&&!demoMode){B.toast('请选择文件');return false;}
      try {
        const matrix=demoMode?demo:await read(selectedFile);
        const data=run(matrix,mode);
        if(product){
          const id=B.enqueue('商品导入结果','新增商品',data);
          close();B.modal('上传成功','<p>文件上传成功，请到下载列表下载导入结果查看。</p>',{folder,confirm:'去下载',onConfirm:()=>B.go('downloads',{type:'商品导入结果',job:id})});
        }else{
          document.dispatchEvent(new Event('batch-data'));
          const id=B.enqueue('导入结果','新增SKU',data);
          close();B.toast('操作成功，请到下载列表查看并下载文件');B.modal('上传成功','<p>文件上传成功，请到下载列表下载导入结果查看。</p>',{folder,confirm:'去下载',onConfirm:()=>B.go('downloads',{type:'导入结果',job:id})});
        }
      } catch(err){B.toast(err.message||'文件读取失败');return false;}
      return false;
    }});
    const field=B.$('[name=sheet]',dlg);
    const text=B.$('[data-filename]',dlg);
    field.onchange=()=>{
      demoMode=false;selectedFile=field.files[0];
      if(!selectedFile)return;
      if(!/\.(xlsx|xls|csv)$/i.test(selectedFile.name)||selectedFile.size>50*1024*1024){B.toast('请选择正确的文件格式，且不超过 50 MB');selectedFile=null;field.value='';text.textContent='未选择有效文件';return;}
      text.textContent=selectedFile.name;
    };
    B.actions(dlg,{template:()=>{B.enqueue('导入模板',product?'新增商品模板':'新增SKU模板',[product?PRODUCT_FIELDS:SKU_FIELDS],'xlsx');B.toast('操作成功，请到下载列表查看并下载文件');},demo:()=>{demoMode=true;selectedFile=null;field.value='';text.textContent=product?'示例：同名多供应商和失败行':'示例：可用 SKU 导入';}});
  }
  return {open,run,read,PRODUCT_FIELDS,SKU_FIELDS};
})();
