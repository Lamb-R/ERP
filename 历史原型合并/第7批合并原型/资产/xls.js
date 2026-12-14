'use strict';

// Read the first worksheet from common BIFF8/OLE .xls files, without network access.
const LegacyWorkbook = (() => {
  const END=0xfffffffe, FREE=0xffffffff;
  const decoder=new TextDecoder('utf-16le');
  function read(buffer) {
    const file=new DataView(buffer);
    if(file.byteLength<512||file.getUint32(0,true)!==0xe011cfd0||file.getUint32(4,true)!==0xe11ab1a1)throw Error('XLS 文件头不正确');
    const sectorSize=2**file.getUint16(30,true),miniSize=2**file.getUint16(32,true);
    if(![512,4096].includes(sectorSize)||miniSize!==64)throw Error('不支持此 XLS 容器');
    const sectorCount=Math.floor(buffer.byteLength/sectorSize)-1;
    const offset=id=>{
      if(id>=sectorCount)throw Error('XLS 扇区超出文件范围');
      return (id+1)*sectorSize;
    };
    const sector=id=>new Uint8Array(buffer,offset(id),sectorSize);
    function chain(first,fat){
      const result=[], seen=new Set();
      for(let id=first;id!==END&&id!==FREE;id=fat[id]){
        if(id>=fat.length||seen.has(id)||id==null)throw Error('XLS 文件分配表损坏');
        seen.add(id);result.push(id);
      }
      return result;
    }
    function join(chunks){
      const bytes=new Uint8Array(chunks.reduce((n,x)=>n+x.length,0));
      let pos=0;chunks.forEach(x=>{bytes.set(x,pos);pos+=x.length;});return bytes;
    }
    const fatRefs=[];
    function fatReference(id){if(id<END)fatRefs.push(id);}
    for(let i=76;i<512;i+=4)fatReference(file.getUint32(i,true));
    let difat=file.getUint32(68,true);
    const difatCount=Math.min(file.getUint32(72,true),sectorCount);
    for(let i=0;i<difatCount&&difat<END;i++){
      const pos=offset(difat);
      for(let j=0;j<sectorSize-4;j+=4)fatReference(file.getUint32(pos+j,true));
      difat=file.getUint32(pos+sectorSize-4,true);
    }
    const fat=fatRefs.flatMap(id=>{const s=sector(id);return Array.from(new Uint32Array(buffer,s.byteOffset,sectorSize/4));});
    const dirs=join(chain(file.getUint32(48,true),fat).map(sector));
    const directory=new DataView(dirs.buffer);
    const entries=[];
    for(let i=0;i+128<=dirs.length;i+=128){
      const len=directory.getUint16(i+64,true);
      if(len<=2||len>64)continue;
      entries.push({name:decoder.decode(dirs.subarray(i,i+len-2)),type:dirs[i+66],start:directory.getUint32(i+116,true),size:directory.getUint32(i+120,true)});
    }
    const root=entries.find(e=>e.type===5);
    const book=entries.find(e=>e.type===2&&/^(Workbook|Book)$/i.test(e.name));
    if(!root||!book||book.size>buffer.byteLength)throw Error('找不到 XLS 工作簿');
    let bytes;
    if(book.size<file.getUint32(56,true)){
      const mini=join(chain(root.start,fat).map(sector)).subarray(0,root.size);
      const miniBytes=join(chain(file.getUint32(60,true),fat).map(sector));
      const smallFat=new Uint32Array(miniBytes.buffer);
      bytes=join(chain(book.start,smallFat).map(id=>mini.subarray(id*miniSize,(id+1)*miniSize)));
    }else bytes=join(chain(book.start,fat).map(sector));
    return records(bytes.subarray(0,book.size));
  }
  function shared(parts){
    let p=0, j=8;
    function normal(){
      while(j>=parts[p]?.length){p++;j=0;}
      if(p>=parts.length)throw Error('XLS 共享字符串损坏');
    }
    function next(){normal();return parts[p][j++];}
    const n16=()=>next()|next()<<8;
    const n32=()=>((n16()|n16()<<16)>>>0);
    const count=new DataView(parts[0].buffer,parts[0].byteOffset).getUint32(4,true);
    if(count>500000)throw Error('XLS 共享字符串数量超过本地预览上限');
    const out=[];
    for(let i=0;i<count;i++){
      const chars=n16(),flag=next(),rich=flag&8?n16():0,ext=flag&4?n32():0;
      let wide=flag&1, value='';
      for(let c=0;c<chars;c++){
        if(j===parts[p].length){p++;j=0;if(p>=parts.length)throw Error('XLS 共享字符串被截断');wide=next()&1;}
        value+=String.fromCharCode(wide?n16():next());
      }
      for(let x=0;x<rich*4+ext;x++)next();
      out.push(value);
    }
    return out;
  }
  function numberRK(value){
    if(value&2)return (value>>2)/(value&1?100:1);
    const bytes=new DataView(new ArrayBuffer(8));bytes.setInt32(4,value&~3,true);
    return bytes.getFloat64(0,true)/(value&1?100:1);
  }
  function records(bytes){
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
    const code=i=>view.getUint16(i,true), len=i=>view.getUint16(i+2,true);
    let sheet=-1, strings=[];
    if(view.byteLength<12||code(4)!==0x0600)throw Error('本地导入支持 BIFF8 XLS，可将更早版本另存为 XLSX');
    for(let i=0;i+4<=bytes.length;){
      const tag=code(i),end=i+4+len(i);
      if(end>bytes.length)throw Error('XLS 工作簿记录不完整');
      if(tag===0x002f)throw Error('暂不导入加密的 XLS 文件');
      if(tag===0x0085&&sheet<0&&bytes[i+9]===0)sheet=view.getUint32(i+4,true);
      if(tag===0x00fc){
        const parts=[bytes.subarray(i+4,end)];
        let next=end;
        while(next+4<=bytes.length&&code(next)===0x003c){
          parts.push(bytes.subarray(next+4,next+4+len(next)));next+=4+len(next);
        }
        strings=shared(parts);i=next;continue;
      }
      if(tag===0x000a)break;
      i=end;
    }
    if(sheet<0||sheet>=bytes.length)throw Error('XLS 没有可读取的工作表');
    const matrix=[];
    function cell(r,c,value){
      matrix[r]??=[];
      matrix[r][c]=String(value??'');
    }
    for(let i=sheet;i+4<=bytes.length;){
      const tag=code(i),size=len(i),p=i+4;
      if(p+size>bytes.length)throw Error('XLS 工作表记录不完整');
      if(tag===0x000a)break;
      if([0x00fd,0x0203,0x027e,0x00bd,0x0204,0x0205].includes(tag)){
        const row=code(p),col=code(p+2);
        if(tag===0x00fd)cell(row,col,strings[view.getUint32(p+6,true)]);
        if(tag===0x0203)cell(row,col,view.getFloat64(p+6,true));
        if(tag===0x027e)cell(row,col,numberRK(view.getInt32(p+6,true)));
        if(tag===0x00bd)for(let j=0;j<(size-6)/6;j++)cell(row,col+j,numberRK(view.getInt32(p+6+j*6,true)));
        if(tag===0x0205&&!bytes[p+7])cell(row,col,bytes[p+6]?'TRUE':'FALSE');
        if(tag===0x0204){
          const count=code(p+6),flags=bytes[p+8],begin=p+9;
          cell(row,col,flags&1?decoder.decode(bytes.subarray(begin,begin+count*2)):String.fromCharCode(...bytes.subarray(begin,begin+count)));
        }
      }
      i=p+size;
    }
    return matrix.filter(row=>row?.some(Boolean));
  }
  return {read};
})();

