// Tests de non-régression du moteur (sans navigateur) : node tests/run-tests.js
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const targetHtml=process.env.TEST_PREVIEW==='1'?'preview/index.html':'index.html';
const html=fs.readFileSync(path.join(root,targetHtml),'utf8');
const js=html.split('<script>')[1].split('</script>')[0];

// --- stubs DOM minimaux pour évaluer le script de la page ---
const mkEl=()=>({value:'',checked:false,dataset:{},classList:{add(){},remove(){},toggle(){},contains:()=>false},style:{setProperty(){}},setAttribute(){},innerHTML:'',textContent:'',addEventListener(){},appendChild(){},querySelector:()=>mkEl(),querySelectorAll:()=>[],scrollIntoView(){}});
const els={};
global.document={getElementById:id=>els[id]||(els[id]=mkEl()),createElement:()=>mkEl(),querySelector:()=>mkEl(),querySelectorAll:()=>[],addEventListener(){},body:mkEl(),documentElement:mkEl()};
global.window={addEventListener(){}};
eval(js+';globalThis.__T={DARG,HBAR,ext,typ,nr,C01S,reg,scen,minIEGDate,analyseEvolutionHandicap,ecartVoie,conclusionScenario,handicapDetail,handicapQuarters,voieOptionsMarkup,needsOcrPage,AM,clAge,ISO,...(typeof PROV!==\'undefined\'?{PROV,recordProv,markProvEdited,provTitle}:{})};');
const T=globalThis.__T;

let ok=0,fail=0;
const t=(nom,cond,detail)=>{if(cond){ok++;console.log('OK   ',nom)}else{fail++;console.log('ECHEC',nom,detail||'')}};
const eq=(a,b)=>Math.abs(a-b)<0.01;

// 1. Barème handicap (circ. CNIEG 2024/13, à compter du 01/01/2025)
const hb=[55,56,57,58,59].map(a=>T.HBAR(a,1975));
t('HBAR gen 1975+ : 112,102,92,82,72 selon le tableau CNIEG 2025+', hb.join(',')==='112,102,92,82,72', hb.join(','));
t('HBAR gen 1961 : 108 trimestres à 55 ans', T.HBAR(55,1961)===108, T.HBAR(55,1961));
t('HBAR gen 1962 : 108 trimestres à 55 ans', T.HBAR(55,1962)===108, T.HBAR(55,1962));
t('HBAR gen 1972 : 111 trimestres à 55 ans', T.HBAR(55,1972)===111, T.HBAR(55,1972));
t('HBAR gen 1973 : 112 trimestres à 55 ans', T.HBAR(55,1973)===112, T.HBAR(55,1973));
t('Carrière longue gen 1971 : palier 20 ans à 61 ans et 9 mois', T.clAge(1971,{16:0,18:0,20:5,21:0},5)===741, T.clAge(1971,{16:0,18:0,20:5,21:0},5));
t('Carrière longue gen 1972 : palier 20 ans à 62 ans', T.clAge(1972,{16:0,18:0,20:5,21:0},5)===744, T.clAge(1972,{16:0,18:0,20:5,21:0},5));
t('Carrière longue gen 1980 : palier 20 ans reste à 62 ans', T.clAge(1980,{16:0,18:0,20:5,21:0},5)===744, T.clAge(1980,{16:0,18:0,20:5,21:0},5));
t('Âge anniversaire : 31 août + 62 ans et 6 mois est borné au 28 février', T.ISO(T.AM(new Date(1970,7,31),750))==='2033-02-28', T.ISO(T.AM(new Date(1970,7,31),750)));
t('Âge anniversaire : 31 août + 6 mois en année bissextile/non bissextile est borné au dernier jour', T.ISO(T.AM(new Date(1968,7,31),6))==='1969-02-28', T.ISO(T.AM(new Date(1968,7,31),6)));
t('Âge anniversaire : 31 août + 18 mois en année bissextile atteint le 29 février', T.ISO(T.AM(new Date(1970,7,31),18))==='1972-02-29', T.ISO(T.AM(new Date(1970,7,31),18)));
t('HBAR gen 1963 : 108 trimestres à 55 ans', T.HBAR(55,1963)===108, T.HBAR(55,1963));
t('HBAR gen 1965 : 109 trimestres à 55 ans', T.HBAR(55,1965)===109, T.HBAR(55,1965));
t('HBAR gen 1966 : déduction spécifique A-62 = 109', T.HBAR(55,1966)===109, T.HBAR(55,1966));
t('HBAR gen 1967 : déduction spécifique A-61 = 110', T.HBAR(55,1967)===110, T.HBAR(55,1967));
t('HBAR gen 1968 : déduction spécifique A-62 = 110', T.HBAR(55,1968)===110, T.HBAR(55,1968));
t('HBAR gen 1970 : déduction A-61 = 111', T.HBAR(55,1970)===111, T.HBAR(55,1970));
t('HBAR âge hors plage 55–59 = null', T.HBAR(60,1975)===null, T.HBAR(60,1975));

