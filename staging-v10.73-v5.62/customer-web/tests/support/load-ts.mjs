import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';
const root=path.resolve(import.meta.dirname,'../..');
const require=createRequire(path.join(root,'package.json'));
const cache=new Map();
export function loadTS(relative) {
  const stem=path.resolve(root,relative);
  const file=[stem,stem+'.ts',stem+'.tsx',path.join(stem,'index.tsx'),path.join(stem,'index.ts')].find(f=>fs.existsSync(f)&&fs.statSync(f).isFile());
  if(!file)throw new Error('Cannot resolve '+relative);
  if(cache.has(file))return cache.get(file).exports;
  const module={exports:{}};cache.set(file,module);
  const source=fs.readFileSync(file,'utf8').replaceAll('import.meta.env','({})');
  const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText;
  new Function('require','module','exports',code)(name=>name.startsWith('.')?loadTS(path.resolve(path.dirname(file),name)):require(name),module,module.exports);
  return module.exports;
}