// Write an XLSX package with uncompressed ZIP entries for local SKU export.
const ExportWorkbook = (() => {
  const encode = new TextEncoder();
  const CRC = Uint32Array.from({length:256},(_,i)=>{
    let n=i;
    for(let k=0;k<8;k++)n=(n&1)?(0xedb88320^(n>>>1)):(n>>>1);
    return n>>>0;
  });
  function crc(bytes){
    let code=0xffffffff;
    for(const b of bytes)code=(code>>>8)^CRC[(code^b)&255];
    return (code^0xffffffff)>>>0;
  }
  function archive(entries){
    const local=[],central=[];let offset=0,centralSize=0;
    for(const [name,text] of Object.entries(entries)){
      const n=encode.encode(name), bytes=encode.encode(text), check=crc(bytes);
      const lh=new DataView(new ArrayBuffer(30)),ch=new DataView(new ArrayBuffer(46));
      lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint32(14,check,true);lh.setUint32(18,bytes.length,true);lh.setUint32(22,bytes.length,true);lh.setUint16(26,n.length,true);
      ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint32(16,check,true);ch.setUint32(20,bytes.length,true);ch.setUint32(24,bytes.length,true);ch.setUint16(28,n.length,true);ch.setUint32(42,offset,true);
      local.push(lh.buffer,n,bytes);central.push(ch.buffer,n);
      offset+=30+n.length+bytes.length;centralSize+=46+n.length;
    }
    const total=Object.keys(entries).length,end=new DataView(new ArrayBuffer(22));
    end.setUint32(0,0x06054b50,true);end.setUint16(8,total,true);end.setUint16(10,total,true);end.setUint32(12,centralSize,true);end.setUint32(16,offset,true);
    return new Blob([...local,...central,end.buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  }
  function col(number){
    let name='';
    for(let i=number;i>0;i=Math.floor((i-1)/26))name=String.fromCharCode(65+(i-1)%26)+name;
    return name;
  }
  function make(rows){
    const body=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((val,j)=>'<c r="'+col(j+1)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+B.h(String(val??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,''))+'</t></is></c>').join('')+'</row>').join('');
    return archive({
      '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/_rels/workbook.xml.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
      'xl/workbook.xml':'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="SKU数据" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/worksheets/sheet1.xml':'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+body+'</sheetData></worksheet>'
    });
  }
  return {make};
})();
