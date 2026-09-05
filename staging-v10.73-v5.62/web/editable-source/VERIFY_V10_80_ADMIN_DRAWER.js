const fs=require('fs');
const path=require('path');
const root=__dirname;
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const html=read('index.html');
const app=read('app.js');
const css=read('styles.css');
const requireText=(source,value,label)=>{if(!source.includes(value))throw new Error(`Missing ${label}: ${value}`)};

for(const [value,label] of [
  ['id="adminSidebarLauncher"','top-bar hamburger launcher'],
  ['id="adminSidebarDrawer"','admin navigation drawer'],
  ['id="adminSidebarBackdrop"','drawer backdrop'],
  ['aria-controls="adminSidebarDrawer"','drawer accessibility relationship'],
  ['STAGING v10.81.0','release title'],
  ['data-admin-ui-version="10.81.0"','release identity'],
  ['styles.css?v=10.81.0-staging','fresh stylesheet cache key'],
  ['app.js?v=10.81.0-staging','fresh application cache key'],
])requireText(html,value,label);

for(const [value,label] of [
  ["drawer.toggleAttribute('inert',isCollapsed)",'drawer inert state'],
  ["document.body.classList.toggle('cc-admin-menu-open',isOpen)",'page scroll lock'],
  ["$('adminSidebarBackdrop').onclick",'backdrop close handler'],
  ["e.key==='Escape'",'keyboard close handler'],
  ["setAdminSidebarCollapsed(true);$('adminSidebarLauncher')?.focus()",'close and focus return'],
])requireText(app,value,label);

for(const [value,label] of [
  ['body.cc-admin-menu-open','open drawer scroll lock styling'],
  ['.cc-admin-menu-launcher','hamburger launcher styling'],
  ['.cc-admin-sidebar-backdrop','drawer backdrop styling'],
  ['#adminApp.cc-admin-nav-open .cc-admin-sidebar','drawer open transition'],
  ['grid-template-columns:repeat(2,minmax(0,1fr))','two-column navigation layout'],
  ['v10.80 final authority','legacy responsive override protection'],
])requireText(css,value,label);

const callCenterIndex=html.indexOf('Call Center settings');
const customerIndex=html.indexOf('Independent settings');
if(callCenterIndex<0||customerIndex<0||callCenterIndex>=customerIndex)throw new Error('Admin navigation group order changed');

console.log('PASS v10.80 Admin navigation drawer behavior and layout.');
