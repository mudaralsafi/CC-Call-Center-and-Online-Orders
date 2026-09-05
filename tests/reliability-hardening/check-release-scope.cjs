// Read-only index scan before commit: never print potential secret values.
const cp=require('node:child_process'),path=require('node:path'),assert=require('node:assert/strict');
const git=process.env.CC_GIT||'git';
const run=args=>cp.execFileSync(git,args,{encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024});
assert.match(run(['branch','--show-current']).trim(),/^audit-(reliability-hardening|history-rebuild)-/,'Not the isolated feature branch');
const files=run(['diff','--cached','--name-only','-z']).split('\0').filter(Boolean),findings=[];
assert(files.length>0,'No staged changes');
for(const file of files){
 if(!(file.startsWith('staging-v10.73-v5.62/')||file.startsWith('tests/')||file.startsWith('documentation/')||file.startsWith('tools/database-rebuild/')||file==='.gitignore'||file==='.gitattributes'||file==='README.md'||file==='.github/workflows/call-center-submissions.yml'))findings.push({file,kind:'Out of scope'});
 if(/(^|\/)(\.env(?:\.|$)|node_modules|\.git|\.gradle|build|local\.properties)(\/|$)|\.(?:apk|jks|keystore|pem|p12|dump|backup)$/i.test(file))findings.push({file,kind:'Secret/cache/generated file name'});
 const source=run(['show',':'+file]);
 const rules=[['private signing key',/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],['Supabase secret key',/sb_secret_[A-Za-z0-9_-]{20,}/],['personal access token',/(?:ghp_|github_pat_|sbp_)[A-Za-z0-9_]{25,}/],['service JWT',/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/]];
 for(const [kind,re]of rules)if(re.test(source))findings.push({file,kind});
 const runtime=(file.startsWith('staging-v10.73-v5.62/web/editable-source/')&&!path.basename(file).startsWith('VERIFY')&&/\.(js|html|css)$/.test(file))||file.startsWith('staging-v10.73-v5.62/customer-web/public/')||file.includes('/android/source/app/src/main/');
 if(runtime&&/mwlathgxxzhgawtxreqa|gbqoatngsvpzgduijngq/.test(source))findings.push({file,kind:'Live or deleted project in runtime'});
}
console.log(JSON.stringify({files:files.length,findings},null,2));
assert.equal(findings.length,0,'Review flagged paths locally; no secret values logged');
