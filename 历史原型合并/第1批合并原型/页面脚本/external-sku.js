'use strict';
(() => {
  const {h,btn,link,field,input,table,panel,thumb,actions,SYNC,PM}=B;
  const pic=B.sample('PV 第三方 SKU',2);
  const info='<div class="form-grid">'+field('商品类目',input('category','汽车用品 > 外饰 > 尾翼','readonly'))+field('商品种类',input('type','第三方商品（PV）','readonly'))+'</div>';
  const rows=[['1','PV 渠道尾翼样例','PV260901','PV00001','M','红色','尺码、颜色','第三方供应商','129.00','199.00','13','1090131',btn('查看详情图','preview','text')]];
  B.mount('第三方 SKU 查看','评审样例 · 只读',panel('基本信息',info)+
    panel('SKU 信息',table(['序号','SKU名称','SKU编码','供应商SKU编码','尺码','颜色','规格类型','供应商','供应商含税结算单价（元）','建议零售价（元）','税率（%）','税收分类编码','SKU详情图'],rows))+
    panel(null,link('返回 SKU 池','skus')),root=>actions(root,{preview:()=>Media.preview(pic,'第三方 SKU 详情图',SYNC)}));
})();
