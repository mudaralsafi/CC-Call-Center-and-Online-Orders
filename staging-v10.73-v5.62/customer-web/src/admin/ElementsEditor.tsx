import React, { useState } from 'react';
import type { CCConfig, Locale } from '../config/schema';
import { elementRegistry } from '../config/elementRegistry';
import { elementStyleProperties } from '../config/appearance';
import { dictionaries } from '../i18n';
import { AdminButton, AssetControl, ColorControl, FontControl, L10nControl, TextControl, ToggleControl } from './controls';

export const pageNames: Record<string, [string, string]> = {
  shared:['المشترك والتنقل','Shared & navigation'], Menu:['الرئيسية','Home'], Item:['الصنف','Product'],
  Categories:['أقسام القائمة','Categories'], Cart:['السلة','Cart'], Checkout:['إتمام الطلب','Checkout'],
  Confirmation:['تأكيد الطلب','Confirmation'], Area:['المنطقة','Area'], Address:['العنوان','Address'],
  Orders:['الطلبات','Orders'], Account:['الحساب','Account'], 'Sign in':['تسجيل الدخول','Sign in'], Password:['كلمة المرور','Password'],
};
const labels: Record<string,[string,string]> = {
  color:['لون النص أو الرمز','Text / icon colour'], backgroundColor:['لون الخلفية','Background colour'], borderColor:['لون الحدود','Border colour'],
  fontFamily:['الخط','Font'], fontSize:['حجم الخط','Font size'], fontWeight:['وزن الخط','Font weight'], lineHeight:['تباعد الأسطر','Line height'],
  letterSpacing:['تباعد الحروف','Letter spacing'], textAlign:['محاذاة النص','Text alignment'], width:['العرض','Width'], height:['الارتفاع','Height'],
  minHeight:['أقل ارتفاع','Minimum height'], maxWidth:['أقصى عرض','Maximum width'], padding:['المسافة الداخلية','Padding'],
  margin:['المسافة الخارجية','Margin'], gap:['المسافة بين العناصر','Gap'], borderWidth:['سماكة الحدود','Border width'], borderRadius:['استدارة الحواف','Corner radius'],
  boxShadow:['الظل','Shadow'], opacity:['الشفافية','Opacity'], objectFit:['طريقة ملاءمة الصورة','Image fit'],
  icon:['رمز','Icon'], image:['صورة','Image'], field:['حقل','Field'], button:['زر','Button'], text:['نص','Text'], layout:['مساحة أو بطاقة','Layout / card'],
};

