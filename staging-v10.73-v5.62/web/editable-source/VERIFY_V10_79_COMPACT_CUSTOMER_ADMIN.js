const fs=require('fs');
const path=require('path');
const root=__dirname;
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const admin=read('customer_channel_admin.js');
const css=read('styles.css');
const html=read('index.html');
const requireText=(source,value,label)=>{if(!source.includes(value))throw new Error(`Missing ${label}: ${value}`)};

for(const [value,label] of [
  ['homeCardSection','saved homepage section filter'],
  ['visibleCards=cards.filter','homepage cards filtered before rendering'],
  ['data-cc-home-section','homepage section navigation'],
  ['cc-home-card-tools','collapsed upload and size tools'],
  ['<details class="cc-home-card-row"','collapsed card editors'],
  ['themeSection','saved design section'],
  ['data-cc-theme-section','design section navigation'],
  ['data-theme-panel','single design panel selection'],
  ['ccThemeCopySearch','website-text search'],
  ['data-theme-search-count','website-text result count'],
])requireText(admin,value,label);

for(const [value,label] of [
  ['.cc-home-section-tabs','homepage section tab styling'],
  ['.cc-home-card-row>summary','compact card summary styling'],
  ['.cc-home-card-editor','expandable card editor styling'],
  ['.cc-theme-section-tabs','design tab styling'],
  ['.cc-theme-panel[hidden]','inactive design panel hiding'],
  ['.cc-theme-copy-search','website-text search styling'],
])requireText(css,value,label);

requireText(html,'STAGING v10.79.0','release title');
requireText(html,'data-admin-ui-version="10.79.0"','release identity');
requireText(html,'customer_channel_admin.js?v=10.79.0-staging','fresh admin bundle cache key');
requireText(html,'styles.css?v=10.79.0-staging','fresh stylesheet cache key');

if(/function homeCards\(\)[\s\S]{0,800}cards\.map\(card/.test(admin))throw new Error('Homepage still renders every card before section filtering');
console.log('PASS v10.79 compact Customer Web admin sections and collapsed editors.');
