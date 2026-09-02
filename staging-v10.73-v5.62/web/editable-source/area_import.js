/* City Center Windows v10.38 — Centralized Delivery Area Excel/CSV Import */
(() => {
  'use strict';

  const byId=id=>document.getElementById(id);
  const safe=v=>String(v??'').trim();
  const clone=v=>JSON.parse(JSON.stringify(v));
  const esc=v=>String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const latinDigits=v=>String(v??'').replace(/[٠-٩]/g,d=>'0123456789'['٠١٢٣٤٥٦٧٨٩'.indexOf(d)]).replace(/[۰-۹]/g,d=>'0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]);
  const norm=v=>safe(v).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
  const num=v=>{const s=latinDigits(v).replace(/[٬،,\s]/g,'').replace(/[^0-9.\-]/g,'');return s===''?NaN:Number(s)};
  const int=v=>{const n=num(v);return Number.isFinite(n)?Math.trunc(n):NaN};
  const roleOk=()=>typeof currentRole==='function'&&currentRole()==='Admin';

  let importedRows=[];
  let importFileName='';

  const FIELDS={
    area:['Area Name','Area','Name','Delivery Area','المنطقة','اسم المنطقة'],
    branch:['Primary Branch','Branch','Main Branch','الفرع الرئيسي','الفرع'],
    fee:['Delivery Fee IQD','Delivery Fee','Fee','Delivery Charge','اجور التوصيل','أجور التوصيل','سعر التوصيل'],
    eta:['ETA Minutes','ETA','ETA Min','Minutes','وقت التوصيل','وقت الوصول'],
    mode:['Backup Mode','Mode','Backup Selection Mode','طريقة الاحتياط','نمط الاحتياط'],
  };

  function getExisting(){
    try{if(typeof zones==='function')return clone(zones())}catch{}
    try{const x=JSON.parse(localStorage.getItem('cc6_area_routes')||'[]');return Array.isArray(x)?x:[]}catch{return[]}
  }
  function areaKey(v){try{if(typeof normArea==='function')return normArea(v)}catch{}return norm(v)}
  function branches(){
    const opts=[...document.querySelectorAll('#zoneBranch option')].map(o=>safe(o.value||o.textContent)).filter(Boolean);
    if(opts.length)return [...new Set(opts)];
    try{if(Array.isArray(BRANCHES))return [...BRANCHES]}catch{}
    return [];
  }
  function branchMatch(v,valid){const k=norm(v);if(!k)return'';return valid.find(b=>norm(b)===k)||''}
  function headerKey(v){return norm(v)}
  function field(row,aliases){for(const a of aliases){const k=headerKey(a);if(Object.prototype.hasOwnProperty.call(row,k))return row[k]}return''}
  function backupField(row,index){return field(row,[`Backup ${index}`,`Backup Branch ${index}`,`Backup${index}`,`BackupBranch${index}`,`احتياط ${index}`,`فرع احتياط ${index}`])}
  function backupRankField(row,index){return field(row,[`Backup ${index} Rank`,`Backup Rank ${index}`,`Rank ${index}`,`Backup${index}Rank`,`ترتيب الاحتياط ${index}`])}

  function csvParse(text){
    const out=[];let row=[],cell='',q=false;
    for(let i=0;i<text.length;i++){
      const c=text[i],n=text[i+1];
      if(q){if(c==='"'&&n==='"'){cell+='"';i++}else if(c==='"')q=false;else cell+=c}
      else if(c==='"')q=true;
      else if(c===','){row.push(cell);cell=''}
      else if(c==='\n'){row.push(cell);out.push(row);row=[];cell=''}
      else if(c!=='\r')cell+=c;
    }
    if(cell.length||row.length){row.push(cell);out.push(row)}
    return out;
  }
  function matrixToRows(matrix){
    if(!Array.isArray(matrix)||!matrix.length)return[];
    let headerIndex=matrix.findIndex(r=>Array.isArray(r)&&r.some(c=>safe(c)));
    if(headerIndex<0)return[];
    const headers=(matrix[headerIndex]||[]).map(headerKey);
    return matrix.slice(headerIndex+1).map((r,i)=>{
      const obj={__row:headerIndex+i+2};headers.forEach((h,j)=>{if(h)obj[h]=r?.[j]??''});return obj;
    }).filter(o=>Object.keys(o).some(k=>k!=='__row'&&safe(o[k])));
  }
  async function waitXLSX(){for(let i=0;i<40;i++){if(window.XLSX)return window.XLSX;await new Promise(r=>setTimeout(r,100))}return null}
  async function readFile(file){
    const ext=(file.name.split('.').pop()||'').toLowerCase();
    if(ext==='csv'||ext==='txt')return matrixToRows(csvParse(await file.text()));
    if(['xlsx','xls','xlsm','xlsb'].includes(ext)){
      const X=await waitXLSX();if(!X)throw new Error('Excel reader could not load. Check the internet connection or use CSV.');
      const wb=X.read(await file.arrayBuffer(),{type:'array'});const sheetName=wb.SheetNames.find(n=>norm(n)==='areas')||wb.SheetNames[0];
      const matrix=X.utils.sheet_to_json(wb.Sheets[sheetName],{header:1,defval:'',raw:false});return matrixToRows(matrix);
    }
    throw new Error('Unsupported file. Use .xlsx, .xls or .csv.');
  }

  function normalizeRows(raw){
    const valid=branches();
    return raw.map((r,idx)=>{
      const warnings=[],errors=[];
      const area=safe(field(r,FIELDS.area));
      const rawBranch=safe(field(r,FIELDS.branch));
      const branch=branchMatch(rawBranch,valid);
      const feeRaw=safe(field(r,FIELDS.fee));let fee=feeRaw===''?2000:num(feeRaw);
      const etaRaw=safe(field(r,FIELDS.eta));let eta=etaRaw===''?45:int(etaRaw);
      const modeRaw=safe(field(r,FIELDS.mode));let backupMode='auto';
      if(modeRaw){const m=norm(modeRaw);if(m.includes('manual')||m.includes('يدوي'))backupMode='manual';else if(m.includes('auto')||m.includes('تلقائي'))backupMode='auto';else errors.push(`Backup Mode must be auto or manual.`)}
      if(!area)errors.push('Area Name is required.');
      if(!rawBranch)errors.push('Primary Branch is required.');else if(!branch)errors.push(`Unknown primary branch: ${rawBranch}.`);
      if(feeRaw==='' )warnings.push('Delivery Fee was blank; defaulted to 2,000 IQD.');
      if(!Number.isFinite(fee)||fee<0)errors.push('Delivery Fee must be 0 or higher.');
      if(etaRaw==='')warnings.push('ETA was blank; defaulted to 45 minutes.');
      if(!Number.isFinite(eta)||eta<5||eta>360)errors.push('ETA must be between 5 and 360 minutes.');
      const backups=[];const seen=new Set();const rankSeen=new Set();
      for(let i=1;i<=5;i++){
        const rawB=safe(backupField(r,i)),rawRank=safe(backupRankField(r,i));if(!rawB){if(rawRank)warnings.push(`Backup ${i} Rank was provided without a backup branch.`);continue}
        const b=branchMatch(rawB,valid);if(!b){errors.push(`Unknown backup branch ${i}: ${rawB}.`);continue}
        if(branch&&norm(b)===norm(branch)){errors.push(`Backup ${i} cannot be the same as the primary branch.`);continue}
        if(seen.has(norm(b))){errors.push(`Backup branch ${b} is duplicated.`);continue}seen.add(norm(b));
        let rank=rawRank===''?(backupMode==='manual'?NaN:i):int(rawRank);
        if(backupMode==='manual'&&(!Number.isFinite(rank)||rank<1)){errors.push(`Backup ${i} needs a positive Manual Rank.`);continue}
        if(backupMode==='auto'&&(!Number.isFinite(rank)||rank<1))rank=i;
        if(backupMode==='manual'&&rankSeen.has(rank))errors.push(`Manual Rank ${rank} is used more than once.`);else rankSeen.add(rank);
        backups.push({branch:b,rank:Math.max(1,rank||i)});
      }
      if(backupMode==='manual')backups.sort((a,b)=>a.rank-b.rank);
      return{row:r.__row||idx+2,area,branch,fee,eta,backupMode,backups,warnings,errors};
    });
  }

  function sameRoute(a,b){
    const na={area:areaKey(a.area),branch:norm(a.branch),fee:Number(a.fee)||0,eta:Number(a.eta)||45,backupMode:a.backupMode||'auto',backups:(a.backups||[]).map(x=>[norm(x.branch),Number(x.rank)||1])};
    const nb={area:areaKey(b.area),branch:norm(b.branch),fee:Number(b.fee)||0,eta:Number(b.eta)||45,backupMode:b.backupMode||'auto',backups:(b.backups||[]).map(x=>[norm(x.branch),Number(x.rank)||1])};
    return JSON.stringify(na)===JSON.stringify(nb);
  }
  function routeFromRow(r,id){return{id:id||`ar_imp_${Date.now()}_${r.row}_${Math.random().toString(36).slice(2,8)}`,area:r.area,name:r.area,branch:r.branch,fee:r.fee,eta:r.eta,backupMode:r.backupMode,backups:clone(r.backups)}}

  function plan(mode){
    const existing=getExisting(),byKey=new Map();existing.forEach(z=>{const k=areaKey(z.area||z.name);if(k&&!byKey.has(k))byKey.set(k,z)});
    const fileSeen=new Map(),errors=[],warnings=[];
    for(const r of importedRows){
      r.errors.forEach(e=>errors.push(`Row ${r.row}${r.area?` (${r.area})`:''}: ${e}`));
      r.warnings.forEach(w=>warnings.push(`Row ${r.row}${r.area?` (${r.area})`:''}: ${w}`));
      const k=areaKey(r.area);if(k){if(fileSeen.has(k))errors.push(`Duplicate Area Name "${r.area}" on rows ${fileSeen.get(k)} and ${r.row}.`);else fileSeen.set(k,r.row)}
    }
    let result=clone(existing),newCount=0,updateCount=0,skipCount=0,unchangedCount=0,removeCount=0;
    if(!errors.length){
      if(mode==='replace'){
        result=importedRows.map(r=>{const old=byKey.get(areaKey(r.area));if(old){if(sameRoute(old,r))unchangedCount++;else updateCount++;return routeFromRow(r,old.id)}newCount++;return routeFromRow(r)});
        const keep=new Set(importedRows.map(r=>areaKey(r.area)));removeCount=existing.filter(z=>!keep.has(areaKey(z.area||z.name))).length;
      }else{
        result=clone(existing);
        for(const r of importedRows){const k=areaKey(r.area),old=byKey.get(k);if(old){if(mode==='add'){skipCount++;continue}const ix=result.findIndex(z=>areaKey(z.area||z.name)===k);if(sameRoute(old,r))unchangedCount++;else updateCount++;result[ix]=routeFromRow(r,old.id)}else{newCount++;result.push(routeFromRow(r))}}
      }
    }
    return{existing,result,errors,warnings,summary:{rows:importedRows.length,newCount,updateCount,skipCount,unchangedCount,removeCount}};
  }

  function renderPreview(){
    const root=byId('areaImportPreview'),mode=byId('areaImportMode')?.value||'merge',apply=byId('applyAreaImport');if(!root||!apply)return;
    if(!importedRows.length){root.innerHTML='<div class="menu-import-empty">Choose an Excel or CSV file to preview delivery-area routing changes.</div>';apply.disabled=true;return}
    const p=plan(mode),s=p.summary;apply.disabled=p.errors.length>0;
    root.innerHTML=`
      <div class="menu-import-stats">
        <div><b>${s.rows}</b><span>Rows Read</span></div><div><b>${s.newCount}</b><span>New Areas</span></div><div><b>${s.updateCount}</b><span>Updates</span></div><div><b>${s.skipCount+s.unchangedCount}</b><span>Skipped / Same</span></div><div><b>${s.removeCount}</b><span>Will Remove</span></div><div><b>${p.errors.length}</b><span>Errors</span></div>
      </div>
      ${p.errors.length?`<div class="import-validation errors"><b>Fix before importing</b>${p.errors.slice(0,30).map(x=>`<span>${esc(x)}</span>`).join('')}${p.errors.length>30?`<small>+ ${p.errors.length-30} more errors</small>`:''}</div>`:''}
      ${p.warnings.length?`<details class="import-validation warnings"><summary>${p.warnings.length} warning${p.warnings.length===1?'':'s'}</summary>${p.warnings.slice(0,40).map(x=>`<span>${esc(x)}</span>`).join('')}</details>`:''}
      ${mode==='replace'?`<div class="area-import-replace-warning"><b>Replace mode:</b> ${s.removeCount} existing area${s.removeCount===1?'':'s'} not present in the file will be removed.</div>`:''}
      <div class="menu-import-table-wrap"><table class="menu-import-table"><thead><tr><th>Row</th><th>Area</th><th>Primary</th><th>Fee</th><th>ETA</th><th>Mode</th><th>Backups</th></tr></thead><tbody>${importedRows.slice(0,300).map(r=>`<tr class="${r.errors.length?'row-error':''}"><td>${r.row}</td><td>${esc(r.area)}</td><td>${esc(r.branch||'—')}</td><td>${Number.isFinite(r.fee)?Number(r.fee).toLocaleString('en-US'):'—'}</td><td>${Number.isFinite(r.eta)?r.eta:'—'}</td><td>${esc(r.backupMode)}</td><td>${r.backups.length?r.backups.map(x=>`${esc(x.branch)}${r.backupMode==='manual'?` (#${x.rank})`:''}`).join('<br>'):'—'}</td></tr>`).join('')}</tbody></table>${importedRows.length>300?`<div class="helper">Showing first 300 of ${importedRows.length} rows.</div>`:''}</div>`;
  }

  function openModal(){
    if(!roleOk())return alert('Admin login required.');
    importedRows=[];importFileName='';byId('areaImportFile').value='';byId('areaImportMode').value='merge';byId('areaImportMsg').textContent='';
    byId('applyAreaImport').textContent='IMPORT AREAS';
    renderPreview();byId('areaImportModal').classList.remove('hidden');
  }
  function closeModal(){byId('areaImportModal').classList.add('hidden')}
  async function fileChanged(){
    const file=byId('areaImportFile').files?.[0];if(!file)return;const msg=byId('areaImportMsg');msg.textContent='Reading file…';
    try{const raw=await readFile(file);if(!raw.length)throw new Error('No delivery-area rows were found.');importFileName=file.name;importedRows=normalizeRows(raw);msg.textContent=`Loaded ${importedRows.length} area row${importedRows.length===1?'':'s'} from ${file.name}.`;renderPreview()}
    catch(e){console.error(e);importedRows=[];msg.textContent=e?.message||'Could not read file.';renderPreview()}
  }
  async function applyImport(){
    if(!importedRows.length)return alert('Choose an area file first.');const mode=byId('areaImportMode').value||'merge',p=plan(mode);if(p.errors.length)return alert('Fix the import errors before saving.');
    if(mode==='replace'&&!confirm(`Replace the entire delivery area list?\n\n${p.summary.removeCount} existing area(s) not in the file will be removed.\n\nThis cannot be undone from this screen.`))return;
    const btn=byId('applyAreaImport'),msg=byId('areaImportMsg');btn.disabled=true;msg.textContent='Saving delivery areas…';
    try{
      let ok=true;if(typeof save==='function')ok=await save('cc6_area_routes',p.result);else localStorage.setItem('cc6_area_routes',JSON.stringify(p.result));
      if(ok===false)throw new Error('The server did not accept the area update.');
      try{if(typeof audit==='function')audit('Delivery areas imported',`${importFileName} · ${mode} · ${p.summary.newCount} new · ${p.summary.updateCount} updated · ${p.summary.removeCount} removed`)}catch{}
      try{if(typeof renderAreaRoutes==='function')renderAreaRoutes();if(typeof renderAreaOptions==='function')renderAreaOptions();if(typeof clearAreaRouteForm==='function')clearAreaRouteForm();if(typeof syncAreaAssignmentsToBranchLoad==='function')await syncAreaAssignmentsToBranchLoad()}catch{}
      if(byId('areaRouteMsg'))byId('areaRouteMsg').textContent=`Area import complete: ${p.summary.newCount} new, ${p.summary.updateCount} updated${p.summary.removeCount?`, ${p.summary.removeCount} removed`:''}.`;
      msg.textContent='Import complete.';setTimeout(closeModal,650);
    }catch(e){console.error(e);msg.textContent=e?.message||'Area import failed.';btn.disabled=false}
  }
  function downloadTemplate(){const a=document.createElement('a');a.href='City_Center_Delivery_Areas_Import_Template.xlsx';a.download='City_Center_Delivery_Areas_Import_Template.xlsx';document.body.appendChild(a);a.click();a.remove()}
  function downloadCsv(){
    const headers=['Area Name','Primary Branch','Delivery Fee IQD','ETA Minutes','Backup Mode','Backup 1','Backup 1 Rank','Backup 2','Backup 2 Rank','Backup 3','Backup 3 Rank','Backup 4','Backup 4 Rank','Backup 5','Backup 5 Rank'];
    const blob=new Blob([headers.join(',')+'\r\n'],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='City_Center_Delivery_Areas_Import_Template.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }

  function bind(){
    byId('importAreasBtn')?.addEventListener('click',openModal);byId('downloadAreaTemplateBtn')?.addEventListener('click',downloadTemplate);
    byId('closeAreaImport')?.addEventListener('click',closeModal);byId('cancelAreaImport')?.addEventListener('click',closeModal);
    byId('areaImportFile')?.addEventListener('change',fileChanged);byId('areaImportMode')?.addEventListener('change',renderPreview);byId('applyAreaImport')?.addEventListener('click',applyImport);
    byId('downloadAreaExcelTemplate')?.addEventListener('click',downloadTemplate);byId('downloadAreaCsvTemplate')?.addEventListener('click',downloadCsv);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
  window.CCAreaImport={open:openModal,plan:()=>plan(byId('areaImportMode')?.value||'merge')};
})();
