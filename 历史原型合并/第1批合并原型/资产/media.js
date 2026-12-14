'use strict';
const Media = (() => {
  const {h,a,btn,thumb,table,modal,ask,actions,toast,$,DF,CATALOG,sample}=B;
  const dataUrl = file => new Promise((resolve,reject)=>{
    const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);
  });
  function preview(src, title='查看图片', folder=CATALOG) {
    modal(title,'<img class="image-view" src="'+a(src)+'" alt="'+a(title)+'">',{folder,dismiss:'关闭'});
  }
  function render(items, action='preview-image') {
    return items.length?'<div class="selected-gallery">'+items.map((src,i)=>'<button type="button" class="btn" data-action="'+a(action)+'" data-index="'+i+'" aria-label="预览第 '+(i+1)+' 张图片">'+thumb(src)+'</button>').join('')+'</div>':'<span class="muted">暂无图片</span>';
  }
  function gallery(title, originals, onSave, opts={}) {
    const {limit=50,df=false,jd=false,video=false,transparentRequired=false,folder=CATALOG}=opts;
    let items=[...(originals||[])],dragged=-1;
    const type=video?'video/mp4,video/quicktime':'.jpg,.jpeg,.png';
    const dlg=modal(title,'<div class="toolbar"><input name="asset-files" type="file" '+(limit>1?'multiple ':'')+' accept="'+type+'">'+(df?btn('选择东风商城图片','df'):'')+(jd?btn('选择京东图片','jd'):'')+btn('删除全部'+(video?'视频':'图片'),'clear','danger')+'</div><p class="muted">最多 '+limit+' '+(video?'个视频，支持 MP4、MOV。':'张图片，支持 JPG、JPEG、PNG，可拖动排序。')+'</p>'+(transparentRequired?'<p class="muted" data-transparency>宣传图要求背景透明；JPG/JPEG 无法呈现透明背景。</p>':'')+'<div class="selected-gallery" data-assets></div>',{folder,confirm:'确定',onConfirm:()=>onSave([...items])});
    const append = srcs => {
      if(limit===1){items=srcs.slice(0,1);redraw();return;}
      if(items.length+srcs.length>limit){toast('最多可上传 '+limit+' 项');return;}
      items.push(...srcs);redraw();
    };
    function redraw() {
      $('[data-assets]',dlg).innerHTML=items.map((src,i)=>'<article class="asset-card" draggable="true" data-pos="'+i+'">'+(video?'<video width="100" src="'+a(src)+'" controls></video>':btn('预览','view','text',{i}).replace('>预览<','>'+thumb(src,'第 '+(i+1)+' 张')+'<'))+btn('删除','delete','danger text',{i})+'</article>').join('');
      dlg.querySelectorAll('[data-pos]').forEach(el=>{
        el.ondragstart=()=>{dragged=+el.dataset.pos;};
        el.ondragover=e=>e.preventDefault();
        el.ondrop=e=>{e.preventDefault();const dest=+el.dataset.pos;if(dragged<0||dragged===dest)return;const [current]=items.splice(dragged,1);items.splice(dest,0,current);dragged=-1;redraw();};
      });
    }
    $('[name="asset-files"]',dlg).onchange=async ev=>{
      const files=[...ev.target.files];
      if(files.some(f=>video?!/\.(mp4|mov)$/i.test(f.name):!/\.(jpe?g|png)$/i.test(f.name))){toast('请选择正确的文件格式');return;}
      if(files.some(f=>f.size>4*1024*1024)){toast('本地预览每个文件支持至 4 MB');return;}
      try { append(await Promise.all(files.map(dataUrl))); if(transparentRequired&&files.some(f=>/\.jpe?g$/i.test(f.name)))toast('JPG/JPEG 无法满足透明背景要求，请留意'); }
      catch { toast('文件读取失败'); }
      ev.target.value='';
    };
    const remote = (name, sourceFolder) => {
      const images=[sample(name+' · 主图',3),sample(name+' · 详情',4),sample(name+' · 轮播',1)];
      const selected=new Set(images.map((img,i)=>items.includes(img)?i:-1).filter(i=>i>=0));
      const chooser=modal('选择'+name+'图片','<div data-guide-context="'+(name==='京东'?'remote_jd':'remote_df')+'"><div class="toolbar"><input aria-label="商品编码" name="external-code" placeholder="输入商品编码">'+btn('查询','query')+(limit>1&&/详情/.test(title)?btn('全选','remote-all'):'')+'</div><details class="batch-scenario"><summary>操作场景模拟</summary><label>查询结果 <select name="remote-scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details><p data-remote-count>已选择 '+selected.size+' 张，最多 '+limit+' 张</p><div data-remote-results></div></div>',{folder:sourceFolder,wide:true,confirm:'确定',onConfirm:()=>{
        const found=images.filter((_,i)=>selected.has(i));
        if(!found.length){toast('请选择数据');return false;}
        const retained=items.filter(img=>!images.includes(img));
        if(limit>1&&retained.length+found.length>limit){toast('已到达最大可选择上限，请减少图片后再选择');return false;}
        items=limit===1?found:[...retained,...found];redraw();return true;
      }});
      let queried=false;
      function renderRemote(){
        $('[data-remote-count]',chooser).textContent='已选择 '+selected.size+' 张，最多 '+limit+' 张';
        const all=$('[data-action=remote-all]',chooser);if(all)all.textContent=selected.size===images.length?'取消全选':'全选';
        if(!queried)return;
        const jdDetail=name==='京东'&&/详情/.test(title);
        const rows=images.map((img,i)=>[btn('预览','remote-preview','text',{i}).replace('>预览<','>'+thumb(img,name+'图片 '+(i+1))+'<'),...(jdDetail?[]:name==='京东'?['可用',i===0?'是':'否',i+1,['主图','详情','轮播'][i]]:['有库存',i===0?'是':'否']),'2026-12-01 10:00',btn(selected.has(i)?'取消选择':'选择','remote-toggle','text',{i})]);
        $('[data-remote-results]',chooser).innerHTML=table([jdDetail?'微信小程序商品详情大字段':'图片预览',...(jdDetail?[]:name==='京东'?['是否可用','是否主图','排序','位置']:['库存状态','是否主图']),'更新时间','操作'],rows);
      }
      actions(chooser,{query:()=>{
        const code=$('[name="external-code"]',chooser).value.trim();
        if(!code){toast('请输入'+name+'商品编码');return;}
        if($('[name="remote-scenario"]',chooser).value==='failure'){toast('模拟查询失败，请重试');return;}
        queried=true;renderRemote();
      },'remote-preview':el=>preview(images[+el.dataset.i],name+'图片',sourceFolder),
      'remote-toggle':el=>{const i=+el.dataset.i;if(selected.has(i))selected.delete(i);else if(name==='京东'&&limit===1){selected.clear();selected.add(i);}else if(selected.size>=limit){toast('已到达最大可选择上限，请减少图片后再选择');return;}else selected.add(i);renderRemote();},
      'remote-all':()=>{if(!queried){toast('请先查询图片');return;}if(selected.size===images.length)selected.clear();else images.slice(0,limit).forEach((_,i)=>selected.add(i));renderRemote();}});
    };
    actions(dlg,{
      df:()=>remote('东风商城',DF),
      jd:()=>remote('京东',CATALOG),
      clear:()=>{if(items.length)modal('删除全部','<p>是否确认删除全部'+(video?'视频':'图片')+'？</p><details class="batch-scenario"><summary>操作场景模拟</summary><label>删除结果 <select name="scenario"><option value="success">成功</option><option value="failure">失败</option></select></label></details>',{folder,confirm:'确定',onConfirm:el=>{if($('[name=scenario]',el).value==='failure'){toast('模拟删除失败，请重试');return false;}items=[];redraw();}});},
      view:el=>preview(items[+el.dataset.i],title,folder),
      delete:el=>{items.splice(+el.dataset.i,1);redraw();}
    });
    redraw();
  }
  return {preview,render,gallery};
})();