export function ElementsEditor({draft,lang,edit,selected,onSelect}: {draft:CCConfig;lang:Locale;edit:(p:string,v:any)=>void;selected:string;onSelect:(key:string)=>void}) {
  const [query,setQuery]=useState('');
  const [page,setPage]=useState('');
  const [kind,setKind]=useState('');
  const l=(pair:[string,string])=>pair[lang==='ar'?0:1];
  const name=(row:typeof elementRegistry[number])=>dictionaries[lang][row.translation] || row.hint || l(labels[row.kind]);
  const rows=elementRegistry.filter(row=>(!page||row.page===page)&&(!kind||row.kind===kind)&&(!query||[row.key,name(row)].join(' ').toLowerCase().includes(query.toLowerCase())));
  const entry=elementRegistry.find(row=>row.key===selected);
  const value=draft.elements?.[selected]||{};
  const path=`elements[${JSON.stringify(selected)}]`;
  const setStyle=(property:string,raw:string)=> {
    const style={...value.style};
    if (!raw.trim()) delete style[property];
    else style[property]=['fontWeight','opacity','lineHeight'].includes(property)&&Number.isFinite(Number(raw))?Number(raw):raw;
    edit(path+'.style',style);
  };
  return <div style={{padding:16}}>
    <p>{lang==='ar'?'اختر عنصراً من المعاينة أو القائمة. التعديلات تخص المظهر؛ أسعار الطلب وبياناته تبقى من الخادم. إخفاء زر مطلوب قد يمنع إتمام الطلب.':'Select an element in the preview or list. These are appearance edits; order data and prices still come from the server. Hiding a required button can prevent checkout.'}</p>
    <label>{lang==='ar'?'بحث':'Search'}<TextControl value={query} onChange={setQuery}/></label>
    <div style={{display:'flex',gap:8,marginBlock:8,flexWrap:'wrap'}}>
      <select aria-label={lang==='ar'?'الصفحة':'Page'} value={page} onChange={e=>setPage(e.target.value)}>
        <option value="">{lang==='ar'?'كل الصفحات':'All pages'}</option>
        {Object.entries(pageNames).map(([key,label])=><option key={key} value={key}>{l(label)}</option>)}
      </select>
      <select aria-label={lang==='ar'?'نوع العنصر':'Element type'} value={kind} onChange={e=>setKind(e.target.value)}>
        <option value="">{lang==='ar'?'كل الأنواع':'All types'}</option>
        {['text','button','icon','image','field','layout'].map(key=><option key={key} value={key}>{l(labels[key])}</option>)}
      </select>
    </div>
    <div style={{maxHeight:210,overflow:'auto',border:'1px solid #bbb',marginBottom:16}}>
      {rows.map(row=><button type="button" key={row.key} onClick={()=>onSelect(row.key)} data-element-option={row.key}
        style={{display:'block',width:'100%',textAlign:'start',border:0,borderBottom:'1px solid #ddd',padding:9,background:row.key===selected?'#ffece8':'#fff',cursor:'pointer'}}>
        {l(pageNames[row.page] || [row.page,row.page])} · {name(row)} <small dir="ltr">{row.key}</small>
      </button>)}
    </div>
    {entry ? <div data-selected-element={selected}>
      <h3>{name(entry)}</h3><code>{selected}</code>
      <div style={{display:'flex',gap:12,justifyContent:'space-between',marginBlock:14}}>
        <ToggleControl lang={lang} value={value.enabled!==false} onChange={enabled=>edit(path+'.enabled',enabled)}/>
        <AdminButton onClick={()=>edit(path,{})}>{lang==='ar'?'استعادة العنصر':'Reset element'}</AdminButton>
      </div>
      {entry.textEditable || entry.kind==='field' ? <label>{lang==='ar'?'النص (فارغ = الافتراضي)':'Text (empty = default)'}
        <L10nControl value={{ar:value.text?.ar||'',en:value.text?.en||''}} onChange={text=>edit(path+'.text',text)}/></label> : null}
      {elementStyleProperties.map(property=><label key={property} style={{display:'block',marginBlock:14}}>
        <div style={{fontSize:12,fontWeight:700,marginBottom:5}}>{l(labels[property])}</div>
        {['color','backgroundColor','borderColor'].includes(property)?<ColorControl value={String(value.style?.[property]||'')} onChange={v=>setStyle(property,v)}/>
        :property==='fontFamily'?<><FontControl value={String(value.style?.[property]||draft.theme.type.bodyFamily)} onChange={v=>setStyle(property,v)}/><AdminButton onClick={()=>setStyle(property,'')}>{lang==='ar'?'وراثة الخط':'Inherit font'}</AdminButton></>
        :<TextControl value={String(value.style?.[property]??'')} onChange={v=>setStyle(property,v)}/>}
      </label>)}
      <p>{lang==='ar'?'مثال للمقاس: 24px أو 100%. اتركه فارغاً للوراثة.':'Sizes: e.g. 24px or 100%. Leave empty to inherit.'}</p>
      <details><summary>{lang==='ar'?'صورة العنصر أو استبدال الرمز':'Element image / replace icon'}</summary>
        <AssetControl lang={lang} slot={'element.'+selected} value={value.image} onChange={image=>edit(path+'.image',image)}/>
        <AdminButton onClick={()=>{const next={...value};delete next.image;edit(path,next);}}>{lang==='ar'?'استعادة الصورة الأصلية':'Restore original image'}</AdminButton>
      </details>
    </div>:<p>{lang==='ar'?'اختر عنصراً لتعديله.':'Choose an element to edit.'}</p>}
  </div>;
}
