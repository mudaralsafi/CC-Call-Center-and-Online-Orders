// One-time mechanical annotation of approved JSX. Existing IDs are never renumbered.
import fs from 'node:fs';
import ts from 'typescript';
const file = 'src/screens/AppScreens.tsx';
let source = fs.readFileSync(file, 'utf8');
const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const entries = [], edits = [], counts = {};
const used = new Set([...source.matchAll(/data-cc-element="([^"]+)"/g)].map(m => m[1]));
const ignore = new Set(['path','circle','rect','line','polyline','polygon','ellipse','defs','stop','linearGradient','br']);
function attr(open, name) { return open.attributes.properties.find(p => ts.isJsxAttribute(p) && p.name.getText(ast) === name)?.initializer; }
function quoted(value) { return value && ts.isStringLiteral(value) ? value.text : ''; }
function visit(node, page = 'shared') {
  const open = ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : null;
  if (open) {
    page = quoted(attr(open, 'data-screen-label')) || page;
    const tag = open.tagName.getText(ast);
    if (/^[a-z]/.test(tag) && !ignore.has(tag)) {
      const group = page.toLowerCase().replace(/\s+/g, '-');
      let id;
      do { id = `${group}.${tag}.${String(counts[group] = (counts[group] || 0) + 1).padStart(3, '0')}`; } while (used.has(id));
      const key = quoted(attr(open, 'data-cc-element')) || id;
      used.add(key);
      if (!attr(open, 'data-cc-element')) edits.push({ at: open.tagName.end, text: ` data-cc-element="${key}"` });
      const children = ts.isJsxElement(node) ? node.children.filter(c => !ts.isJsxText(c) || c.text.trim()) : [];
      const content = children.map(c => c.getText(ast)).join(' ').trim();
      const translation = content.match(/^\{T\['([^']+)'\]\}$/)?.[1];
      const literal = children.length === 1 && ts.isJsxText(children[0]) ? children[0].text.trim() : '';
      const viewText = content.match(/^\{v\.([A-Za-z]+)\}$/)?.[1] || '';
      const textEditable = Boolean(translation || literal || /^(poster|featured|empty|search|noResults|upsell|promoTitle|itemNotes)/.test(viewText));
      entries.push({ key, page, tag, translation: translation || '', hint: viewText || literal, textEditable,
        kind: tag === 'svg' ? 'icon' : tag === 'img' ? 'image' : ['input','textarea','select'].includes(tag) ? 'field' : tag === 'button' ? 'button' : textEditable ? 'text' : 'layout' });
    }
  }
  ts.forEachChild(node, child => visit(child, page));
}
visit(ast);
for (const edit of edits.sort((a,b) => b.at-a.at)) source = source.slice(0, edit.at) + edit.text + source.slice(edit.at);
fs.writeFileSync(file, source);
fs.writeFileSync('src/config/elementRegistry.ts', '// Stable keys on the actual customer JSX. Regenerate only when adding elements.\nexport const elementRegistry: Array<{key:string;page:string;tag:string;translation:string;hint:string;textEditable:boolean;kind:string}> = ' + JSON.stringify(entries, null, 2) + ';\n');
console.log(`Registered ${entries.length} customer elements; added ${edits.length} persistent IDs.`);
