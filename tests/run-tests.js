// Tests de non-régression du moteur (sans navigateur) : node tests/run-tests.js
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const js=html.split('<script>')[1].split('</script>')[0];

// --- stubs DOM minimaux pour évaluer le script de la page ---
const mkEl=()=>({value:'',checked:false,dataset:{},classList:{add(){},remove(){},toggle(){},contains:()=>false},style:{},innerHTML:'',textContent:'',addEventListener(){},appendChild(){},querySelector:()=>mkEl(),querySelectorAll:()=>[],scrollIntoView(){}});
const els={};
global.document={getElementById:id=>els[id]||(els[id]=mkEl()),createElement:()=>mkEl(),querySelector:()=>mkEl(),querySelectorAll:()=>[],addEventListener(){},body:mkEl(),documentElement:mkEl()};
global.window={addEventListener(){}};
eval(js+';globalThis.__T={DARG,HBAR,ext,typ,nr,C01S};');
const T=globalThis.__T;

let ok=0,fail=0;
const t=(nom,cond,detail)=>{if(cond){ok++;console.log('OK   ',nom)}else{fail++;console.log('ECHEC',nom,detail||'')}};
const eq=(a,b)=>Math.abs(a-b)<0.01;

// 1. Barème handicap (circ. CNIEG 2024/13, à compter du 01/01/2025)
const hb=[55,56,57,58,59].map(a=>T.HBAR(a,1975));
t('HBAR gen 1975 = 111,101,91,81,71', hb.join(',')==='111,101,91,81,71', hb.join(','));
t('HBAR gen 1965 (A=170) 55 ans = 109', T.HBAR(55,1965)===109, T.HBAR(55,1965));

// 2. CRI fictif : somme de TOUTES les lignes RC (y compris lignes > 4 et pièges "613")
const cri=fs.readFileSync(path.join(__dirname,'fixtures','cri-exemple.txt'),'utf8').replace(/\s+/g,' ');
const o1={};T.ext('cri',cri,o1);
t('CRI : RC = 315,19 h (4 lignes sommées)', eq(o1.RC,315.19), o1.RC);
t('CRI : CA lu', eq(o1.CA,117.83), o1.CA);
t('CRI : RTT lu', eq(o1.RTT,17.16), o1.RTT);
t('CRI : type détecté', T.typ(cri)==='cri');

// 3. Relevé fictif : T, bonifications, enfants (plafonné à 2)
const rel=fs.readFileSync(path.join(__dirname,'fixtures','releve-exemple.txt'),'utf8').replace(/\s+/g,' ');
const o2={};T.ext('rel',rel,o2);
t('Relevé : T = 112 + 20/90', eq(o2.T,112+20/90), o2.T);
t('Relevé : bon = 2 + 20/90', eq(o2.bon,2+20/90), o2.bon);
t('Relevé : enfants plafonnés à 2 (décret 2026-700)', o2.enf===2, o2.enf);

// 4. Relevé sans ligne enfants -> enfAbsent (alerte de cohérence)
const rel0=fs.readFileSync(path.join(__dirname,'fixtures','releve-sans-enfants.txt'),'utf8').replace(/\s+/g,' ');
const o3={};T.ext('rel',rel0,o3);
t('Relevé sans enfants : enfAbsent=true', o3.enf===undefined && o3.meta.rel.enfAbsent===true, JSON.stringify(o3.enf));

// 5. Cohérence des versions dans le dépôt
const readme=fs.readFileSync(path.join(root,'README.md'),'utf8');
const chlog=fs.readFileSync(path.join(root,'CHANGELOG.md'),'utf8');
const mv=(html.match(/version:'([^']+)'/)||[])[1];
t('Version cohérente META/badge/CHANGELOG', mv && readme.includes('badge/version-'+mv) && chlog.includes('## '+mv), mv);

// 6. Les copies locales des PDF citées existent
for(const l of html.matchAll(/href="(docs\/sources\/[^"]+)"/g)){
  t('copie locale existe : '+l[1], fs.existsSync(path.join(root,l[1])));
}

// 7. Régression : la projection « récente » du NR doit être une fenêtre glissante 10 ans (bug seuil fixe 2013)
t('nr() : plus de seuil fixe 2013 dans le code', !/\.x\s*>=\s*20\d\d/.test(js) && !js.includes('2013'), 'cutoff fixe détecté');
t('nr() : fenêtre glissante cut=nx-10 présente', /cut=nx-10/.test(js));
// test fonctionnel : nr() génère le SVG avec la courbe récente en pointillés
T.C01S['AA']={steps:[['2015-01',100],['2018-06',120],['2021-01',140],['2025-06',165]],b:null,e:null,unit:1,ed:null};
els['nais'].value='1975-01-15';
T.nr();
const svg=els['nrres'].innerHTML;
t('nr() : SVG généré avec projection 60/62/64', svg.includes('<svg') && svg.includes('stroke-dasharray="6 4"') && svg.includes('stroke-dasharray="2 3"'), svg.length);

// 8. Scan général : aucun cutoff d'année en dur sur des coordonnées (classe du bug 2013)
const cutoffs=[...js.matchAll(/\.x\s*>=\s*((?:19|20)\d\d)/g)].map(m=>m[1]);
t('aucun cutoff année en dur sur coordonnées .x', cutoffs.length===0, cutoffs.join(','));

console.log(`\n${ok} OK, ${fail} échecs`);
process.exit(fail?1:0);
