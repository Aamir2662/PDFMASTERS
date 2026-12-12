window.PDFI18N=(function(){'use strict';
const LANGS={en:{label:'English',dir:'ltr'},es:{label:'Espanol',dir:'ltr'},fr:{label:'Francais',dir:'ltr'},de:{label:'Deutsch',dir:'ltr'},pt:{label:'Portugues',dir:'ltr'},ar:{label:'Arabic',dir:'rtl'},hi:{label:'Hindi',dir:'ltr'}};
const EN={nav:{tools:'Tools',pricing:'Pricing',blog:'Blog',about:'About',contact:'Contact',search:'Search tools...',startFree:'Start Free',allTools:'All Tools',viewAll:'View all {n} tools ->'},
common:{startOver:'Start Over',reset:'Reset',download:'Download Result',privateTitle:'Private by default',privateDesc:'Everything is processed locally in your browser.',fastTitle:'Fast',fastDesc:'Results in seconds.',freeTitle:'Free',freeDesc:'No signup, no watermark.'},
home:{toolsHeading:'{n} tools, zero uploads'},langPicker:'Language'};
const T={en:EN};['es','fr','de','pt','ar','hi'].forEach(l=>{T[l]=EN;});
const NAMES={'merge':'Merge PDF','split':'Split PDF','compress':'Compress PDF','rotate':'Rotate PDF','delete-pages':'Delete Pages','extract-pages':'Extract Pages','rearrange':'Rearrange Pages','watermark':'Add Watermark','page-numbers':'Add Page Numbers','protect':'Protect PDF','unlock':'Unlock PDF','jpg-to-pdf':'JPG to PDF','png-to-pdf':'PNG to PDF','pdf-to-jpg':'PDF to JPG','reader':'PDF Reader','info':'PDF Info Viewer','crop':'Crop PDF','resize':'Resize PDF Pages','organize':'Organize PDF','preview':'Preview PDF','scan-to-pdf':'Scan to PDF','repair':'Repair PDF','ocr':'OCR PDF','word-to-pdf':'Word to PDF','pdf-to-word':'PDF to Word','excel-to-pdf':'Excel to PDF','pdf-to-excel':'PDF to Excel','ppt-to-pdf':'PowerPoint to PDF','pdf-to-ppt':'PDF to PowerPoint','html-to-pdf':'HTML to PDF','pdf-to-pdfa':'PDF to PDF/A','pdf-to-markdown':'PDF to Markdown','edit':'Edit PDF','pdf-forms':'PDF Forms','sign':'Sign PDF','redact':'Redact PDF','compare':'Compare PDF','edit-metadata':'Edit PDF Metadata','add-blank-page':'Add Blank Page','grayscale':'Grayscale PDF','remove-blank-pages':'Remove Blank Pages','ai-summarizer':'AI Summarizer','translate':'Translate PDF'};
function get(){try{return localStorage.getItem('pdfmaster-lang')||'en'}catch(e){return 'en'}}
function set(l){try{localStorage.setItem('pdfmaster-lang',l)}catch(e){}}
function look(d,p){return p.split('.').reduce((a,k)=>(a&&a[k]!==undefined?a[k]:undefined),d)}
function apply(lang){if(!T[lang])lang='en';const n=(window.PDF_TOOLS_INDEX&&window.PDF_TOOLS_INDEX.length)||'';
document.documentElement.setAttribute('lang',lang);document.documentElement.setAttribute('dir',LANGS[lang].dir);
document.querySelectorAll('[data-i18n]').forEach(el=>{const k=el.getAttribute('data-i18n');let v;if(k.indexOf('tools.')===0){v=NAMES[k.slice(6)]}else{v=look(T[lang],k)||look(EN,k)}
if(v!==undefined)el.textContent=v.indexOf('{n}')!==-1?v.replace('{n}',n):v;});
document.querySelectorAll('[data-i18n-placeholder]').forEach(el=>{const v=look(EN,el.getAttribute('data-i18n-placeholder'));if(v)el.setAttribute('placeholder',v)});}
function build(){if(document.getElementById('lang-switcher-btn'))return;const w=document.createElement('div');w.style.cssText='position:fixed;bottom:1.25rem;left:1.25rem;z-index:9998';
let m='<p class="text-xs font-semibold text-muted uppercase px-2 py-1" data-i18n="langPicker">Language</p>';Object.keys(LANGS).forEach(c=>{m+='<button type="button" data-lang-option="'+c+'" class="w-full text-left text-sm px-3 py-2 rounded-lg hover:bg-black/5">'+LANGS[c].label+'</button>'});
w.innerHTML='<div class="relative"><button id="lang-switcher-btn" aria-label="Change language" class="w-12 h-12 rounded-full card glass shadow-soft flex items-center justify-center text-lg">\ud83c\udf10</button><div id="lang-switcher-menu" class="hidden absolute bottom-14 left-0 card glass p-2 w-48 max-h-72 overflow-y-auto">'+m+'</div></div>';document.body.appendChild(w);
const b=document.getElementById('lang-switcher-btn'),menu=document.getElementById('lang-switcher-menu');b.addEventListener('click',()=>menu.classList.toggle('hidden'));
document.addEventListener('click',e=>{if(!w.contains(e.target))menu.classList.add('hidden')});
menu.querySelectorAll('[data-lang-option]').forEach(o=>o.addEventListener('click',()=>{const l=o.getAttribute('data-lang-option');set(l);apply(l);menu.classList.add('hidden')}));}
function init(){build();apply(get())}
document.addEventListener('DOMContentLoaded',init);window.addEventListener('pdfmaster-partials-loaded',()=>apply(get()));
return{apply,getStoredLang:get,LANGS};})();
