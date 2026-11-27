import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { loadTS } from './support/load-ts.mjs';
const {getPath,setPath}=loadTS('src/admin/lib/path.ts');
const {defaultConfig}=loadTS('src/config/defaultConfig.ts');
const {customizeTree,cleanElementStyle,themedStyle}=loadTS('src/config/appearance.tsx');
const {elementRegistry}=loadTS('src/config/elementRegistry.ts');
const {buildDictionary,dictionaries}=loadTS('src/i18n/index.tsx');
const {assetSpec}=loadTS('src/config/assetSpecs.ts');
const {loadCustomerConfig,getBootstrap}=loadTS('src/api/cityCenterGateway.ts');
const cfg=()=>structuredClone(defaultConfig);
const html=(node,config=cfg())=>renderToStaticMarkup(customizeTree(node,config,'ar'));
test('quoted dotted keys and numeric array paths roundtrip without creating wrong keys',()=>{
 let c=cfg();for(const [path,value] of [['assets["item.123"].src','/test.png'],['copy.ar["nav.cart"]','حقيبتي'],['sections["home.poster"].enabled',false],['payment.methods.0.enabled',false],['elements["menu.h1.011"].style.fontSize','42px']]){
  c=setPath(c,path,value);assert.equal(getPath(c,path),value);
 }assert.equal(defaultConfig.copy.ar['nav.cart'],undefined);assert.ok(!Object.hasOwn(c,'assets["item'));
});
test('paths reject prototype pollution',()=>{for(const p of ['__proto__.x','constructor.prototype.x','assets["__proto__"].x'])assert.throws(()=>setPath({},p,true));assert.equal({}.x,undefined);});
test('copy overrides work in both languages and blanks restore dictionary defaults',()=>{
 const c=cfg();c.copy.ar['nav.cart']='حقيبتي';c.copy.en['nav.cart']='My bag';assert.equal(buildDictionary('ar',c)['nav.cart'],'حقيبتي');assert.equal(buildDictionary('en',c)['nav.cart'],'My bag');c.copy.ar['nav.cart']=' ';assert.equal(buildDictionary('ar',c)['nav.cart'],dictionaries.ar['nav.cart']);assert.deepEqual(Object.keys(dictionaries.ar).sort(),Object.keys(dictionaries.en).sort());
});
test('catalog reload retains admin images, deleted images, copy, theme and element settings',async()=>{
 globalThis.window={CC_CONFIG:{supabaseUrl:'https://staging.invalid',publicApi:'https://staging.invalid/bootstrap'}};
 const c=cfg();c.assets['item.123']={src:'/custom.webp',source:'admin'};c.assets['category.456']={src:'',source:'admin'};c.copy.ar['nav.cart']='حقيبتي';c.theme.colors.bg='#123456';c.elements={'menu.h1.011':{enabled:false}};
 const payload={siteConfig:c,items:[{id:'123',category_id:'456',price:5000,image_url:'/catalog.webp',name_ar:'صنف',sku:'real-sku'}],categories:[{id:'456',image_url:'/category.webp'}],settings:{default_min_order:0},services:['delivery']};
 const old=globalThis.fetch;globalThis.fetch=async()=>new Response(JSON.stringify(payload));
 try {await getBootstrap(true);const actual=await loadCustomerConfig();assert.equal(actual.assets['item.123'].src,'/custom.webp');assert.equal(actual.assets['category.456'].src,'');assert.equal(actual.items[0].price,5000);assert.equal(actual.items[0].sku,'real-sku');assert.equal(actual.copy.ar['nav.cart'],'حقيبتي');assert.equal(actual.theme.colors.bg,'#123456');assert.equal(actual.elements['menu.h1.011'].enabled,false);
 c.assets['item.123'].source='catalog';await getBootstrap(true);assert.equal((await loadCustomerConfig()).assets['item.123'].src,'/catalog.webp');
 }finally{globalThis.fetch=old;delete globalThis.window;}
});
test('element text, style, hide and icon replacement render on the actual JSX keys',()=>{
 const c=cfg();c.elements={'shared.span.013':{text:{ar:'رئيسيتي'},style:{fontSize:'28px',color:'#123456'}},'shared.svg.012':{image:{src:'/icon.png',alt:{ar:'رمز',en:'Icon'}}}};
 assert.match(html(React.createElement('span',{'data-cc-element':'shared.span.013'},'القائمة'),c),/رئيسيتي/);
 assert.match(html(React.createElement('span',{'data-cc-element':'shared.span.013'},'القائمة'),c),/font-size:28px/);
 assert.match(html(React.createElement('svg',{'data-cc-element':'shared.svg.012',width:21}),c),/<img.*src="\/icon.png"/);
 c.elements['shared.span.013'].enabled=false;assert.equal(html(React.createElement('span',{'data-cc-element':'shared.span.013'},'القائمة'),c),'');
});
test('price fields cannot be overridden as arbitrary static copy',()=>{
 const entry=elementRegistry.find(e=>e.key==='shared.span.006');assert.equal(entry.textEditable,false);
 const c=cfg();c.elements={'shared.span.006':{text:{ar:'FAKE PRICE'}}};assert.match(html(React.createElement('span',{'data-cc-element':'shared.span.006'},'5000'),c),/5000/);
});
test('appearance style whitelist rejects script, URLs and CSS injections',()=>{assert.deepEqual(cleanElementStyle({position:'fixed',color:'red;display:none',backgroundColor:'url(https://evil.test)',fontSize:'24px',opacity:0.5}),{fontSize:'24px',opacity:0.5});});
test('sections reorder within their page and hidden or scheduled sections disappear',()=>{
 const c=cfg();c.sections['home.poster'].order=10;c.sections['home.search'].order=1;
 const tree=React.createElement('div',{'data-cc-orderable':true},React.createElement('div',{'data-cc-section':'home.poster'},'POSTER'),React.createElement('div',{'data-cc-section':'home.search'},'SEARCH'));
 assert.ok(html(tree,c).indexOf('SEARCH')<html(tree,c).indexOf('POSTER'));
 c.sections['home.poster'].startAt='2999-01-01';assert.ok(!html(tree,c).includes('POSTER'));
 c.sections['home.search'].enabled=false;assert.ok(!html(tree,c).includes('SEARCH'));
});
test('global theme size, weights, spacing and frame settings affect rendered values',()=>{
 const c=cfg();c.theme.type.baseSize='26px';c.theme.type.headingWeight=600;c.theme.spacing.screenPadding='20px';
 const result=themedStyle({font:'800 13px var(--font-heading)',padding:'16px'},'h1',c);assert.equal(result.fontWeight,600);assert.equal(result.fontSize,'26px');assert.equal(result.padding,'20px');
 c.theme.frame.maxWidth='500px';c.theme.frame.showSideRules=false;assert.match(html(React.createElement('div',{className:'cc-root'}),c),/max-width:500px/);
});
test('every registered visual key occurs once in source and has upload guidance',()=>{
 assert.equal(new Set(elementRegistry.map(e=>e.key)).size,elementRegistry.length);
 const source=['AppScreens','Storefront'].map(name=>readFileSync(new URL(`../src/screens/${name}.tsx`,import.meta.url),'utf8')).join('\n');
 for(const entry of elementRegistry)assert.equal(source.split(`data-cc-element="${entry.key}"`).length-1,1,entry.key);
 assert.ok(assetSpec('product.card').width>0);assert.ok(assetSpec('element.shared.svg.012').height>0);assert.ok(!assetSpec('brand.logo').formats.includes('svg'));
});