// 1 bis. Détection OCR par page, y compris les PDF mixtes
t('OCR : une page quasi vide déclenche OCR', T.needsOcrPage('Page 2'));
t('OCR : une page textuelle complète ne déclenche pas OCR', !T.needsOcrPage('Relevé de carrière retraite : situation annuelle et périodes cotisées 2025'));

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
t('Relevé : enfants détectés mais non ajoutés automatiquement au total T0', o2.enf===undefined && o2.meta.rel.enfCandidate===2, JSON.stringify({enf:o2.enf,candidate:o2.meta.rel.enfCandidate}));

// 4. Relevé sans ligne enfants -> enfAbsent (alerte de cohérence)
const rel0=fs.readFileSync(path.join(__dirname,'fixtures','releve-sans-enfants.txt'),'utf8').replace(/\s+/g,' ');
const o3={};T.ext('rel',rel0,o3);
t('Relevé sans enfants : enfAbsent=true', o3.enf===undefined && o3.meta.rel.enfAbsent===true, JSON.stringify(o3.enf));

// 5. Cohérence des versions dans le dépôt
const readme=fs.readFileSync(path.join(root,'README.md'),'utf8');
const chlog=fs.readFileSync(path.join(root,'CHANGELOG.md'),'utf8');
const mv=(html.match(/version:'([^']+)'/)||[])[1];
t('Version cohérente META/badge/CHANGELOG', process.env.TEST_PREVIEW==='1' ? mv==='3.6.0-pre1' : mv && readme.includes('badge/version-'+mv) && chlog.includes('## '+mv), mv);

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


// 9. Robustesse de la régression NR
delete T.C01S['AA'];
const one=T.reg([{x:2020,y:5}]);
t('Régression NR : un seul point ne produit pas NaN', one.k===0 && one.b===5, JSON.stringify(one));
const same=T.reg([{x:2020,y:5},{x:2020,y:7}]);
t('Régression NR : abscisses identiques protégées', same.k===0 && same.b===6, JSON.stringify(same));
T.C01S['AB']={steps:[['2024-01',120]],b:null,e:null,unit:1,ed:null};
T.nr();
t('nr() : un seul point affiche une explication au lieu de projeter', els['nrres'].innerHTML.includes('deux points C01'));
delete T.C01S['AB'];

// 10. Services actifs : ne pas extrapoler les paliers 3–12 ans après 1975
const activeBase={b:new Date(1975,0,1),e:new Date(2010,0,1),T:120,Y:2025,bon:0,dar:172,bonOK:true,t16:0,t18:0,t20:0,t21:0,sa:9,st:null,tx:0,enf:0,hd:null,hq:null,rq:0,hage:55};
const active=T.scen(activeBase);
t('Services actifs : 9 ans ne déclenchent pas un palier spéculatif pour génération 1975+', !active.sa, JSON.stringify(active.sa));
const minDate=T.minIEGDate(new Date(2002,5,1));
t('Services actifs : relèvement de l’ancienneté IEG à 15 ans et 4 mois en 2017', minDate.getFullYear()===2017 && minDate.getMonth()===9, minDate.toISOString());
t('Services actifs : l’interface distingue l’ancienneté IEG de la durée de services', html.includes('L’ancienneté minimale dans les IEG est estimée') && !html.includes('La durée minimale de services IEG est estimée'));

