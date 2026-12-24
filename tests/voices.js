// Reads the pitch of real spoken words made with macOS voices. Usage: node tests/voices.js <folder> <voice>...
const fs=require('fs'),{execFileSync:run}=require('child_process'),{ONE}=require('../deck.js'),{pitchTrack:p,contour:c,shape:s,fits}=require('../pitch.js');
const [dir,...voices]=process.argv.slice(2);
for(const v of voices){const tab={1:{},2:{},3:{},4:{}},odd=[];
 for(const w of ONE){const f=`${dir}/${v.replace(/\W+/g,'_')}-${w.hz}.wav`;if(!fs.existsSync(f))run('say',['-v',v,'-o',f,'--data-format=LEI16@22050',w.hz]);
  const b=fs.readFileSync(f);let o=12;while(b.toString('latin1',o,o+4)!=='data')o+=8+b.readUInt32LE(o+4);const n=b.readUInt32LE(o+4)>>1,x=new Float32Array(n);for(let i=0;i<n;i++)x[i]=b.readInt16LE(o+8+i*2)/32768;
  const k=c(p(x,22050),1),r=k?s(k):'none',t=w.t[0];tab[t][r]=(tab[t][r]||0)+1;
  if(fits(t,r)==='no')odd.push(w.py+':'+r+(k?'['+[0,.25,.5,.75,1].map(q=>k.reduce((a,z)=>Math.abs(z.x-q)<Math.abs(a.x-q)?z:a).st.toFixed(1))+']':''))}
 console.log(v,JSON.stringify(tab),'\n  odd:',odd.join(' '))}
