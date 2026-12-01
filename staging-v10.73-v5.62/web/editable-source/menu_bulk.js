/* City Center Windows v10.30 — Bulk Menu Import / Draft / Publish / Archive */
(() => {
  'use strict';

  const DRAFT_KEY='cc_menu_draft_v1';
  const ARCHIVE_KEY='cc_menu_archive_v1';
  const BACKUP_KEY='cc_menu_publish_backups_v1';
  const MAX_BACKUPS=2;
  const byId=id=>document.getElementById(id);
  const clone=x=>JSON.parse(JSON.stringify(x));
  const nowIso=()=>new Date().toISOString();
  const safeText=v=>String(v??'').trim();
  const norm=v=>safeText(v).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
  const latinDigits=v=>String(v??'').replace(/[٠-٩]/g,d=>'0123456789'['٠١٢٣٤٥٦٧٨٩'.indexOf(d)]).replace(/[۰-۹]/g,d=>'0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]);
  const parsePrice=v=>{const s=latinDigits(v).replace(/[٬،,\s]/g,'').replace(/[^0-9.\-]/g,'');return s===''?NaN:Number(s)};
  const esc=v=>String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const roleOk=()=>typeof currentRole==='function'&&currentRole()==='Admin';
  const tr=message=>window.CCI18N?.t(message)||message;

  let importedRows=[];
  let importFileName='';
  let bulkSelected=new Set();
  let bulkReturnFocus=null;

  function getDraft(){try{return JSON.parse(localStorage.getItem(DRAFT_KEY)||'null')}catch{return null}}
  function setDraft(d){try{if(d)localStorage.setItem(DRAFT_KEY,JSON.stringify(d));else localStorage.removeItem(DRAFT_KEY);renderDraftStatus();return true}catch(e){console.error(e);alert('This menu draft is too large for local storage on this Windows device. Download a backup or clear old browser data, then try again.');return false}}
  function getArchive(){try{const v=JSON.parse(localStorage.getItem(ARCHIVE_KEY)||'[]');return Array.isArray(v)?v:[]}catch{return[]}}
  function setArchive(v){try{localStorage.setItem(ARCHIVE_KEY,JSON.stringify(v.slice(0,2000)));return true}catch(e){console.error(e);throw new Error('The local menu archive is full. Download a backup or clear old browser data before archiving more items.')}}
  function liveMods(){try{return clone(itemModifierMap())}catch{return{}}}
  function removeModifierRefs(raw,sku){try{return window.CCModifierGroups?.removeItemRefsFromRaw?window.CCModifierGroups.removeItemRefsFromRaw(raw,sku):(delete raw[sku],raw)}catch{delete raw[sku];return raw}}
  function clearGlobalAssignment(raw,sku){try{if(raw&&raw.__modifier_assignments)delete raw.__modifier_assignments[sku]}catch{}return raw}
  function liveLayout(){try{return clone(layout())}catch{return{}}}
  function liveAvailability(){try{return clone(availability())}catch{return{}}}
  function liveBranches(){try{return Array.isArray(BRANCHES)?BRANCHES.slice():[]}catch{return[]}}

  function menuStats(menu=MENU){
    const av=liveAvailability(),branches=liveBranches();
    let inactive=0;
    for(const item of menu){
      if(branches.length&&branches.every(b=>av?.[b]?.[item.sku]===false))inactive++;
    }
    return{total:menu.length,inactive,active:menu.length-inactive,archived:getArchive().length};
  }

  function renderMenuSummary(){
    const root=byId('adminMenuBulkSummary');if(!root)return;
    const s=menuStats();
    root.innerHTML=`<div><b>${s.active}</b><span>Active Items</span></div><div><b>${s.inactive}</b><span>Inactive All Branches</span></div><div><b>${s.total}</b><span>Call Center Menu Items</span></div><div><b>${s.archived}</b><span>Archived Items</span></div>`;
  }

  function renderDraftStatus(){
    const box=byId('menuDraftStatus');if(!box)return;
    const details=byId('menuDraftDetails');
    const d=getDraft();
    byId('manageMenuDraftBtn').classList.toggle('hidden',!d);
    if(!d){box.className='menu-draft-status no-draft';details.innerHTML='<div><b>No Draft</b><span>Import an Excel or CSV file to create a draft.</span></div>';return}
    const age=d.createdAt?new Date(d.createdAt).toLocaleString():'';
    const errs=(d.validation?.errors||[]).length,warns=(d.validation?.warnings||[]).length;
    box.className='menu-draft-status has-draft';
    details.innerHTML=`<div><b>Draft Ready</b><span>${esc(d.sourceFile||'Menu draft')} · ${esc(d.modeLabel||d.mode||'')}</span></div><div class="draft-status-meta"><strong>${d.menu?.length||0} items</strong><span>${errs} errors · ${warns} warnings</span><small>${esc(age)}</small></div>`;
  }

  function matrixToObjects(matrix){
    const rows=(matrix||[]).filter(r=>Array.isArray(r)&&r.some(x=>safeText(x)));if(!rows.length)return[];
    const aliases=new Set(Object.values(FIELDS).flat());let best=0,bestScore=-1;
    for(let i=0;i<Math.min(15,rows.length);i++){const score=rows[i].reduce((n,x)=>n+(aliases.has(norm(x))?1:0),0);if(score>bestScore){bestScore=score;best=i}}
    const headers=rows[best].map(x=>String(x).replace(/^\uFEFF/,'').trim());
    return rows.slice(best+1).filter(r=>r.some(x=>safeText(x))).map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]??''])));
  }
  function csvParse(text){
    const rows=[];let row=[],cell='',q=false;
    for(let i=0;i<text.length;i++){
      const c=text[i],n=text[i+1];
      if(q){if(c==='"'&&n==='"'){cell+='"';i++;}else if(c==='"')q=false;else cell+=c;}
      else if(c==='"')q=true;
      else if(c===','){row.push(cell);cell='';}
      else if(c==='\n'){row.push(cell);rows.push(row);row=[];cell='';}
      else if(c!=='\r')cell+=c;
    }
    row.push(cell);if(row.some(x=>String(x).trim()!==''))rows.push(row);
    return matrixToObjects(rows);
  }

  function findField(obj,aliases){
    const entries=Object.entries(obj||{});for(const [k,v] of entries)if(aliases.includes(norm(k)))return v;return'';
  }
  const FIELDS={
    sku:['sku','itemid','itemcode','code','productcode','رمز','الكود','كود','رمزالمادة','كودالمادة','رقمالمادة'],
    name:['itemname','name','product','productname','menuitem','اسم','اسمالمادة','اسمالمنتج','اسمالصنف','المادة','المنتج','الصنف'],
    category:['category','group','menucategory','section','التصنيف','الفئة','الفئةالرئيسية','القسم','المجموعة'],
    price:['price','priceiqd','sellingprice','unitprice','السعر','سعر','سعرالبيع'],
    status:['status','active','enabled','الحالة','فعال','نشط'],
    sort:['sortorder','position','order','displayorder','الترتيب','ترتيب','الموقع'],
    color:['buttoncolor','color','defaultcolor','لون','لونالزر'],
    modifiers:['modifiersjson','modifiers','optionsjson','المعدلات','الاضافات','الإضافات']
  };

  function maxSkuNumber(){
    let max=0;for(const i of MENU){const m=safeText(i.sku).match(/(\d+)$/);if(m)max=Math.max(max,+m[1])}return max;
  }
  function normalizeImportRows(rawRows){
    let next=maxSkuNumber()+1;const explicit=new Set(rawRows.map(r=>safeText(findField(r,FIELDS.sku)).toUpperCase()).filter(Boolean));const used=new Set([...MENU.map(i=>safeText(i.sku).toUpperCase()),...explicit]);
    return rawRows.map((r,index)=>{
      let sku=safeText(findField(r,FIELDS.sku)).toUpperCase();let generated=false;
      if(!sku){do{sku='CC-'+String(next++).padStart(4,'0')}while(used.has(sku));generated=true;used.add(sku)}
      const name=safeText(findField(r,FIELDS.name)),category=safeText(findField(r,FIELDS.category));
      const price=parsePrice(findField(r,FIELDS.price));
      const statusRaw=safeText(findField(r,FIELDS.status)).toLowerCase();
      const inactive=['inactive','disabled','off','0','false','لا','غيرفعال','غير فعال'].includes(statusRaw);
      const archive=['archive','archived','مؤرشف','ارشيف','أرشيف'].includes(statusRaw);
      const sortRaw=Number(safeText(findField(r,FIELDS.sort))),sort=Number.isFinite(sortRaw)&&sortRaw>0?Math.floor(sortRaw):index+1;
      const colorRaw=safeText(findField(r,FIELDS.color));const color=/^#[0-9a-f]{6}$/i.test(colorRaw)?colorRaw:'';
      const modifiersRaw=safeText(findField(r,FIELDS.modifiers));let modifiers=null,modifierError='';
      if(modifiersRaw){try{const p=JSON.parse(modifiersRaw);if(!Array.isArray(p))throw new Error('Modifiers must be a JSON array');modifiers=p}catch(e){modifierError=e.message||'Invalid Modifiers JSON'}}
      return{row:index+2,sku,name,category,price,status:archive?'archived':inactive?'inactive':'active',sort,color,modifiers,modifierError,generatedSku:generated,source:r};
    });
  }

  async function waitForXLSX(){
    for(let i=0;i<40;i++){if(window.XLSX)return window.XLSX;await new Promise(r=>setTimeout(r,100))}return null;
  }
  async function readImportFile(file){
    const ext=(file.name.split('.').pop()||'').toLowerCase();
    if(ext==='csv'||ext==='txt')return csvParse(await file.text());
    if(['xlsx','xls','xlsm','xlsb'].includes(ext)){
      const X=await waitForXLSX();if(!X)throw new Error('Excel reader could not load. Please check the internet connection or use CSV.');
      const wb=X.read(await file.arrayBuffer(),{type:'array'});const sheet=wb.Sheets[wb.SheetNames[0]];
      return matrixToObjects(X.utils.sheet_to_json(sheet,{header:1,defval:'',raw:false}));
    }
    throw new Error('Unsupported file. Use .xlsx, .xls or .csv.');
  }

  function validateRows(rows){
    const errors=[],warnings=[],seen=new Map(),nameSeen=new Map();
    for(const r of rows){
      if(!r.name)errors.push(`Row ${r.row}: Item Name is required.`);
      if(!r.category)errors.push(`Row ${r.row}: Category is required.`);
      if(!Number.isFinite(r.price)||r.price<0)errors.push(`Row ${r.row}: Price must be a valid number.`);
      if(r.modifierError)errors.push(`Row ${r.row} (${r.sku}): ${r.modifierError}.`);
      if(seen.has(r.sku))errors.push(`Duplicate SKU ${r.sku} on rows ${seen.get(r.sku)} and ${r.row}.`);else seen.set(r.sku,r.row);
      const nk=(r.category+'|'+r.name).toLowerCase();if(nameSeen.has(nk))warnings.push(`Duplicate item name "${r.name}" in ${r.category} (rows ${nameSeen.get(nk)} and ${r.row}).`);else nameSeen.set(nk,r.row);
      if(r.generatedSku)warnings.push(`Row ${r.row}: SKU was blank; generated ${r.sku}.`);
      if(r.price===0)warnings.push(`Row ${r.row} (${r.sku}): Price is 0 IQD.`);
      if(r.status==='archived')warnings.push(`Row ${r.row} (${r.sku}): Status is Archived; it will not be included in the published menu.`);
    }
    if(rows.length&&!rows.some(r=>r.status!=='archived'&&r.name&&r.category&&Number.isFinite(r.price)&&r.price>=0))errors.push('The import contains no active menu items to publish.');
    return{errors,warnings};
  }

  function buildDraft(rows,mode){
    const validation=validateRows(rows),liveMenu=clone(MENU),mods=liveMods(),lay=liveLayout();
    const bySku=new Map(liveMenu.map(i=>[safeText(i.sku).toUpperCase(),i]));
    const importedActive=rows.filter(r=>r.status!=='archived'&&r.name&&r.category&&Number.isFinite(r.price)&&r.price>=0);
    const importedSkus=new Set(importedActive.map(r=>r.sku));
    let menu=mode==='replace'?[]:clone(liveMenu),newCount=0,updatedCount=0,skippedCount=0;
    const menuMap=new Map(menu.map(i=>[safeText(i.sku).toUpperCase(),i]));
    const newMods=clone(mods),newLayout=clone(lay),statusActions={};
    for(const r of importedActive){
      const existing=bySku.get(r.sku);
      if(mode==='add'&&existing){skippedCount++;continue}
      const base=existing?clone(existing):{sku:r.sku,defaultColor:'#111827'};
      const item={...base,sku:r.sku,name:r.name,category:r.category,price:r.price,defaultColor:r.color||base.defaultColor||'#111827'};
      if(mode==='replace'){menu.push(item)}else if(menuMap.has(r.sku)){const idx=menu.findIndex(x=>safeText(x.sku).toUpperCase()===r.sku);menu[idx]=item;menuMap.set(r.sku,item)}else{menu.push(item);menuMap.set(r.sku,item)}
      if(existing)updatedCount++;else newCount++;
      if(r.modifiers!==null){clearGlobalAssignment(newMods,r.sku);newMods[r.sku]=r.modifiers;}
      newLayout[r.sku]={...(newLayout[r.sku]||{}),pos:r.sort,...(r.color?{bg:r.color}:{})};
      statusActions[r.sku]=r.status;
    }
    const archiveMissing=mode==='replace'?liveMenu.filter(i=>!importedSkus.has(safeText(i.sku).toUpperCase())):[];
    if(mode==='replace'){
      const keep=new Set(menu.map(i=>i.sku));
      Object.keys(newMods).forEach(k=>{if(k.startsWith('__modifier_'))return;if(!keep.has(k))delete newMods[k]});if(newMods.__modifier_assignments)Object.keys(newMods.__modifier_assignments).forEach(k=>{if(!keep.has(k))delete newMods.__modifier_assignments[k]});
      Object.keys(newLayout).forEach(k=>{if(k.startsWith('CC-')&&!keep.has(k))delete newLayout[k]});
    }
    // Stable category order: current categories first for merge/add; file order first for replace.
    const importedCats=[...new Set(importedActive.map(r=>r.category))];
    let categories=mode==='replace'?importedCats:[...CATEGORIES];for(const c of importedCats)if(!categories.includes(c))categories.push(c);
    const present=new Set(menu.map(i=>i.category));categories=categories.filter(c=>present.has(c));for(const i of menu)if(!categories.includes(i.category))categories.push(i.category);
    const modeLabel=mode==='replace'?'Replace Live Menu · archive missing items':mode==='merge'?'Merge / Update by SKU':'Add New Items Only';
    return{version:1,createdAt:nowIso(),sourceFile:importFileName,mode,modeLabel,menu,categories,mods:newMods,layout:newLayout,statusActions,archiveMissing,validation,summary:{rows:rows.length,newCount,updatedCount,skippedCount,archiveCount:archiveMissing.length},importRows:rows};
  }

  function renderImportPreview(){
    const root=byId('menuImportPreview');if(!root)return;
    const mode=byId('menuImportMode')?.value||'replace';
    if(!importedRows.length){root.innerHTML='<div class="menu-import-empty">Choose an Excel or CSV file to create a menu draft.</div>';byId('saveMenuDraftBtn').disabled=true;return}
    const d=buildDraft(importedRows,mode),v=d.validation,s=d.summary;
    byId('saveMenuDraftBtn').disabled=v.errors.length>0;
    root.innerHTML=`
      <div class="menu-import-stats">
        <div><b>${s.rows}</b><span>Rows Read</span></div><div><b>${s.newCount}</b><span>New Items</span></div><div><b>${s.updatedCount}</b><span>Updates</span></div><div><b>${s.archiveCount}</b><span>Will Archive</span></div><div><b>${v.errors.length}</b><span>Errors</span></div><div><b>${v.warnings.length}</b><span>Warnings</span></div>
      </div>
      ${v.errors.length?`<div class="import-validation errors"><b>Fix before creating draft</b>${v.errors.slice(0,20).map(x=>`<span>${esc(x)}</span>`).join('')}${v.errors.length>20?`<small>+ ${v.errors.length-20} more errors</small>`:''}</div>`:''}
      ${v.warnings.length?`<details class="import-validation warnings"><summary>${v.warnings.length} warning${v.warnings.length===1?'':'s'}</summary>${v.warnings.slice(0,30).map(x=>`<span>${esc(x)}</span>`).join('')}</details>`:''}
      <div class="menu-import-table-wrap"><table class="menu-import-table"><thead><tr><th>Row</th><th>SKU</th><th>Item Name</th><th>Category</th><th>Price</th><th>Status</th><th>Sort</th></tr></thead><tbody>${importedRows.slice(0,300).map(r=>`<tr class="${r.modifierError||!r.name||!r.category||!Number.isFinite(r.price)?'row-error':''}"><td>${r.row}</td><td>${esc(r.sku)}${r.generatedSku?'<small>generated</small>':''}</td><td>${esc(r.name)}</td><td>${esc(r.category)}</td><td>${Number.isFinite(r.price)?r.price.toLocaleString('en-US'):'—'}</td><td>${esc(r.status)}</td><td>${r.sort}</td></tr>`).join('')}</tbody></table>${importedRows.length>300?`<div class="helper">Showing first 300 of ${importedRows.length} rows.</div>`:''}</div>`;
  }

  function openImportModal(){
    if(!roleOk())return alert('Admin login required.');
    byId('menuImportBtn').closest('details').open=false;
    importedRows=[];importFileName='';
    byId('menuImportFile').value='';byId('menuImportMode').value='replace';byId('menuImportMsg').textContent='';
    renderImportPreview();byId('menuImportModal').classList.remove('hidden');
    byId('menuImportMode').focus();
  }
  function closeImportModal(){
    byId('menuImportModal').classList.add('hidden');
    byId('menuImportBtn').closest('details').querySelector('summary').focus();
  }

  async function onImportFile(){
    const file=byId('menuImportFile').files?.[0];if(!file)return;
    const msg=byId('menuImportMsg');msg.textContent='Reading file…';
    try{const raw=await readImportFile(file);if(!raw.length)throw new Error('The selected file has no menu rows.');importFileName=file.name;importedRows=normalizeImportRows(raw);msg.textContent=`Loaded ${importedRows.length} rows from ${file.name}.`;renderImportPreview()}
    catch(e){console.error(e);importedRows=[];msg.textContent=e.message||'Could not read file.';renderImportPreview()}
  }

  function saveDraftFromImport(){
    if(!importedRows.length)return alert('Choose a menu file first.');
    const d=buildDraft(importedRows,byId('menuImportMode').value||'replace');
    if(d.validation.errors.length)return alert('Fix the import errors before creating the draft.');
    if(!setDraft(d))return;closeImportModal();renderMenuSummary();alert(`Draft created with ${d.menu.length} menu items. The Live menu has not changed.`);
  }

  function downloadBlob(name,text,type='application/json;charset=utf-8'){
    const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function downloadTemplate(){
    const rows=[
      ['SKU','Item Name','Category','Price IQD','Status','Sort Order','Button Color','Modifiers JSON'],
      ['CC-2001','Chicken Burger','Burgers','6500','Active','1','#7f1d1d',''],
      ['','Zinger','Sandwiches','7000','Active','1','#374151','']
    ];
    const csv='\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');
    downloadBlob('City_Center_Menu_Import_Template.csv',csv,'text/csv;charset=utf-8');
  }

  function snapshotLive(reason='manual'){
    const snap={createdAt:nowIso(),reason,menu:clone(MENU),categories:clone(CATEGORIES),mods:liveMods(),layout:liveLayout(),availability:liveAvailability()};
    let list=[];try{list=JSON.parse(localStorage.getItem(BACKUP_KEY)||'[]')}catch{}if(!Array.isArray(list))list=[];list.unshift(snap);
    try{localStorage.setItem(BACKUP_KEY,JSON.stringify(list.slice(0,MAX_BACKUPS)))}catch(e){console.error(e);try{localStorage.setItem(BACKUP_KEY,JSON.stringify([snap]))}catch(e2){console.error(e2);throw new Error('Could not create the safety backup on this Windows device. Download a backup and try again.')}}return snap;
  }
  function downloadLiveBackup(){const s=snapshotLive('download');downloadBlob(`City_Center_Live_Menu_Backup_${new Date().toISOString().replace(/[:.]/g,'-')}.json`,JSON.stringify(s,null,2));}

  function archiveSnapshots(items,reason){
    if(!items.length)return;const mods=liveMods(),lay=liveLayout(),av=liveAvailability(),existing=getArchive(),existingSkus=new Set(existing.map(x=>x.item?.sku));
    const entries=items.map(item=>({archivedAt:nowIso(),reason,item:clone(item),mods:clone(mods[item.sku]||null),modifierGroupIds:clone(mods.__modifier_assignments?.[item.sku]||[]),layout:clone(lay[item.sku]||null),availability:Object.fromEntries(liveBranches().map(b=>[b,av?.[b]?.[item.sku]]))}));
    setArchive([...entries.filter(x=>!existingSkus.has(x.item.sku)),...existing]);
  }

  async function publishDraft(){
    if(!roleOk())return alert('Admin login required.');const d=getDraft();if(!d)return alert('There is no menu draft to publish.');
    if((d.validation?.errors||[]).length)return alert('This draft contains validation errors and cannot be published.');
    if(!confirm(`Publish this Call Center menu draft?\n\n${d.menu.length} menu items\n${d.summary?.archiveCount||0} old items will be archived\n\nCall Center agents and branch devices will receive the new menu.`))return;
    const btn=byId('publishMenuDraftBtn');if(btn){btn.disabled=true;btn.textContent='Publishing…'}
    try{
      snapshotLive('before-publish');
      if(Array.isArray(d.archiveMissing)&&d.archiveMissing.length)archiveSnapshots(d.archiveMissing,'Replaced by published menu draft');
      const oldSkus=new Set(MENU.map(i=>i.sku)),newSkus=new Set((d.menu||[]).map(i=>i.sku));
      const removed=[...oldSkus].filter(s=>!newSkus.has(s));
      MENU=clone(d.menu||[]);CATEGORIES=clone(d.categories||[]);
      const av=liveAvailability();
      // Clean availability for removed SKUs; apply explicit Active/Inactive from import.
      for(const b of liveBranches()){
        av[b]=av[b]||{};for(const sku of removed)delete av[b][sku];
        for(const [sku,status] of Object.entries(d.statusActions||{})){if(status==='inactive')av[b][sku]=false;else if(status==='active')delete av[b][sku]}
      }
      const results=await Promise.all([save('cc74_menu',MENU),save('cc76_categories',CATEGORIES),save('cc74_item_mods',clone(d.mods||{})),save('cc6_layout',clone(d.layout||{})),save('cc6_avail',av)]);
      if(results.some(x=>x===false))throw new Error('One or more Live menu changes could not be saved.');
      audit('Menu draft published',`${d.sourceFile||'Draft'} · ${MENU.length} items · ${d.summary?.archiveCount||0} archived`);
      setDraft(null);renderCategories();renderPos();renderAdminPos();renderMenuSummary();closeBulkModal();
      alert(`Menu published successfully. ${MENU.length} items are now in the Live menu.`);
    }catch(e){console.error(e);alert(e.message||'Could not publish the menu draft.')}
    finally{if(btn){btn.disabled=false;btn.textContent=tr('Publish Draft')}}
  }

  function discardDraft(){const d=getDraft();if(!d)return;if(!confirm('Discard the current menu draft? The Live menu will not be changed.'))return;setDraft(null);renderBulkManager();}

  function getAllCategoriesFor(scope){
    const items=scope==='draft'?(getDraft()?.menu||[]):scope==='archive'?getArchive().map(x=>x.item):MENU;
    const out=[];for(const c of CATEGORIES)if(!out.includes(c))out.push(c);for(const i of items)if(i?.category&&!out.includes(i.category))out.push(i.category);return out;
  }
  function bulkScopeItems(){const scope=byId('bulkMenuScope')?.value||'live';if(scope==='draft')return getDraft()?.menu||[];if(scope==='archive')return getArchive().map(x=>x.item);return MENU;}
  function allBranchesUnavailable(sku){const bs=liveBranches(),av=liveAvailability();return !!bs.length&&bs.every(b=>av?.[b]?.[sku]===false)}

  function renderBulkManager(){
    const modal=byId('bulkMenuModal');if(!modal||modal.classList.contains('hidden'))return;
    const scope=byId('bulkMenuScope').value||'live',draft=getDraft();
    const draftOption=byId('bulkDraftOption');if(draftOption)draftOption.disabled=!draft;
    if(scope==='draft'&&!draft){closeBulkModal();return}
    byId('bulkMenuHeading').textContent=tr({live:'Bulk Edit Items',draft:'Review Draft',archive:'Archived Items'}[scope]);
    const cats=getAllCategoriesFor(scope),catSel=byId('bulkCategoryFilter'),oldCat=catSel.value;catSel.innerHTML='<option value="">All Categories</option>'+cats.map(c=>`<option>${esc(c)}</option>`).join('');if([...catSel.options].some(o=>o.value===oldCat))catSel.value=oldCat;
    const moveSel=byId('bulkMoveCategory');const oldMove=moveSel.value;moveSel.innerHTML=cats.map(c=>`<option>${esc(c)}</option>`).join('');if([...moveSel.options].some(o=>o.value===oldMove))moveSel.value=oldMove;
    const q=safeText(byId('bulkMenuSearch').value).toLowerCase(),cat=catSel.value,status=byId('bulkStatusFilter').value;
    let items=bulkScopeItems().filter(i=>(!q||safeText(i.name).toLowerCase().includes(q)||safeText(i.sku).toLowerCase().includes(q)||safeText(i.category).toLowerCase().includes(q))&&(!cat||i.category===cat));
    if(scope==='live'&&status==='active')items=items.filter(i=>!allBranchesUnavailable(i.sku));if(scope==='live'&&status==='inactive')items=items.filter(i=>allBranchesUnavailable(i.sku));
    items=items.slice().sort((a,b)=>safeText(a.category).localeCompare(safeText(b.category))||safeText(a.name).localeCompare(safeText(b.name)));
    const root=byId('bulkMenuList');
    root.innerHTML=items.length?items.map(i=>{const inactive=scope==='live'&&allBranchesUnavailable(i.sku),checked=bulkSelected.has(i.sku);return `<label class="bulk-menu-row ${checked?'selected':''}"><input type="checkbox" data-bulk-sku="${esc(i.sku)}" ${checked?'checked':''}><div><b>${esc(i.name)}</b><span>${esc(i.sku)} · ${esc(i.category)}</span></div><strong>${Number(i.price||0).toLocaleString('en-US')} IQD</strong><em class="bulk-status ${scope==='archive'?'archived':inactive?'inactive':'active'}">${scope==='archive'?'Archived':inactive?'Inactive':'Active'}</em></label>`}).join(''):'<div class="empty">No matching menu items.</div>';
    root.querySelectorAll('[data-bulk-sku]').forEach(cb=>cb.onchange=()=>{if(cb.checked)bulkSelected.add(cb.dataset.bulkSku);else bulkSelected.delete(cb.dataset.bulkSku);renderBulkSelectionCount();cb.closest('.bulk-menu-row').classList.toggle('selected',cb.checked)});
    byId('bulkVisibleCount').textContent=`${items.length} visible`;
    byId('bulkLiveActions').classList.toggle('hidden',scope==='archive');
    byId('bulkRestoreActions').classList.toggle('hidden',scope!=='archive');
    byId('bulkPublishArea').classList.toggle('hidden',scope!=='draft');
    byId('bulkDraftHint').classList.toggle('hidden',scope!=='draft');
    renderBulkSelectionCount();renderMenuSummary();
  }
  function renderBulkSelectionCount(){if(byId('bulkSelectedCount'))byId('bulkSelectedCount').textContent=`${bulkSelected.size} selected`}
  function openBulkModal(scope, selected=[]){
    if(!roleOk())return;
    bulkSelected=new Set(selected);
    bulkReturnFocus=document.activeElement;
    byId('bulkMenuScope').value=scope;
    byId('bulkMenuSearch').value='';
    byId('bulkCategoryFilter').value='';
    byId('bulkStatusFilter').value='all';
    byId('bulkMenuModal').classList.remove('hidden');
    renderBulkManager();
    byId('closeBulkMenu').focus();
  }
  function closeBulkModal(){
    byId('bulkMenuModal').classList.add('hidden');
    bulkSelected.clear();
    if(roleOk()) (bulkReturnFocus?.getClientRects().length?bulkReturnFocus:byId('adminProductSearch')).focus();
    bulkReturnFocus=null;
  }
  function selectVisibleBulk(){byId('bulkMenuList').querySelectorAll('[data-bulk-sku]').forEach(cb=>bulkSelected.add(cb.dataset.bulkSku));renderBulkManager()}
  function clearBulk(){bulkSelected.clear();renderBulkManager()}

  function draftModify(fn){const d=getDraft();if(!d)return alert('There is no draft.');fn(d);d.createdAt=d.createdAt||nowIso();if(setDraft(d))renderBulkManager()}
  async function bulkAction(action){
    if(!roleOk())return;
    if(!bulkSelected.size)return alert('Select at least one menu item.');const scope=byId('bulkMenuScope').value,skus=new Set(bulkSelected);
    if(scope==='archive')return;
    if(scope==='draft'){
      draftModify(d=>{
        if(action==='delete'||action==='archive'){
          if(action==='archive'){const liveBySku=new Map(MENU.map(i=>[i.sku,i]));d.archiveMissing=Array.isArray(d.archiveMissing)?d.archiveMissing:[];const already=new Set(d.archiveMissing.map(i=>i.sku));for(const sku of skus){const liveItem=liveBySku.get(sku);if(liveItem&&!already.has(sku)){d.archiveMissing.push(clone(liveItem));already.add(sku)}}}
          d.menu=d.menu.filter(i=>!skus.has(i.sku));for(const s of skus){if(d.mods)removeModifierRefs(d.mods,s);delete d.layout?.[s];delete d.statusActions?.[s]}
          const present=new Set(d.menu.map(i=>i.category));d.categories=(d.categories||[]).filter(c=>present.has(c));for(const i of d.menu)if(i.category&&!d.categories.includes(i.category))d.categories.push(i.category);
          d.summary=d.summary||{};d.summary.archiveCount=(d.archiveMissing||[]).length;
        }
        if(action==='inactive'||action==='active')for(const s of skus)d.statusActions[s]=action;
        if(action==='move'){const c=byId('bulkMoveCategory').value;if(c)for(const i of d.menu)if(skus.has(i.sku))i.category=c;if(c&&!d.categories.includes(c))d.categories.push(c)}
      });bulkSelected.clear();return;
    }
    if(action==='archive'){
      const items=MENU.filter(i=>skus.has(i.sku));if(!confirm(`Archive ${items.length} selected item${items.length===1?'':'s'}? They will disappear from the Live menu and can be restored from Archived Items.`))return;
      snapshotLive('before-bulk-archive');archiveSnapshots(items,'Bulk archive');MENU=MENU.filter(i=>!skus.has(i.sku));
      const mods=liveMods(),lay=liveLayout(),av=liveAvailability();for(const s of skus){removeModifierRefs(mods,s);delete lay[s];for(const b of liveBranches())if(av[b])delete av[b][s]}
      CATEGORIES=CATEGORIES.filter(c=>MENU.some(i=>i.category===c));
      await Promise.all([save('cc74_menu',MENU),save('cc76_categories',CATEGORIES),save('cc74_item_mods',mods),save('cc6_layout',lay),save('cc6_avail',av)]);audit('Menu items archived',`${items.length} items · ${items.map(i=>i.sku).join(', ')}`);
    }else if(action==='delete'){
      if(!confirm(`PERMANENTLY DELETE ${skus.size} selected menu item${skus.size===1?'':'s'}? Use Archive instead if you may need them again.`))return;
      snapshotLive('before-bulk-delete');MENU=MENU.filter(i=>!skus.has(i.sku));const mods=liveMods(),lay=liveLayout(),av=liveAvailability();for(const s of skus){removeModifierRefs(mods,s);delete lay[s];for(const b of liveBranches())if(av[b])delete av[b][s]}CATEGORIES=CATEGORIES.filter(c=>MENU.some(i=>i.category===c));await Promise.all([save('cc74_menu',MENU),save('cc76_categories',CATEGORIES),save('cc74_item_mods',mods),save('cc6_layout',lay),save('cc6_avail',av)]);audit('Menu items permanently deleted',`${skus.size} items`);
    }else if(action==='inactive'||action==='active'){
      const av=liveAvailability();for(const b of liveBranches()){av[b]=av[b]||{};for(const s of skus){if(action==='inactive')av[b][s]=false;else delete av[b][s]}}await save('cc6_avail',av);audit(action==='inactive'?'Menu items deactivated':'Menu items activated',`${skus.size} items · all branches`);
    }else if(action==='move'){
      const c=byId('bulkMoveCategory').value;if(!c)return alert('Choose a destination category.');for(const i of MENU)if(skus.has(i.sku))i.category=c;if(!CATEGORIES.includes(c))CATEGORIES.push(c);await Promise.all([save('cc74_menu',MENU),save('cc76_categories',CATEGORIES)]);audit('Menu items moved',`${skus.size} items → ${c}`);
    }
    bulkSelected.clear();window.CCMenuCatalogAdmin?.clearBulkSelection();renderCategories();renderPos();renderAdminPos();renderBulkManager();renderMenuSummary();
  }

  async function restoreArchived(){
    if(!bulkSelected.size)return alert('Select at least one archived item to restore.');const archive=getArchive(),selected=archive.filter(x=>bulkSelected.has(x.item?.sku));if(!selected.length)return;
    if(!confirm(`Restore ${selected.length} archived item${selected.length===1?'':'s'} to the Live menu?`))return;
    snapshotLive('before-archive-restore');const existing=new Set(MENU.map(i=>i.sku)),mods=liveMods(),lay=liveLayout(),av=liveAvailability();
    for(const e of selected){const i=e.item;if(!i||existing.has(i.sku))continue;MENU.push(clone(i));existing.add(i.sku);if(i.category&&!CATEGORIES.includes(i.category))CATEGORIES.push(i.category);if(e.mods)mods[i.sku]=clone(e.mods);if(Array.isArray(e.modifierGroupIds)&&mods.__modifier_assignments)mods.__modifier_assignments[i.sku]=clone(e.modifierGroupIds);if(e.layout)lay[i.sku]=clone(e.layout);for(const [b,v] of Object.entries(e.availability||{})){av[b]=av[b]||{};if(v===undefined||v===null)delete av[b][i.sku];else av[b][i.sku]=v}}
    setArchive(archive.filter(x=>!bulkSelected.has(x.item?.sku)));await Promise.all([save('cc74_menu',MENU),save('cc76_categories',CATEGORIES),save('cc74_item_mods',mods),save('cc6_layout',lay),save('cc6_avail',av)]);audit('Archived menu items restored',`${selected.length} items`);bulkSelected.clear();renderCategories();renderPos();renderAdminPos();renderBulkManager();renderMenuSummary();
  }

  function deleteArchivedPermanently(){if(!bulkSelected.size)return alert('Select at least one archived item.');if(!confirm(`Permanently delete ${bulkSelected.size} archived item${bulkSelected.size===1?'':'s'} from this Windows archive?`))return;setArchive(getArchive().filter(x=>!bulkSelected.has(x.item?.sku)));bulkSelected.clear();renderBulkManager();renderMenuSummary()}

  function init(){
    if(!byId('adminPos'))return;
    renderDraftStatus();renderMenuSummary();
    byId('menuImportBtn').onclick=openImportModal;
    byId('openArchivedMenuItems').onclick=()=>openBulkModal('archive');
    byId('manageMenuDraftBtn').onclick=()=>openBulkModal('draft');
    byId('downloadMenuTemplateBtn').onclick=downloadTemplate;byId('downloadLiveMenuBackupBtn').onclick=downloadLiveBackup;
    byId('closeMenuImport').onclick=closeImportModal;byId('cancelMenuImport').onclick=closeImportModal;byId('menuImportFile').onchange=onImportFile;byId('menuImportMode').onchange=renderImportPreview;byId('saveMenuDraftBtn').onclick=saveDraftFromImport;
    byId('closeBulkMenu').onclick=closeBulkModal;byId('bulkMenuScope').onchange=()=>{bulkSelected.clear();renderBulkManager()};byId('bulkMenuSearch').oninput=renderBulkManager;byId('bulkCategoryFilter').onchange=renderBulkManager;byId('bulkStatusFilter').onchange=renderBulkManager;
    byId('bulkMenuModal').addEventListener('keydown',event=>{
      if(event.key==='Escape'){
        event.preventDefault();
        event.stopPropagation();
        closeBulkModal();
      }
      if(event.key!=='Tab')return;
      const controls=[...event.currentTarget.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled)')].filter(control=>control.getClientRects().length);
      const edge=event.shiftKey?controls[0]:controls.at(-1);
      if(document.activeElement===edge){
        event.preventDefault();
        (event.shiftKey?controls.at(-1):controls[0])?.focus();
      }
    });
    const safeAsync=fn=>()=>Promise.resolve().then(fn).catch(e=>{console.error(e);alert(e?.message||'The menu action could not be completed.')});
    byId('bulkSelectVisible').onclick=selectVisibleBulk;byId('bulkClearSelection').onclick=clearBulk;byId('bulkActivate').onclick=safeAsync(()=>bulkAction('active'));byId('bulkDeactivate').onclick=safeAsync(()=>bulkAction('inactive'));byId('bulkArchive').onclick=safeAsync(()=>bulkAction('archive'));byId('bulkDelete').onclick=safeAsync(()=>bulkAction('delete'));byId('bulkMoveApply').onclick=safeAsync(()=>bulkAction('move'));byId('bulkRestore').onclick=safeAsync(restoreArchived);byId('bulkDeleteArchive').onclick=deleteArchivedPermanently;
    byId('publishMenuDraftBtn').onclick=publishDraft;byId('discardMenuDraftBtn').onclick=discardDraft;
    // Enhance the existing Admin grid with status summary after every render.
    const original=renderAdminPos;renderAdminPos=function(){original();renderMenuSummary();renderDraftStatus();const av=liveAvailability();const bs=liveBranches();document.querySelectorAll('#adminProductGrid [data-admin-sku]').forEach(btn=>{const sku=btn.dataset.adminSku;if(bs.length&&bs.every(b=>av?.[b]?.[sku]===false)){btn.classList.add('menu-admin-inactive');const badge=document.createElement('span');badge.className='menu-admin-status-badge';badge.textContent='Inactive';btn.appendChild(badge)}})};
    renderAdminPos();
  }

  window.CCMenuBulk={openSelected:skus=>openBulkModal('live',skus),close:closeBulkModal};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