// 11. Handicap : ne jamais réutiliser les trimestres globaux tous régimes
const handicapBase={...activeBase,hd:new Date(2020,0,1),hq:null,rq:50,hage:55,T:200};
const noQualifying=T.scen(handicapBase);
t('Handicap : aucun calcul si les trimestres cotisés en situation de handicap ne sont pas saisis', !noQualifying.hd, JSON.stringify(noQualifying.hd));
t('Interface handicap : pas de formule générique erronée pour toutes les générations', !html.includes('A−(61+10×(âge−55))'));
t('Carrière longue : les bonifications de services actifs ne sont pas présélectionnées', !/id="bonOK" checked/.test(html));
t('Carrière longue : la variante avec bonifications est explicitement à confirmer', html.includes('variante à confirmer CNIEG'));
t('Enfants carrière longue : avertissement contre le double comptage avec T0', html.includes('si elle est déjà comprise dans T0') && html.includes('éviter un double comptage avec T0'));
t('Enfants carrière longue : aucune majoration détectée n’est ajoutée automatiquement', !/if\(enfq>0\)o\.enf=/.test(js));
const retroOff=T.handicapQuarters(8,false,'2010-01-01',12);
const retroOn=T.handicapQuarters(8,true,'2010-01-01',12);
const retroNoDate=T.handicapQuarters(8,true,'',12);
t('Antériorité CNIEG : case décochée, aucun trimestre rétroactif ajouté', retroOff===8, retroOff);
t('Antériorité CNIEG : case cochée + date reconnue, trimestres admis ajoutés au scénario', retroOn===20, retroOn);
t('Antériorité CNIEG : case cochée sans date, aucun trimestre rétroactif ajouté', retroNoDate===8, retroNoDate);
t('Antériorité CNIEG : case et date présentes dans l’interface', html.includes('id="hretro"') && html.includes('id="hretrodate"') && html.includes('id="hretroq"'));
t('Antériorité CNIEG : mention explicite de la décision officielle', html.includes('uniquement après décision officielle'));
const finitePeriod=T.handicapDetail({b:new Date(1979,3,10),hd:new Date(2030,0,1),hdEnd:new Date(2040,0,1),hq:0,rq:71,hage:55,Y:2025});
t('Handicap : période terminée avant les trimestres requis = blocage explicite', finitePeriod && !finitePeriod.finalDate && finitePeriod.blockedReason.includes('se termine avant'), JSON.stringify(finitePeriod));
const openPeriod=T.handicapDetail({b:new Date(1979,3,10),hd:new Date(2030,0,1),hdEnd:null,hq:0,rq:71,hage:55,Y:2025});
t('Handicap : période sans date de fin conserve une projection explicitement ouverte', openPeriod && openPeriod.finalDate && openPeriod.recognitionEnd===null);
const rqthOnly=T.handicapDetail({b:new Date(1970,0,1),hd:null,hdEnd:null,hq:112,rq:112,hage:55,Y:2025});
t('Handicap : trimestres déjà acquis via périodes admissibles (ex. RQTH pré-2016) sans période 50 % actuelle = calcul à l’âge minimal', rqthOnly && rqthOnly.finalDate && rqthOnly.finalDate.getTime()===rqthOnly.ageDate.getTime(), JSON.stringify(rqthOnly));
const rqthInsufficient=T.handicapDetail({b:new Date(1970,0,1),hd:null,hdEnd:null,hq:100,rq:112,hage:55,Y:2025});
t('Handicap : sans date 50 % et trimestres insuffisants = blocage explicite', rqthInsufficient && !rqthInsufficient.finalDate && rqthInsufficient.blockedReason.includes('Aucune date de début'), JSON.stringify(rqthInsufficient));
const handicapWithQuarters=T.scen({...handicapBase,hq:0});
t('Handicap : projection basée sur les seuls trimestres handicap saisis, pas sur T0', handicapWithQuarters.hd && handicapWithQuarters.hd.getFullYear()>=2038, handicapWithQuarters.hd&&handicapWithQuarters.hd.toISOString());

