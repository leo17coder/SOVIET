import fs from 'node:fs'; import assert from 'node:assert/strict';
const s=fs.readFileSync(new URL('../index.html', import.meta.url),'utf8');
const a=s.indexOf('// === PURE LOGIC START ==='), b=s.indexOf('// === PURE LOGIC END ===');
const L=new Function(s.slice(a,b)+';return {RULES,toCount,quorumNeeded,isQuorumMet,voteTotal,decideMotion,canAddVote,applyTallyChange,clampVotes,tallyRollCall};')();
const {decideMotion:D,isQuorumMet:Q,quorumNeeded:N,clampVotes,applyTallyChange,tallyRollCall,toCount}=L;
let fails=0,n=0; const t=(nm,f)=>{n++;try{f()}catch(e){fails++;console.log('FAIL',nm,e.message)}};
// Exhaustive spec comparison
const spec={simple:(y,no,ab,p)=>y>no,absolute:(y,no,ab,p)=>2*y>p,twothirds:(y,no)=>3*y>=2*(y+no)&&y+no>0,consensus:(y,no)=>no===0&&y>=1};
t('exhaustive rules p<=25',()=>{for(let p=0;p<=25;p++)for(let y=0;y<=p;y++)for(let no=0;y+no<=p;no++)for(let ab=0;y+no+ab<=p;ab++)for(const r in spec){
 assert.equal(D(r,{yes:y,no,abstain:ab},p),spec[r](y,no,ab,p),`${r} ${y}/${no}/${ab}/${p}`);
 assert.equal(D(r,{yes:String(y),no:String(no),abstain:String(ab)},String(p)),spec[r](y,no,ab,p),'str');}});
t('quorum exhaustive',()=>{for(let m=0;m<=25;m++)for(let p=0;p<=m;p++){assert.equal(Q(p,m,'majority'),p>=Math.floor(m/2)+1);for(let c=1;c<=30;c++)assert.equal(Q(p,m,'custom',c),p>=c);}});
t('strings',()=>{assert.equal(Q('5','8'),true);assert.equal(D('simple',{yes:'10',no:'9',abstain:0},20),true)/* '10'>'9' lexically false */});
t('NaN/neg',()=>{assert.equal(D('simple',{yes:NaN,no:-3,abstain:0},5),false);assert.equal(D('consensus',{yes:1,no:-1},3),true);assert.equal(Q(NaN,8),false);assert.equal(N(-4),1);assert.equal(toCount(Infinity),0);assert.equal(toCount('2.9'),2);assert.equal(toCount(null),0);});
t('custom quorum junk',()=>{console.log('  custom 0 needed=',N(5,'custom',0),'custom abc needed=',N(5,'custom','abc'));});
t('two-thirds 1-0, 0-1, 4-2, 4-3',()=>{assert.equal(D('twothirds',{yes:1,no:0},1),true);assert.equal(D('twothirds',{yes:0,no:1},1),false);assert.equal(D('twothirds',{yes:4,no:2},6),true);assert.equal(D('twothirds',{yes:4,no:3},7),false)});
t('cap never exceeded random',()=>{for(let i=0;i<20000;i++){const p=Math.floor(Math.random()*8);let v={yes:0,no:0,abstain:0};for(let k=0;k<20;k++){v=applyTallyChange(v,['yes','no','abstain','bogus'][k%4],Math.random()<.7?1:-1,p);assert.ok(v.yes+v.no+v.abstain<=p);assert.ok(v.yes>=0&&v.no>=0&&v.abstain>=0);}}});
t('applyTally with over-cap input',()=>{const v=applyTallyChange({yes:5,no:5,abstain:0},'yes',1,3);assert.deepEqual(v,{yes:5,no:5,abstain:0});});
t('clamp',()=>{assert.deepEqual(clampVotes({yes:3,no:2,abstain:2},4),{yes:2,no:2,abstain:0});assert.deepEqual(clampVotes({yes:'3',no:-1,abstain:NaN},0),{yes:0,no:0,abstain:0});assert.deepEqual(clampVotes({yes:1},5),{yes:1,no:0,abstain:0});});
t('roll: absent/deleted ignored, dup ids',()=>{assert.deepEqual(tallyRollCall({a:'yes',b:'no',gone:'yes',c:'maybe'},['a','b','a','c']),{yes:1,no:1,abstain:0});assert.deepEqual(tallyRollCall(null,['a']),{yes:0,no:0,abstain:0});assert.deepEqual(tallyRollCall({__proto__:null,toString:'yes'},['toString']),{yes:1,no:0,abstain:0});assert.deepEqual(tallyRollCall({},['constructor']),{yes:0,no:0,abstain:0})});
t('clamp never manufactures carried',()=>{for(let p=0;p<=12;p++)for(let y=0;y<=12;y++)for(let no=0;no<=12;no++)for(let ab=0;ab<=4;ab++)for(let q=0;q<p;q++)for(const r of ['simple','twothirds','consensus']){const v={yes:y,no,abstain:ab};if(y+no+ab>p)continue;const c=clampVotes(v,q);if(!D(r,v,p))assert.equal(D(r,c,q),false,`${r} ${y}/${no}/${ab} p${p}->${q}`)}});
console.log(`${n-fails}/${n} passed`); process.exitCode=fails?1:0;