// 12. Voies du scénario accessibles dans la liste « Voie retenue »
const voieMarkup=T.voieOptionsMarkup(
  [{date:new Date(2040,0,1),label:'Âge légal'}],
  [{date:new Date(2046,4,1),label:'Scénario — handicap reconnu à 50 % ou plus'},
   {date:new Date(2044,8,1),label:'Scénario — poste avec 100 % de services actifs'}]
);
t('Voie retenue : ajoute la date étudiée du scénario handicap', voieMarkup.includes('Scénario — handicap reconnu à 50 % ou plus') && voieMarkup.includes('2046-05-01'));
t('Voie retenue : ajoute la date étudiée du poste avec services actifs', voieMarkup.includes('Scénario — poste avec 100 % de services actifs') && voieMarkup.includes('2044-09-01'));
t('Voie retenue : fusionne les voies qui aboutissent à la même date', T.voieOptionsMarkup([],[
  {date:new Date(2046,4,1),label:'Handicap'},
  {date:new Date(2046,4,1),label:'Services actifs'}
]).match(/<option value="2046-05-01"/g)?.length===1);

// 13. Navigation mobile persistante
t('Navigation mobile placée hors de main (accessible quand main est masqué)', html.indexOf('class="mnav"')>=0 && html.indexOf('class="mnav"')<html.indexOf('<main>'));

// 9. Analyse prospective d'une évolution de santé : ancienneté ≠ reconnaissance
const ev1=T.analyseEvolutionHandicap({debut:'1990-01-01',rqth:'2025-01-10',t50:'2030-01-01',justificatifs:'none'});
t('Évolution handicap : ancienneté médicale distincte de la reconnaissance', ev1.messages.some(x=>x.includes('ne crée pas automatiquement')));
t('Évolution handicap : piste commission conditionnelle, sans garantie', ev1.messages.some(x=>x.includes('ne garantit aucune validation')));
t('Évolution handicap : justificatifs anciens manquants signalés', ev1.messages.some(x=>x.includes('Peu de justificatifs anciens')));
const ev2=T.analyseEvolutionHandicap({debut:'1990-01-01',rqth:'2025-01-10',t50:'',justificatifs:'partial'});
t('RQTH post-2016 seule : alerte spécifique', ev2.messages.some(x=>x.includes('RQTH seule')));
t('Sans date de reconnaissance 50 % : pas de projection handicap', ev2.messages.some(x=>x.includes('ne peut pas être projetée')));
const ev3=T.analyseEvolutionHandicap({debut:'',rqth:'2010-01-01',t50:'',hq:112,rq:112,justificatifs:'unknown'});
t('RQTH pré-2016 : si tous les trimestres admissibles sont acquis, l’analyse ne bloque pas la projection sur absence de 50 % actuel', ev3.messages.some(x=>x.includes('trimestres requis sont déclarés déjà acquis')));

/* 13. Lisibilité du tableau comparatif des scénarios */
const d=(y,m=0,day=1)=>new Date(y,m,day);
t('Nouvelle voie handicap plus tardive : comparaison au meilleur départ de référence', T.ecartVoie(null,d(2046,9),d(2041,1)).includes('plus tardive'));
t('Nouvelle voie plus précoce : signalement explicite', T.ecartVoie(null,d(2040,0),d(2041,1)).includes('plus précoce'));
t('Voie existante inchangée : libellé explicite', T.ecartVoie(d(2041,1),d(2041,1),d(2041,1))==='Date inchangée');
t('Meilleure date inchangée : conclusion sans ambiguïté', T.conclusionScenario(d(2041,1),d(2041,1)).includes('ne modifie pas la meilleure date'));
t('Marge carrière longue : affichage prévu si seule la simulation la calcule', html.includes('A.mg!=null||B.mg!=null'));
t('Tableau : colonnes renommées pour expliciter la comparaison', html.includes('Situation de référence') && html.includes('Scénario testé') && html.includes('Effet du scénario'));

// 14. Transparence du calcul handicap : âge minimal et durée cotisée affichés séparément
const hdTest=T.handicapDetail({...activeBase,b:new Date(1979,3,10),hd:new Date(2028,0,1),hq:0,rq:111,hage:55,Y:2025});
t('Handicap : détail distingue date âge minimal et date d’atteinte des trimestres', hdTest && hdTest.ageDate.getFullYear()===2034 && hdTest.quartersDate.getFullYear()>=2055);
t('Handicap : date finale égale à la condition la plus tardive', hdTest && hdTest.finalDate.getTime()===Math.max(hdTest.ageDate.getTime(),hdTest.quartersDate.getTime(),hdTest.recognitionDate.getTime()));
t('Handicap : le libellé précise que 55 ans est un âge minimal', html.includes('Âge minimal d’ouverture du droit handicap'));
t('Handicap : l’interface explique la date d’atteinte des trimestres', html.includes('Durée cotisée requise :'));
t('Handicap : étude rétroactive CNIEG proposée si difficultés antérieures', html.includes('À étudier avec la CNIEG : examen rétroactif des périodes antérieures'));
t('Handicap : aucune validation rétroactive automatique annoncée', html.includes('ne vaut pas reconnaissance rétroactive automatique'));
// 15. Droits enfants : saisie strictement personnelle, sans transfert entre parents
t('Champ enfants précise que les trimestres doivent être personnellement attribués', html.includes('qui vous sont personnellement attribués'), 'libellé absent');
t('Avertissement explicite : trimestres de l’autre parent non transférables', html.includes('ne sont pas transférables'), 'avertissement absent');
t('AVPF/AVA distinguées des majorations de parentalité', html.includes('Les périodes AVPF/AVA sont distinctes'), 'distinction absente');

 if(T.recordProv){
 // 12. Provenance des valeurs importées : source, méthode et correction manuelle
 T.recordProv('T0',{file:'releve-carriere.pdf',document:'Relevé de carrière',method:'texte PDF'});
 t('Provenance : fichier et type de document conservés pour T0', T.provTitle('T0').includes('releve-carriere.pdf') && T.provTitle('T0').includes('Relevé de carrière'));
 t('Provenance : méthode d’extraction visible', T.provTitle('T0').includes('texte PDF'));
 t('Provenance : valeur extraite signalée à vérifier', T.provTitle('T0').includes('à vérifier avant utilisation'));
 T.markProvEdited('T0');
 t('Provenance : correction manuelle signalée sans effacer la source', T.provTitle('T0').includes('modifiée manuellement') && T.provTitle('T0').includes('releve-carriere.pdf'));
 T.recordProv('T0',{file:'releve-scan.pdf',document:'Relevé de carrière',method:'OCR',ocrPages:2});
 t('Provenance : plusieurs sources peuvent être conservées', T.provTitle('T0').includes('releve-carriere.pdf') && T.provTitle('T0').includes('releve-scan.pdf') && T.provTitle('T0').includes('OCR (2 page(s))'));

 } else { t('Provenance : tests dédiés exécutés uniquement sur la préversion',true); }

console.log(`\n${ok} OK, ${fail} échecs`);
process.exit(fail?1:0);

// Relance CI après alignement du test anti-double comptage avec le libellé de l’interface.
