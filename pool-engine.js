
const PMODE=(window.BOOT&&window.BOOT.pmode)||"8";
/* ========== 撞球（8 號球 / 9 號球 / 司洛克）共用引擎 ==========
 物理：滑動摩擦 μs、滾動摩擦 μr、旋轉摩擦、球與球彈性碰撞（動量守恆、恢復係數）、
       庫邊反彈（恢復係數 + 庫邊摩擦，側旋會改變反彈角）、母球上下旋（跟球/縮球）。 */
const PM=typeof PMODE!=="undefined"?PMODE:"8",SNK=PM==="s";
const NSEAT=2,SEATN=["甲方","乙方"],PASS_WORD="—";
const RKN=["3"],SU="♣";
/* 球桌尺寸（公分）：9 呎花式撞球台 254×127、司洛克 12 呎 356.9×177.8 */
/* 球徑可調：BSC 為球的放大倍率（1＝國際標準），袋口隨之放大（花式撞球放大幅度較小，避免開球就進太多） */let BSC=1;
const TW=SNK?177.8:127,TL=SNK?356.9:254;let BR,MC,MSD,RAILS,JAWS;const JR=.7;
function setGeom(f){BSC=f;const pf=SNK?f:1+(f-1)*.45;BR=(SNK?2.625:2.858)*f;MC=(SNK?8.6:11.7)*pf/Math.SQRT2;MSD=(SNK?10.5:13.4)*pf/2;RAILS=[[0,0,1,0,MC,TL/2-MSD],[0,0,1,0,TL/2+MSD,TL-MC],[TW,0,-1,0,MC,TL/2-MSD],[TW,0,-1,0,TL/2+MSD,TL-MC],[0,1,0,1,MC,TW-MC],[TL,1,0,-1,MC,TW-MC]];JAWS=[[-JR,MC],[MC,-JR],[TW+JR,MC],[TW-MC,-JR],[-JR,TL-MC],[MC,TL+JR],[TW+JR,TL-MC],[TW-MC,TL+JR],[-JR,TL/2-MSD],[-JR,TL/2+MSD],[TW+JR,TL/2-MSD],[TW+JR,TL/2+MSD]]}setGeom(1);
const BSMIN=1,BSMAX=2.5;const bsOK=f=>isFinite(f)&&f>=BSMIN-1e-9&&f<=BSMAX+1e-9;function syncGeom(){const f=G.bsc||1;if(f!==BSC)setGeom(f)}
/* 物理常數 */
const GR=981,MU_S=.2,MU_R=.016,SPIN_DEC=11,E_BB=.95,E_C=.78,CUSHION_H=.27,MU_C=.2,VMAX=SNK?620:820;
/* 定位點 */
const FOOT=[TW/2,TL/4],HEAD_Y=TL*3/4;
const BAULK=TL-73.7,DR=29.2;
const SPOT={16:[TW/2+DR,BAULK],17:[TW/2-DR,BAULK],18:[TW/2,BAULK],19:[TW/2,TL/2],20:[TW/2,TL/4],21:[TW/2,32.4]};
const SVAL=id=>id<=15?1:id-14;
const SCN={16:"黃",17:"綠",18:"咖啡",19:"藍",20:"粉紅",21:"黑"};
/* 袋口：庫邊線段（扣掉袋口）與袋角點 */


const POCKETS=[[-1,-1],[TW+1,-1],[-1.6,TL/2],[TW+1.6,TL/2],[-1,TL+1],[TW+1,TL+1]];
const G={bsc:1,bscNext:0,n:2,hands:[[],[]],turn:0,balls:[],over:false,result:"",score:null,moveNo:0,act:[null,null],tot:[0,0],wn:[0,0],gm:0,trace:null,last:null,shots:0,ann:"",bih:"kitchen",brk:true,po:0,poBy:-1,fb:0,fbNom:-1,grp:[null,null],fc:[0,0],sc:[0,0],needColor:false,breaker:0,lastWin:null,pot:[[],[]]};
function sortKey(c){return c}function suitKey(c){return c}function cardName(){return""}
function rnd(a){return Math.round(a*100)/100}
function rack(){const B=[];const cue={id:0,x:TW/2+(SNK?-DR*.45:0),y:SNK?BAULK+DR*.55:HEAD_Y+(TL-HEAD_Y)*.5};B.push(cue);const d=2*BR+.03,h=d*Math.sqrt(3)/2;
 if(SNK){let n=1;for(let r=0;r<5;r++)for(let j=0;j<=r;j++)B.push({id:n++,x:TW/2+(j-r/2)*d,y:SPOT[20][1]-2*BR-.2-r*h});for(let id=16;id<=21;id++)B.push({id,x:SPOT[id][0],y:SPOT[id][1]})}
 else if(PM==="8"){const pos=[];for(let r=0;r<5;r++)for(let j=0;j<=r;j++)pos.push([FOOT[0]+(j-r/2)*d,FOOT[1]-r*h]);/* 8 在第三排中間，後排兩角一全一花 */const S=[1,2,3,4,5,6,7],T=[9,10,11,12,13,14,15];shuf(S);shuf(T);const ids=new Array(15).fill(0);ids[4]=8;ids[10]=S.pop();ids[14]=T.pop();const rest=shuf(S.concat(T));for(let i=0;i<15;i++)if(!ids[i])ids[i]=rest.pop();pos.forEach((p,i)=>B.push({id:ids[i],x:p[0],y:p[1]}))}
 else{const rows=[1,2,3,2,1],pos=[];rows.forEach((n,r)=>{for(let j=0;j<n;j++)pos.push([FOOT[0]+(j-(n-1)/2)*d,FOOT[1]-r*h])});const ids=[1,0,0,0,9,0,0,0,0];const rest=shuf([2,3,4,5,6,7,8]);for(let i=0;i<9;i++)if(!ids[i])ids[i]=rest.pop();pos.forEach((p,i)=>B.push({id:ids[i],x:p[0],y:p[1]}))}
 return B.map(b=>({id:b.id,x:rnd(b.x),y:rnd(b.y),in:false}))}
function newBoard(keep){if(!keep){try{const f=+localStorage.getItem("poolbsc"+PM);if(bsOK(f))G.bsc=Math.round(f*100)/100}catch(_){}}if(G.bscNext){G.bsc=G.bscNext;G.bscNext=0}syncGeom();if(!keep){G.tot=[0,0];G.wn=[0,0];G.gm=0;G.breaker=0}else G.breaker=1-G.breaker;G.balls=rack();G.turn=G.breaker;G.over=false;G.result="";G.score=null;G.moveNo++;G.act=[null,null];G.trace=null;G.last=null;G.shots=0;G.ann="";G.bih=SNK?"D":"kitchen";G.brk=true;G.c8=-1;G.ra=0;G.raN=0;G.fo=null;G.po=0;G.poBy=-1;G.fb=0;G.fbNom=-1;G.grp=[null,null];G.fc=[0,0];G.sc=[0,0];G.needColor=false;G.pot=[[],[]]}
function nextGame(){newBoard(true)}
function shuf(a){for(let i=a.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]]}return a}
const cueBall=()=>G.balls.find(b=>b.id===0);
/* ===== 物理模擬 ===== */
function cushion(b,nx,ny){const vn=b.vx*nx+b.vy*ny;if(vn>=0)return false;
 const R=BR,hr=(typeof CUSHION_H==="number")?CUSHION_H:.27,h=hr*R,kI=5/(2*R*R);
 /* 庫鼻接觸點在球心上方 h：法向衝量對水平軸產生力矩，同步更新 wx/wy（Claude 審查修正 A） */
 const wt=nx*b.wy-ny*b.wx,vcn=vn+h*wt;if(vcn>=0)return false;const P=(1+E_C)*(-vcn)/(1+2.5*hr*hr);
 b.vx+=P*nx;b.vy+=P*ny;b.wx+=kI*(-h*P*ny);b.wy+=kI*(h*P*nx);
 const rx=-R*nx,ry=-R*ny,tx=-ny,ty=nx;
 const cvx=b.vx+(b.wy*h-b.wz*ry),cvy=b.vy+(b.wz*rx-b.wx*h),s=cvx*tx+cvy*ty;
 if(Math.abs(s)>1e-6){
  const ke=1+2.5*(R*R+h*h)/(R*R),jt=Math.min(MU_C*P,Math.abs(s)/ke)*Math.sign(s),dx=-jt*tx,dy=-jt*ty;
  b.vx+=dx;b.vy+=dy;b.wx+=kI*(-h*dy);b.wy+=kI*(h*dx);b.wz+=kI*(rx*dy-ry*dx)}
 return true}
function ballBall(B,onHit){
 /* 與陣列順序無關的球球碰撞：Jacobi 迭代、累積衝量不得為負（Claude 審查修正 B） */
 const n=B.length,K=[],R2=2*BR,IT=(typeof BB_ITER==="number")?BB_ITER:8;
 for(let i=0;i<n;i++){const a=B[i];if(a.in)continue;
  for(let j=i+1;j<n;j++){const c=B[j];if(c.in||(!a.mv&&!c.mv))continue;
   const ddx=c.x-a.x,ddy=c.y-a.y;if(Math.abs(ddx)>=R2||Math.abs(ddy)>=R2)continue;
   const d=Math.hypot(ddx,ddy);if(d>=R2)continue;
   let nx,ny;
   if(d>1e-9){nx=ddx/d;ny=ddy/d}
   else{const ux=a.vx-c.vx,uy=a.vy-c.vy,us=Math.hypot(ux,uy);if(us>1e-9){nx=ux/us;ny=uy/us}else{nx=1;ny=0}}
   const rv=(c.vx-a.vx)*nx+(c.vy-a.vy)*ny;
   K.push({a:a,c:c,nx:nx,ny:ny,ov:R2-d,tgt:rv<0?-E_BB*rv:0,acc:0,hit:rv<0,rv:rv,amv:!!a.mv,cmv:!!c.mv})}}
 if(!K.length)return;
 for(const k of K){k.a._n=k.c._n=0;k.a._px=k.a._py=k.c._px=k.c._py=0}
 for(const k of K){k.a._n++;k.c._n++}
 for(const k of K){const h=k.ov/2;k.a._px-=k.nx*h;k.a._py-=k.ny*h;k.c._px+=k.nx*h;k.c._py+=k.ny*h}
 const seen=[];for(const k of K){for(const b of [k.a,k.c])if(seen.indexOf(b)<0){seen.push(b);b.x+=b._px/b._n;b.y+=b._py/b._n}}
 for(let it=0;it<IT;it++){
  for(const k of K){const rv=(k.c.vx-k.a.vx)*k.nx+(k.c.vy-k.a.vy)*k.ny,w=1/Math.max(k.a._n,k.c._n);
   let na=k.acc+w*(k.tgt-rv)/2;if(na<0)na=0;k.dj=na-k.acc;k.acc=na}
  for(const k of K){k.a.vx-=k.dj*k.nx;k.a.vy-=k.dj*k.ny;k.c.vx+=k.dj*k.nx;k.c.vy+=k.dj*k.ny}}
 for(const k of K){if(k.acc>0){k.a.mv=k.c.mv=true}if(onHit&&(k.hit||((k.a.id===0||k.c.id===0)&&k.ov>.02&&!(k.a.id===0?k.cmv:k.amv))))onHit(k.a,k.c,k)}}
function simulate(balls,shot,rec,tmax){syncGeom();tmax=tmax||22;const B=balls.filter(b=>!b.in).map(b=>({id:b.id,x:b.x,y:b.y,vx:0,vy:0,wx:0,wy:0,wz:0,in:false,mv:false,rail:false}));
 const cue=B.find(b=>b.id===0);if(shot.cx!=null){cue.x=shot.cx;cue.y=shot.cy}const V=Math.max(.02,shot.pow)*VMAX,dx=Math.cos(shot.ang),dy=Math.sin(shot.ang);cue.vx=V*dx;cue.vy=V*dy;
 /* 撞擊點：sb 上(+)下(-)、sa 右(+)左(-)；最大偏移 0.5R。ω=5·V·偏移/(2R²) */const fb=(shot.sb||0)*.5,fa=(shot.sa||0)*.5,k=5*V/(2*BR);cue.wx=-dy*k*fb;cue.wy=dx*k*fb;cue.wz=-k*fa;cue.mv=true;
 const PRB=shot.probe||null;if(PRB){const t=B.find(b=>b.id===PRB.id);PRB.tx=t?t.x:0;PRB.ty=t?t.y:0}const ev={dc:1e9,dp:1e9,first:-1,firstT:1e9,pots:[],scratch:false,railAfter:false,objRail:new Set(),cushionCue:0};const FXE=rec?[{f:0,type:"cue",x:cue.x,y:cue.y,s:Math.min(1,shot.pow||0)}]:null;const fr=[],FT=1/30;let t=0,nextF=0;const n=B.length;
 const snap=()=>fr.push(B.map(b=>b.in?null:[Math.round(b.x*10)/10,Math.round(b.y*10)/10]));if(rec)snap();
 while(t<tmax){let vm=0;for(const b of B)if(!b.in&&b.mv){const s=Math.abs(b.vx)+Math.abs(b.vy);if(s>vm)vm=s}if(vm<=0)break;const dt=Math.min(.01,Math.max(2e-5,.3*BR/vm));t+=dt;
  for(const b of B){if(b.in||!b.mv)continue;const ux=b.vx-BR*b.wy,uy=b.vy+BR*b.wx,us=Math.hypot(ux,uy);
   if(us>.05){const a=Math.min(MU_S*GR*dt,us/3.5),ex=ux/us,ey=uy/us;b.vx-=a*ex;b.vy-=a*ey;b.wx-=5*a*ey/(2*BR);b.wy+=5*a*ex/(2*BR)}
   else{const sp=Math.hypot(b.vx,b.vy);if(sp>0){const ns=Math.max(0,sp-MU_R*GR*dt);b.vx*=ns/sp;b.vy*=ns/sp}b.wx=-b.vy/BR;b.wy=b.vx/BR}
   if(b.wz){const d=SPIN_DEC*dt;b.wz=Math.abs(b.wz)<=d?0:b.wz-Math.sign(b.wz)*d}
   b.x+=b.vx*dt;b.y+=b.vy*dt;if(PRB&&(b.id===0||b.id===PRB.id)){if(b.id===0){const d=Math.hypot(b.x-PRB.tx,b.y-PRB.ty);if(d<ev.dc)ev.dc=d}else if(PRB.px!=null){const d=Math.hypot(b.x-PRB.px,b.y-PRB.py);if(d<ev.dp)ev.dp=d}}
   /* 庫邊：一律推回庫面，命中才記事件（修正 C） */for(const R of RAILS){const[c,ax,nx,ny,lo,hi]=R;if((ax===0?b.y:b.x)<lo||(ax===0?b.y:b.x)>hi)continue;if((ax===0?(b.x-c)*nx:(b.y-c)*ny)>=BR)continue;const vn0=-(b.vx*nx+b.vy*ny);const hitN=cushion(b,nx,ny);if(ax===0)b.x=c+nx*BR;else b.y=c+ny*BR;if(hitN){if(FXE)FXE.push({f:t*30,type:"cushion",x:b.x,y:b.y,s:Math.min(1,Math.max(0,vn0)/VMAX)});b.rail=true;if(b.id===0)ev.cushionCue++;if(ev.first>=0){ev.railAfter=true;if(b.id)ev.objRail.add(b.id)}else if(b.id)ev.objRail.add(b.id)}}
   /* 袋角：一律推回，袋角接觸計入庫邊事件（修正 C/E） */for(const J of JAWS){const ddx=b.x-J[0],ddy=b.y-J[1],d=Math.hypot(ddx,ddy);if(d<BR&&d>1e-6){const nx=ddx/d,ny=ddy/d,vn0=-(b.vx*nx+b.vy*ny),hitN=cushion(b,nx,ny);b.x=J[0]+nx*BR;b.y=J[1]+ny*BR;if(hitN){if(FXE)FXE.push({f:t*30,type:"cushion",x:b.x,y:b.y,s:Math.min(1,Math.max(0,vn0)/VMAX)});b.rail=true;if(b.id===0)ev.cushionCue++;if(ev.first>=0){ev.railAfter=true;if(b.id)ev.objRail.add(b.id)}else if(b.id)ev.objRail.add(b.id)}}}
   /* 進袋 */const qx=Math.min(b.x,TW-b.x),qy=Math.min(b.y,TL-b.y);if(b.x<0||b.x>TW||b.y<0||b.y>TL||qx+qy<MC-BR*.3||(qx<BR*.55&&Math.abs(b.y-TL/2)<MSD)){if(FXE)FXE.push({f:t*30,type:"pocket",x:b.x,y:b.y,s:Math.min(1,Math.hypot(b.vx,b.vy)/VMAX)});b.in=true;b.mv=false;b.vx=b.vy=0;if(b.id===0)ev.scratch=true;else{ev.pots.push(b.id);(ev.pp||(ev.pp={}))[b.id]=[b.x,b.y]}continue}
   if(Math.abs(b.vx)+Math.abs(b.vy)<.4&&us<.6){b.vx=b.vy=b.wx=b.wy=0;b.wz=0;b.mv=false}}
  /* 球與球碰撞：動量守恆、恢復係數 E_BB（順序無關版） */
  ballBall(B,(a,c,k)=>{if(FXE)FXE.push({f:t*30,type:"ball",x:(a.x+c.x)/2,y:(a.y+c.y)/2,s:Math.min(1,Math.hypot(c.vx-a.vx,c.vy-a.vy)/VMAX*1.4)});if(a.id===0||c.id===0){const ob=a.id===0?c:a;const cl=k?-k.rv:0;const tc=cl>1?t-k.ov/cl:t;if(tc<ev.firstT-1e-9){ev.firstT=tc;ev.first=ob.id;ev.cr0=ev.cushionCue;if(rec){const cu=a.id===0?a:c;ev.hit={f:t*30,cx:cu.x,cy:cu.y,ox:ob.x,oy:ob.y,id:ob.id}}}}});
  if(rec&&t>=nextF){nextF+=FT;snap()}}
 if(rec)snap();return{B,ev,frames:fr,ids:B.map(b=>b.id),hit:ev.hit||null,fx:FXE||[]}}
/* ===== 規則判定 ===== */
const onTable=id=>G.balls.some(b=>b.id===id&&!b.in);
function ballOnDesc(){if(!SNK)return"";const on=snkOn();return on==="R"?"紅球":on==="C"?"彩球":SCN[on]+"球"}
function snkOn(){const reds=G.balls.some(b=>!b.in&&b.id>=1&&b.id<=15);if(reds)return G.needColor?"C":"R";if(G.needColor)return"C";for(let id=16;id<=21;id++)if(onTable(id))return id;return 21}
function legalFirst(s){if(SNK){if((G.fbNom||0)>0)return[G.fbNom];const on=snkOn();const L=G.balls.filter(b=>!b.in&&b.id&&(on==="R"?b.id<=15:on==="C"?b.id>=16:b.id===on));return L.map(b=>b.id)}
 if(PM==="9"){const L=G.balls.filter(b=>!b.in&&b.id).map(b=>b.id);return L.length?[Math.min(...L)]:[]}
 const g=G.grp[s],own=G.balls.filter(b=>!b.in&&b.id&&b.id!==8&&(g==="S"?b.id<8:g==="T"?b.id>8:true)).map(b=>b.id);if(g&&!own.length)return[8];return own}
function inArea(area,x,y){if(x<BR||x>TW-BR||y<BR||y>TL-BR)return false;if(area==="kitchen")return y>=HEAD_Y;if(area==="D")return y>=BAULK&&Math.hypot(x-TW/2,y-BAULK)<=DR;return true}
function freeAt(x,y,skip){return!G.balls.some(b=>!b.in&&b.id!==skip&&Math.hypot(b.x-x,b.y-y)<2*BR+.05)}
function spotBall(id,pref){let p=pref;const tryP=(x,y)=>freeAt(x,y,id)?[x,y]:null;let r=tryP(p[0],p[1]);if(!r&&SNK){for(let k=21;k>=16;k--){r=tryP(SPOT[k][0],SPOT[k][1]);if(r)break}}if(!r){for(let d=0;d<TL&&!r;d+=.5){r=tryP(p[0],p[1]+(PM==="s"?-d:-d))||tryP(p[0],p[1]+d)}}const b=G.balls.find(q=>q.id===id);b.in=false;b.x=rnd(r[0]);b.y=rnd(r[1])}
function fixOverlap(){const B=G.balls.filter(b=>!b.in);const lo=BR+.02;for(let it=0;it<80;it++){let moved=false;for(const b of B){let x=Math.max(lo,Math.min(TW-lo,b.x)),y=Math.max(lo,Math.min(TL-lo,b.y));const qx=Math.min(x,TW-x),qy=Math.min(y,TL-y);if(qx+qy<MC+BR*.4){const d=MC+BR*.4-(qx+qy);x+=(x<TW/2?1:-1)*d/2;y+=(y<TL/2?1:-1)*d/2}if(qx<BR+1&&Math.abs(y-TL/2)<MSD+BR){x=x<TW/2?BR+1:TW-BR-1}if(x!==b.x||y!==b.y){b.x=x;b.y=y;moved=true}}
 for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],c=B[j];let dx=c.x-a.x,dy=c.y-a.y,d=Math.hypot(dx,dy);const need=2*BR+.04;if(d<need){if(d<1e-6){dx=1;dy=0;d=1}const ov=(need-d)/2+.001;/* 母球以外的球照常推，母球也推 */a.x-=dx/d*ov;a.y-=dy/d*ov;c.x+=dx/d*ov;c.y+=dy/d*ov;moved=true}}if(!moved)break}B.forEach(b=>{b.x=rnd(b.x);b.y=rnd(b.y)})}
function parseShot(v){const m=/^shot:(-?[\d.]+|n),(-?[\d.]+|n),(-?[\d.]+),([\d.]+),(-?[\d.]+),(-?[\d.]+)$/.exec(v);if(!m)return null;return{cx:m[1]==="n"?null:+m[1],cy:m[2]==="n"?null:+m[2],ang:+m[3],pow:Math.max(.02,Math.min(1,+m[4])),sa:Math.max(-1,Math.min(1,+m[5])),sb:Math.max(-1,Math.min(1,+m[6]))}}
function shotStr(o){return"shot:"+(o.cx==null?"n":o.cx.toFixed(2))+","+(o.cy==null?"n":o.cy.toFixed(2))+","+o.ang.toFixed(4)+","+o.pow.toFixed(3)+","+(o.sa||0).toFixed(2)+","+(o.sb||0).toFixed(2)}
/* ===== 8 號球指定袋口 ===== */
function need8(s){return PM==="8"&&!G.brk&&!!G.grp[s]&&onTable(8)&&!G.balls.some(b=>!b.in&&b.id&&b.id!==8&&(G.grp[s]==="S"?b.id<8:b.id>8))}
function pkIdx(x,y){let k=0,bd=1e9;POCKETS.forEach((P,i)=>{const d=Math.hypot(P[0]-x,P[1]-y);if(d<bd){bd=d;k=i}});return k}
/* 依畫面上的實際位置命名，換邊或旋轉都不會錯 */
function pkName(k){const Q=POCKETS.map(P=>{try{return pocketScr(P)}catch(_){return[P[0],P[1]]}}),xs=Q.map(q=>q[0]),ys=Q.map(q=>q[1]),w=Math.max(...xs)-Math.min(...xs)||1,h=Math.max(...ys)-Math.min(...ys)||1,fx=(Q[k][0]-Math.min(...xs))/w,fy=(Q[k][1]-Math.min(...ys))/h;return(fx<.3?"左":fx>.7?"右":"中")+(fy<.3?"上":fy>.7?"下":"中")+"袋"}
let C8ASK=-1;function c8Ask(){showMsg("指定袋口","你的球都打完了，請指定 8 號球要打進哪個袋口。打進其他袋口判負。",[0,1,2,3,4,5].map(k=>({k,q:pocketScr(POCKETS[k])})).sort((a,b)=>Math.round((a.q[1]-b.q[1])/20)||a.q[0]-b.q[0]).map(x=>({t:pkName(x.k),f:()=>userSpecial("c8:"+x.k)})));const g=$("msg").querySelector(".btns");g.style.display="grid";g.style.gridTemplateColumns="1fr 1fr";g.querySelectorAll("button").forEach(b=>b.style.whiteSpace="nowrap")}
function c8AskMaybe(){if(G.over||!canActNow()||!need8(G.turn)||(G.c8==null?-1:G.c8)>=0||C8ASK===G.moveNo||G.trace&&typeof KANIM!=="undefined"&&KANIM)return;C8ASK=G.moveNo;c8Ask()}
function c8Mark(r){if(PM!=="8"||G.over||G.c8==null||G.c8<0)return;const[x,y]=pocketScr(POCKETS[G.c8]);ctx.save();ctx.strokeStyle="#fde047";ctx.lineWidth=3.5;ctx.beginPath();ctx.arc(x,y,Math.max(12,MC*KG.k*.95),0,7);ctx.stroke();ctx.fillStyle="#fde047";ctx.font="900 12px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("8",x,y);ctx.restore()}
/* ===== 司諾克：犯規後由對方選擇 ===== */
function raPoss(){let r=G.balls.filter(b=>!b.in&&b.id>=1&&b.id<=15).length,v=r*8;for(let id=16;id<=21;id++)if(onTable(id))v+=SVAL(id);return v}
let RAASK=-1;function raAskMaybe(){if((G.ra||0)<1||G.over||mySeat()!==G.turn||autoOn()||RAASK===G.moveNo)return;RAASK=G.moveNo;const L=[{t:"由我接打",pri:1,f:()=>userSpecial("ra:play")},{t:"要對方再打",f:()=>userSpecial("ra:again")}];if(G.ra===2)L.push({t:"復原球位，對方重打",f:()=>userSpecial("ra:rest")});showMsg("對方犯規",(G.ra===2?"對方沒有先碰到目標球，判為無意識救球（Miss）。":"")+"請選擇接下來由誰擊球。",L);const g=$("msg").querySelector(".btns");g.style.display="grid";g.style.gridTemplateColumns="1fr";g.querySelectorAll("button").forEach(b=>b.style.whiteSpace="nowrap")}
function applyRa(s,v){if(G.over||s!==G.turn||(G.ra||0)<1)return false;if(v==="ra:rest"&&G.ra!==2)return false;const F=G.fo,by=1-s;G.moveNo++;G.ra=0;if(v==="ra:play"){G.raN=0;G.ann=SEATN[s]+"接打";G.annMv=G.moveNo;return true}
 G.turn=by;G.fb=0;G.fbNom=-1;G.raN=(G.raN||0)+1;if(v==="ra:rest"){G.balls.forEach(b=>{const q=F.b.find(x=>x[0]===b.id);b.x=q[1];b.y=q[2];b.in=!!q[3]});G.needColor=F.nc;G.bih=F.bih;G.ann="球位復原，"+SEATN[by]+"重打"}else{G.ann="要求"+SEATN[by]+"再打"}G.trace=null;G.annMv=G.moveNo;return true}
function specialAsk(){if(typeof G==="undefined"||!G)return null;if((G.ra||0)>0)return"ra";if((G.po||0)===2)return"po";if(SNK&&(G.fb||0)===1&&!((G.fbNom||0)>0))return"fb";return null}
/* 套用模擬結果到球桌 */
function snkSnookered(){if(!SNK)return false;const c=cueBall();if(!c||c.in)return false;const on=snkOn();const T=G.balls.filter(b=>!b.in&&b.id&&(on==="R"?b.id<=15:on==="C"?b.id>=16:b.id===on));if(!T.length)return false;
 const blockedBy=(t,side,notOnOnly)=>{const dx=t.x-c.x,dy=t.y-c.y,d=Math.hypot(dx,dy)||1,px=-dy/d,py=dx/d,ex=t.x+px*BR*side,ey=t.y+py*BR*side;const L2=(ex-c.x)**2+(ey-c.y)**2||1;for(const b of G.balls){if(b.in||b.id===0||b.id===t.id)continue;if(notOnOnly&&T.some(x=>x.id===b.id))continue;let u=((b.x-c.x)*(ex-c.x)+(b.y-c.y)*(ey-c.y))/L2;if(u<0||u>1)continue;if(Math.hypot(b.x-(c.x+(ex-c.x)*u),b.y-(c.y+(ey-c.y)*u))<2*BR-.05)return true}return false};
 const avail=t=>Math.hypot(t.x-c.x,t.y-c.y)<=2*BR+.15||(!blockedBy(t,1,false)&&!blockedBy(t,-1,false));
 if(T.some(avail))return false;
 return T.some(t=>blockedBy(t,1,true)||blockedBy(t,-1,true))}
function applySpecial(s,v){syncGeom();{if(v.startsWith("ra:"))return applyRa(s,v);if((G.ra||0)>0&&!v.startsWith("bsc:"))return false;const c=/^c8:([0-5])$/.exec(v);if(c){if(G.over||s!==G.turn||!need8(s))return false;G.c8=+c[1];G.moveNo++;G.ann=SEATN[s]+"指定 8 號球進"+pkName(G.c8);G.annMv=G.moveNo;return true}const m=/^bsc:([\d.]+)$/.exec(v);if(m){const f=Math.round(+m[1]*100)/100;if(!bsOK(f))return false;/* 立即生效：還沒擊球就重擺，打到一半則就地把重疊的球推開 */G.bsc=f;G.bscNext=0;syncGeom();if(G.shots===0&&!G.over){const c0=cueBall();const B=rack();const cb=B.find(b=>b.id===0);if(c0&&!c0.in){cb.x=c0.x;cb.y=c0.y}G.balls=B}fixOverlap();return true}}if(v.startsWith("fb:")){const id=+v.slice(3);if(G.over||s!==G.turn||!SNK||(G.fb||0)!==1||!(id>0)||!onTable(id))return false;G.fbNom=id;G.moveNo++;G.ann="自由球指定："+(id<=15?"紅球":SCN[id]+"球");G.annMv=G.moveNo;return true}
 if(SNK&&(G.fb||0)===1&&!((G.fbNom||0)>0))return false;
 if(v==="po:declare"){if(G.over||s!==G.turn||PM!=="9"||(G.po||0)!==0||G.shots!==1)return false;G.po=1;G.poBy=s;G.moveNo++;G.ann="宣告推桿（Push-out）";G.annMv=G.moveNo;return true}if(v==="po:accept"||v==="po:pass"){if(G.over||s!==G.turn||(G.po||0)!==2)return false;G.po=0;G.moveNo++;if(v==="po:pass"){G.turn=G.poBy;G.ann="交還擊球"}else G.ann="接打";G.annMv=G.moveNo;G.poBy=-1;return true}if((G.po||0)===2)return false;if(G.over||s!==G.turn)return false;const o=parseShot(v);if(!o)return false;if(G.bih){if(o.cx==null){const c=cueBall();o.cx=c.x;o.cy=c.y}if(!inArea(G.bih,o.cx,o.cy)||!freeAt(o.cx,o.cy,0))return false}else{o.cx=null;o.cy=null}
 const call8=need8(s)?(G.c8==null?-1:G.c8):-2;const fo0=SNK&&!SIMQUIET?{b:G.balls.map(b=>[b.id,b.x,b.y,b.in?1:0]),nc:G.needColor,bih:G.bih,sn:snkSnookered()}:null;G.c8=-1;const before=new Set(G.balls.filter(b=>!b.in).map(b=>b.id)),lf=legalFirst(s),onBefore=SNK?snkOn():null;const ownBefore=PM==="8"&&G.grp[s]?G.balls.some(b=>!b.in&&b.id&&b.id!==8&&(G.grp[s]==="S"?b.id<8:b.id>8)):true;const R=simulate(G.balls,o,!SIMQUIET);
 R.B.forEach(b=>{const q=G.balls.find(x=>x.id===b.id);q.x=rnd(b.x);q.y=rnd(b.y);q.in=b.in});
 G.trace=SIMQUIET?null:{frames:R.frames,ids:R.ids,hit:R.hit,fx:R.fx||[]};if(!SIMQUIET)RESULT_DELAY=Math.round(R.frames.length/30/ASPD*1000)+1400;G.last=o;G.shots++;G.moveNo++;const ev=R.ev,o2=1-s,msg=[];let foul=false,keep=false,win=-1,why="",tieB=false;const brk0=G.brk;const cue=cueBall();
 ev.pots.forEach(id=>G.pot[s].push(id));
 if(SNK){const on=onBefore,pv=ev.pots.map(SVAL);let pen=0;const fv=ev.first>0?SVAL(ev.first):0,onV=on==="R"?1:on==="C"?(ev.first>=16?SVAL(ev.first):4):SVAL(on);
  const fbShot=(G.fbNom||0)>0,fbId=G.fbNom||-1;
  const inLegal=id=>id===fbId||(on==="R"?id<=15:on==="C"?id>=16:id===on);
  const bad=[];if(ev.scratch)bad.push("母球落袋");if(ev.first<0)bad.push("沒碰到球");else if(!inLegal(ev.first))bad.push("先碰到非目標球");
  const wrongPot=ev.pots.filter(id=>!inLegal(id));if(on==="C"&&ev.pots.filter(id=>id>15&&id!==fbId).length>1)bad.push("打進兩顆彩球");if(wrongPot.length)bad.push("打進非目標球");
  const redsLeft=()=>G.balls.some(b=>!b.in&&b.id>=1&&b.id<=15);
  if(bad.length){foul=true;pen=Math.max(4,onV,fv,...pv.concat([0]).map((x,i)=>x));G.sc[o2]+=pen;msg.push("犯規："+bad[0]);
   /* 彩球一律放回（除了已在依序階段且合法打進的） */ev.pots.filter(id=>id>15).forEach(id=>spotBall(id,SPOT[id]));G.needColor=false;
   if(typeof on==="number"&&on===21&&!redsLeft()&&!onTable(20)){win=G.sc[0]>G.sc[1]?0:G.sc[1]>G.sc[0]?1:o2;why="黑球階段犯規"}}
  else if(ev.pots.length){const fbVal=on==="R"?1:on==="C"?(fbId>=16?SVAL(fbId):1):SVAL(on);const pts=ev.pots.reduce((a,id)=>a+(id===fbId?fbVal:SVAL(id)),0);G.sc[s]+=pts;keep=true;
   if(fbShot)msg.push("自由球得分 "+pts+" 分");
   if(on==="R"){G.needColor=true;ev.pots.filter(id=>id>15).forEach(id=>spotBall(id,SPOT[id]))}
   else if(on==="C"){G.needColor=false;ev.pots.filter(id=>id>15).forEach(id=>spotBall(id,SPOT[id]))}
   else{G.needColor=false;if(fbShot&&fbId>15&&fbId!==on)spotBall(fbId,SPOT[fbId]);
    if(on===21&&(ev.pots.includes(21)||ev.pots.includes(fbId))){if(G.sc[0]===G.sc[1]){spotBall(21,SPOT[21]);tieB=true;keep=false;msg.push("同分，重擺黑球決勝，對方在 D 區擺球")}else{win=G.sc[0]>G.sc[1]?0:1;why="黑球落袋"}}}}
  else{G.needColor=false}
  if(fbShot){G.fb=0;G.fbNom=-1}
  if(foul&&!ev.scratch&&win<0&&snkSnookered()){G.fb=1;G.fbNom=-1;msg.push("母球被做斯諾克，對方獲得自由球")}
  if(foul&&win<0&&fo0){G.fo=fo0;G.ra=/沒碰到球|先碰到非目標球/.test(bad[0])&&!fo0.sn&&Math.abs(G.sc[0]-G.sc[1])<=raPoss()?2:1}else if(fo0)G.raN=0;
}
 else if(PM==="8"){const brk=G.brk;const has8=ev.pots.includes(8);const bad=[];
  if(ev.scratch)bad.push("母球落袋");if(ev.first<0)bad.push("沒碰到球");else if(!brk&&!lf.includes(ev.first))bad.push(G.grp[s]?"先碰到非己方球":"開放球局不可先碰 8 號球");
  if(!bad.length&&!ev.pots.length&&!ev.railAfter)bad.push("碰球後沒有球碰庫");if(brk&&!bad.length&&!ev.pots.length&&ev.objRail.size<4)bad.push("開球未達 4 顆球碰庫");
  foul=bad.length>0;if(foul)msg.push("犯規："+bad[0]);
  if(has8){if(brk){spotBall(8,FOOT);msg.push("開球打進 8 號球，放回置球點")}else if(!foul&&!ownBefore){const pp=ev.pp&&ev.pp[8];if(call8>=0&&pp&&pkIdx(pp[0],pp[1])!==call8){win=o2;why="8 號球沒有進指定的"+pkName(call8)}else{win=s;why="打進 8 號球"}}else{win=o2;why=foul?"打 8 號球時犯規":"提早打進 8 號球"}}
  if(win<0){const own=ev.pots.filter(id=>id!==8);if(!foul&&!brk&&!G.grp[s]&&own.length){const g=own[0]<8?"S":"T";G.grp[s]=g;G.grp[o2]=g==="S"?"T":"S";msg.push(SEATN[s]+"打"+(g==="S"?"全色 1–7":"花色 9–15"))}
   const mine=ev.pots.filter(id=>id!==8&&(brk||!G.grp[s]||(G.grp[s]==="S"?id<8:id>8)));if(!foul&&mine.length)keep=true;}
  G.brk=false}
 else{const brk=G.brk,low=lf[0],poShot=(G.po||0)===1;const bad=[];if(poShot){if(ev.scratch)bad.push("母球落袋")}else{if(ev.scratch)bad.push("母球落袋");if(ev.first<0)bad.push("沒碰到球");else if(ev.first!==low)bad.push("沒有先碰最小號 "+low+" 號球");if(!bad.length&&!ev.pots.length&&!ev.railAfter)bad.push("碰球後沒有球碰庫");if(brk&&!bad.length&&!ev.pots.length&&ev.objRail.size<4)bad.push("開球未達 4 顆球碰庫")}
  foul=bad.length>0;if(foul){msg.push("犯規："+bad[0]);G.fc[s]++;if(G.fc[s]>=3){win=o2;why="連續三次犯規"}}else G.fc[s]=0;
  if(ev.pots.includes(9)&&win<0){if(poShot){spotBall(9,FOOT);msg.push("推桿打進 9 號球，放回置球點")}else if(foul){spotBall(9,FOOT);msg.push("9 號球放回置球點")}else{win=s;why="打進 9 號球"}}
  if(win<0&&!foul&&ev.pots.length&&!poShot){keep=true}
  if(poShot){if(foul){G.po=0;G.poBy=-1}else{G.po=2;msg.push("推桿完成，由對手選擇接打或交還")}}
  G.brk=false}
 if(ev.scratch||foul){if(!SNK)G.bih=brk0&&ev.scratch?"kitchen":"any";else G.bih=ev.scratch?"D":null}else G.bih=null;if(tieB)G.bih="D";
 if(ev.scratch){const c=cueBall();c.in=false;let p=SNK?[TW/2,BAULK+DR*.5]:[TW/2,HEAD_Y+(TL-HEAD_Y)/2];if(!freeAt(p[0],p[1],0)){for(let d=1;d<60;d++){if(freeAt(p[0]+d,p[1],0)){p=[p[0]+d,p[1]];break}if(freeAt(p[0]-d,p[1],0)){p=[p[0]-d,p[1]];break}}}c.x=rnd(p[0]);c.y=rnd(p[1])}
 G.act[s]={txt:keep?"繼續擊球":"",c:"#fde68a"};G.ann=msg.join("，");G.annMv=G.moveNo;
 if(win>=0||why){endGame(win,why);return true}
 if(!keep)G.turn=o2;return true}
function endGame(w,why){G.over=true;G.lastWin=w;const delta=[0,0];if(w>=0){delta[w]=1;delta[1-w]=-1}delta.forEach((d,i)=>G.tot[i]+=d);if(!G.wn)G.wn=[0,0];G.gm=(G.gm||0)+1;if(w>=0)G.wn[w]++;G.score={win:w,delta,why,sc:G.sc.slice(),shots:G.shots,tot:G.tot.slice(),banner:w<0?"和局":SEATN[w]+" "+pName(w+1)+" 勝！"};G.result=w<0?"和局":SEATN[w]+"勝"}
function checkPlay(){return"請拉桿擊球"}function applyPlay(){return false}function canPass(){return false}function applyPass(){return false}
function grpName(s){const g=G.grp[s];return g==="S"?"全色":g==="T"?"花色":"未分組"}
function tagNote(s){if(SNK)return{t:G.sc[s]+" 分",c:"#fde68a"};if(PM==="9")return{t:"犯規 "+G.fc[s],c:"#fde68a"};return{t:grpName(s),c:"#fde68a"}}
function pubInfo(){return null}function centerView(){return{text:""}}
function pubState(){return{c8:G.c8==null?-1:G.c8,ra:G.ra||0,raN:G.raN||0,fo:G.fo||null,bsc:G.bsc,bscNext:G.bscNext,balls:G.balls,trace:G.trace,last:G.last,shots:G.shots,ann:G.ann,annMv:G.annMv,lastWin:G.lastWin,bih:G.bih,brk:G.brk,po:G.po||0,poBy:G.poBy==null?-1:G.poBy,fb:G.fb||0,fbNom:G.fbNom==null?-1:G.fbNom,grp:G.grp,fc:G.fc,sc:G.sc,needColor:G.needColor,breaker:G.breaker,pot:G.pot}}
function hintLabel(){return""}function moveToast(){return""}var RESULT_DELAY=1500;
function resultHTML(){const s=G.score;let h="<h3>本局結束</h3><div class='rwin'>"+esc(s.banner)+"</div><div class='rsub'>"+esc(s.why||"")+"</div><table class='rt'><tr><th></th>"+(SNK?"<th>得分</th>":"")+"<th>本局</th><th>累計</th></tr>";for(let i=0;i<2;i++){const d=s.delta[i];h+="<tr"+(d>0?" class='tot'":"")+"><td>"+SEATN[i]+" "+esc(pName(i+1))+"</td>"+(SNK?"<td>"+s.sc[i]+"</td>":"")+"<td style='color:"+(d>0?"#ff6b6b":"#4ade80")+";font-weight:800'>"+(d>0?"+":"")+d+"</td><td>"+(G.gm||0)+"</td></tr>"}return h+"</table><div class='rsub'>共 "+s.shots+" 桿。勝方得 1 分。</div>"}
/* ===== AI ===== */
function segClear(B,ax,ay,bx,by,skip,rad){const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1;for(const b of B){if(b.in||skip.includes(b.id))continue;let t=((b.x-ax)*dx+(b.y-ay)*dy)/L2;if(t<0||t>1)continue;const px=ax+dx*t,py=ay+dy*t;if(Math.hypot(b.x-px,b.y-py)<rad)return false}return true}
function aimP(P){return Math.abs(P[1]-TL/2)<1?[P[0]<TW/2?BR*.3:TW-BR*.3,TL/2]:P}
function potLines(B,cx,cy,targets){const out=[];for(const id of targets){const t=B.find(b=>b.id===id&&!b.in);if(!t)continue;for(const P of POCKETS){const AP=aimP(P);const px=AP[0]-t.x,py=AP[1]-t.y,pd=Math.hypot(px,py);const gx=t.x-px/pd*2*BR,gy=t.y-py/pd*2*BR;const ax=gx-cx,ay=gy-cy,ad=Math.hypot(ax,ay);if(ad<.5)continue;const cs=(ax*px+ay*py)/(ad*pd);if(cs<.2)continue;/* 中袋角度太斜進不去 */if(P[1]===TL/2&&Math.abs(px)/pd<.45)continue;if(!segClear(B,cx,cy,gx,gy,[0,id],2*BR-.05)||!segClear(B,t.x,t.y,AP[0],AP[1],[0,id],2*BR-.05))continue;{const q=cs*cs/(1+(ad+pd)/250);/* 司洛克打彩球：依分數高低加權，黑 7 > 粉紅 6 > … */const w=SNK&&id>15?.35+.65*SVAL(id)/7:1;out.push({id,P,ang:Math.atan2(ay,ax),d1:ad,d2:pd,cs,q0:q,q:q*w})}}}return out}
/* 局面評估：
   ・自己續桿：看母球停點對下一顆球的進球難易（走位），deep 時再實際模擬下一桿能否進。
   ・換對手：看對手從母球停點能否輕鬆進球；對手被「做死」（打不到合法球的直線）加分＝安全球。 */
function lineFree(B,cx,cy,lf){for(const id of lf){const t=B.find(b=>b.id===id&&!b.in);if(t&&segClear(B,cx,cy,t.x,t.y,[0,id],2*BR-.05))return true}return false}
function nextPotProb(s){const c=cueBall();const lf=legalFirst(s);const L=potLines(G.balls,c.x,c.y,lf).sort((a,b)=>b.q-a.q).slice(0,2);let best=0;for(const pl of L){const need=Math.sqrt(2*MU_R*GR*(pl.d1*1.7+pl.d2/(pl.cs*pl.cs+.2)))/VMAX;const o={ang:pl.ang,pow:Math.min(1,need*1.8+.04),sa:0,sb:0};let ok=0;for(const da of[0,.003,-.003]){const S2=snapG();const n0=G.pot[s].length,sc0=G.sc[s];o.ang=pl.ang+da;if(applySpecialSim(s,o)&&!G.over&&G.turn===s&&(SNK?G.sc[s]>sc0:G.pot[s].length>n0))ok++;else if(G.over&&G.score&&G.score.win===s)ok++;restoreG(S2)}best=Math.max(best,ok/3)}return best}
function blackProb(s){const c=cueBall();const L=potLines(G.balls,c.x,c.y,[21]).sort((a,b)=>b.q-a.q).slice(0,1);let ok=0;for(const pl of L){const need=Math.sqrt(2*MU_R*GR*(pl.d1*1.7+pl.d2/(pl.cs*pl.cs+.2)))/VMAX;for(const da of[0,.003,-.003]){const S2=snapG(),sc0=G.sc[s];if(applySpecialSim(s,{ang:pl.ang+da,pow:Math.min(1,need*1.8+.04),sa:0,sb:0})&&G.sc[s]>=sc0+7)ok++;restoreG(S2)}}return ok/3}
function scoreShot(s,o,deep){const S=snapG();const ok=applySpecialSim(s,o);let v;if(!ok){restoreG(S);return-1e9}
 if(G.over){v=G.score.win===s?1e5:G.score.win<0?0:-1e5}else{const mine=G.turn===s;const c=cueBall();const lf=legalFirst(G.turn);const L=potLines(G.balls,c.x,c.y,lf);const best=L.reduce((a,b)=>Math.max(a,b.q),0);
  v=SNK?15*((G.sc[s]-G.sc[1-s])-(S.sc[s]-S.sc[1-s])):0;
  /* 犯規本身再扣分（司洛克沒有實作「未擊中須重打」規則，避免 AI 故意犯規做球） */if(/犯規/.test(G.ann))v-=SNK?70:25;
  if(SNK){const cp=G.pot[s].slice(S.pot[s].length).filter(id=>id>15);if(cp.length&&!/犯規/.test(G.ann))v+=12*SVAL(cp[0])}
  if(mine){/* 母球貼庫或太貼近下一顆球都不好打 */const rd=Math.min(c.x,TW-c.x,c.y,TL-c.y)-BR;if(rd<1.2)v-=12;let nd=1e9;for(const id of lf){const t=G.balls.find(b=>b.id===id&&!b.in);if(t)nd=Math.min(nd,Math.hypot(t.x-c.x,t.y-c.y))}if(nd<3*BR)v-=10;
   v+=(SNK?40:70)+best*90+Math.min(L.length,4)*4;
   /* 司洛克：打進紅球後，母球要停在能打黑球（其次粉紅、藍）的位置，才能紅黑連續得分 */if(SNK&&G.needColor){const qq=id=>L.filter(l=>l.id===id).reduce((m,l)=>Math.max(m,l.q0),0);v+=130*qq(21)+50*qq(20)+20*qq(19);if(deep&&qq(21)>0)v+=60*blackProb(s)}if(!SNK)v+=(G.pot[s].length-S.pot[s].length)*6;if(deep)v+=70*nextPotProb(s)}
  else{const oq=G.bih?.95:best;v-=oq*110+Math.min(L.length,4)*5+(G.bih?(SNK?15:60):0);if(!G.bih&&!lineFree(G.balls,c.x,c.y,lf))v+=SNK?35:45;
   /* 8 號球：對手剩越多球越好；把自己的球留在袋口附近也有利 */}}
 restoreG(S);return v}
function snapG(){return{c8:G.c8==null?-1:G.c8,ra:G.ra||0,raN:G.raN||0,fo:G.fo||null,balls:G.balls.map(b=>Object.assign({},b)),bih:G.bih,brk:G.brk,po:G.po||0,poBy:G.poBy==null?-1:G.poBy,fb:G.fb||0,fbNom:G.fbNom==null?-1:G.fbNom,grp:G.grp.slice(),fc:G.fc.slice(),sc:G.sc.slice(),needColor:G.needColor,turn:G.turn,over:G.over,score:G.score,tot:G.tot.slice(),wn:(G.wn||[0,0]).slice(),gm:G.gm||0,pot:G.pot.map(x=>x.slice()),result:G.result,lastWin:G.lastWin,trace:G.trace,last:G.last,shots:G.shots,moveNo:G.moveNo,act:G.act.slice(),ann:G.ann,annMv:G.annMv}}
function restoreG(S){Object.assign(G,S)}
let SIMQUIET=false;function applySpecialSim(s,o){SIMQUIET=true;try{return applySpecial(s,shotStr(o))}finally{SIMQUIET=false}}
function cuePlacements(s){const area=G.bih;const out=[];const lf=legalFirst(s);const B=G.balls.filter(b=>b.id!==0);for(const id of lf){const t=B.find(b=>b.id===id&&!b.in);if(!t)continue;for(const P of POCKETS){const AP=aimP(P);const px=AP[0]-t.x,py=AP[1]-t.y,pd=Math.hypot(px,py);const gx=t.x-px/pd*2*BR,gy=t.y-py/pd*2*BR;for(const dist of[18,32,50])for(const off of[0,.35,-.35]){const a=Math.atan2(-py,-px)+off,cx=gx+Math.cos(a)*dist,cy=gy+Math.sin(a)*dist;if(!inArea(area,cx,cy)||!freeAt(cx,cy,0))continue;out.push([cx,cy])}}}
 if(area==="D"||area==="kitchen"||!out.length){for(let k=0;k<10;k++){let x,y;if(area==="D"){const a=Math.PI*Math.random(),r=DR*Math.random();x=TW/2+Math.cos(a)*r;y=BAULK+Math.sin(a)*r}else if(area==="kitchen"){x=BR+Math.random()*(TW-2*BR);y=HEAD_Y+Math.random()*(TL-HEAD_Y-BR)}else{x=BR+Math.random()*(TW-2*BR);y=BR+Math.random()*(TL-2*BR)}if(inArea(area,x,y)&&freeAt(x,y,0))out.push([x,y])}}
 return shuf(out).slice(0,14)}
function candShots(s,cx,cy){const lf=legalFirst(s),B=G.balls;
 if(G.brk&&!SNK){const L=[];const t=B.find(b=>b.id===(PM==="9"?1:B.filter(q=>q.id).sort((a,b)=>b.y-a.y)[0].id));const a=Math.atan2(t.y-cy,t.x-cx);for(const e of[-.004,0,.004])L.push({ang:a+e,pow:.96,sa:0,sb:-.1});return L}
 /* 進球線：依難易排序，分批產生（先每條線的基本桿，再加旋轉、力道變化），確保每條可進的線都會被模擬到 */const PL=potLines(B,cx,cy,lf).sort((a,b)=>b.q-a.q).slice(0,10);const P1=[],P2=[],P3=[];
 for(const pl of PL.slice(0,6)){const need=Math.sqrt(2*MU_R*GR*(pl.d1*1.7+pl.d2/(pl.cs*pl.cs+.2)))/VMAX,pw=m=>Math.min(1,need*m+.04);P1.push({ang:pl.ang,pow:pw(1.8),sa:0,sb:0,pl});
  /* 走位：不同擊球點（高低桿、左右塞）× 不同力道 */for(const m of[1.3,1.8,2.6,3.4])for(const sb of[0,.45,-.5,.85,-.85]){if(m===1.8&&sb===0)continue;(Math.abs(sb)<.6&&m<3?P2:P3).push({ang:pl.ang,pow:pw(m),sa:0,sb,pl})}for(const sa of[.55,-.55])for(const sb of[0,.45,-.5])(sb===0?P2:P3).push({ang:pl.ang,pow:pw(1.8),sa,sb,pl})}
 /* 安全球／解球：薄厚不同的擦撞 × 力道 × 低桿 */const S=[];for(const id of lf){const t=B.find(b=>b.id===id&&!b.in);if(!t)continue;const a0=Math.atan2(t.y-cy,t.x-cx),d=Math.hypot(t.x-cx,t.y-cy);for(const off of[0,.3,-.3,.8,-.8,1.3,-1.3,1.8,-1.8]){const a=a0+Math.asin(Math.max(-.99,Math.min(.99,off*BR/d)));for(const pw of[.14,.24,.38,.56])for(const sb of[0,-.5])S.push({ang:a,pow:pw,sa:0,sb})}}
 if(S.length+P1.length<12)for(let k=0;k<16;k++)S.push({ang:Math.random()*6.283,pow:.35+Math.random()*.5,sa:0,sb:0});
 const K=kickCands(s,cx,cy,lf,PL);return P1.concat(K.slice(0,8),shuf(P2),K.slice(8),shuf(S).slice(0,P1.length?30:70),shuf(P3))}
/* 估值時考慮出桿誤差：對前幾名候選再加入方向／力道擾動重算，挑「誤差下仍能進」的穩定桿 */
/* ===== 一顆星／兩顆星（母球先吃庫再撞子球）=====
 用鏡射法求初始方向，再以實際物理模擬（含庫邊恢復係數與摩擦）做黃金分割搜尋修正角度：
 進球目標＝讓子球最接近袋口；解球目標＝讓母球確實撞到子球。 */
const KRL=[[0,BR],[0,null],[1,BR],[1,null]];
function railLines(){return[["x",BR],["x",TW-BR],["y",BR],["y",TL-BR]]}
function mirror(p,L){return L[0]==="x"?[2*L[1]-p[0],p[1]]:[p[0],2*L[1]-p[1]]}
function kickSearch(cx,cy,t,P,a0,pow,sb){const B2=[{id:0,x:cx,y:cy,in:false},{id:t.id,x:t.x,y:t.y,in:false}];const AP=P?aimP(P):null;const f=a=>{const R=simulate(B2,{cx,cy,ang:a,pow,sa:0,sb,probe:{id:t.id,px:AP?AP[0]:null,py:AP?AP[1]:null}},false,5);if(R.ev.first!==t.id)return 200+R.ev.dc;if(!P)return 0;if(R.ev.pots.includes(t.id)&&R.ev.dp<MC*1.6)return 0;return R.ev.dp+2};
 let lo=a0-.06,hi=a0+.06;/* 先粗掃找到能撞到子球的區間，再黃金分割 */let bestA=a0,bf=f(a0);for(let k=-4;k<=4;k++){if(!k)continue;const a=a0+k*.012,v=f(a);if(v<bf){bf=v;bestA=a}}if(bf===0)return{ang:bestA,err:0};if(bf>=200)return null;lo=bestA-.012;hi=bestA+.012;const gr=.618;let x1=hi-gr*(hi-lo),x2=lo+gr*(hi-lo),f1=f(x1),f2=f(x2);for(let i=0;i<11;i++){if(Math.min(f1,f2)===0)break;if(f1<f2){hi=x2;x2=x1;f2=f1;x1=hi-gr*(hi-lo);f1=f(x1)}else{lo=x1;x1=x2;f1=f2;x2=lo+gr*(hi-lo);f2=f(x2)}}const a=f1<f2?x1:x2,v=Math.min(f1,f2,bf);return{ang:v===bf?bestA:a,err:v}}
function kickCands(s,cx,cy,lf,PL){const out=[];const B=G.balls;const direct=new Set(PL.map(p=>p.id));const tasks=[];
 for(const id of lf){const t=B.find(b=>b.id===id&&!b.in);if(!t)continue;const blocked=!segClear(B,cx,cy,t.x,t.y,[0,id],2*BR-.05);
  /* 進球：子球到袋口要通，但母球直線被擋或沒有直接進球線時才用庫邊 */if(!direct.has(id)||blocked)for(const P of POCKETS){if(!segClear(B,t.x,t.y,P[0],P[1],[0,id],2*BR-.05))continue;const px=P[0]-t.x,py=P[1]-t.y,pd=Math.hypot(px,py);const g=[t.x-px/pd*2*BR,t.y-py/pd*2*BR];for(const r of railLines()){const m=mirror(g,r);tasks.push({t,P,m,L:Math.hypot(m[0]-cx,m[1]-cy)+pd,n:1})}const RL=railLines();for(let i=0;i<4;i++)for(let j=0;j<4;j++){if(i===j||RL[i][0]===RL[j][0])continue;const m=mirror(mirror(g,RL[j]),RL[i]);tasks.push({t,P,m,L:Math.hypot(m[0]-cx,m[1]-cy)+pd,n:2})}}
  /* 解球：被做死時用一顆星／兩顆星碰到合法球 */if(blocked){const RL=railLines();for(const r of RL){const m=mirror([t.x,t.y],r);tasks.push({t,P:null,m,L:Math.hypot(m[0]-cx,m[1]-cy),n:1})}for(let i=0;i<4;i++)for(let j=0;j<4;j++){if(i===j||RL[i][0]===RL[j][0])continue;const m=mirror(mirror([t.x,t.y],RL[j]),RL[i]);tasks.push({t,P:null,m,L:Math.hypot(m[0]-cx,m[1]-cy),n:2})}}}
 tasks.sort((a,b)=>(a.L+a.n*60+(a.P?0:150))-(b.L+b.n*60+(b.P?0:150)));
 for(const k of tasks.slice(0,KMAX)){const need=Math.sqrt(2*MU_R*GR*k.L*1.5)/VMAX/Math.pow(.86,k.n);const pow=Math.min(1,need*1.7+.06);const a0=Math.atan2(k.m[1]-cy,k.m[0]-cx);const r=kickSearch(cx,cy,k.t,k.P,a0,pow,0);if(!r)continue;if(k.P&&r.err>.5)continue;out.push({ang:r.ang,pow,sa:0,sb:0,kick:k.n});if(k.P)out.push({ang:r.ang,pow:Math.min(1,pow*1.25),sa:0,sb:0,kick:k.n})}
 return out}
let KMAX=10;
function aiBest(s,n,refine,deep){const c=cueBall();const places=G.bih?cuePlacements(s):[[null,null]];const all=[];
 for(const P of places){const cx=P[0]==null?c.x:P[0],cy=P[1]==null?c.y:P[1];let C=candShots(s,cx,cy);C=C.slice(0,Math.max(8,Math.ceil(n/places.length)));for(const o of C){o.cx=P[0]==null?null:P[0];o.cy=P[1]==null?null:P[1];o.v=scoreShot(s,o);all.push(o)}}
 if(!all.length)return null;all.sort((a,b)=>b.v-a.v);const e=.0012;
 /* 前幾名：實際模擬下一桿（走位）＋極小擾動檢查，避免只差一點就不進的險球 */const top=all.slice(0,deep?26:10);for(const o of top){o.vd=scoreShot(s,o,true);let sum=0;for(const da of[e,-e])sum+=scoreShot(s,Object.assign({},o,{ang:o.ang+da}));o.r=.5*o.vd+.5*(sum/2+(o.vd-o.v))}
 let best=null;for(const o of top)if(!best||o.r>best.r)best=o;
 /* 走位微調：在最佳桿附近細調力道與擊球點，找母球停點最好的組合 */if(refine){for(let it=0;it<refine;it++){let imp=false;const nb=[];for(const m of[.9,.95,1.05,1.1])nb.push({pow:Math.max(.03,Math.min(1,best.pow*m))});for(const d of[.2,-.2])nb.push({sb:Math.max(-1,Math.min(1,(best.sb||0)+d))});for(const d of[.3,-.3])nb.push({sa:Math.max(-1,Math.min(1,(best.sa||0)+d))});
  for(const ch of nb){const q=Object.assign({},best,ch);q.vd=scoreShot(s,q,true);let sum=0;for(const da of[e,-e])sum+=scoreShot(s,Object.assign({},q,{ang:q.ang+da}));q.r=.5*q.vd+.5*sum/2;if(q.r>best.r+.5){best=q;imp=true}}if(!imp)break}}
 const b=Object.assign({},best);delete b.pl;return b}
/* AI 不加刻意誤差，出桿精確；等級差別在搜尋量與走位微調深度 */
/* AI 準確度：1 尚可（略有出桿誤差、搜尋較少）／2 準確（極小誤差）／3 精準（無誤差、走位細調最深） */
function gaussErr(sg){if(!sg)return 0;const u=Math.random()||1e-9;return Math.sqrt(-2*Math.log(u))*Math.cos(6.283185307179586*Math.random())*sg}
function aiIntent(s){if((G.ra||0)>0){const ra=G.ra;G.ra=0;const b=aiBest(s,160,0);G.ra=ra;return{a:"sp",v:b&&b.v>20||(G.raN||0)>=3?"ra:play":ra===2?"ra:rest":"ra:again"}}const o=aiIntent0(s);if(need8(s)&&(G.c8==null?-1:G.c8)<0&&o){const q=parseShot(o.v);let k=-1;if(q){const p=simulate(G.balls,q,false).ev.pp;if(p&&p[8])k=pkIdx(p[8][0],p[8][1])}if(k<0){const c=cueBall(),L=potLines(G.balls,c.x,c.y,[8]).sort((a,b)=>b.q-a.q)[0];const e=G.balls.find(b=>b.id===8);k=L&&L.P?POCKETS.indexOf(L.P):pkIdx(e.x,e.y);if(k<0)k=0}return{a:"sp",v:"c8:"+k}}return o}
function aiIntent0(s){syncGeom();if(SNK&&(G.fb||0)===1&&!((G.fbNom||0)>0)){const c=cueBall();const all=G.balls.filter(b=>!b.in&&b.id).map(b=>b.id);const L=potLines(G.balls,c.x,c.y,all);const cand=[...new Set(L.sort((a,b)=>b.q-a.q).map(x=>x.id))].slice(0,4);if(!cand.length){all.sort((a,b)=>{const A=G.balls.find(x=>x.id===a),B=G.balls.find(x=>x.id===b);return Math.hypot(A.x-c.x,A.y-c.y)-Math.hypot(B.x-c.x,B.y-c.y)});cand.push(...all.slice(0,3))}let bestId=cand[0],bestV=-1e18;for(const id of cand){G.fbNom=id;const b=aiBest(s,160,0);const v=b?b.v:-1e9;if(v>bestV){bestV=v;bestId=id}}G.fbNom=-1;return{a:"sp",v:"fb:"+bestId}}if(PM==="9"&&(G.po||0)===2&&G.turn===s){G.po=0;const eb=aiBest(s,160,0);G.po=2;return{a:"sp",v:eb&&eb.v>25?"po:accept":"po:pass"}}const lv=+(typeof aiLevel==="function"?aiLevel():2)||2;const MX=typeof autoOn==="function"&&autoOn()&&s===mySeat();/* 托管：不擇手段取最高分——最大搜尋量、最深走位微調、零誤差 */const b=aiBest(s,MX?700:[0,90,220,360][lv]||220,MX?8:[0,0,2,4][lv]||2,MX);if(PM==="9"&&(G.po||0)===0&&G.shots===1&&G.turn===s&&(!b||b.v<20))return{a:"sp",v:"po:declare"};if(!b){const c=cueBall();return{a:"sp",v:shotStr({cx:G.bih?c.x:null,cy:G.bih?c.y:null,ang:-1.57,pow:.5,sa:0,sb:0})}}const D=MX?null:({1:[.010,.12,.04],2:[.0025,.05,.005],3:[.0006,.015,0]}[lv]||[.0025,.05,.005]);if(D){if(Math.random()<D[2]){b.ang+=(Math.random()-.5)*.10;b.pow=Math.max(.05,Math.min(1,b.pow*(.55+Math.random()*.9)))}else{b.ang+=gaussErr(D[0]);b.pow=Math.max(.03,Math.min(1,b.pow*(1+gaussErr(D[1]))))}}return{a:"sp",v:shotStr(b)}}
function hintList(s){syncGeom();const b=aiBest(s,260,3);return b?[b]:[]}
function winRates(){return null}

const KIT_PRE="pl"+PM;const SKEYS=["1","2","3","4","5","6"].slice(0,Math.max(4,NSEAT));const RULE_TXT=({"8":"<b>8 號球規則（WPA 國際標準）</b><br>・母球放在開球線後開球；開球須有球進袋，或至少 4 顆子球碰庫，否則犯規。開球打進 8 號球會放回置球點。<br>・開球後為開放球局；之後第一位合法打進球的人，依打進的球決定打全色（1–7）或花色（9–15）。開放球局不可先碰 8 號球。<br>・每桿須先碰到自己的球，碰球後須有球進袋或有球碰庫。<br>・合法打進自己的球可繼續擊球，否則換人。<br>・犯規（母球落袋、先碰錯球、沒碰到球、碰球後無球碰庫）由對方取得自由球，可把母球擺在檯面任意位置；開球時母球落袋則擺在開球線後。<br>・自己的球全部打完後，合法打進 8 號球獲勝；提早打進 8 號球或打 8 號球時犯規判負。<br>・指定袋口：輪到打 8 號球時，要先指定進哪個袋口（球桌上會畫黃圈，可按「指定袋口」更改；用 AI 點選擊球時以點選的袋口為準）。打進其他袋口判負。其他球不必指定。<br><b>操作</b><br>・瞄準：在母球後方輕點一下，球桿就從手指這一側指向母球（出球方向＝手指→母球）。輪到你時會先預設瞄準最近的目標球。<br>・細調：在球桌上按住慢慢拖曳，球桿會依手指移動細膩旋轉（離母球越遠越細、拖得快才轉得快）；或按 ↺ ↻ 鈕每次轉 0.03°，按住不放會逐漸加快。目前方向角度顯示在按鈕上方。<br>・力道：拖曳底部的力道條設定。<br>・出桿：按「擊球」按鈕。<br>・撞擊點：右下角是放大的母球，拖曳藍點設定球桿撞擊位置（上＝高桿跟球、下＝低桿縮球、左右＝塞球），點兩下回到中心。<br>・瞄準時預先畫出軌跡：母球白色虛線、被撞的子球黑色虛線；擊球後球全部停下，虛線就刪除。<br>・球徑：依手機螢幕大小自動調整（螢幕上的球至少約 15 像素寬），不需手動設定；球放大時袋口也跟著放大。<br>・擊球時母球撞到子球的瞬間，會在球桌角落浮出放大圖（顯示兩球、撞擊點、撞後方向與切角），2 秒後消失。<br>・AI 點選擊球：打開「AI 提示」後，在球桌上點 ① 目標子球，AI 會估算每個袋口的進球機率並用顏色標示（綠＝高、黃綠、黃、橘＝低、藍＝需迂迴、紅＝進不了），並自動挑選機率最高的袋口；不同意可直接點其他袋口 ②。AI 就會自動算好（母球停點由 AI 依下一桿難易自行走位）；③ 母球停點為非必要，想指定時再點一下即可，AI 會改以該點為目標重算。AI 會算好球桿方向、母球擊球點與力道（無法直接打進時，會依序計算一顆星、兩顆星、翻袋、一顆星翻袋；仍不行就不擇手段做全方位掃描——任何角度、力道、旋轉，包含組合球、借球、多庫——再精修；全部都無法在不犯規的情況下完成時，會回報「無法達成」並清除），確認後按「擊球」；若進不了指定的袋口，三個點會自動清除，請重新點選。AI 建議只是輔助，不會鎖定球桿：點選過程中隨時可拖曳球桌調方向、用 ↺ ↻、力道條、撞擊點微調，「擊球」鈕也隨時可按；任何時候點了另一顆子球，①②③ 都會清除，以該球重新開始。<br>・AI／托管出桿前會先停約 0.85 秒，顯示球桿方向、預測軌跡、擊球點與力道。<br>・自由球時拖曳母球擺放，擺好點底部按鈕；要重擺可再點一下母球。<br><b>尺寸（國際標準）</b><br>・花式撞球：9 呎球台 254×127 公分、球徑 57.15 毫米、角袋口 11.7 公分、中袋口 13.4 公分。<br>・司洛克：12 呎球台 356.9×177.8 公分、球徑 52.5 毫米、角袋口 8.6 公分、中袋口 10.5 公分。<br><b>物理</b><br>・球與球碰撞依牛頓運動定律：動量守恆，恢復係數 0.95。<br>・檯呢摩擦：滑動摩擦係數 0.20、滾動摩擦係數 0.016、旋轉摩擦會讓側旋逐漸變慢。<br>・母球出桿後的上下旋在撞到子球後仍保留，再經檯呢摩擦變成跟球或縮球；側旋碰庫時經庫邊摩擦改變反彈角度。<br>・庫邊恢復係數 0.78。<br><b>新手教學（5 步驟）</b><br>1. 先確認母球與目標球的位置，想像一條從母球中心通過目標球中心再延伸到袋口的瞄準線。<br>2. 站穩站位，握桿時前手架橋固定、後手輕鬆前後擺動，眼睛對準瞄準線。<br>3. 輕送幾次空桿確認路線後，用中桿平穩加速出桿，打完後桿頭繼續往前送。<br>4. 進球後立刻觀察母球停點，思考下一顆球的走位，避免母球貼庫或被自己球擋住。<br>5. 遇到困難球或對手球局好時，優先打安全球，把母球藏起來讓對手難打。<br><b>AI 提示範例</b><br>・開球後開放球局：先打容易進且能讓母球停在桌子中央的球。<br>・己方球剩 1–2 顆：優先清自己的球，同時把母球走到能看 8 號球的位置。<br>・被做死時：考慮一顆星或薄球解球，先碰到合法球比冒險大力碰庫更重要。<br>・對手球局很好時：改打安全球，把母球貼庫或藏在己方球後面。<br>・打 8 號決勝：用中等力道穩穩推進，避免母球跟進或撞到對手球。<br>・司洛克紅球進袋後：立刻找高分彩球的走位，紅黑連續才能拉開分數。","9":"<b>9 號球規則（WPA 國際標準）</b><br>・1–9 號球排成菱形，1 號在前、9 號在中央；母球放在開球線後開球。開球須先碰 1 號球，並有球進袋或至少 4 顆子球碰庫。<br>・每桿須先碰到檯面上號碼最小的球，碰球後須有球進袋或有球碰庫。<br>・合法擊球時打進任何球都可繼續擊球；任何時候合法打進 9 號球（含組合球、開球）即獲勝。<br>・犯規由對方取得自由球（任意位置）；犯規時打進的 9 號球放回置球點。<br>・連續三次犯規判負。<br>・開球後的第一桿可宣告推桿（Push-out）：不需先碰最小號球、不需碰庫（母球落袋仍算犯規），打進 9 號球放回置球點；推桿後由對手選擇接打或交還擊球。<br><b>操作</b><br>・瞄準：在母球後方輕點一下，球桿就從手指這一側指向母球（出球方向＝手指→母球）。輪到你時會先預設瞄準最近的目標球。<br>・細調：在球桌上按住慢慢拖曳，球桿會依手指移動細膩旋轉（離母球越遠越細、拖得快才轉得快）；或按 ↺ ↻ 鈕每次轉 0.03°，按住不放會逐漸加快。目前方向角度顯示在按鈕上方。<br>・力道：拖曳底部的力道條設定。<br>・出桿：按「擊球」按鈕。<br>・撞擊點：右下角是放大的母球，拖曳藍點設定球桿撞擊位置（上＝高桿跟球、下＝低桿縮球、左右＝塞球），點兩下回到中心。<br>・瞄準時預先畫出軌跡：母球白色虛線、被撞的子球黑色虛線；擊球後球全部停下，虛線就刪除。<br>・球徑：依手機螢幕大小自動調整（螢幕上的球至少約 15 像素寬），不需手動設定；球放大時袋口也跟著放大。<br>・擊球時母球撞到子球的瞬間，會在球桌角落浮出放大圖（顯示兩球、撞擊點、撞後方向與切角），2 秒後消失。<br>・AI 點選擊球：打開「AI 提示」後，在球桌上點 ① 目標子球，AI 會估算每個袋口的進球機率並用顏色標示（綠＝高、黃綠、黃、橘＝低、藍＝需迂迴、紅＝進不了），並自動挑選機率最高的袋口；不同意可直接點其他袋口 ②。AI 就會自動算好（母球停點由 AI 依下一桿難易自行走位）；③ 母球停點為非必要，想指定時再點一下即可，AI 會改以該點為目標重算。AI 會算好球桿方向、母球擊球點與力道（無法直接打進時，會依序計算一顆星、兩顆星、翻袋、一顆星翻袋；仍不行就不擇手段做全方位掃描——任何角度、力道、旋轉，包含組合球、借球、多庫——再精修；全部都無法在不犯規的情況下完成時，會回報「無法達成」並清除），確認後按「擊球」；若進不了指定的袋口，三個點會自動清除，請重新點選。AI 建議只是輔助，不會鎖定球桿：點選過程中隨時可拖曳球桌調方向、用 ↺ ↻、力道條、撞擊點微調，「擊球」鈕也隨時可按；任何時候點了另一顆子球，①②③ 都會清除，以該球重新開始。<br>・AI／托管出桿前會先停約 0.85 秒，顯示球桿方向、預測軌跡、擊球點與力道。<br>・自由球時拖曳母球擺放，擺好點底部按鈕；要重擺可再點一下母球。<br><b>尺寸（國際標準）</b><br>・花式撞球：9 呎球台 254×127 公分、球徑 57.15 毫米、角袋口 11.7 公分、中袋口 13.4 公分。<br>・司洛克：12 呎球台 356.9×177.8 公分、球徑 52.5 毫米、角袋口 8.6 公分、中袋口 10.5 公分。<br><b>物理</b><br>・球與球碰撞依牛頓運動定律：動量守恆，恢復係數 0.95。<br>・檯呢摩擦：滑動摩擦係數 0.20、滾動摩擦係數 0.016、旋轉摩擦會讓側旋逐漸變慢。<br>・母球出桿後的上下旋在撞到子球後仍保留，再經檯呢摩擦變成跟球或縮球；側旋碰庫時經庫邊摩擦改變反彈角度。<br>・庫邊恢復係數 0.78。<br><b>新手教學（5 步驟）</b><br>1. 先確認母球與目標球的位置，想像一條從母球中心通過目標球中心再延伸到袋口的瞄準線。<br>2. 站穩站位，握桿時前手架橋固定、後手輕鬆前後擺動，眼睛對準瞄準線。<br>3. 輕送幾次空桿確認路線後，用中桿平穩加速出桿，打完後桿頭繼續往前送。<br>4. 進球後立刻觀察母球停點，思考下一顆球的走位，避免母球貼庫或被自己球擋住。<br>5. 遇到困難球或對手球局好時，優先打安全球，把母球藏起來讓對手難打。<br><b>AI 提示範例</b><br>・開球後開放球局：先打容易進且能讓母球停在桌子中央的球。<br>・己方球剩 1–2 顆：優先清自己的球，同時把母球走到能看 8 號球的位置。<br>・被做死時：考慮一顆星或薄球解球，先碰到合法球比冒險大力碰庫更重要。<br>・對手球局很好時：改打安全球，把母球貼庫或藏在己方球後面。<br>・打 8 號決勝：用中等力道穩穩推進，避免母球跟進或撞到對手球。<br>・司洛克紅球進袋後：立刻找高分彩球的走位，紅黑連續才能拉開分數。","s":"<b>司洛克規則（國際標準）</b><br>・15 顆紅球（1 分）與 6 顆彩球：黃 2、綠 3、咖啡 4、藍 5、粉紅 6、黑 7。母球從 D 區內開球。<br>・檯面上還有紅球時，須先打紅球，打進紅球後接著打任一顆彩球（以第一顆碰到的彩球為指定球）；打進的彩球會放回原位，再打紅球，如此交替。<br>・紅球全部打完後，彩球依黃、綠、咖啡、藍、粉紅、黑的順序打，打進就不再放回。<br>・打進目標球可繼續擊球，沒進或犯規換人。<br>・犯規：母球落袋、沒碰到球、先碰非目標球、打進非目標球。罰分給對方，至少 4 分，或取相關球中分值最高者。母球落袋時對方在 D 區內擺球。<br>・犯規後由對方選擇：自己接打，或要求犯規的人從目前球位再打。若是沒有先碰到目標球，而且擊球前看得到目標球（沒被做斯諾克）、分差也還追得上，判為 Miss，對方還可以要求把球全部復原重打，罰分照算。<br>・最後黑球落袋時分數高者勝；若同分，重擺黑球決勝。<br><b>操作</b><br>・瞄準：在母球後方輕點一下，球桿就從手指這一側指向母球（出球方向＝手指→母球）。輪到你時會先預設瞄準最近的目標球。<br>・細調：在球桌上按住慢慢拖曳，球桿會依手指移動細膩旋轉（離母球越遠越細、拖得快才轉得快）；或按 ↺ ↻ 鈕每次轉 0.03°，按住不放會逐漸加快。目前方向角度顯示在按鈕上方。<br>・力道：拖曳底部的力道條設定。<br>・出桿：按「擊球」按鈕。<br>・撞擊點：右下角是放大的母球，拖曳藍點設定球桿撞擊位置（上＝高桿跟球、下＝低桿縮球、左右＝塞球），點兩下回到中心。<br>・瞄準時預先畫出軌跡：母球白色虛線、被撞的子球黑色虛線；擊球後球全部停下，虛線就刪除。<br>・球徑：依手機螢幕大小自動調整（螢幕上的球至少約 15 像素寬），不需手動設定；球放大時袋口也跟著放大。<br>・擊球時母球撞到子球的瞬間，會在球桌角落浮出放大圖（顯示兩球、撞擊點、撞後方向與切角），2 秒後消失。<br>・AI 點選擊球：打開「AI 提示」後，在球桌上點 ① 目標子球，AI 會估算每個袋口的進球機率並用顏色標示（綠＝高、黃綠、黃、橘＝低、藍＝需迂迴、紅＝進不了），並自動挑選機率最高的袋口；不同意可直接點其他袋口 ②。AI 就會自動算好（母球停點由 AI 依下一桿難易自行走位）；③ 母球停點為非必要，想指定時再點一下即可，AI 會改以該點為目標重算。AI 會算好球桿方向、母球擊球點與力道（無法直接打進時，會依序計算一顆星、兩顆星、翻袋、一顆星翻袋；仍不行就不擇手段做全方位掃描——任何角度、力道、旋轉，包含組合球、借球、多庫——再精修；全部都無法在不犯規的情況下完成時，會回報「無法達成」並清除），確認後按「擊球」；若進不了指定的袋口，三個點會自動清除，請重新點選。AI 建議只是輔助，不會鎖定球桿：點選過程中隨時可拖曳球桌調方向、用 ↺ ↻、力道條、撞擊點微調，「擊球」鈕也隨時可按；任何時候點了另一顆子球，①②③ 都會清除，以該球重新開始。<br>・AI／托管出桿前會先停約 0.85 秒，顯示球桿方向、預測軌跡、擊球點與力道。<br>・自由球時拖曳母球擺放，擺好點底部按鈕；要重擺可再點一下母球。<br><b>尺寸（國際標準）</b><br>・花式撞球：9 呎球台 254×127 公分、球徑 57.15 毫米、角袋口 11.7 公分、中袋口 13.4 公分。<br>・司洛克：12 呎球台 356.9×177.8 公分、球徑 52.5 毫米、角袋口 8.6 公分、中袋口 10.5 公分。<br><b>物理</b><br>・球與球碰撞依牛頓運動定律：動量守恆，恢復係數 0.95。<br>・檯呢摩擦：滑動摩擦係數 0.20、滾動摩擦係數 0.016、旋轉摩擦會讓側旋逐漸變慢。<br>・母球出桿後的上下旋在撞到子球後仍保留，再經檯呢摩擦變成跟球或縮球；側旋碰庫時經庫邊摩擦改變反彈角度。<br>・庫邊恢復係數 0.78。<br>・自由球（Free Ball）：犯規後若母球被做斯諾克（無法同時打到任何目標球的兩側邊緣），對方獲得自由球，可指定任意一顆球為自由球；打進自由球以目標球的分數計分，彩球自由球打進後放回置球點；母球落袋（D 區擺球）時不判自由球。<br><b>新手教學（5 步驟）</b><br>1. 先確認母球與目標球的位置，想像一條從母球中心通過目標球中心再延伸到袋口的瞄準線。<br>2. 站穩站位，握桿時前手架橋固定、後手輕鬆前後擺動，眼睛對準瞄準線。<br>3. 輕送幾次空桿確認路線後，用中桿平穩加速出桿，打完後桿頭繼續往前送。<br>4. 進球後立刻觀察母球停點，思考下一顆球的走位，避免母球貼庫或被自己球擋住。<br>5. 遇到困難球或對手球局好時，優先打安全球，把母球藏起來讓對手難打。<br><b>AI 提示範例</b><br>・開球後開放球局：先打容易進且能讓母球停在桌子中央的球。<br>・己方球剩 1–2 顆：優先清自己的球，同時把母球走到能看 8 號球的位置。<br>・被做死時：考慮一顆星或薄球解球，先碰到合法球比冒險大力碰庫更重要。<br>・對手球局很好時：改打安全球，把母球貼庫或藏在己方球後面。<br>・打 8 號決勝：用中等力道穩穩推進，避免母球跟進或撞到對手球。<br>・司洛克紅球進袋後：立刻找高分彩球的走位，紅黑連續才能拉開分數。"})[PM];
/* ========== 基本工具 ========== */
const $=id=>document.getElementById(id);
const rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:v}catch{return d}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
function toast(t,ms){const h=$("hint");h.textContent=t;h.dataset.hf="";h.style.whiteSpace="nowrap";h.style.background="rgba(15,10,5,.85)";h.style.padding="5px 16px";h.style.borderRadius="14px";h.style.border="1.5px solid rgba(242,196,109,.75)";h.style.textShadow="none";const TC_=typeof TOAST_CENTER!=="undefined",F_=TC_?38:22;h.style.color=TC_?"#ffe14d":"";h.style.border=TC_?"2.5px solid #ffd000":"1.5px solid rgba(242,196,109,.75)";h.style.background=TC_?"rgba(10,6,2,.9)":"rgba(15,10,5,.85)";h.style.padding=TC_?"8px 22px":"5px 16px";h.style.fontSize=F_+"px";if(typeof HINT!=="undefined"&&(HINT.on||/^(AI 提示|⚠)/.test(t))){h.style.background="transparent";h.style.border="none";h.style.padding="0";h.dataset.hf="1";h.style.color=TC_?"#ffe14d":"#fff6d8";h.style.textShadow="0 0 3px #000,0 0 6px #000,0 1px 3px #000"}let W=innerWidth*.9;try{if(!$("game").classList.contains("hidden")){const r=cv.getBoundingClientRect();W=Math.min(r.width,cssW)-28;h.style.left=(r.left+r.width/2)+"px";h.style.top=(typeof TOAST_CENTER!=="undefined"?r.top+r.height*.46:r.top+26)+"px"}else{h.style.left="50%";h.style.top="40%"}}catch{}const w=h.scrollWidth||1;h.style.fontSize=Math.max(11,Math.floor(F_*Math.min(1,W/w)))+"px";h.style.opacity=h.dataset.hf?".45":"1";clearTimeout(toast._t);toast._t=setTimeout(()=>h.style.opacity=0,ms||1200)}
function showMsg(title,text,btns){const m=$("msg");m.innerHTML="<h3></h3><div class='tx'></div><div class='btns'></div>";m.querySelector("h3").textContent=title;m.querySelector(".tx").textContent=text||"";const bx=m.querySelector(".btns");(btns||[{t:"確定"}]).forEach(b=>{const e=document.createElement("button");e.textContent=b.t;b.pri&&e.classList.add("pri");e.onclick=()=>{m.classList.add("hidden");b.f&&b.f()};bx.appendChild(e)});m.classList.remove("hidden")}
setInterval(()=>{const d=new Date();$("clock").textContent=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")},1000);

/* 每個視窗自己的身分（重新整理保留，不與其他視窗共用） */
const ME=(function(){let m=String(window.name||"").match(new RegExp("(?:^|;)"+KIT_PRE+"k=([\\w-]+)"));let k=m?m[1]:"p"+rid();if(!m)window.name=(window.name?window.name+";":"")+KIT_PRE+"k="+k;return{pk:k,cid:"c"+rid()}})();

/* ========== 繪圖：牌桌 ========== */
const cv=$("cv"),ctx=cv.getContext("2d");let ghost=-1,cell=20,pad=8,px=1;
let ZM={z:1,x:0,y:0},cssS=200,cssW=200,cssH=200;let SELC=new Set(),SORT="rank",HITS=[];const SPK=[0,0,0,0];
function viewSeat(){const s=mySeat();return s<0?0:s}
function layout(){const w=$("boardWrap").clientWidth,h=$("boardWrap").clientHeight;cssW=Math.max(200,w);cssH=Math.max(200,h);cssS=Math.max(cssW,cssH);cv.style.width=cssW+"px";cv.style.height=cssH+"px";zoomSet(1,0,0);rez()}
function rez(){const d=window.devicePixelRatio||1;px=Math.min(d*ZM.z,4096/cssS);const W=Math.round(cssW*px),H=Math.round(cssH*px);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}draw()}
function zoomSet(z,x,y){z=Math.max(1,Math.min(5,z));x=Math.min(0,Math.max(cssW-z*cssW,x));y=Math.min(0,Math.max(cssH-z*cssH,y));if(z===1){x=y=0}ZM={z,x,y};cv.style.transform=z===1?"":"translate("+x+"px,"+y+"px) scale("+z+")";$("bZoom").classList.toggle("hidden",z<=1.01)}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function drawCard(c,x,y,w,h,opt){opt=opt||{};ctx.save();ctx.shadowColor="rgba(0,0,0,.35)";ctx.shadowBlur=w*.08;ctx.shadowOffsetY=w*.03;rr(x,y,w,h,w*.1);
 if(c<0){const g=ctx.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,"#2b4a8a");g.addColorStop(1,"#1b2f5c");ctx.fillStyle=g;ctx.fill();ctx.shadowColor="transparent";ctx.strokeStyle="#e8d9b0";ctx.lineWidth=Math.max(1,w*.04);rr(x+w*.1,y+w*.1,w*.8,h-w*.2,w*.06);ctx.stroke();ctx.restore();return}
 ctx.fillStyle=opt.dim?"#d8d2c4":"#fffdf7";ctx.fill();ctx.shadowColor="transparent";ctx.strokeStyle=opt.sel?"#16a34a":"#9c8f78";ctx.lineWidth=opt.sel?Math.max(2,w*.06):1;ctx.stroke();
 const red=(c&3)===1||(c&3)===2,col=red?"#c81e1e":"#151515",r=c>>2,rk=RKN[r],su=SU[c&3]+"\uFE0E",SF="'Segoe UI Symbol','DejaVu Sans',sans-serif";ctx.fillStyle=col;ctx.textAlign="center";ctx.textBaseline="middle";
 const pip=(px_,py_,fs,flip)=>{ctx.save();ctx.translate(x+px_*w,y+py_*h);if(flip)ctx.rotate(Math.PI);ctx.font=fs+"px "+SF;ctx.fillText(su,0,0);ctx.restore()};
 const idx=(flip)=>{ctx.save();ctx.translate(x+w*.11,y+h*.085);if(flip){ctx.translate(w*.78,h*.83);ctx.rotate(Math.PI)}ctx.font="800 "+(w*(rk.length>1?.16:.2))+"px system-ui,sans-serif";ctx.fillText(rk,0,0);ctx.font=(w*.16)+"px "+SF;ctx.fillText(su,0,h*.11);ctx.restore()};idx(false);idx(true);
 const pf=w*.34,L=.33,M=.5,Rr=.67,T=.2,B=.8,Q=(B-T)/3,H2=(B-T)/2;const P={2:[[M,T],[M,B]],3:[[M,T],[M,.5],[M,B]],4:[[L,T],[Rr,T],[L,B],[Rr,B]],5:[[L,T],[Rr,T],[M,.5],[L,B],[Rr,B]],6:[[L,T],[Rr,T],[L,.5],[Rr,.5],[L,B],[Rr,B]],7:[[L,T],[Rr,T],[M,T+H2/2],[L,.5],[Rr,.5],[L,B],[Rr,B]],8:[[L,T],[Rr,T],[M,T+H2/2],[L,.5],[Rr,.5],[M,B-H2/2],[L,B],[Rr,B]],9:[[L,T],[Rr,T],[L,T+Q],[Rr,T+Q],[M,.5],[L,B-Q],[Rr,B-Q],[L,B],[Rr,B]],10:[[L,T],[Rr,T],[M,T+Q/2],[L,T+Q],[Rr,T+Q],[L,B-Q],[Rr,B-Q],[M,B-Q/2],[L,B],[Rr,B]]};const PF={2:.289,3:.289,4:.289,5:.289,6:.289,7:.289,8:.289,9:.289,10:.289};
 const face=r<=7?r+3:r===12?2:0;
 if(face>=2)P[face].forEach(q=>pip(q[0],q[1],w*PF[face],q[1]>.5));
 else if(r===11)pip(.5,.5,w*((c&3)===3?.62:.48),false);
 else{const fx=x+w*.25,fy=y+h*.14,fw=w*.5,fh=h*.72;ctx.save();rr(fx,fy,fw,fh,w*.05);ctx.fillStyle=red?"rgba(200,30,30,.08)":"rgba(20,20,20,.07)";ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=Math.max(1,w*.025);ctx.stroke();
  ctx.fillStyle=col;ctx.font="900 "+(w*.38)+"px Georgia,'Times New Roman',serif";ctx.fillText(rk,fx+fw/2,fy+fh*.5);const sp=(X,Y,f)=>{ctx.save();ctx.translate(X,Y);if(f)ctx.rotate(Math.PI);ctx.font=(w*.17)+"px "+SF;ctx.fillText(su,0,0);ctx.restore()};sp(fx+fw*.25,fy+fh*.13,false);sp(fx+fw*.75,fy+fh*.87,true);ctx.restore()}
 ctx.restore()}
function sortedHand(h){return h.slice().sort((a,b)=>SORT==="rank"?sortKey(a)-sortKey(b)||a-b:suitKey(a)-suitKey(b)||sortKey(a)-sortKey(b))}
/* ===== 撞球：繪圖、瞄準、拉桿、撞擊點放大圖、軌跡虛線、擊球動畫 ===== */
let KV={z:1,ox:0,oy:0},KSTW=0,KOPW=0;function bscRect(){const W=cv.width/px;return{x:W-(KV.z>1?94:8)-76,y:27,w:76,h:20}}function bscCan(){return typeof MODE!=="undefined"&&(MODE==="single"||(typeof NET!=="undefined"&&NET.isHost))}
function poolSetBsc(f,live){f=Math.round(f*100)/100;if(f===G.bsc)return;const v="bsc:"+f;if(!live)try{localStorage.setItem("poolbsc"+PM,f)}catch(_){}if(!applySpecial(mySeat()>=0?mySeat():0,v))return;KPV.k="";if(KCUE){const c=cueBall();if(!freeAt(KCUE[0],KCUE[1],0)||!inArea(G.bih||"any",KCUE[0],KCUE[1]))KCUE=[c.x,c.y]}if(live){draw();return}render();if(MODE!=="single"&&typeof hostBroadcastState==="function")hostBroadcastState()}
let KBS={open:false,v:1,drag:false};function bsSlider(){const W=cv.width/px;const w=Math.min(250,W-20);return{x:W-10-w,y:50,w,h:40}}
function zoomRect(){return{x:KG.ox+4,y:KG.top+3,w:70,h:18}}
let KG=null,KA={mv:-1,t0:0,raf:0,elapsed:0,last:0},KANIM=false,KAIM=null,KSPIN={a:0,b:0},KCUE=null,KPLACE=false,KBIH=-1,KPOW=.35,KPV={k:"",T:null},KDT=0;
const ASPD=1.3,RW=3;
const PCOL={1:"#f2b705",2:"#1e4fc4",3:"#c1271b",4:"#5e2a9e",5:"#e86a10",6:"#147a40",7:"#7c2424",8:"#17171a"};
const SCOL={16:"#e9c33c",17:"#177245",18:"#6e4423",19:"#1e4fc4",20:"#ef8fb5",21:"#17171a"};
function bXY(x,y){return[KG.ox+x*KG.k,KG.oy+y*KG.k]}
function bInv(px_,py_){return[(px_-KG.ox)/KG.k,(py_-KG.oy)/KG.k]}
document.addEventListener("pointerdown",()=>{if(typeof sfxInit==="function")sfxInit()},{once:true});
const BALLCACHE=new Map();
function fxBallBase(id,r){const bucket=Math.max(4,Math.round(r*2)/2);const key=String(id)+":"+bucket;if(BALLCACHE.has(key))return BALLCACHE.get(key);
 const R=bucket,size=Math.ceil(R*2+4),c=document.createElement("canvas");c.width=size;c.height=size;const g=c.getContext("2d"),cx=size/2,cy=size/2;
 const base=id===0?"#f8f8f2":SNK?(id<=15?"#b81f26":SCOL[id]):(id>8?"#f8f8f2":PCOL[id]);
 g.beginPath();g.arc(cx,cy,R,0,7);g.fillStyle=base;g.fill();
 /* 條紋球色帶改由 drawBall 依物理姿態動態繪製，底圖只留白底；球體立體光影由 fxBallShade 統一疊加 */
 let grad=g.createRadialGradient(cx-R*.30,cy-R*.35,R*.08,cx,cy,R*1.15);
 grad.addColorStop(0,"rgba(255,255,255,.16)");grad.addColorStop(.55,"rgba(255,255,255,0)");grad.addColorStop(1,"rgba(0,0,0,.10)");
 g.fillStyle=grad;g.beginPath();g.arc(cx,cy,R,0,7);g.fill();
 const result={canvas:c,size,radius:R,base};BALLCACHE.set(key,result);
 if(BALLCACHE.size>180)BALLCACHE.delete(BALLCACHE.keys().next().value);
 return result}
const SHADECACHE=new Map();
function fxBallShade(r){const bucket=Math.max(4,Math.round(r*2)/2);if(SHADECACHE.has(bucket))return SHADECACHE.get(bucket);
 const R=bucket,size=Math.ceil(R*2+4),c=document.createElement("canvas");c.width=size;c.height=size;const g=c.getContext("2d"),cx=size/2,cy=size/2;
 g.save();g.beginPath();g.arc(cx,cy,R,0,7);g.clip();
 let grad=g.createRadialGradient(cx-R*.42,cy-R*.46,R*.04,cx-R*.42,cy-R*.46,R*1.62);
 grad.addColorStop(0,"rgba(255,255,255,.60)");grad.addColorStop(.16,"rgba(255,255,255,.25)");grad.addColorStop(.38,"rgba(255,255,255,.04)");grad.addColorStop(.62,"rgba(0,0,0,.06)");grad.addColorStop(.85,"rgba(0,0,0,.30)");grad.addColorStop(1,"rgba(0,0,0,.48)");
 g.fillStyle=grad;g.beginPath();g.arc(cx,cy,R,0,7);g.fill();
 const hx=cx-R*.40,hy=cy-R*.46;grad=g.createRadialGradient(hx,hy,0,hx,hy,R*.20);
 grad.addColorStop(0,"rgba(255,255,255,.95)");grad.addColorStop(.4,"rgba(255,255,255,.38)");grad.addColorStop(1,"rgba(255,255,255,0)");
 g.fillStyle=grad;g.beginPath();g.ellipse(hx,hy,R*.17,R*.105,-.55,0,7);g.fill();
 grad=g.createRadialGradient(cx-R*.15,cy-R*.68,0,cx-R*.15,cy-R*.68,R*.32);
 grad.addColorStop(0,"rgba(255,255,255,.15)");grad.addColorStop(1,"rgba(255,255,255,0)");
 g.fillStyle=grad;g.beginPath();g.ellipse(cx-R*.15,cy-R*.68,R*.30,R*.10,-.3,0,7);g.fill();
 grad=g.createRadialGradient(cx+R*.12,cy+R*.74,0,cx+R*.12,cy+R*.74,R*.44);
 grad.addColorStop(0,"rgba(190,255,225,.12)");grad.addColorStop(1,"rgba(190,255,225,0)");
 g.fillStyle=grad;g.beginPath();g.ellipse(cx+R*.12,cy+R*.74,R*.42,R*.15,0,0,7);g.fill();
 g.restore();
 g.strokeStyle="rgba(0,0,0,.22)";g.lineWidth=Math.max(.6,R*.04);g.beginPath();g.arc(cx,cy,R-g.lineWidth*.5,0,7);g.stroke();
 const result={canvas:c,size};SHADECACHE.set(bucket,result);
 if(SHADECACHE.size>60)SHADECACHE.delete(SHADECACHE.keys().next().value);
 return result}
function qAxis(ax,ay,az,ang){const s=Math.sin(ang/2);return[Math.cos(ang/2),ax*s,ay*s,az*s]}
function qMul(a,b){return[a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]]}
function qRot(q,v){const t=[2*(q[2]*v[2]-q[3]*v[1]),2*(q[3]*v[0]-q[1]*v[2]),2*(q[1]*v[1]-q[2]*v[0])];return[v[0]+q[0]*t[0]+q[2]*t[2]-q[3]*t[1],v[1]+q[0]*t[1]+q[3]*t[0]-q[1]*t[2],v[2]+q[0]*t[2]+q[1]*t[1]-q[2]*t[0]]}
function ballOri(id){const st=G.oriStore||(G.oriStore={});if(!st[id]){if(id===0)st[id]=qAxis(0,1,0,-.9);else{let ax=Math.sin(id*12.9898),ay=Math.cos(id*78.233),az=.5;const l=Math.hypot(ax,ay,az);st[id]=qAxis(ax/l,ay/l,az/l,id*2.39996+.7)}}return st[id]}
function drawBall(x,y,r,id,roll){const c=ctx;const speed=roll&&Number.isFinite(roll.speed)?Math.max(0,Math.min(1,roll.speed)):0;
 c.save();c.globalAlpha=.16+speed*.08;c.fillStyle="#02050b";c.beginPath();c.ellipse(x+r*.20,y+r*.30,r*.94,r*.42,.18,0,7);c.fill();c.restore();
 const base=fxBallBase(id,r);const rot=roll&&Number.isFinite(roll.dist)?roll.dist/Math.max(1,r)*.92:0;
 c.save();c.drawImage(base.canvas,x-base.size/2,y-base.size/2);
 if(!SNK){const q=ballOri(id),X=qRot(q,[1,0,0]),Y=qRot(q,[0,1,0]),Z=qRot(q,[0,0,1]);
  c.save();c.translate(x,y);c.beginPath();c.arc(0,0,r*.985,0,7);c.clip();
  if(id>8){const a=Math.hypot(Z[0],Z[1]),b=Z[2],e=.52,ux=a>1e-6?Z[0]/a:1,uy=a>1e-6?Z[1]/a:0,wx=-uy,wy=ux;
   const f=(u,w)=>{const s2=1-u*u-w*w;return a*u+b*(s2>0?Math.sqrt(s2):0)};
   const pts=[],N=44;for(let i=0;i<=N;i++){const w=-1+2*i/N,sm=Math.sqrt(Math.max(0,1-w*w));let lo=null,hi=null;const M=30;
    for(let j=0;j<=M;j++){const u=-sm+2*sm*j/M;if(Math.abs(f(u,w))<=e){if(lo===null)lo=u;hi=u}}
    if(lo!==null)pts.push([w,lo,hi])}
   if(pts.length>2){const P=pts.map(pt=>[(ux*pt[1]+wx*pt[0])*r,(uy*pt[1]+wy*pt[0])*r]),Q=pts.map(pt=>[(ux*pt[2]+wx*pt[0])*r,(uy*pt[2]+wy*pt[0])*r]);
    c.beginPath();c.moveTo(P[0][0],P[0][1]);
    for(let i=1;i<P.length-1;i++)c.quadraticCurveTo(P[i][0],P[i][1],(P[i][0]+P[i+1][0])/2,(P[i][1]+P[i+1][1])/2);
    c.lineTo(P[P.length-1][0],P[P.length-1][1]);c.lineTo(Q[Q.length-1][0],Q[Q.length-1][1]);
    for(let i=Q.length-2;i>0;i--)c.quadraticCurveTo(Q[i][0],Q[i][1],(Q[i][0]+Q[i-1][0])/2,(Q[i][1]+Q[i-1][1])/2);
    c.closePath();c.fillStyle=PCOL[id-8];c.fill()}}
  const nr=r*.46;
  for(const sgn of[1,-1]){const px=X[0]*sgn,py=X[1]*sgn,pz=X[2]*sgn;if(pz<=.02)continue;
   c.save();c.globalAlpha=Math.min(1,pz*2.5);
   c.transform(Y[0]*sgn*nr,Y[1]*sgn*nr,Z[0]*nr,Z[1]*nr,px*r,py*r);
   if(id===0){c.fillStyle="#b23a2e";c.beginPath();c.arc(0,0,.17,0,7);c.fill()}
   else{const pg=c.createRadialGradient(-.32,-.38,.05,0,0,1.25);pg.addColorStop(0,"#ffffff");pg.addColorStop(.55,"#f4f4ee");pg.addColorStop(1,"#d7dad0");c.fillStyle=pg;c.beginPath();c.arc(0,0,1,0,7);c.fill();c.strokeStyle="rgba(0,0,0,.16)";c.lineWidth=.05;c.stroke();
    c.font="900 1.18px system-ui";c.textAlign="center";c.textBaseline="middle";c.save();if(id>9)c.scale(.76,1);c.fillStyle="rgba(255,255,255,.55)";c.fillText(String(id),.015,.075);c.fillStyle="#191919";c.fillText(String(id),0,.05);c.restore()}
   c.restore()}
  c.restore()}
 {const sh=fxBallShade(r);c.drawImage(sh.canvas,x-sh.size/2,y-sh.size/2)}
 c.restore()}
function myTurnNow(){return!KANIM&&!G.over&&canActNow()&&G.turn===mySeat()}
function curCue(){const c=cueBall();if(G.bih&&myTurnNow()&&KCUE)return KCUE;return c?[c.x,c.y]:[TW/2,TL*.8]}
/* 精簡版面：上方一列（對手＋狀態＋建議）、下方一列（自己＋力道＋微調＋擊球＋撞擊點），把空間讓給球桌 */
function spinRect(){const H=cv.height/px,r=Math.min(30,(KG.bot-4)/2),t=myTagRect();return{x:t.x+t.w+4+r,y:H-KG.bot/2,r}}
function powBox(){const W=cv.width/px,H=cv.height/px,sr=spinRect(),x0=sr.x+sr.r+8+59+52+4;return{x:x0,y:H-KG.bot+5,w:Math.max(60,W-3-x0),h:KG.bot-10}}
function fireRect(){const W=cv.width/px,H=cv.height/px,sr=spinRect(),fw=52;return{x:KPLACE?W-3-fw:sr.x+sr.r+8+59,y:H-KG.bot+5,w:fw,h:KG.bot-10}}
function fineRect(d){const f=fireRect();return{x:f.x-4-59+(d>0?31:0),y:f.y,w:28,h:f.h}}
function myTagRect(){const H=cv.height/px;return{x:3,y:H-KG.bot+2,w:78,h:KG.bot-4}}
function chipRect(){const f=fireRect(),sr=spinRect(),x=sr.x+sr.r+4;return{x,y:f.y,w:f.x-4-x,h:f.h}}
function powRect(){const b=powBox();return{x:b.x,y:b.y+6,w:Math.max(30,b.w-18),h:b.h-12}}
function powHit(){const b=powBox();return{x:b.x,y:b.y+6,w:b.w,h:b.h-12}}
function floatTxt(t,W,H){ctx.save();ctx.font="800 14px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";const w=Math.min(W-8,ctx.measureText(t).width+10),h=18,cx=W/2,y1=H-KG.bot-12,y0=KG.top+12+(y1-KG.top-12)*.32,N=10,k=KG.k;const balls=G.balls.filter(b=>!b.in).map(b=>{const[x,y]=bXY(b.x,b.y);return[x,y,BR*k+3]});let best=y0,bn=1e9;for(let i=0;i<N;i++){const y=y0+(y1-y0)*i/(N-1);let c=0;for(const[bx,by,r]of balls){const qx=Math.max(cx-w/2,Math.min(cx+w/2,bx)),qy=Math.max(y-h/2,Math.min(y+h/2,by));if(Math.hypot(bx-qx,by-qy)<r)c++}for(const P of[[0,TL/2],[TW,TL/2]]){const[px_,py_]=bXY(P[0],P[1]);const qx=Math.max(cx-w/2,Math.min(cx+w/2,px_)),qy=Math.max(y-h/2,Math.min(y+h/2,py_));if(Math.hypot(px_-qx,py_-qy)<MSD*k)c+=3}if(c<bn){bn=c;best=y}if(c===0)break}ctx.globalAlpha=.5;ctx.lineJoin="round";ctx.lineWidth=3.5;ctx.strokeStyle="rgba(0,0,0,.6)";ctx.strokeText(t,cx,best);ctx.fillStyle="#00e676";ctx.fillText(t,cx,best);ctx.restore()}
var SPZ=null;function spinPopR(){return Math.min(78,Math.round(cv.width/px*.22))}
function drawSpinPop(W,H){const R=spinPopR(),sr=spinRect(),cx=Math.max(R+8,Math.min(W-R-8,sr.x+R*.4)),cy=H-KG.bot-R-12;ctx.save();ctx.globalAlpha=.94;ctx.fillStyle="rgba(0,0,0,.4)";ctx.beginPath();ctx.arc(cx,cy,R+6,0,7);ctx.fill();const g=ctx.createRadialGradient(cx-R*.3,cy-R*.35,R*.1,cx,cy,R);g.addColorStop(0,"#fff");g.addColorStop(1,"#c9ccd2");ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.fill();ctx.strokeStyle="rgba(0,0,0,.3)";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(cx-R,cy);ctx.lineTo(cx+R,cy);ctx.moveTo(cx,cy-R);ctx.lineTo(cx,cy+R);ctx.stroke();ctx.setLineDash([4,4]);ctx.beginPath();ctx.arc(cx,cy,R*.5,0,7);ctx.stroke();ctx.setLineDash([]);const dx=cx+KSPIN.a*R*.5,dy=cy-KSPIN.b*R*.5;ctx.fillStyle="#2563eb";ctx.beginPath();ctx.arc(dx,dy,R*.1,0,7);ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.stroke();ctx.fillStyle="#7c2d12";ctx.font="800 "+Math.round(R*.22)+"px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(spinName(KSPIN.a,KSPIN.b),cx,cy+R*.78);ctx.restore()}
window.addEventListener("pointerup",()=>{if(SPZ){SPZ=null;draw()}},true);window.addEventListener("pointercancel",()=>{if(SPZ){SPZ=null;draw()}},true);
var SPOP=null,LSC=null,TOPTAG=null;
function drawScorePop(W,H){const age=Date.now()-SPOP.t0;if(age>2800){SPOP=null;return}const a=age<2000?1:1-(age-2000)/800,bot=SPOP.seat===mySeat(),tg=bot?myTagRect():(TOPTAG||{x:3,y:2,w:100,h:TH}),mv=Math.min(age,2000)/2000*8;ctx.save();ctx.globalAlpha=.85*a;ctx.font="800 14px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.lineJoin="round";ctx.lineWidth=3;ctx.strokeStyle="rgba(0,0,0,.6)";const x=Math.max(64,Math.min(W-30,tg.x+Math.max(tg.w/2,64))),y=bot?tg.y-13-mv:tg.y+tg.h+14+mv;ctx.strokeText(SPOP.txt,x,y);ctx.fillStyle="#ffd54a";ctx.fillText(SPOP.txt,x,y);ctx.restore();if(!SPOP.raf){SPOP.raf=1;requestAnimationFrame(()=>{if(SPOP)SPOP.raf=0;draw()})}}
let HTXT="",TH=20;function draw(){poolAnimMaybe();HTXT="";const W=cv.width/px,H=cv.height/px;ctx.setTransform(px,0,0,px,0,0);ctx.fillStyle="#1a120b";ctx.fillRect(0,0,W,H);
 const SB=Math.max(.8,Math.min(1.4,(H-(TL+2*RW)*W/(TW+2*RW))/78)),top=Math.round(24*SB),bot=Math.round(54*SB),aw=W,ah=H-top-bot,k0=Math.min(aw/(TW+2*RW),ah/(TL+2*RW)),tw=(TW+2*RW)*k0,th=(TL+2*RW)*k0,ox0=(W-tw)/2+RW*k0,oy0=top+(ah-th)/2+RW*k0;const zm=KV.z>1,k=zm?k0*KV.z:k0,ox=zm?KV.ox:ox0,oy=zm?KV.oy:oy0;KG={k,ox,oy,bot,top,k0,ox0,oy0};TH=top-4;autoBall(k0);
 const me=mySeat()>=0?mySeat():0;
 /* 名牌 */const tag=(s,x,y,w,h)=>{const turn=!G.over&&G.turn===s;ctx.save();rr(x,y,w,h,8);ctx.fillStyle=turn?"rgba(242,196,109,.28)":"rgba(0,0,0,.45)";ctx.fill();ctx.strokeStyle=turn?"#f2c46d":"rgba(255,255,255,.2)";ctx.lineWidth=turn?2.5:1;ctx.stroke();ctx.textBaseline="middle";ctx.font="800 13px system-ui";ctx.textAlign="left";ctx.fillStyle="#f5ead6";ctx.fillText(SEATN[s]+"  "+pName(s+1),x+10,y+h/2);ctx.textAlign="right";ctx.fillStyle="#fde68a";ctx.fillText(tagText(s),x+w-10,y+h/2);ctx.restore()};
 /* 對手：上方小膠囊 */{const o=1-me,turn=!G.over&&G.turn===o;ctx.save();ctx.font="800 11px system-ui";const tx=SEATN[o]+" "+pName(o+1)+"  "+tagText(o),w=Math.min(W*.45,ctx.measureText(tx).width+14);TOPTAG={x:3,y:2,w:w,h:TH};rr(3,2,w,TH,10);ctx.fillStyle=turn?"rgba(242,196,109,.3)":"rgba(0,0,0,.5)";ctx.fill();ctx.strokeStyle=turn?"#f2c46d":"rgba(255,255,255,.2)";ctx.lineWidth=turn?2:1;ctx.stroke();ctx.save();ctx.beginPath();ctx.rect(3,2,w,TH);ctx.clip();ctx.fillStyle="#f5ead6";ctx.textBaseline="middle";ctx.fillText(tx,10,2.5+TH/2);ctx.restore();ctx.restore();KOPW=3+w}
 /* 自己：下方左側兩行小名牌 */{const t=myTagRect(),turn=!G.over&&G.turn===me;ctx.save();rr(t.x,t.y,t.w,t.h,8);ctx.fillStyle=turn?"rgba(242,196,109,.3)":"rgba(0,0,0,.5)";ctx.fill();ctx.strokeStyle=turn?"#f2c46d":"rgba(255,255,255,.2)";ctx.lineWidth=turn?2:1;ctx.stroke();ctx.beginPath();ctx.rect(t.x,t.y,t.w,t.h);ctx.clip();ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="800 11px system-ui";ctx.fillStyle="#f5ead6";ctx.fillText(SEATN[me]+" "+pName(me+1),t.x+t.w/2,t.y+t.h*.3);ctx.fillStyle="#fde68a";{const tt=tagText(me);let fz=11;while(fz>8&&ctx.measureText(tt).width>t.w-8){fz-=.5;ctx.font="800 "+fz+"px system-ui"}ctx.fillText(tt,t.x+t.w/2,t.y+t.h*.72)};ctx.restore()}
 ctx.save();ctx.beginPath();ctx.rect(0,top-2,W,H-top-bot+4);ctx.clip();
 /* 球桌 */if(typeof drawTableReal==="function")drawTableReal(ox,oy,k);else{ctx.fillStyle="#0f6a46";ctx.fillRect(ox,oy,TW*k,TL*k)}
ctx.strokeStyle="rgba(255,255,255,.35)";ctx.lineWidth=1;if(SNK){const[,by]=bXY(0,BAULK);ctx.beginPath();ctx.moveTo(ox,by);ctx.lineTo(ox+TW*k,by);ctx.stroke();const[dx,dy]=bXY(TW/2,BAULK);ctx.beginPath();ctx.arc(dx,dy,DR*k,0,Math.PI);ctx.stroke();ctx.fillStyle="rgba(255,255,255,.45)";for(const id in SPOT){const[sx,sy]=bXY(SPOT[id][0],SPOT[id][1]);ctx.beginPath();ctx.arc(sx,sy,1.3,0,7);ctx.fill()}}
 else{const[,hy]=bXY(0,HEAD_Y);ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(ox,hy);ctx.lineTo(ox+TW*k,hy);ctx.stroke();ctx.setLineDash([]);const[fx,fy]=bXY(FOOT[0],FOOT[1]);ctx.fillStyle="rgba(255,255,255,.5)";ctx.beginPath();ctx.arc(fx,fy,1.5,0,7);ctx.fill()}
 
 /* 自由球區提示 */if(G.bih&&!G.over){ctx.save();ctx.fillStyle="rgba(253,230,138,.10)";if(G.bih==="kitchen"){const[,hy]=bXY(0,HEAD_Y);ctx.fillRect(ox,hy,TW*k,(TL-HEAD_Y)*k)}else if(G.bih==="D"){const[dx,dy]=bXY(TW/2,BAULK);ctx.beginPath();ctx.moveTo(dx+DR*k,dy);ctx.arc(dx,dy,DR*k,0,Math.PI);ctx.closePath();ctx.fill()}ctx.restore()}
 const r=BR*k;
 /* 球 */let pos=null;if(KANIM&&G.trace){const T=G.trace,ft=Math.max(0,KA.elapsed||0)/1000*ASPD*30,f=Math.min(T.frames.length-1,Math.floor(ft)),fr=ft-f,A=T.frames[f],B=T.frames[Math.min(T.frames.length-1,f+1)];pos=T.ids.map((id,i)=>{const a=A[i];if(!a)return null;const b=B[i]||a;return[id,a[0]+(b[0]-a[0])*fr,a[1]+(b[1]-a[1])*fr]});
   if(T.fx&&typeof fxConsume==="function"){while((KA.fxi||0)<T.fx.length&&T.fx[KA.fxi].f<=ft){const e=T.fx[KA.fxi],[ex,ey]=bXY(e.x,e.y);fxConsume({type:e.type,x:ex,y:ey,s:e.s});KA.fxi++}}
   {let ms=0;T.ids.forEach((id,i)=>{const a=A[i],b=B[i];if(!a||!b)return;const dx=b[0]-a[0],dy=b[1]-a[1],dd=Math.hypot(dx,dy);if(dd>0){const rl=KA.roll[id]||(KA.roll[id]={ang:0,dist:0});rl.ang=Math.atan2(dy,dx);rl.dist+=dd;rl.speed=Math.min(1,dd*30/VMAX);ms=Math.max(ms,rl.speed)}});if(typeof fxRoll==="function")fxRoll(Math.min(1,ms));G.rollStore=KA.roll}}
 /* 軌跡虛線：瞄準時預測、擊球中顯示、球停後刪除 */let TT=null;const AP=aiPreShot();if(KANIM)TT=G.trace;else if(AP)TT=pvTraceFor(AP);else if(KAIM&&myTurnNow())TT=pvTrace();if(TT)drawTrails(TT);
 if(pos)pos.forEach(p=>{if(p){const[x,y]=bXY(p[1],p[2]);{const op=(KA.oriPos=KA.oriPos||{})[p[0]];if(op){const dx=p[1]-op[0],dy=p[2]-op[1],dd=Math.hypot(dx,dy);if(dd>1e-9){const nq=qMul(qAxis(-dy/dd,dx/dd,0,dd/BR),ballOri(p[0]));const l=Math.hypot(nq[0],nq[1],nq[2],nq[3])||1;G.oriStore[p[0]]=[nq[0]/l,nq[1]/l,nq[2]/l,nq[3]/l]}}KA.oriPos[p[0]]=[p[1],p[2]]}const rl=KA.roll?KA.roll[p[0]]:null,pv=KA.prev?KA.prev[p[0]]:null;if(pv&&rl&&rl.speed>.28&&typeof fxTrail==="function")fxTrail(pv[0],pv[1],r,p[0],Math.min(.22,rl.speed*.22));(KA.prev=KA.prev||{})[p[0]]=[x,y];drawBall(x,y,r,p[0],rl)}});else{G.balls.forEach(b=>{if(b.in||b.id===0)return;const[x,y]=bXY(b.x,b.y);drawBall(x,y,r,b.id,G.rollStore?G.rollStore[b.id]:null)});const c=AP&&AP.cx!=null?[AP.cx,AP.cy]:curCue();const cb=cueBall();if(cb&&(!cb.in||G.bih)){const[x,y]=bXY(c[0],c[1]);drawBall(x,y,r,0,G.rollStore?G.rollStore[0]:null);if(G.bih&&myTurnNow()&&KPLACE){ctx.save();ctx.strokeStyle="#fde68a";ctx.lineWidth=1.5;ctx.setLineDash([3,3]);ctx.beginPath();ctx.arc(x,y,r*2.4,0,7);ctx.stroke();ctx.restore()}}}
 if(!KAIM&&myTurnNow()&&!(G.trace&&KA.mv!==G.moveNo)){KAIMV=-1;updPlayBtn()}
 if(typeof fxDraw==="function")fxDraw(performance.now());if(KANIM&&G.trace&&G.trace.hit)hitPopup(G.trace.hit);
 c8Mark(r);if(HINT.on&&myTurnNow()&&!KPLACE)pickMarks(r);
 /* 球桿（玩家瞄準中，或 AI／托管出桿前的預覽） */if((KAIM&&myTurnNow())||AP){const c=AP?(AP.cx!=null?[AP.cx,AP.cy]:curCue()):curCue(),[x,y]=bXY(c[0],c[1]),A=AP?AP.ang:KAIM.ang,dx=Math.cos(A),dy=Math.sin(A),gap=r*1.4+(AP?AP.pow:KPOW)*60;ctx.save();ctx.beginPath();ctx.rect(KG.ox-RW*KG.k,KG.oy-RW*KG.k,TW*KG.k+2*RW*KG.k,TL*KG.k+2*RW*KG.k);ctx.clip();ctx.lineCap="round";ctx.save();ctx.globalAlpha=.35;ctx.strokeStyle="#000";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x-dx*gap+3,y-dy*gap+4);ctx.lineTo(x-dx*(gap+170)+3,y-dy*(gap+170)+4);ctx.stroke();ctx.restore();
const cg=ctx.createLinearGradient(x-dx*gap,y-dy*gap,x-dx*(gap+170),y-dy*(gap+170));cg.addColorStop(0,"#f3d9a4");cg.addColorStop(.25,"#d9a85e");cg.addColorStop(.55,"#8a5a2b");cg.addColorStop(.8,"#4a2c14");cg.addColorStop(1,"#241207");
ctx.strokeStyle="#1c0f06";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x-dx*gap,y-dy*gap);ctx.lineTo(x-dx*(gap+170),y-dy*(gap+170));ctx.stroke();
ctx.strokeStyle=cg;ctx.lineWidth=4.5;ctx.beginPath();ctx.moveTo(x-dx*gap,y-dy*gap);ctx.lineTo(x-dx*(gap+170),y-dy*(gap+170));ctx.stroke();
ctx.strokeStyle="rgba(255,240,200,.55)";ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x-dx*(gap+2)-dy*1.2,y-dy*(gap+2)+dx*1.2);ctx.lineTo(x-dx*(gap+90)-dy*1.2,y-dy*(gap+90)+dx*1.2);ctx.stroke();
ctx.save();ctx.shadowColor="#9ad0ff";ctx.shadowBlur=8;ctx.strokeStyle="#bfe3ff";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x-dx*gap,y-dy*gap);ctx.lineTo(x-dx*(gap+3),y-dy*(gap+3));ctx.stroke();ctx.restore();ctx.restore()}
 /* AI 提示 */if(HINT.on&&HINT.mv===G.moveNo&&HINT.pts&&HINT.pts[0]&&myTurnNow()){const h=HINT.pts[0],c0=h.cx!=null?[h.cx,h.cy]:curCue(),[hx,hy]=bXY(c0[0],c0[1]),L=90,tx=hx+Math.cos(h.ang)*L,ty=hy+Math.sin(h.ang)*L;ctx.save();if(typeof hfxBegin==="function"){hfxBegin("pool"+G.moveNo);ctx.globalAlpha=hfxAlpha();hfxStroke(()=>{ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(tx,ty)},"#00e676",3)}else{ctx.strokeStyle="#00e676";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(tx,ty);ctx.stroke()}ctx.globalAlpha=1;if(h.cx!=null){ctx.strokeStyle="#00e676";ctx.lineWidth=2;ctx.beginPath();ctx.arc(hx,hy,r*1.6,0,7);ctx.stroke()}/* 建議文字移到狀態列右側，避免壓到球桌上的目標球與標記 */HTXT=Math.round(h.pow*100)+"% "+spinName(h.sa,h.sb);ctx.restore()}
 ctx.restore();if(KV.z>1){const zr=zoomRect();ctx.save();rr(zr.x,zr.y,zr.w,zr.h,10);ctx.fillStyle="rgba(0,0,0,.65)";ctx.fill();ctx.strokeStyle="#f2c46d";ctx.lineWidth=1.2;ctx.stroke();ctx.fillStyle="#fde68a";ctx.font="800 12px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("還原 ×"+KV.z.toFixed(1),zr.x+zr.w/2,zr.y+zr.h/2);ctx.restore()}
 KSTW=KOPW; /* 狀態列：文字 + 目標球實例 */{let st="",ic=[];if(!G.over&&!KANIM){if((G.po||0)===1)st="推桿擊球";else if((G.po||0)===2)st="推桿：選擇接打或交還";else if(G.brk&&!SNK)st="開球";else if(G.bih)st=G.bih==="kitchen"?"線後自由球":G.bih==="D"?"D區自由球":"自由球";const T=targetIcons();if(T){st=(st?st+" ":"")+"目標 "+T.t;ic=T.ids}}if(st){ctx.save();ctx.font="700 11px system-ui";ctx.textAlign="left";ctx.textBaseline="middle";const ir=7,tw=ctx.measureText(st).width,w=tw+16+(ic.length?ic.length*(2*ir+3)+4:0);const sx=KOPW+4;rr(sx,2,w,TH,10);ctx.fillStyle="rgba(0,0,0,.55)";ctx.fill();ctx.fillStyle="#fde68a";ctx.fillText(st,sx+8,2.5+TH/2);ic.forEach((id,i)=>drawBall(sx+8+tw+6+ir+i*(2*ir+3),2+TH/2,ir,id));KSTW=sx+w;ctx.restore()}
 {let ht=HTXT;if(HINT.on&&myTurnNow()&&!KPLACE){pickSync();const pt=PICK.step===2?(PICK.auto?"可點③":"計算中"+(PICK.prog?PICK.prog+"%":"…")):["點①球","點②袋","","計算中"+(PICK.prog?PICK.prog+"%":"…"),"已設定"][PICK.step];ht=(ht?ht+"｜":"")+pt}if(ht){floatTxt(ht,W,H);HTXT=ht}}}
 /* 底部：力道條 / 擺球按鈕、撞擊點放大圖 */{const SA=SNK?G.sc:G.pot.map(p=>p.filter(x=>x>0).length);if(Array.isArray(SA)){if(!LSC||LSC.length!==SA.length)LSC=SA.slice();else SA.forEach((v,i)=>{const d=v-LSC[i];if(d>0)SPOP={seat:i,txt:SNK?"+"+d+" 分":"進"+d+"球",t0:Date.now()};LSC[i]=v})}}drawControls(W,H);if(SPZ)drawSpinPop(W,H);if(SPOP)drawScorePop(W,H);
 if(G.over&&G.score){ctx.save();ctx.fillStyle="#fde68a";ctx.font="900 18px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.shadowColor="#000";ctx.shadowBlur=6;ctx.fillText(G.score.banner,W/2,oy+TL*k/2);ctx.restore()}
 poolAnimMaybe()}
function tagText(s){if(SNK)return G.sc[s]+" 分";const left=g=>G.balls.filter(b=>!b.in&&b.id&&b.id!==8&&(g==="S"?b.id<8:b.id>8)).length;if(PM==="8"){const g=G.grp[s];return g?(g==="S"?"全色":"花色")+" 剩 "+left(g):"未分組"}const lf=G.balls.filter(b=>!b.in&&b.id).map(b=>b.id);return(G.turn===s&&lf.length?"目標 "+Math.min(...lf)+" 號 ":"")+"犯規 "+G.fc[s]}
function spinName(a,b){a=a||0;b=b||0;const v=b>.15?"高桿":b<-.15?"低桿":"",h=a>.15?"右塞":a<-.15?"左塞":"";return v||h?v+h:"中桿"}
function drawControls(W,H){const sr=spinRect(),ch=chipRect(),mine=myTurnNow();/* 擊球中：底部放大母球與力道條改顯示本桿的擊球點與力道（不遮球桌） */const AP2=aiPreShot(),SH=KANIM&&G.last?G.last:AP2,SP=SH?{a:SH.sa||0,b:SH.sb||0}:KSPIN;ctx.save();
 /* 撞擊點放大圖 */ctx.globalAlpha=mine||SH?1:.5;const g=ctx.createRadialGradient(sr.x-sr.r*.3,sr.y-sr.r*.35,sr.r*.1,sr.x,sr.y,sr.r);g.addColorStop(0,"#fff");g.addColorStop(1,"#c9ccd2");ctx.fillStyle=g;ctx.beginPath();ctx.arc(sr.x,sr.y,sr.r,0,7);ctx.fill();ctx.strokeStyle="rgba(0,0,0,.25)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(sr.x-sr.r,sr.y);ctx.lineTo(sr.x+sr.r,sr.y);ctx.moveTo(sr.x,sr.y-sr.r);ctx.lineTo(sr.x,sr.y+sr.r);ctx.stroke();ctx.setLineDash([3,3]);ctx.beginPath();ctx.arc(sr.x,sr.y,sr.r*.5,0,7);ctx.stroke();ctx.setLineDash([]);
 if(SH){ctx.strokeStyle="#f2c46d";ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(sr.x,sr.y,sr.r+2,0,7);ctx.stroke()}const dx=sr.x+SP.a*sr.r*.5,dy=sr.y-SP.b*sr.r*.5;ctx.fillStyle="#2563eb";ctx.beginPath();ctx.arc(dx,dy,Math.max(4.5,sr.r*.2),0,7);ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=1.5;ctx.stroke();
 ctx.fillStyle="#7c2d12";ctx.font="800 "+Math.max(10,Math.round(sr.r*.5))+"px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(spinName(SP.a,SP.b),sr.x,sr.y+sr.r*.78);ctx.globalAlpha=1;
 /* 力道條（可拖曳）＋擊球鈕，或擺球完成鈕 */if(mine&&G.bih&&KPLACE){const cw=ch.w;rr(ch.x,ch.y,cw,ch.h,12);ctx.fillStyle="#f2c46d";ctx.fill();ctx.fillStyle="#2b1d12";ctx.font="800 12px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="800 11px system-ui";ctx.fillText("拖曳母球擺放",ch.x+cw/2,ch.y+ch.h*.32);ctx.fillText("完成點此 ✓",ch.x+cw/2,ch.y+ch.h*.7);const fb=fireRect();rr(fb.x,fb.y,fb.w,fb.h,12);ctx.fillStyle="#dc2626";ctx.fill();ctx.strokeStyle="#fecaca";ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle="#fff";ctx.font="900 14px system-ui";ctx.fillText("擊球",fb.x+fb.w/2,fb.y+fb.h/2)}
 else{const pb=powRect(),fb=fireRect(),p=SH?SH.pow:KPOW;ctx.globalAlpha=mine||SH?1:.45;rr(pb.x,pb.y,pb.w,pb.h,9);ctx.fillStyle="rgba(0,0,0,.55)";ctx.fill();rr(pb.x,pb.y,Math.max(10,pb.w*p),pb.h,9);const pg=ctx.createLinearGradient(pb.x,0,pb.x+pb.w,0);pg.addColorStop(0,"#22c55e");pg.addColorStop(.6,"#facc15");pg.addColorStop(1,"#ef4444");ctx.fillStyle=pg;ctx.fill();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(pb.x+pb.w*p,pb.y+pb.h/2,pb.h/2+2,0,7);ctx.fill();const pt_=(pb.w<64?"":"力道 ")+Math.round(p*100)+"%";ctx.font="800 "+(pb.w<64?11:12)+"px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.lineWidth=3;ctx.strokeStyle="rgba(0,0,0,.85)";ctx.strokeText(pt_,pb.x+pb.w/2,pb.y+pb.h/2);ctx.fillStyle="#fff";ctx.fillText(pt_,pb.x+pb.w/2,pb.y+pb.h/2);
  const on=mine;rr(fb.x,fb.y,fb.w,fb.h,12);ctx.fillStyle=on?"#dc2626":"#5b4027";ctx.fill();ctx.strokeStyle=on?"#fecaca":"rgba(255,255,255,.25)";ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle="#fff";ctx.font="900 14px system-ui";ctx.fillText("擊球",fb.x+fb.w/2,fb.y+fb.h/2);for(const d of[-1,1]){const r2=fineRect(d);rr(r2.x,r2.y,r2.w,r2.h,10);ctx.fillStyle=on?"#3b2a1a":"#2a1f14";ctx.fill();ctx.strokeStyle="#f2c46d";ctx.lineWidth=1.2;ctx.stroke();ctx.fillStyle="#fde68a";ctx.font="900 15px system-ui";ctx.fillText(d<0?"↺":"↻",r2.x+r2.w/2,r2.y+r2.h/2)}if(on&&KAIM&&!HTXT&&KSTW<W-110){ctx.fillStyle="#fde68a";ctx.font="700 12px system-ui";ctx.textAlign="right";ctx.fillText("方向 "+(((KAIM.ang*180/Math.PI)%360+360)%360).toFixed(2)+"°",W-6,12.5)}ctx.globalAlpha=1}
 ctx.restore()}
function pvTrace(){const c=curCue(),pw=KPOW,o={cx:c[0],cy:c[1],ang:KAIM.ang,pow:pw,sa:KSPIN.a,sb:KSPIN.b};const key=[BSC,c[0].toFixed(1),c[1].toFixed(1),o.ang.toFixed(4),pw.toFixed(3),o.sa.toFixed(2),o.sb.toFixed(2),G.moveNo].join();if(KPV.k!==key){const R=simulate(G.balls.map(b=>b.id===0?Object.assign({},b,{in:false}):b),o,true,14);KPV={k:key,T:{frames:R.frames,ids:R.ids,hit:R.hit,ev:R.ev}}}return KPV.T}
const TRAILC=new WeakMap();
function drawTrails(T){const F=T.frames;if(!F||!F.length)return;const gk=[KG.ox,KG.oy,KG.k,BR].join("|");let C=TRAILC.get(T);if(!C||C.gk!==gk){const p0=F[0];
 /* 母球第一次碰到子球的影格：之前虛線、之後實線 */const ci=T.ids.indexOf(0);let fc=-1;if(ci>=0&&p0[ci]){const lim=2*BR+.35;scan:for(let f=1;f<F.length;f++){const c=F[f][ci];if(!c)break;for(let j=0;j<T.ids.length;j++){if(j===ci)continue;const q=F[f][j];if(q&&Math.hypot(q[0]-c[0],q[1]-c[1])<=lim){fc=f;break scan}}}}
 let hitId=-1;if(T.hit&&T.hit.id>0){hitId=T.hit.id;fc=Math.min(F.length-1,Math.max(1,Math.round(T.hit.f)))}else if(fc>0&&ci>=0){let bd=1e9;for(let j=0;j<T.ids.length;j++){if(j===ci)continue;const q=F[fc][j],c=F[fc][ci];if(q&&c){const d=Math.hypot(q[0]-c[0],q[1]-c[1]);if(d<bd){bd=d;hitId=T.ids[j]}}}}
 const items=T.ids.map((id,i)=>{if(!p0[i])return null;let moved=false;for(let f=1;f<F.length;f++){const q=F[f][i];if(!q||Math.abs(q[0]-p0[i][0])+Math.abs(q[1]-p0[i][1])>.4){moved=true;break}}if(!moved)return null;
  const pts=[bXY(p0[i][0],p0[i][1])];let last=p0[i];
  for(let f=1;f<F.length;f++){const q=F[f][i];if(!q){let bp=POCKETS[0],bd=1e9;for(const P of POCKETS){const d=Math.hypot(P[0]-last[0],P[1]-last[1]);if(d<bd){bd=d;bp=P}}pts.push(bXY(Math.max(0,Math.min(TW,bp[0])),Math.max(0,Math.min(TL,bp[1]))));break}last=q;pts.push(bXY(q[0],q[1]))}
  return{id,pts}});C={gk,fc,hitId,items};TRAILC.set(T,C)}
 ctx.save();ctx.lineCap="round";ctx.lineJoin="round";const lw=Math.max(.7,Math.min(1.15,BR*KG.k*.13)),fc=C.fc,hitId=C.hitId;
 C.items.forEach(it=>{if(!it)return;const id=it.id,pts=it.pts;
  const seg=(a,b,dash)=>{if(b<=a)return;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(pts[a][0],pts[a][1]);for(let k=a+1;k<=b;k++)ctx.lineTo(pts[k][0],pts[k][1]);/* 自適應對比：先畫反差色的細外框，再畫主線，任何背景都看得清楚 */if(id===0){ctx.strokeStyle="rgba(34,230,255,.30)";ctx.lineWidth=lw+1.3;ctx.stroke();ctx.strokeStyle="#ffffff";ctx.lineWidth=lw;ctx.stroke()}else if(id===hitId){ctx.strokeStyle="rgba(0,0,0,.34)";ctx.lineWidth=lw*.95+1.1;ctx.stroke();ctx.strokeStyle="rgba(245,197,66,.92)";ctx.lineWidth=lw*.95;ctx.stroke()}else{ctx.strokeStyle="rgba(0,0,0,.26)";ctx.lineWidth=lw*.8+.9;ctx.stroke();ctx.strokeStyle="rgba(255,255,255,.55)";ctx.lineWidth=lw*.8;ctx.stroke()}};
  const dash=id===0?[lw*5,lw*3.5]:(id===hitId?[lw*4.6,lw*3.2]:[lw*4,lw*3.4]),n=pts.length-1;
  if(id===0&&fc>0&&fc<=n){seg(0,fc,dash);seg(fc,n,[])}else seg(0,n,dash)});ctx.setLineDash([]);ctx.restore()}
function poolAnimMaybe(){const T=G.trace;if(!T||KA.mv===G.moveNo)return;KA.mv=G.moveNo;KA.t0=performance.now();KA.elapsed=-160;KA.last=0;KA.fxi=0;KA.roll={};KA.oriPos={};if(G.moveNo<=1)G.oriStore={};KANIM=true;if(typeof fxReset==="function")fxReset();KAIM=null;KCUE=null;KPLACE=false;cancelAnimationFrame(KA.raf);const dur=T.frames.length/30/ASPD*1000;const finishAnim=()=>{KANIM=false;try{if(typeof fxRoll==="function")fxRoll(0)}catch(_){}try{if(G.ann&&G.annMv===G.moveNo)toast(G.ann,2200)}catch(_){}try{updPlayBtn()}catch(_){}try{draw()}catch(_){}};
const step=ts=>{KA.raf=requestAnimationFrame(step);try{if(!G.trace){cancelAnimationFrame(KA.raf);finishAnim();return}if(KA.last)KA.elapsed+=Math.min(40,Math.max(0,ts-KA.last));KA.last=ts;if(KA.elapsed>=dur){cancelAnimationFrame(KA.raf);finishAnim();return}draw()}catch(e){KA._err=(KA._err||0)+1;if(KA._err>=3){cancelAnimationFrame(KA.raf);finishAnim()}}};KA._err=0;KA.raf=requestAnimationFrame(step)}
function canvasPt(e){const r=cv.getBoundingClientRect(),k=r.width/cssW||1;return{x:(e.clientX-r.left)/k,y:(e.clientY-r.top)/k}}
function ptFromEvent(e){return 0}
function tapAt(e){}
function updPlayBtn(){if(!myTurnNow()||(G.trace&&KA.mv!==G.moveNo))return;if(G.bih&&KBIH!==G.moveNo){KBIH=G.moveNo;KPLACE=true;const c=cueBall();KCUE=[c.x,c.y]}if(!KAIM&&KAIMV!==G.moveNo){KAIMV=G.moveNo;/* 預設瞄準第一顆合法目標球 */const c=curCue(),L=legalFirst(G.turn).map(id=>G.balls.find(b=>b.id===id&&!b.in)).filter(Boolean).sort((a,b)=>Math.hypot(a.x-c[0],a.y-c[1])-Math.hypot(b.x-c[0],b.y-c[1]));KAIM={ang:L[0]?Math.atan2(L[0].y-c[1],L[0].x-c[0]):-Math.PI/2}}}let KAIMV=-1;
let FOULOK=null;function foulGate(){try{if(!KAIM)return false;const c=curCue(),q={cx:G.bih?c[0]:null,cy:G.bih?c[1]:null,ang:KAIM.ang,pow:KPOW,sa:KSPIN.a,sb:KSPIN.b},key=[G.moveNo,Math.round(q.ang*1000),Math.round(KPOW*100),Math.round(KSPIN.a*20),Math.round(KSPIN.b*20),q.cx==null?"":Math.round(q.cx*10)+","+Math.round(q.cy*10)].join("|");if(FOULOK&&FOULOK.key===key&&Date.now()-FOULOK.t<10000){FOULOK=null;return false}let foul="",isF=false;const pk=[BSC,c[0].toFixed(1),c[1].toFixed(1),q.ang.toFixed(4),KPOW.toFixed(3),q.sa.toFixed(2),q.sb.toFixed(2),G.moveNo].join();const ev=KPV.k===pk&&KPV.T?KPV.T.ev:null;if(ev){const lf=legalFirst(G.turn);if(ev.scratch)foul="母球落袋";else if(ev.first<0)foul="沒碰到球";else if(SNK){const on=snkOn(),fbId=G.fbNom||-1,inL=id=>id===fbId||(on==="R"?id<=15:on==="C"?id>=16:id===on);if(!inL(ev.first))foul="先碰到非目標球";else if(ev.pots.some(id=>!inL(id)))foul="打進非目標球"}else if(PM==="9"&&(G.po||0)===1){}else if(PM==="9"&&ev.first!==lf[0])foul="沒有先碰最小號 "+lf[0]+" 號球";else if(PM==="8"&&!G.brk&&!lf.includes(ev.first))foul=G.grp[G.turn]?"先碰到非己方球":"開放球局不可先碰 8 號球";if(!foul&&!(PM==="9"&&(G.po||0)===1)){if(!ev.pots.length&&!ev.railAfter)foul="碰球後沒有球碰庫";else if(G.brk&&!SNK&&!ev.pots.length&&ev.objRail.size<4)foul="開球未達 4 顆球碰庫"}isF=!!foul}else{const S=snapG();try{if(applySpecialSim(G.turn,q)&&/犯規/.test(G.ann||"")){isF=true;foul=String(G.ann).split("，")[0].replace(/^犯規：?/,"")}}finally{restoreG(S)}}if(!isF)return false;FOULOK={key,t:Date.now()};toast("⚠ 此擊球會犯規"+(foul?"："+foul:"")+"，再按一次擊球才會出桿",2600);return true}catch(e){return false}}
function fireShot(){if(need8(mySeat())){const k=PICK&&PICK.tid===8&&PICK.P?POCKETS.indexOf(PICK.P):-1;if((G.c8==null?-1:G.c8)<0&&k<0){c8Ask();return}if(k>=0&&k!==G.c8){const A=KAIM,P=KPOW,Q=KSPIN;userSpecial("c8:"+k);KAIM=A;KPOW=P;KSPIN=Q;toast("8 號球指定"+pkName(k),1200)}}const mv=G.moveNo,keepAim=KAIM,c=curCue(),o={cx:G.bih?c[0]:null,cy:G.bih?c[1]:null,ang:KAIM.ang,pow:KPOW,sa:KSPIN.a,sb:KSPIN.b};KAIM=null;KSPIN={a:0,b:0};const wasPlace=KPLACE;KPLACE=false;userSpecial(shotStr(o));/* 擊球未成立（例如母球擺位不合法）就還原球桿 */if(G.moveNo===mv&&MODE==="single"){KAIM=keepAim;KPLACE=wasPlace;toast("此位置不能擊球，請重新擺放母球",1400);draw()}}
let AIMST=null,FINEI=0;function bsSet(p){const sl=bsSlider(),tx=sl.x+14,tw=sl.w-28;const t=Math.max(0,Math.min(1,(p.x-tx)/tw));KBS.v=Math.round((BSMIN+t*(BSMAX-BSMIN))*100)/100}(function(){let mode=null;const can=()=>KG&&myTurnNow();const PT=new Map();let PZ=null;try{cv.style.touchAction="none"}catch(_){}
 /* 雙指縮放／平移球桌畫面 */const pinchStart=()=>{const a=[...PT.values()];const mid={x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2},d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1;PZ={z0:KV.z,d0:d,T:bInv(mid.x,mid.y)};mode="pinch"};
 const pinchMove=()=>{const a=[...PT.values()];if(a.length<2||!PZ)return;const mid={x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2},d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1;let z=Math.max(1,Math.min(4,PZ.z0*d/PZ.d0));if(z<1.04){KV={z:1,ox:0,oy:0};return}const k=KG.k0*z,W=cv.width/px,H=cv.height/px;let ox=mid.x-PZ.T[0]*k,oy=mid.y-PZ.T[1]*k;ox=Math.max(Math.min(KG.ox0,W-30-TW*k),Math.min(Math.max(KG.ox0,30),ox));oy=Math.max(Math.min(KG.oy0,H-KG.bot-30-TL*k),Math.min(Math.max(KG.oy0,KG.top+30),oy));KV={z,ox,oy}};
 cv.addEventListener("pointerdown",e=>{if(!KG)return;const p=canvasPt(e);/* 第一根手指（isPrimary）代表新的觸控序列：清掉殘留的指標，避免單指被誤判成雙指縮放 */if(e.isPrimary||e.pointerType==="mouse"){PT.clear();if(mode==="pinch"){mode=null;PZ=null}}const now=Date.now();for(const[id,q]of PT)if(now-q.t>4000)PT.delete(id);p.t=now;PT.set(e.pointerId,p);if(PT.size===2){pinchStart();e.stopImmediatePropagation();e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}draw();return}if(PT.size>2){e.stopImmediatePropagation();return}if(KV.z>1){const zr=zoomRect();if(p.x>=zr.x&&p.x<=zr.x+zr.w&&p.y>=zr.y&&p.y<=zr.y+zr.h){KV={z:1,ox:0,oy:0};mode=null;e.stopImmediatePropagation();e.preventDefault();draw();return}}},true);
 cv.addEventListener("pointermove",e=>{if(KBS.drag&&e.pointerId===KBS.pid){e.stopImmediatePropagation();e.preventDefault();bsSet(canvasPt(e));if(!KANIM)poolSetBsc(KBS.v,true);else draw();return}if(PT.has(e.pointerId)){const q=canvasPt(e);q.t=Date.now();PT.set(e.pointerId,q)}if(mode==="pinch"){e.stopImmediatePropagation();e.preventDefault();pinchMove();draw()}},true);
 const pend=e=>{if(KBS.drag&&e.pointerId===KBS.pid){e.stopImmediatePropagation();e.preventDefault();KBS.drag=false;KBS.open=false;try{localStorage.setItem("poolbsc"+PM,KBS.v)}catch(_){}if(KANIM){toast("球停下後再調整球徑",1200);draw();return}poolSetBsc(KBS.v);render();if(MODE!=="single"&&typeof hostBroadcastState==="function")hostBroadcastState();return}PT.delete(e.pointerId);if(mode==="pinch"){e.stopImmediatePropagation();e.preventDefault();if(PT.size<2){mode=null;PZ=null}draw()}};cv.addEventListener("pointerup",pend,true);cv.addEventListener("pointercancel",pend,true);cv.addEventListener("lostpointercapture",e=>{PT.delete(e.pointerId);if(mode==="pinch"&&PT.size<2){mode=null;PZ=null}},true);window.addEventListener("pointerup",e=>{PT.delete(e.pointerId)},true);const inR=(p,r)=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y-4&&p.y<=r.y+r.h+4;
 const setSpin=p=>{const sr=spinRect();let a=(p.x-sr.x)/(sr.r*.5),b=-(p.y-sr.y)/(sr.r*.5);const m=Math.hypot(a,b);if(m>1){a/=m;b/=m}KSPIN={a:Math.round(a*20)/20,b:Math.round(b*20)/20}};
 const setPow=p=>{const pb=powRect();KPOW=Math.max(.02,Math.min(1,Math.round((p.x-pb.x)/pb.w*100)/100))};
 /* 瞄準：手指在母球後方（像握球桿），方向由手指指向母球 */const setAim=(p,cx,cy)=>{const d=Math.hypot(p.x-cx,p.y-cy);if(d<3)return;KAIM={ang:Math.atan2(cy-p.y,cx-p.x)}};
 cv.addEventListener("pointerdown",e=>{if(mode==="pinch"||PT.size>1||!can())return;const p=canvasPt(e),sr=spinRect(),ch=chipRect(),c=curCue(),[cx,cy]=bXY(c[0],c[1]),dc=Math.hypot(p.x-cx,p.y-cy),near=Math.max(BR*KG.k*3,26);
  if(Math.hypot(p.x-sr.x,p.y-sr.y)<sr.r+8){const now=Date.now();if(now-KDT<320)KSPIN={a:0,b:0};else{mode="spin";setSpin(p);SPZ={x0:p.x,y0:p.y,a0:KSPIN.a,b0:KSPIN.b}}KDT=now}
  else if(inR(p,fireRect())){/* 擊球鈕隨時可按：沒有瞄準就先用預設方向 */if(!KAIM){KAIMV=-1;updPlayBtn()}if(KAIM&&!foulGate()){fireShot();return}}
  else if(G.bih&&KPLACE&&inR(p,ch)){KPLACE=false}
  
  else if(!KPLACE&&inR(p,powHit())){mode="pow";setPow(p)}
  else if(G.bih&&KPLACE){mode="move";if(dc>=near){const[bx,by]=bInv(p.x,p.y);if(inArea(G.bih,bx,by)&&freeAt(bx,by,0))KCUE=[bx,by]}}
  else if(G.bih&&dc<BR*KG.k*1.8){KPLACE=true;mode="move"}
  else if(!KPLACE&&(inR(p,fineRect(-1))||inR(p,fineRect(1)))){const d=inR(p,fineRect(1))?1:-1;if(!KAIM)return;mode="fine";const t0=Date.now();const stepA=()=>{const el=Date.now()-t0;const inc=el<600?.0005:el<1800?.0015:.004;KAIM.ang+=d*inc;draw()};stepA();clearInterval(FINEI);FINEI=setInterval(stepA,70)}
    else if(p.y<cv.height/px-KG.bot){mode="aim";AIMST={sx:p.x,sy:p.y,lx:p.x,ly:p.y,t:Date.now(),moved:false};if(!KAIM)setAim(p,cx,cy)}else return;
  e.stopImmediatePropagation();e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}draw()},true);
 cv.addEventListener("pointermove",e=>{if(!mode||mode==="pinch")return;e.stopImmediatePropagation();e.preventDefault();const p=canvasPt(e),c=curCue(),[cx,cy]=bXY(c[0],c[1]);
  if(mode==="spin"){if(SPZ){const q=spinPopR()*.5;let a=SPZ.a0+(p.x-SPZ.x0)/q,b=SPZ.b0-(p.y-SPZ.y0)/q;const m=Math.hypot(a,b);if(m>1){a/=m;b/=m}KSPIN={a:Math.round(a*20)/20,b:Math.round(b*20)/20}}else setSpin(p)}else if(mode==="pow")setPow(p);else if(mode==="move"){const[bx,by]=bInv(p.x,p.y);if(inArea(G.bih,bx,by)&&freeAt(bx,by,0))KCUE=[bx,by];else{const q=[Math.max(BR,Math.min(TW-BR,bx)),Math.max(BR,Math.min(TL-BR,by))];if(inArea(G.bih,q[0],q[1])&&freeAt(q[0],q[1],0))KCUE=q}}
  else if(mode==="aim"){/* 細膩瞄準：依手指相對移動旋轉，離母球越遠越細；拖動幅度很大時才加快 */const q=AIMST;if(q){const mv=Math.hypot(p.x-q.sx,p.y-q.sy);if(mv>4)q.moved=true;if(q.moved&&KAIM){const ax=q.lx-cx,ay=q.ly-cy,bx=p.x-cx,by=p.y-cy;let da=Math.atan2(ax*by-ay*bx,ax*bx+ay*by);const sp=Math.hypot(p.x-q.lx,p.y-q.ly);const f=sp>18?.5:.18;KAIM.ang+=da*f}q.lx=p.x;q.ly=p.y}}
  draw()},true);
 const up=e=>{if(!mode||mode==="pinch")return;e.stopImmediatePropagation();e.preventDefault();clearInterval(FINEI);/* 輕點（沒拖動）：AI 提示開啟時先當作點選（目標球／袋口／停點），否則直接把球桿對到手指方向；拖曳一律是調整球桿，不受 AI 建議鎖定 */if(mode==="aim"&&AIMST&&!AIMST.moved&&Date.now()-AIMST.t<350){const p=canvasPt(e),c=curCue(),[cx,cy]=bXY(c[0],c[1]);if(!(HINT.on&&!KPLACE&&pickTap(p)))setAim(p,cx,cy)}AIMST=null;mode=null;draw()};
 cv.addEventListener("pointerup",up,true);cv.addEventListener("pointercancel",up,true)})();

function targetIcons(){const s=G.turn,on=id=>G.balls.some(b=>b.id===id&&!b.in);if(SNK){if((G.fb||0)===1)return{t:(G.fbNom||0)>0?"自由球："+(G.fbNom<=15?"紅球":SCN[G.fbNom]+"球"):"自由球：請指定",ids:(G.fbNom||0)>0?[G.fbNom]:[]};const o=snkOn();if(o==="R")return{t:"紅球",ids:[1]};if(o==="C")return{t:"彩球（任選一顆）",ids:[16,17,18,19,20,21].filter(on)};return{t:SCN[o]+"球",ids:[o]}}
 if(PM==="9"){const L=G.balls.filter(b=>!b.in&&b.id).map(b=>b.id);return L.length?{t:Math.min(...L)+" 號球",ids:[Math.min(...L)]}:null}
 if(G.brk)return null;const g=G.grp[s];if(!g)return{t:"任一（非8）",ids:[]};const L=legalFirst(s);if(L.length===1&&L[0]===8)return{t:"8 號球",ids:[8]};return{t:g==="S"?"全色":"花色",ids:L.sort((a,b)=>a-b)}}

function shotBadge(o){const W=cv.width/px,bw=118,bh=64,x=Math.min(W-6,KG.ox+TW*KG.k)-bw-6,y=Math.max(KG.top+4,KG.oy+6);ctx.save();rr(x,y,bw,bh,12);ctx.fillStyle="rgba(10,8,5,.78)";ctx.fill();ctx.strokeStyle="#f2c46d";ctx.lineWidth=1.2;ctx.stroke();
 const r=22,cx=x+8+r,cy=y+bh/2;const g=ctx.createRadialGradient(cx-r*.3,cy-r*.35,r*.1,cx,cy,r);g.addColorStop(0,"#fff");g.addColorStop(1,"#c9ccd2");ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.fill();ctx.strokeStyle="rgba(0,0,0,.25)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx-r,cy);ctx.lineTo(cx+r,cy);ctx.moveTo(cx,cy-r);ctx.lineTo(cx,cy+r);ctx.stroke();
 const dx=cx+(o.sa||0)*r*.5,dy=cy-(o.sb||0)*r*.5;ctx.fillStyle="#2563eb";ctx.beginPath();ctx.arc(dx,dy,4,0,7);ctx.fill();ctx.strokeStyle="#fff";ctx.lineWidth=1.5;ctx.stroke();
 const tx=cx+r+8,tw=x+bw-8-tx;ctx.fillStyle="#fde68a";ctx.font="800 12px system-ui";ctx.textAlign="left";ctx.textBaseline="middle";ctx.fillText(spinName(o.sa,o.sb),tx,y+16);ctx.font="700 11px system-ui";ctx.fillStyle="#fff";ctx.fillText("力道 "+Math.round(o.pow*100)+"%",tx,y+34);
 rr(tx,y+45,tw,7,3.5);ctx.fillStyle="#3b2a1a";ctx.fill();rr(tx,y+45,Math.max(5,tw*o.pow),7,3.5);const pg=ctx.createLinearGradient(tx,0,tx+tw,0);pg.addColorStop(0,"#22c55e");pg.addColorStop(.6,"#facc15");pg.addColorStop(1,"#ef4444");ctx.fillStyle=pg;ctx.fill();ctx.restore()}

/* ===== 球徑自適應：依螢幕上球的實際像素大小自動決定（球直徑至少約 15 像素），不需手動調整 ===== */
function autoBall(k0){if(KANIM||G.over)return;if(!(MODE==="single"||(typeof NET!=="undefined"&&NET.isHost)))return;const want=Math.max(1,Math.min(2.2,Math.round(7.5/((SNK?2.625:2.858)*k0)*20)/20));if(Math.abs(want-G.bsc)<.12&&G.bsc>=1)return;if(G.shots>0&&Math.abs(want-G.bsc)<.3)return;const v="bsc:"+want;if(applySpecial(mySeat()>=0?mySeat():0,v)){KPV.k="";if(KCUE){const c=cueBall();KCUE=[c.x,c.y]}if(MODE!=="single"&&typeof hostBroadcastState==="function")setTimeout(hostBroadcastState,0)}}
/* ===== AI／托管出桿前停留預覽 ===== */
const AIPRE_MS=850;let AIPRE=null;
function poolWait(){if(G.over||window.PAUSED)return false;const key=G.moveNo+"|"+G.turn;if(!AIPRE||AIPRE.key!==key){const o=aiIntent(G.turn);AIPRE={key,o,t:performance.now(),sh:o&&o.a==="sp"?parseShot(o.v):null};KPV.k="";if(typeof draw==="function")draw();setTimeout(()=>{try{draw()}catch(_){}},AIPRE_MS+20);return true}return performance.now()-AIPRE.t<AIPRE_MS}
function poolTake(seat){const key=G.moveNo+"|"+seat;if(AIPRE&&AIPRE.key===key){const o=AIPRE.o;AIPRE=null;return o}return aiIntent(seat)}
function aiPreShot(){if(!AIPRE||KANIM||G.over)return null;if(AIPRE.key!==G.moveNo+"|"+G.turn)return null;return AIPRE.sh}
function pvTraceFor(o){const c=o.cx!=null?[o.cx,o.cy]:curCue();const key=["ai",BSC,c[0].toFixed(1),c[1].toFixed(1),o.ang.toFixed(4),o.pow.toFixed(3),(o.sa||0).toFixed(2),(o.sb||0).toFixed(2),G.moveNo].join();if(KPV.k!==key){const R=simulate(G.balls.map(b=>b.id===0?Object.assign({},b,{in:false}):b),Object.assign({},o,{cx:c[0],cy:c[1]}),true,14);KPV={k:key,T:{frames:R.frames,ids:R.ids,hit:R.hit,ev:R.ev}}}return KPV.T}
/* ===== 母子球撞擊瞬間：浮動放大圖，2 秒後消失 ===== */
let HITP={mv:-1,t:0};
function hitPopup(h){const ft=Math.max(0,KA.elapsed||0)/1000*ASPD*30;if(ft<h.f)return;if(HITP.mv!==G.moveNo){HITP={mv:G.moveNo,t:performance.now()}}const el=performance.now()-HITP.t;if(el>2000)return;
 const W=cv.width/px,R=Math.min(62,W*.17),al=el<150?el/150:el>1700?(2000-el)/300:1;const mx=(h.cx+h.ox)/2,my=(h.cy+h.oy)/2;const[sx,sy]=bXY(mx,my);
 /* 放在離撞擊點最遠的球桌角落，盡量不擋住撞擊處 */const cxL=KG.ox+R+6,cxR=KG.ox+TW*KG.k-R-6,cyT=KG.oy+R+6,cyB=KG.oy+TL*KG.k-R-6;const px_=sx<(KG.ox+TW*KG.k/2)?cxR:cxL,py_=sy<(KG.oy+TL*KG.k/2)?cyB:cyT;
 ctx.save();ctx.globalAlpha=Math.max(0,al);ctx.beginPath();ctx.arc(px_,py_,R+3,0,7);ctx.fillStyle="#f2c46d";ctx.fill();ctx.beginPath();ctx.arc(px_,py_,R,0,7);ctx.fillStyle=SNK?"#127a45":"#13875a";ctx.fill();ctx.save();ctx.clip();
 const z=R*.3/BR;const P=(x,y)=>[px_+(x-mx)*z,py_+(y-my)*z];
 /* 撞擊後的行進方向（取撞擊後幾格軌跡） */const T=G.trace,f2=Math.min(T.frames.length-1,Math.ceil(h.f)+4),ic=T.ids.indexOf(0),io=T.ids.indexOf(h.id),F=T.frames[f2];
 const arrow=(x0,y0,x1,y1,col)=>{const dx=x1-x0,dy=y1-y0,d=Math.hypot(dx,dy);if(d<.3)return;const ux=dx/d,uy=dy/d,L=R*.75;const[a,b]=P(x0,y0);const ex=a+ux*L,ey=b+uy*L;ctx.strokeStyle=col;ctx.lineWidth=2.2;ctx.setLineDash([5,3]);ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(ex,ey);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(ex+ux*7,ey+uy*7);ctx.lineTo(ex-uy*4,ey+ux*4);ctx.lineTo(ex+uy*4,ey-ux*4);ctx.closePath();ctx.fill()};
 if(F&&F[io])arrow(h.ox,h.oy,F[io][0],F[io][1],"#111");if(F&&F[ic])arrow(h.cx,h.cy,F[ic][0],F[ic][1],"#fff");
 {const[a,b]=P(h.ox,h.oy);drawBall(a,b,BR*z,h.id)}{const[a,b]=P(h.cx,h.cy);drawBall(a,b,BR*z,0)}
 /* 撞擊點 */{const[a,b]=P(h.cx+(h.ox-h.cx)/2,h.cy+(h.oy-h.cy)/2);ctx.fillStyle="#facc15";ctx.beginPath();for(let i=0;i<10;i++){const rr2=i%2?3:7,an=i*Math.PI/5;ctx.lineTo(a+Math.cos(an)*rr2,b+Math.sin(an)*rr2)}ctx.closePath();ctx.fill()}
 ctx.restore();/* 厚薄說明 */const dx=h.ox-h.cx,dy=h.oy-h.cy;const iv=T.frames[0]&&T.frames[Math.max(0,Math.floor(h.f)-1)];let thick="";if(iv&&iv[ic]){const vx=h.cx-iv[ic][0],vy=h.cy-iv[ic][1],vd=Math.hypot(vx,vy),dd=Math.hypot(dx,dy);if(vd>.01){const cs=Math.abs((vx*dx+vy*dy)/(vd*dd));const ang=Math.acos(Math.min(1,cs))*180/Math.PI;thick="切角 "+ang.toFixed(0)+"°"}}ctx.fillStyle="rgba(0,0,0,.7)";rr(px_-34,py_+R-10,68,18,9);ctx.fill();ctx.fillStyle="#fde68a";ctx.font="800 11px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(thick||"撞擊",px_,py_+R-1);ctx.restore();
 if(el<2000)requestAnimationFrame(()=>{if(!KANIM)try{draw()}catch(_){}})}

/* ===== AI 點選擊球：①目標球 ②袋口 ③母球停點 → AI 自動算出方向、擊球點、力道 ===== */
let PICK={mv:-1,step:0,tid:0,P:null,goal:null};
function pickSync(){if(PICK.mv!==G.moveNo)PICK={mv:G.moveNo,step:0,tid:0,P:null,goal:null}}
function pocketScr(P){return bXY(Math.max(0,Math.min(TW,P[0])),Math.max(0,Math.min(TL,P[1])))}
function pickTap(p){pickSync();const r=BR*KG.k;
 /* 隨時可重新點目標球 */const nearBall=()=>{let best=null,bd=Math.max(16,r*2.2);for(const b of G.balls){if(b.in||b.id===0)continue;const[x,y]=bXY(b.x,b.y),d=Math.hypot(p.x-x,p.y-y);if(d<bd){bd=d;best=b}}return best};
 if(PICK.step===0||PICK.step>=3){const b=nearBall();if(!b)return false;if(!legalFirst(G.turn).includes(b.id)){toast("這顆不是合法的目標球，擊球會犯規（已直接瞄準）",1500);return false}pickStart(b.id);return true}
 if(PICK.step===1){let best=null,bd=46;for(const P of POCKETS){const[x,y]=pocketScr(P),d=Math.hypot(p.x-x,p.y-y);if(d<bd){bd=d;best=P}}if(!best){const b=nearBall();if(b&&legalFirst(G.turn).includes(b.id)){pickStart(b.id);return true}return false}PICK.P=best;PICK.step=2;PICK.goal=null;PICK.auto=false;draw();setTimeout(pickSolve,30);return true}
 if(PICK.step===2){/* 點到其他子球＝重新開始（①②③ 全部清除，以新球為 ①） */const nb=nearBall();if(nb){if(!legalFirst(G.turn).includes(nb.id)){toast("這顆不是合法的目標球，擊球會犯規（已直接瞄準）",1500);return false}pickStart(nb.id);return true}{let bp=null,bd=40;for(const Q of POCKETS){const[x,y]=pocketScr(Q),d=Math.hypot(p.x-x,p.y-y);if(d<bd){bd=d;bp=Q}}if(bp){/* 不接受 AI 挑的袋口：手動改點其他袋口 */PICK.P=bp;PICK.goal=null;PICK.auto=false;PICK.step=2;draw();setTimeout(pickSolve,30);return true}}const[gx,gy]=bInv(p.x,p.y);PICK.goal=[Math.max(BR,Math.min(TW-BR,gx)),Math.max(BR,Math.min(TL-BR,gy))];PICK.step=3;draw();setTimeout(pickSolve,30);return true}
 return false}
function pickMarks(r){pickSync();ctx.save();ctx.lineWidth=2;ctx.strokeStyle="#facc15";if(PICK.step>=1){const b=G.balls.find(q=>q.id===PICK.tid&&!q.in);if(b){const[x,y]=bXY(b.x,b.y);ctx.beginPath();ctx.arc(x,y,r*1.7+2,0,7);ctx.stroke();ctx.fillStyle="#facc15";ctx.font="900 11px system-ui";ctx.textAlign="center";ctx.fillText("①",x,y-r*1.7-6)}}
 if(PICK.step>=1&&PICK.odds)PICK.odds.forEach((o,i)=>{const[x,y]=pocketScr(POCKETS[i]);const col=oddsCol(o);ctx.save();ctx.strokeStyle=col;ctx.lineWidth=2.5;ctx.setLineDash(o.p>0?[]:[3,3]);ctx.beginPath();ctx.arc(x,y,Math.max(10,MC*KG.k*.85),0,7);ctx.stroke();ctx.setLineDash([]);const lab=o.p>0?Math.round(o.p*100)+"%":o.alt?"迂迴":"✕";ctx.font="800 10px system-ui";const tw=ctx.measureText(lab).width+8,ly=y+(y<KG.oy+TL*KG.k/2?MC*KG.k+12:-MC*KG.k-12),lx=Math.max(KG.ox+tw/2,Math.min(KG.ox+TW*KG.k-tw/2,x));ctx.textAlign="center";ctx.textBaseline="middle";ctx.lineJoin="round";ctx.lineWidth=3;ctx.strokeStyle="rgba(0,0,0,.8)";ctx.strokeText(lab,lx,ly);ctx.fillStyle=col;ctx.fillText(lab,lx,ly);ctx.restore()});
 if(PICK.step>=2&&PICK.P){const[x,y]=pocketScr(PICK.P);ctx.beginPath();ctx.arc(x,y,Math.max(12,MC*KG.k),0,7);ctx.stroke();ctx.fillStyle="#facc15";ctx.font="900 11px system-ui";ctx.textAlign="center";ctx.fillText("②",x,y+(y<KG.oy+TL*KG.k/2?24:-18))}
 if(PICK.step>=3&&PICK.goal){const[x,y]=bXY(PICK.goal[0],PICK.goal[1]),d=Math.max(6,r);ctx.beginPath();ctx.moveTo(x-d,y-d);ctx.lineTo(x+d,y+d);ctx.moveTo(x+d,y-d);ctx.lineTo(x-d,y+d);ctx.stroke();ctx.beginPath();ctx.setLineDash([3,3]);ctx.arc(x,y,r,0,7);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle="#facc15";ctx.font="900 11px system-ui";ctx.textAlign="center";ctx.fillText("③",x,y-d-5)}ctx.restore()}
function snkPotsLegal(ev){const on=snkOn(),fb=(G.fbNom||0)>0?G.fbNom:-1;const ok=id=>id===fb||(on==="R"?id<=15:on==="C"?id>=16:id===on);if(ev.pots.some(id=>!ok(id)))return false;if(on==="C"&&ev.pots.filter(id=>id>15&&id!==fb).length>1)return false;return true}
function pickEval(o,c,goal,tid,P){const R=simulate(G.balls.map(b=>b.id===0?Object.assign({},b,{in:false}):b),Object.assign({},o,{cx:c[0],cy:c[1]}),false,14);const ev=R.ev;if(!ev.pots.includes(tid)||ev.scratch)return{bad:true};if(!legalFirst(G.turn).includes(ev.first))return{bad:true};if(SNK&&!snkPotsLegal(ev))return{bad:true};const pp=ev.pp&&ev.pp[tid];if(pp){let bi=null,bd=1e9;for(const Q of POCKETS){const d=Math.hypot(Q[0]-pp[0],Q[1]-pp[1]);if(d<bd){bd=d;bi=Q}}if(bi!==P)return{bad:true}}const cu=R.B.find(b=>b.id===0);return{bad:false,d:goal?Math.hypot(cu.x-goal[0],cu.y-goal[1]):0}}
/* 規則上是否合法（不犯規、且把指定球打進） */
function pickLegal(s,o,c,tid){const S=snapG();const q=Object.assign({},o,{cx:G.bih?c[0]:null,cy:G.bih?c[1]:null});const n0=G.pot[s].length;const ok=applySpecialSim(s,q);const good=ok&&!/犯規/.test(G.ann)&&G.pot[s].slice(n0).includes(tid)&&!(G.over&&G.score&&G.score.win!==s);restoreG(S);return good}
/* 路徑：直接 → 一顆星／兩顆星（母球吃庫）→ 翻袋（子球吃庫進袋）→ 一顆星＋翻袋 */
function pickRoutes(s,c,t,P){const R=[];const AP=aimP(P);const px=AP[0]-t.x,py=AP[1]-t.y,pd=Math.hypot(px,py);const gx=t.x-px/pd*2*BR,gy=t.y-py/pd*2*BR;const need=d=>Math.sqrt(2*MU_R*GR*d*1.6)/VMAX;
 const clearTP=segClear(G.balls,t.x,t.y,AP[0],AP[1],[0,t.id],2*BR-.05);
 if(clearTP&&segClear(G.balls,c[0],c[1],gx,gy,[0,t.id],2*BR-.05))R.push({name:"直接",ang:Math.atan2(gy-c[1],gx-c[0]),pow:need(Math.hypot(gx-c[0],gy-c[1])+pd),exact:true});
 const RL=railLines(),add=(name,m,base,n)=>{const a0=Math.atan2(m[1]-c[1],m[0]-c[0]),pw=Math.min(1,need(base)/Math.pow(.86,n)*1.6+.05);const r=kickSearch(c[0],c[1],t,P,a0,pw,0);if(r&&r.err<.5)R.push({name,ang:r.ang,pow:pw})};
 /* 母球吃庫到假想球位置（子球到袋口須通） */if(clearTP){for(const r of RL){const m=mirror([gx,gy],r);add("一顆星",m,Math.hypot(m[0]-c[0],m[1]-c[1])+pd,1)}for(let i=0;i<4;i++)for(let j=0;j<4;j++){if(i===j||RL[i][0]===RL[j][0])continue;const m=mirror(mirror([gx,gy],RL[j]),RL[i]);add("兩顆星",m,Math.hypot(m[0]-c[0],m[1]-c[1])+pd,2)}}
 /* 翻袋：子球先吃一庫再進袋（袋口對庫邊鏡射） */for(const r of RL){const P2=mirror(AP,r);const qx=P2[0]-t.x,qy=P2[1]-t.y,qd=Math.hypot(qx,qy);const g2=[t.x-qx/qd*2*BR,t.y-qy/qd*2*BR];if(segClear(G.balls,c[0],c[1],g2[0],g2[1],[0,t.id],2*BR-.05))add("翻袋",g2,Math.hypot(g2[0]-c[0],g2[1]-c[1])+qd*1.3,1);else for(const r2 of RL){const m=mirror(g2,r2);add("一顆星翻袋",m,Math.hypot(m[0]-c[0],m[1]-c[1])+qd*1.3,2)}}
 return R}
function routeName(R,tid){const ev=R.ev;const k=ev.cr0||0;let n=ev.first!==tid?"組合球／借球":k===0?"直接":k===1?"一顆星":k===2?"兩顆星":k+"顆星";if(ev.objRail&&ev.objRail.has&&ev.objRail.has(tid)&&ev.first===tid)n+=(n==="直接"?"翻袋":"＋翻袋");return n}
function pickSolve(){const s=G.turn,c=curCue(),t=G.balls.find(b=>b.id===PICK.tid&&!b.in),P=PICK.P,goal=PICK.goal;if(!t||!P)return;const ctx0={s,c,t,P,goal,mv0:G.moveNo,tid0:PICK.tid,bsc:BSC};
 const routes=pickRoutes(s,c,t,P);const VAL=[];
 for(const rt of routes.slice(0,9)){if(rt.exact){const kr=kickSearch(c[0],c[1],t,P,rt.ang,Math.min(1,rt.pow*2.2+.05),0);if(kr&&kr.err<.5)rt.ang=kr.ang}const ms=rt.exact?[.7,.9,1.1,1.4,1.8,2.3,2.9,3.6]:[.75,1,1.3,1.7,2.2];const sbs=rt.exact?[-.9,-.6,-.3,0,.3,.6,.9]:[-.5,0,.5];const sas=rt.exact?[0,.5,-.5]:[0];
  for(const m of ms)for(const sb of sbs)for(const sa of sas){const pw=Math.max(.03,Math.min(1,rt.pow*m+.02));const angs=(rt.exact&&sb===0&&sa===0)?[rt.ang,rt.ang-.003,rt.ang+.003]:[rt.ang];for(const ang0 of angs){let ang=ang0;if(!rt.exact){const r=kickSearch(c[0],c[1],t,P,rt.ang,pw,sb);if(!r||r.err>.5)continue;ang=r.ang}const o={ang,pow:pw,sa,sb,route:rt.name};const e=pickEval(o,c,goal,t.id,P);if(!e.bad){o.d=e.d;VAL.push(o)}}}}
 if(pickFinish(ctx0,VAL,false))return;
 /* 常規路徑都不行：不擇手段——全方位掃描（任何角度、力道、旋轉；含組合球、借球、多庫、翻袋），再精修 */pickGlobal(ctx0)}
function pickStale(x){return G.moveNo!==x.mv0||PICK.tid!==x.tid0||PICK.P!==x.P||PICK.goal!==x.goal||BSC!==x.bsc}
function pickRestartIfBsc(x){if(BSC!==x.bsc&&G.moveNo===x.mv0&&PICK.tid===x.tid0&&PICK.P===x.P&&PICK.goal===x.goal&&PICK.step===2){PICK.prog=0;setTimeout(pickSolve,30);return true}return false}
function pickGlobal(x){const{c,t,P}=x;const all=G.balls.map(b=>b.id===0?Object.assign({},b,{in:false}):b);const seeds=[];const jobs=[];for(let i=0;i<720;i++)for(const pw of[.32,.58,.9])jobs.push([i*Math.PI/360,pw]);let k=0;PICK.prog=0;
 const LF=legalFirst(G.turn);const evalF=(ang,pow,sb,sa)=>{const R=simulate(all,{cx:c[0],cy:c[1],ang,pow,sa:sa||0,sb:sb||0,probe:{id:t.id,px:P[0],py:P[1]}},false,10);const ev=R.ev;let f;if(ev.pots.includes(t.id)&&ev.pp&&ev.pp[t.id]){let bi=null,bd=1e9;for(const Q of POCKETS){const d=Math.hypot(Q[0]-ev.pp[t.id][0],Q[1]-ev.pp[t.id][1]);if(d<bd){bd=d;bi=Q}}f=bi===P&&!ev.scratch&&LF.includes(ev.first)&&(!SNK||snkPotsLegal(ev))?0:30}else f=ev.dp<1e8?ev.dp+2:999;return f};
 const step1=()=>{if(pickStale(x)){pickRestartIfBsc(x);return}const t0=performance.now();while(k<jobs.length&&performance.now()-t0<40){const[a,pw]=jobs[k++];const f=evalF(a,pw);if(f<14)seeds.push({ang:a,pow:pw,f})}PICK.prog=Math.round(k/jobs.length*60);draw();if(k<jobs.length){setTimeout(step1,0);return}seeds.sort((a,b)=>a.f-b.f);refine(seeds.slice(0,24),0,[])};
 const refine=(S,i,VAL)=>{if(pickStale(x)){pickRestartIfBsc(x);return}const t0=performance.now();while(i<S.length&&performance.now()-t0<40){const sd=S[i++];for(const pm of[1,.85,1.2])for(const sb of[0,-.5,.5]){const pw=Math.max(.03,Math.min(1,sd.pow*pm));let lo=sd.ang-.0045,hi=sd.ang+.0045,best=sd.ang,bf=evalF(sd.ang,pw,sb);for(let it=0;it<12&&bf>0;it++){const a1=lo+(hi-lo)*.382,a2=lo+(hi-lo)*.618,f1=evalF(a1,pw,sb),f2=evalF(a2,pw,sb);if(f1<bf){bf=f1;best=a1}if(f2<bf){bf=f2;best=a2}if(f1<f2)hi=a2;else lo=a1}if(bf===0){const o={ang:best,pow:pw,sa:0,sb};const e=pickEval(o,c,x.goal,t.id,P);if(!e.bad){const R=simulate(all,Object.assign({},o,{cx:c[0],cy:c[1]}),false,10);o.route=routeName(R,t.id);o.d=e.d;VAL.push(o)}}}}PICK.prog=60+Math.round(i/Math.max(1,S.length)*40);draw();if(i<S.length){setTimeout(()=>refine(S,i,VAL),0);return}PICK.prog=0;pickFinish(x,VAL,true)};
 setTimeout(step1,0)}
function pickFinish(x,VAL,final){const{s,c,t,P,goal}=x;let best=null;const LEG=[];
 if(goal){VAL.sort((a,b)=>a.d-b.d);for(const o of VAL){if(pickLegal(s,o,c,t.id)){LEG.push(o);if(LEG.length>=3)break}}best=LEG[0]||null}
 else{const pool=VAL.slice(0,220);for(const o of pool){o.cx=G.bih?c[0]:null;o.cy=G.bih?c[1]:null;o.v=scoreShot(s,o)}pool.sort((a,b)=>b.v-a.v);for(const o of pool){if(!pickLegal(s,o,c,t.id))continue;LEG.push(o);if(LEG.length>=5)break}for(const o of LEG){o.vd=scoreShot(s,o,true)+(o.route==="直接"?12:o.route==="翻袋"?4:0);if(!best||o.vd>best.vd)best=o}}
 if(pickStale(x)){pickRestartIfBsc(x);return true}
 if(best&&goal){for(let it=0;it<3;it++){let imp=false;for(const ch of[{pow:best.pow*.96},{pow:best.pow*1.04},{sb:best.sb+.12},{sb:best.sb-.12},{sa:(best.sa||0)+.15},{sa:(best.sa||0)-.15}]){const o=Object.assign({},best,ch);o.pow=Math.max(.02,Math.min(1,o.pow));o.sb=Math.max(-1,Math.min(1,o.sb));o.sa=Math.max(-1,Math.min(1,o.sa));const e=pickEval(o,c,goal,t.id,P);if(!e.bad&&e.d<best.d-.2&&pickLegal(s,o,c,t.id)){o.d=e.d;best=o;imp=true}}if(!imp)break}}
 if(!best){if(!final)return false;PICK={mv:G.moveNo,step:0,tid:0,P:null,goal:null};toast("無法達成：已試過直接、一顆星、兩顆星、翻袋、組合球、借球及全方位掃描，都無法在不犯規的情況下把這顆球打進指定袋口。請重新點選 ①②③",3000);draw();return true}
 KAIM={ang:best.ang};KPOW=Math.round(best.pow*1000)/1000;KSPIN={a:Math.round((best.sa||0)*100)/100,b:Math.round(best.sb*100)/100};KPV.k="";const rn="（"+best.route+"）";if(goal){PICK.step=4;toast("已設定"+rn+"：力道 "+Math.round(best.pow*100)+"%、"+spinName(best.sa,best.sb)+"，母球預計停在離指定點 "+best.d.toFixed(0)+" 公分處",2400)}else{PICK.auto=true;toast("已設定"+rn+"：力道 "+Math.round(best.pow*100)+"%、"+spinName(best.sa,best.sb)+"（AI 自動走位）",2000)}draw();return true}

/* ===== 點了子球：估算每個袋口的進球機率，用顏色標示並自動挑最大的 ===== */
function oddsCol(o){return o.p>=.8?"#22c55e":o.p>=.5?"#a3e635":o.p>=.2?"#facc15":o.p>0?"#fb923c":o.alt?"#60a5fa":"#ef4444"}
function pocketOdds(tid){const c=curCue(),t=G.balls.find(b=>b.id===tid&&!b.in);const s=G.turn;const all=G.balls.map(b=>b.id===0?Object.assign({},b,{in:false}):b);
 return POCKETS.map(P=>{const AP=aimP(P);const px=AP[0]-t.x,py=AP[1]-t.y,pd=Math.hypot(px,py);const gx=t.x-px/pd*2*BR,gy=t.y-py/pd*2*BR;const clearTP=segClear(G.balls,t.x,t.y,AP[0],AP[1],[0,t.id],2*BR-.05),clearCG=segClear(G.balls,c[0],c[1],gx,gy,[0,t.id],2*BR-.05);
  if(!clearTP||!clearCG)return{p:0,alt:true};const ang=Math.atan2(gy-c[1],gx-c[0]),d1=Math.hypot(gx-c[0],gy-c[1]);const cs=((gx-c[0])*px+(gy-c[1])*py)/(d1*pd);if(cs<.12)return{p:0,alt:true};
  const need=Math.sqrt(2*MU_R*GR*(d1*1.7+pd/(cs*cs+.2)))/VMAX,pow=Math.min(1,need*1.8+.04);
  /* 對方向加入小誤差（約 ±0.25°）試打，進袋比例＝機率；再確認不犯規 */let ok=0,n=0;for(const da of[0,-.003,.003,-.006,.006,-.01,.01]){n++;const o={ang:ang+da,pow,sa:0,sb:0};const e=pickEval(o,c,null,t.id,P);if(!e.bad)ok++}let p=ok/n;if(p>0&&!pickLegal(s,{ang,pow,sa:0,sb:0},c,t.id))p=0;return{p,alt:p===0}})}
function pickStart(tid){PICK={mv:G.moveNo,step:1,tid,P:null,goal:null,odds:pocketOdds(tid)};let bi=-1,bp=0;PICK.odds.forEach((o,i)=>{if(o.p>bp){bp=o.p;bi=i}});
 if(bi>=0){PICK.P=POCKETS[bi];PICK.step=2;PICK.auto=false;toast("AI 自動挑選進球機率最高的袋口（"+Math.round(bp*100)+"%），不同意可點其他袋口",1800);setTimeout(pickSolve,30)}
 else toast("沒有可直接進的袋口，請點選袋口（藍色＝需迂迴，AI 會嘗試其他路徑）",2200)}

/* ========== 勝率、AI 節奏 ========== */
function evalMaybe(){if(G.over)return;if(MODE==="net"&&!NET.isHost)return;if(G.wrMove===G.moveNo&&G.wr)return;G.wrMove=G.moveNo;try{G.wr=winRates()}catch(e){}}
const LV_NAME={1:"尚可",2:"準確",3:"精準"};
try{localStorage.setItem(KIT_PRE+"_ai_level","2")}catch(e){}function aiLevel(){const v=+(localStorage.getItem(KIT_PRE+"_ai_level")||2);return LV_NAME[v]?v:2}
function setAiLevel(v){try{localStorage.setItem(KIT_PRE+"_ai_level",v)}catch{}document.querySelectorAll("#segLv button").forEach(b=>b.classList.toggle("on",+b.dataset.v===v));const b=$("bLv");if(b)b.textContent="AI "+LV_NAME[v]}
/* ========== 模式與介面 ========== */
let MODE="single";/* single | net */
let SOLO={me:1,auto:false};
let autoTimer=0;
function mySeat(){return MODE==="single"?0:(NET.color?NET.color-1:-1)}
function myColorForPlay(){return mySeat()+1}
function autoOn(){return MODE==="single"?SOLO.auto:!!NET.auto}
function canActNow(){if(G.over||window.PAUSED)return false;const s=mySeat();if(s<0||autoOn())return false;if(G.turn!==s)return false;return MODE==="single"||NET.joined}
function canPlayNow(){return canActNow()&&!specialAsk(mySeat())}
let FBASK=-1;function fbAskMaybe(){if(!SNK||(G.fb||0)!==1||(G.fbNom||0)>0||G.over||mySeat()!==G.turn)return;if(FBASK===G.moveNo)return;FBASK=G.moveNo;const btns=[];const red=G.balls.find(b=>!b.in&&b.id>=1&&b.id<=15);if(red)btns.push({t:"紅球",f:()=>userSpecial("fb:"+red.id)});for(let id=16;id<=21;id++)if(onTable(id))btns.push({t:SCN[id]+"球",f:()=>userSpecial("fb:"+id)});showMsg("自由球（Free Ball）","母球被做斯諾克，你可以指定任意一顆球為自由球：打進自由球以目標球的分數計分，彩球自由球打進後會放回置球點。請指定：",btns)}
let POASK=-1;function poAskMaybe(){if((G.po||0)!==2||G.over||mySeat()!==G.turn)return;if(POASK===G.moveNo)return;POASK=G.moveNo;showMsg("推桿（Push-out）","對手已推桿完成。你要接打目前的球局，還是交還給對手擊球？",[{t:"接打",pri:1,f:()=>userSpecial("po:accept")},{t:"交還對手",f:()=>userSpecial("po:pass")}])}
function render(){const net=MODE==="net",player=mySeat()>=0,sp=!!specialAsk(mySeat());["bHint","bAuto"].forEach(id=>$(id).classList.toggle("hidden",!player));["bPlay","bPass","bHint","bAuto"].forEach(id=>$(id).classList.toggle("over-hide",G.over));$("bNew").classList.toggle("hidden",net&&!NET.isHost);$("bPass").textContent=typeof PASS_WORD!=="undefined"?PASS_WORD:"過";const bp=$("bPush");if(bp)bp.classList.toggle("hidden",!(PM==="9"&&(G.po||0)===0&&G.shots===1&&canActNow()));const bf=$("bFb");if(bf){const n8=canActNow()&&need8(mySeat());bf.textContent=n8?"指定袋口":"改指定自由球";bf.classList.toggle("hidden",!(n8||SNK&&(G.fb||0)===1&&(G.fbNom||0)>0&&canActNow()))};
 const au=autoOn();$("bAuto").textContent=au?"取消托管":"托管";$("bAuto").classList.toggle("on",au);[...SELC].forEach(c=>{if(mySeat()<0||!G.hands[mySeat()]||!G.hands[mySeat()].includes(c))SELC.delete(c)});const cp=canPlayNow()&&canPass(mySeat());$("bPass").disabled=!cp;$("bPass").style.opacity=cp?1:.45;$("bPlay").style.opacity=sp?.45:1;updPlayBtn();netLabel();draw();netAutoMaybe();hostAiMaybe();fitBar();fitTop();hintMaybe();poAskMaybe();raAskMaybe();if(!((G.ra||0)>0))fbAskMaybe();c8AskMaybe()}
let hostAiT=0;function seatNeedsAi(i){const p=NET.players[i+1];return!p||(p.off&&p.cid!==ME.cid&&p.pk!==ME.pk)}
function aiDelay(){return[0,650,900,1100][aiLevel()]||800}
function hostAiMaybe(){if(MODE!=="net"||!NET.isHost||G.over||window.PAUSED||!seatNeedsAi(G.turn))return;const key="ai|"+G.moveNo;if(NET._aiKey===key)return;NET._aiKey=key;clearTimeout(hostAiT);hostAiT=setTimeout(function _kw(){if(window.KANIM||KANIM||poolWait()){hostAiT=setTimeout(_kw,100);return}if(MODE!=="net"||!NET.isHost||G.over||window.PAUSED||!seatNeedsAi(G.turn)||"ai|"+G.moveNo!==key)return;if(aiAct(G.turn)){afterMoveFx();render();finishCheck();hostBroadcastState()}},aiDelay())}
let netAutoT=0;function netAutoMaybe(){if(MODE!=="net"||!NET.auto||G.over||window.PAUSED||!NET.joined||mySeat()!==G.turn)return;if(!NET.isHost&&typeof PUBLIC_HANDS==="undefined"&&(!MYHAND||MYHAND.mv!==G.moveNo))return;const key=G.moveNo+"|"+G.turn;if(NET._autoKey===key)return;NET._autoKey=key;setTimeout(()=>{if(NET._autoKey===key&&G.moveNo+"|"+G.turn===key&&!G.over){NET._autoKey=null;netAutoMaybe()}},4000+aiDelay());clearTimeout(netAutoT);netAutoT=setTimeout(function _kw(){if(window.KANIM||KANIM||poolWait()){netAutoT=setTimeout(_kw,100);return}if(MODE!=="net"||!NET.auto||G.over||mySeat()!==G.turn||G.moveNo+"|"+G.turn!==key)return;netAct(aiIntent(mySeat()))},aiDelay())}

function nameVal(){return $("inName").value.trim()}
function showGame(v){$("lobby").classList.toggle("hidden",v);$("game").classList.toggle("hidden",!v);if(v)requestAnimationFrame(layout)}
window.addEventListener("resize",()=>{if(!$("game").classList.contains("hidden")){layout();fitBar();fitTop()}});try{let lw=0,lh=0;new ResizeObserver(()=>{const w=$("boardWrap"),a=w.clientWidth,h=w.clientHeight;if(!a||!h||(a===lw&&h===lh))return;lw=a;lh=h;!$("game").classList.contains("hidden")&&layout()}).observe($("boardWrap"))}catch{}

document.querySelectorAll(".seg").forEach(sg=>sg.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;sg.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));if(sg.id==="segLv")setAiLevel(+b.dataset.v)}));
setAiLevel(aiLevel());$("bLv").onclick=()=>{const v=aiLevel()%3+1;setAiLevel(v);toast("AI 節奏："+LV_NAME[v],900)};
function segVal(id){const b=$(id).querySelector("button.on");return b?Number(b.dataset.v):0}
$("inName").value=(function(){try{return sessionStorage.getItem(KIT_PRE+"_name_tab")}catch{return null}})()||LS.get(KIT_PRE+"_name","");$("inRoom").value=LS.get(KIT_PRE+"_room","");

/* 點擊落子：點一下直接落子；雙指縮放、放大後單指拖曳平移 */
const PT=new Map();let GS=null,multi=false,rezT=0;
function cvBase(){const r=$("boardWrap").getBoundingClientRect();return{x:r.left+cv.offsetLeft,y:r.top+cv.offsetTop}}
function pinchInfo(){const a=[...PT.values()],m={x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2},d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1;return{m,d}}
const wrapEl=$("boardWrap");
wrapEl.addEventListener("pointerdown",e=>{try{wrapEl.setPointerCapture(e.pointerId)}catch{}PT.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});const b=cvBase();if(PT.size>=3){multi=true;GS=null;return}if(PT.size>=2){multi=true;const p=pinchInfo();GS={pinch:1,z0:ZM.z,d0:p.d,ux:(p.m.x-b.x-ZM.x)/ZM.z,uy:(p.m.y-b.y-ZM.y)/ZM.z}}else{multi=false;GS={pinch:0,moved:false,x0:ZM.x,y0:ZM.y}}});
wrapEl.addEventListener("pointermove",e=>{const q=PT.get(e.pointerId);if(!q)return;q.x=e.clientX;q.y=e.clientY;if(!GS)return;if(GS.pinch&&PT.size>=2){const p=pinchInfo(),b=cvBase(),z=Math.max(1,Math.min(5,GS.z0*p.d/GS.d0));zoomSet(z,p.m.x-b.x-z*GS.ux,p.m.y-b.y-z*GS.uy)}else if(!GS.pinch&&PT.size===1){const dx=q.x-q.sx,dy=q.y-q.sy;if(!GS.moved&&Math.hypot(dx,dy)>10&&ZM.z>1)GS.moved=true;if(GS.moved)zoomSet(ZM.z,GS.x0+dx,GS.y0+dy)}});
function ptEnd(e,cancel){const q=PT.get(e.pointerId);if(!q)return;PT.delete(e.pointerId);if(!cancel&&!multi&&GS&&!GS.pinch&&!GS.moved&&PT.size===0&&Math.hypot(q.x-q.sx,q.y-q.sy)<=14){tapAt(e)}if(PT.size===0){multi=false;GS=null;clearTimeout(rezT);rezT=setTimeout(rez,120)}else if(PT.size===1){const r=[...PT.values()][0];r.sx=r.x;r.sy=r.y;GS={pinch:0,moved:true,x0:ZM.x,y0:ZM.y}}}
wrapEl.addEventListener("pointerup",e=>ptEnd(e,false));wrapEl.addEventListener("pointercancel",e=>ptEnd(e,true));
wrapEl.addEventListener("wheel",e=>{e.preventDefault();const b=cvBase(),z0=ZM.z,z=Math.max(1,Math.min(5,z0*(e.deltaY<0?1.15:1/1.15))),ux=(e.clientX-b.x-ZM.x)/z0,uy=(e.clientY-b.y-ZM.y)/z0;zoomSet(z,e.clientX-b.x-z*ux,e.clientY-b.y-z*uy);clearTimeout(rezT);rezT=setTimeout(rez,150)},{passive:false});
$("bZoom").onclick=()=>{zoomSet(1,0,0);rez()};
/* 結算框縮放：雙指縮放、單指拖曳移動、滾輪縮放 */
const MZ={s:+(sessionStorage.getItem(KIT_PRE+"_msg_scale")||1)||1,x:0,y:0};const MP=new Map();let MG=null;
function msgApply(){const m=$("msg");MZ.s=Math.max(.5,Math.min(3,MZ.s));m.style.setProperty("--ms",MZ.s);m.style.setProperty("--mx",MZ.x+"px");m.style.setProperty("--my",MZ.y+"px")}
function msgZoomReset(){MZ.x=0;MZ.y=0;msgApply()}
(function(){const m=$("msg");const info=()=>{const a=[...MP.values()];return{mx:(a[0].x+a[1].x)/2,my:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1}};
 m.addEventListener("pointerdown",e=>{MP.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});if(MP.size>=2){const p=info();MG={pin:1,s0:MZ.s,d0:p.d,x0:MZ.x,y0:MZ.y,mx0:p.mx,my0:p.my}}else MG={pin:0,mv:false,x0:MZ.x,y0:MZ.y}});
 addEventListener("pointermove",e=>{const q=MP.get(e.pointerId);if(!q)return;q.x=e.clientX;q.y=e.clientY;if(!MG)return;if(MG.pin&&MP.size>=2){const p=info();MZ.s=MG.s0*p.d/MG.d0;MZ.x=MG.x0+(p.mx-MG.mx0);MZ.y=MG.y0+(p.my-MG.my0);msgApply()}else if(!MG.pin){const dx=q.x-q.sx,dy=q.y-q.sy;if(!MG.mv&&Math.hypot(dx,dy)>10)MG.mv=true;if(MG.mv){MZ.x=MG.x0+dx;MZ.y=MG.y0+dy;msgApply()}}});
 const up=e=>{if(!MP.has(e.pointerId))return;MP.delete(e.pointerId);if(!MP.size){if(MG&&(MG.pin||MG.mv)){try{sessionStorage.setItem(KIT_PRE+"_msg_scale",MZ.s)}catch{}const k=ev=>{ev.stopPropagation();ev.preventDefault()};m.addEventListener("click",k,{capture:true,once:true});setTimeout(()=>m.removeEventListener("click",k,{capture:true}),60)}MG=null}else{const r=[...MP.values()][0];r.sx=r.x;r.sy=r.y;MG={pin:0,mv:true,x0:MZ.x,y0:MZ.y}}};
 addEventListener("pointerup",up);addEventListener("pointercancel",up);
 m.addEventListener("wheel",e=>{e.preventDefault();MZ.s*=e.deltaY<0?1.1:1/1.1;msgApply();try{sessionStorage.setItem(KIT_PRE+"_msg_scale",MZ.s)}catch{}},{passive:false});msgApply()})();
/* 全螢幕 */
function isFull(){return!!(document.fullscreenElement||document.webkitFullscreenElement)}
$("bFull").onclick=()=>{const d=document.documentElement;try{if(isFull())(document.exitFullscreen||document.webkitExitFullscreen).call(document);else(d.requestFullscreen||d.webkitRequestFullscreen).call(d)}catch{}};
["fullscreenchange","webkitfullscreenchange"].forEach(n=>document.addEventListener(n,()=>{$("bFull").textContent=isFull()?"⛶ 離開全螢幕":"⛶ 全螢幕";setTimeout(()=>{if(!$("game").classList.contains("hidden")){layout();fitTop()}},80)}));
function afterMoveFx(){SELC.clear();const t=typeof moveToast==="function"?moveToast():"";if(t)toast(t,900)}
function userMove(x){if(x==="pass")return userPass();return userPlay(x)}
function userPlay(cards){if(!cards||!cards.length){toast("請先選牌",900);return}const err=checkPlay(mySeat(),cards);if(err){toast(err,1300);return}if(MODE==="single"){applyPlay(0,cards);afterMoveFx();render();finishCheck();aiTurnMaybe()}else netAct({a:"play",cards})}
function userPass(){if(!canPlayNow())return;if(!canPass(mySeat())){toast("現在不能"+(typeof PASS_WORD!=="undefined"?PASS_WORD:"過"),1000);return}if(MODE==="single"){applyPass(0);SELC.clear();afterMoveFx();render();finishCheck();aiTurnMaybe()}else netAct({a:"pass"})}
function userSpecial(v){if(!canActNow())return;if(MODE==="single"){if(!applySpecial(0,v))return;afterMoveFx();render();finishCheck();aiTurnMaybe()}else netAct({a:"sp",v})}
function aiFallbackShot(seat){try{
 if(G.bih){const cands=[[TW/2,TL*0.25],[TW/2,TL*0.5],[TW*0.3,TL*0.3],[TW*0.7,TL*0.3],[TW/2,TL*0.75]];
  for(const [x,y] of cands){if(typeof inArea==="function"&&!inArea(x,y))continue;if(typeof freeSpot==="function"&&!freeSpot(x,y))continue;const c=cueBall();c.x=x;c.y=y;c.in=false;break}}
 const c=cueBall();let best=null,bd=1e18;
 for(const b of G.balls){if(b.in||b.id===0)continue;const d=(b.x-c.x)*(b.x-c.x)+(b.y-c.y)*(b.y-c.y);if(d<bd){bd=d;best=b}}
 const ang=best?Math.atan2(best.y-c.y,best.x-c.x):-1.57;
 return applySpecial(seat,shotStr({cx:G.bih?c.x:null,cy:G.bih?c.y:null,ang:ang,pow:.45,sa:0,sb:0}))}catch(_){return false}}
function aiActSafe(seat){for(let i=0;i<3;i++){try{if(aiAct(seat))return true}catch(_){}try{AIPRE=null}catch(_){}}
 try{if(SNK&&typeof snkSnookered==="function"&&snkSnookered(seat)){const t=G.balls.find(b=>!b.in&&b.id!==0);if(t)G.fb=t.id}}catch(_){}
 try{return aiFallbackShot(seat)}catch(_){return false}}
let _stallMv=-1,_stallT=0;
setInterval(()=>{try{if(MODE!=="single"||G.over||window.PAUSED)return;
 if(KANIM&&performance.now()-KA.t0>0&&G.trace&&performance.now()-KA.t0>G.trace.frames.length/30/ASPD*1000+6000){KANIM=false;try{draw()}catch(_){}aiTurnMaybe();return}
 const aiTurn=SOLO.auto||G.turn!==0;
 if(!aiTurn){_stallMv=G.moveNo;_stallT=performance.now();return}
 if(G.moveNo!==_stallMv){_stallMv=G.moveNo;_stallT=performance.now();return}
 if(performance.now()-_stallT>6000){_stallT=performance.now();aiTurnMaybe()}}catch(_){}},1000);
function aiTurnMaybe(){if(MODE!=="single"||G.over)return finishCheck();if(window.PAUSED)return;if(SOLO.auto||G.turn!==0){clearTimeout(autoTimer);const k0=G.moveNo;autoTimer=setTimeout(function _kw(){if(window.KANIM||KANIM||poolWait()){autoTimer=setTimeout(_kw,100);return}if(MODE!=="single"||G.over||G.moveNo!==k0||window.PAUSED)return;if(aiActSafe(G.turn)){afterMoveFx();render();finishCheck();aiTurnMaybe()}},aiDelay())}}
function finishCheck(){if(G.over)showResult()}
function pName(c){const i=c-1;if(MODE==="single")return i===0?(SOLO.auto?"AI（托管）":(nameVal()||"你")):"AI "+SEATN[i];const p=NET.players[c];return p?(p.off?p.name+"（AI代打）":p.name):"AI "+SEATN[i]}
function showResult(){if(typeof RESULT_DELAY!=="undefined"&&!showResult._ok){clearTimeout(showResult._t);showResult._t=setTimeout(()=>{if(!G.over)return;showResult._ok=1;try{showResult()}finally{showResult._ok=0}},RESULT_DELAY);return}const m=$("msg");let h=resultHTML();h+="<div class='btns'></div>";m.innerHTML=h;const bx=m.querySelector(".btns");const add=(t,pri,f)=>{const e=document.createElement("button");e.textContent=t;pri&&e.classList.add("pri");e.onclick=()=>{m.classList.add("hidden");f&&f()};bx.appendChild(e)};add("看牌桌",0);if(MODE==="single"||NET.isHost)add("再來一局",1,()=>$("bNew").onclick());msgZoomReset();m.classList.remove("hidden");window.autoNextMaybe&&window.autoNextMaybe()}
function aiAct(seat){const o=poolTake(seat);if(o.a==="sp")return applySpecial(seat,o.v);if(o.a==="pass")return applyPass(seat);return applyPlay(seat,o.cards)}
function showRules(){const m=$("msg");m.innerHTML="<h3>規則說明</h3><div style='text-align:left;font-size:13px;line-height:1.6;color:#e8d9bf;max-height:58vh;overflow:auto'>"+RULE_TXT+"</div><div class=btns><button class=pri id=ruleOk>知道了</button></div>";m.querySelector("#ruleOk").onclick=()=>m.classList.add("hidden");msgZoomReset();m.classList.remove("hidden")}

function fitTop(){const b=document.querySelector(".top");if(!b||!b.offsetParent)return;let f=13;b.style.setProperty("--tf",f+"px");while(f>8&&b.scrollWidth>b.clientWidth+1){f-=.5;b.style.setProperty("--tf",f+"px")}}
function fitBar(){const b=document.querySelector(".bar");if(!b||!b.offsetParent)return;let f=15;b.style.setProperty("--bf",f+"px");const ov=()=>b.scrollWidth>b.clientWidth+1||[...b.children].some(x=>x.offsetParent&&x.scrollWidth>x.clientWidth+1);while(f>9&&ov()){f-=.5;b.style.setProperty("--bf",f+"px")}}
function esc(t){return String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
$("bPlay").onclick=()=>{if(!canPlayNow()){toast(G.over?"牌局已結束":"還沒輪到你",900);return}userPlay([...SELC])};
$("bPass").onclick=()=>userPass();
$("bRule").onclick=showRules;$("bPush").onclick=()=>userSpecial("po:declare");$("bFb").onclick=()=>{if(PM==="8"){c8Ask();return}FBASK=-1;G.fbNom=-1;fbAskMaybe()};
$("bPlay").classList.add("hidden");$("bPass").classList.add("hidden");$("bSort").classList.add("hidden");
$("bScore").onclick=()=>{const m=$("msg");let h="<h3>累計分數</h3><table class='rt'><tr><th>座位</th><th>玩家</th><th>勝</th><th>負</th><th>累計</th></tr>";const order=[...Array(NSEAT).keys()].sort((a,b)=>G.tot[b]-G.tot[a]);for(const i of order){const t=G.tot[i];h+="<tr><td>"+SEATN[i]+"</td><td>"+esc(pName(i+1))+"</td><td>"+((G.wn&&G.wn[i])||0)+"</td><td>"+((G.wn&&G.wn[1-i])||0)+"</td><td style='font-weight:800;color:#fde68a'>"+(G.gm||0)+"</td></tr>"}h+="</table><div class='rsub'>共打 "+(G.gm||0)+" 局"+((G.gm||0)-((G.wn&&G.wn[0])||0)-((G.wn&&G.wn[1])||0)>0?"（含和局）":"")+"</div><div class='btns'></div>";m.innerHTML=h;const bx=m.querySelector(".btns");const add=(t,pri,f)=>{const e=document.createElement("button");e.textContent=t;pri&&e.classList.add("pri");e.onclick=()=>{m.classList.add("hidden");f&&f()};bx.appendChild(e)};add("關閉",0);if(MODE==="single"||NET.isHost)add("清空累計",1,()=>showMsg("清空累計分數","確定要把各家的累計分數歸零嗎？",[{t:"取消"},{t:"清空",pri:1,f:()=>{G.tot=G.tot.map(()=>0);G.wn=[0,0];G.gm=0;if(G.score)G.score.tot=G.tot.slice();render();if(MODE==="net")hostBroadcastState();toast("累計分數已清空",1000)}}]));msgZoomReset();m.classList.remove("hidden")};
$("bSort").onclick=()=>{SORT=SORT==="rank"?"suit":"rank";toast(SORT==="rank"?"依點數排序":"依花色排序",800);draw()};
var HINT={on:false,pt:-1,pts:[],mv:-1,busy:false,want:-1};
function hintMaybe(){const bh=$("bHint");const auto=autoOn();if(auto&&HINT.on){HINT.on=false}bh.classList.toggle("on",HINT.on);bh.disabled=auto;bh.style.opacity=auto?.45:1;if(!HINT.on||G.over||!canActNow())return;if(HINT.mv===G.moveNo)return;HINT.mv=G.moveNo;HINT.pts=hintList(mySeat());if(Array.isArray(HINT.pts[0]))SELC=new Set(HINT.pts[0]);draw();updPlayBtn()}
$("bHint").onclick=()=>{if(G.over)return;if(autoOn())return;HINT.on=!HINT.on;HINT.mv=-1;toast(HINT.on?"AI 提示：開":"AI 提示：關",800);hintMaybe();draw()};
$("bAuto").onclick=()=>{if(MODE==="net"){NET.auto=!NET.auto;NET._autoKey="";render();return}SOLO.auto=!SOLO.auto;render();aiTurnMaybe()};
$("bNew").onclick=()=>{if(MODE==="single"){clearTimeout(autoTimer);SELC.clear();nextGame();render();aiTurnMaybe()}else if(NET.isHost&&G.over)hostNewGame();else if(NET.isHost)showMsg("開新局","確定要重新發牌嗎？（本局不計分）",[{t:"取消"},{t:"重新發牌",pri:1,f:()=>hostNewGame()}])};
$("bExit").onclick=()=>{clearTimeout(autoTimer);SOLO.auto=false;NET.auto=false;if(MODE==="net")netLeave();MODE="single";showGame(false)};
$("btnAi").onclick=()=>{hideReject();MODE="single";SOLO.me=1;SOLO.auto=false;LS.set(KIT_PRE+"_name",nameVal());newBoard();SELC.clear();showGame(true);render();aiTurnMaybe()};

/* ========== 連線對戰（與麻將相同架構）==========
   ・只按「連線對戰」：自動在 區網伺服器 / Ably 尋找同房名房主，有就入座，沒有就自己當房主
   ・房主決定棋盤；黑白兩席依名字入座，其餘以觀戰身分進入
   ・同一視窗重連取回原座位；座位只在主動離開時才空出
   ・WebRTC 直連優先傳棋局，Ably／區網中繼只負責轉送直連資訊與備援 */
const NET={diag:[],on:false,isHost:false,room:"",name:"",hostCid:"",joined:false,color:0,players:{},spect:{},seq:0,peers:{},seen:new Set,tr:[],relay:"",ably:null,ch:null,lastHostAt:0,linkShown:"",linkCand:"",linkAt:0};
function netLabel(){if(MODE!=="net"){$("lk").className="link n";$("lk").textContent="單機";$("netText").textContent="";fitTop();return}const role=NET.isHost?(NET.color?SEATN[NET.color-1]+"家":"")+"房主":NET.color?SEATN[NET.color-1]+"家":NET.joined?"觀戰":"入座中…";const raw=linkMode();const now=Date.now();if(!NET.linkShown)NET.linkShown=raw;else if(raw!==NET.linkShown){if(NET.linkCand!==raw){NET.linkCand=raw;NET.linkAt=now}else if(now-NET.linkAt>(raw==="直連"?3e3:8e3)){NET.linkShown=raw;toast(raw,1200)}}else NET.linkCand="";
 const s=$("lk");s.className="link "+(NET.linkShown==="直連"?"d":"a");s.textContent=NET.linkShown;$("netText").innerHTML=(" 房號"+esc(NET.room)+"\u200a|\u200a"+role+"\u200a|\u200a"+(NET.linkShown==="直連"&&directFam()?directFam():NET.linkShown==="直連"&&Object.values(NET.peers).some(p=>p.open)?"P2P":(NET.relay?"區網":"")+(NET.ably?(NET.relay?"+":"")+"Ably":"")));fitTop()}
setInterval(()=>MODE==="net"&&netLabel(),1000);
function privIp(a){return/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|127\.|169\.254\.)/.test(a)||/^f[cd]/i.test(a)||/^fe80/i.test(a)}
function probePeer(p){if(!p||!p.open||p.probing||!p.pc.getStats)return;p.probing=1;p.pc.getStats().then(st=>{const m={};let pair=null,tr=null;st.forEach(r=>{m[r.id]=r;if(r.type==="transport"&&r.selectedCandidatePairId)tr=r.selectedCandidatePairId});if(tr)pair=m[tr];if(!pair)st.forEach(r=>{if(r.type==="candidate-pair"&&r.state==="succeeded"&&(r.nominated||r.selected)&&!pair)pair=r});if(pair){const l=m[pair.localCandidateId],q=m[pair.remoteCandidateId],ad=c=>c?(c.address||c.ip||""):"",ty=c=>c?(c.candidateType||c.type||""):"";if(l||q){const a1=ad(l),a2=ad(q);const v6=a1.includes(":")||a2.includes(":"),v4=/^\d+\.\d+\.\d+\.\d+$/.test(a1)||/^\d+\.\d+\.\d+\.\d+$/.test(a2);p.fam=v6?"IPv6":v4?"IPv4":(ty(l)==="host"&&(ty(q)==="host"||ty(q)==="prflx")?"區網":"");p.relayed=ty(l)==="relay"||ty(q)==="relay"}}p.probing=0}).catch(()=>{p.probing=0})}
function directFam(){const ps=Object.values(NET.peers).filter(p=>p.open);ps.forEach(probePeer);const f=[...new Set(ps.map(p=>p.fam).filter(Boolean))];return f.join("/")}
function linkMode(){const open=Object.values(NET.peers).filter(p=>p.open).length;if(NET.isHost){const need=["b","w"].map(k=>NET.players[k]).filter(p=>p&&p.cid&&p.cid!==ME.cid).length+Object.keys(NET.spect).length;return need===0||open>=need?"直連":(NET.relay&&!NET.ably?"區網中繼":"Ably")}return open?"直連":(NET.relay&&!NET.ably?"區網中繼":"Ably")}

/* --- 傳輸層：區網中繼伺服器（tw16-lan-relay 相容）--- */
async function relayDetect(){const cands=[],push=b=>{b=String(b||"").trim();if(!b)return;if(!/^https?:\/\//.test(b))b="http://"+b;b=b.replace(/\/$/,"");cands.includes(b)||cands.push(b)};try{/^https?:$/.test(location.protocol)&&push(location.origin)}catch{}push(LS.get("go_relay",""));push(LS.get("tw16LanRelay",""));try{(JSON.parse(LS.get("tw16LanRelaySeeds","[]"))||[]).forEach(push)}catch{}push("127.0.0.1:8765");
 const ok=await Promise.all(cands.map(async b=>{const get=async(p,ms)=>{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),ms);try{const r=await fetch(b+p,{signal:ctl.signal,cache:"no-store"});return r.ok?await r.text():""}catch{return""}finally{clearTimeout(t)}};if((await get("/ping",2500)).trim()==="tw16-lan-relay")return b;try{const j=JSON.parse(await get("/addr",2500));if(j&&j.port)return b}catch{}return""}));const f=ok.find(Boolean)||"";f&&LS.set("go_relay",f);NET.diag.push(f?"區網伺服器："+f:"區網伺服器：未找到（試過 "+cands.join("、")+"）");return f}
function relayOpen(base,topic,onData){const es=new EventSource(base+"/sub?t="+encodeURIComponent(topic)+"&c="+encodeURIComponent(ME.cid));es.onmessage=ev=>{try{const m=JSON.parse(ev.data);onData(typeof m.d==="string"?JSON.parse(m.d):m.d)}catch{}};return{send(d){fetch(base+"/pub",{method:"POST",headers:{"Content-Type":"text/plain"},body:JSON.stringify({t:topic,c:ME.cid,n:"m",d:JSON.stringify(d)})}).catch(()=>{})},close(){try{es.close()}catch{}}}}
/* --- 傳輸層：Ably（金鑰清單每次依序 #1 起試）--- */
const KEY_BASE="https://textrecbook-u9ahfdck.manus.space/",KEY_ORIGIN="https://textrecbook-u9ahfdck.manus.space",KEY_URLS=["api/records","api/list","api/all","api/table"].map(p=>KEY_BASE+p);
function keysFromPayload(p){const out=[],re=/[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+:[A-Za-z0-9_-]{8,}/g,walk=v=>{if(v==null)return;if(typeof v==="string"||typeof v==="number"){(String(v).match(re)||[]).forEach(k=>out.includes(k)||out.push(k));return}if(Array.isArray(v))return v.forEach(walk);if(typeof v==="object")Object.keys(v).forEach(k=>walk(v[k]))};walk(p);return out}
function jsonp(url,ms){return new Promise((res,rej)=>{const cb="__goKeys"+rid(),sc=document.createElement("script");const done=(ok,v)=>{clearTimeout(t);try{delete window[cb]}catch{}sc.remove();ok?res(v):rej(v)};const t=setTimeout(()=>done(false,0),ms);window[cb]=p=>done(true,p);sc.onerror=()=>done(false,0);sc.src=url+(url.includes("?")?"&":"?")+"callback="+cb+"&_="+Date.now();document.head.appendChild(sc)})}
function keyFrame(){return new Promise((res,rej)=>{let f=document.getElementById("goKeyFrame");if(f&&f._ok)return res(f);if(!f){f=document.createElement("iframe");f.id="goKeyFrame";f.setAttribute("aria-hidden","true");f.tabIndex=-1;f.style.cssText="position:fixed;left:-10px;top:-10px;width:1px;height:1px;opacity:0;pointer-events:none;border:0;z-index:-1";document.body.appendChild(f)}const t=setTimeout(()=>rej(0),6000);f.addEventListener("load",()=>{clearTimeout(t);f._ok=1;res(f)},{once:true});if(f.src!==KEY_BASE)f.src=KEY_BASE})}
function keysViaFrame(){return keyFrame().then(f=>new Promise((res,rej)=>{const codes=[];for(let i=1;i<=30;i++)codes.push(String(i).padStart(2,"0"));const bid="go-key-"+Date.now().toString(36)+Math.random().toString(36).slice(2),pend=new Map(codes.map((c,i)=>[c,{c,i,rid:bid+"-"+i+"-"+c}])),got=[];let round=0,st=0,done=false;const fin=()=>{if(done)return;done=true;clearTimeout(tm);clearTimeout(st);removeEventListener("message",on);got.sort((a,b)=>a.i-b.i);const out=[];got.forEach(g=>keysFromPayload(g.d).forEach(k=>out.includes(k)||out.push(k)));out.length?res(out):rej(0)},on=e=>{if(e.source!==f.contentWindow)return;const d=e.data;if(!d||typeof d!=="object"||d.type!=="TEXT_TABLE_REPLY")return;let h=null;for(const v of pend.values())if(v.rid===d.requestId){h=v;break}if(!h&&d.code!=null)h=pend.get(String(d.code).trim())||null;if(h){pend.delete(h.c);got.push({i:h.i,d});pend.size||fin()}},send=()=>{if(done)return;round++;pend.forEach(v=>{const m={type:"TEXT_TABLE_QUERY",code:v.c,requestId:v.rid,batchId:bid,source:"tw16-lobby-batch",replyOrigin:!location.origin||location.origin==="null"?"*":location.origin};try{f.contentWindow.postMessage(m,KEY_ORIGIN);f.contentWindow.postMessage(m,"*")}catch{}});round<5&&(st=setTimeout(send,380))},tm=setTimeout(fin,2800);addEventListener("message",on);send()}))}
function cachedKeys(){const out=[],add=k=>{(keysFromPayload(k)||[]).forEach(x=>out.includes(x)||out.push(x))};try{add(JSON.parse(sessionStorage.getItem("tw16_ably_last_remote_ok")||"null"))}catch{}["go_ably_keys","tw16_clean_ably_api_key_candidates","tw16_clean_ably_api_key","tw16_clean_ably_api_key_manual_selection"].forEach(n=>{const v=LS.get(n,"");try{add(JSON.parse(v))}catch{add(v)}});return out}
function keyHash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h>>>0}
function orderKeysForRoom(keys,room){const r=String(room||"").normalize("NFKC").replace(/\s+/g,"").toLowerCase();return keys.slice().sort((a,b)=>keyHash(r+"|"+b.split(":")[0])-keyHash(r+"|"+a.split(":")[0]))}
async function fetchKeys(room){const rest=u=>{const ctl=new AbortController();setTimeout(()=>ctl.abort(),6000);return fetch(u+"?_="+Date.now(),{method:"GET",mode:"cors",credentials:"omit",headers:{Accept:"application/json, text/plain, */*"},signal:ctl.signal,cache:"no-store"}).then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{let p;try{p=JSON.parse(t)}catch{p=t}const k=keysFromPayload(p);if(!k.length)throw 0;return k})};const jp=()=>jsonp(KEY_BASE+"api/jsonp?records=1",6000).then(p=>{const k=keysFromPayload(p);if(!k.length)throw 0;return k});let keys=[],how="";for(let i=0;i<3&&!keys.length;i++){if(i){lobby("伺服器尚未回傳金鑰，重試中（"+(i+1)+"/3）…");await new Promise(r=>setTimeout(r,i*600))}try{keys=await Promise.any(KEY_URLS.map(rest).concat([jp(),keysViaFrame()]));how="下載"}catch{}}const cache=cachedKeys();if(keys.length)LS.set("go_ably_keys",JSON.stringify(keys));else if(cache.length){keys=cache;how="本機暫存"}cache.forEach(k=>keys.includes(k)||keys.push(k));keys=orderKeysForRoom(keys,room);NET.diag.push(keys.length?"Ably 金鑰："+keys.length+" 組（"+how+"）":"Ably 金鑰：下載失敗");return keys}
async function waitAbly(){for(let i=0;i<30&&!window.Ably;i++)await new Promise(r=>setTimeout(r,100));return!!window.Ably}
function ablyOpen(key,topic,onData){return new Promise(res=>{if(!window.Ably)return res(null);let done=false;const a=new Ably.Realtime({key,clientId:ME.cid,echoMessages:false});const fin=v=>{if(done)return;done=true;if(!v)try{a.close()}catch{}res(v)};a.connection.once("connected",()=>{const ch=a.channels.get("go-"+topic);ch.subscribe("m",msg=>{try{onData(typeof msg.data==="string"?JSON.parse(msg.data):msg.data)}catch{}});fin({ably:a,send(d){try{ch.publish("m",JSON.stringify(d))}catch{}},close(){try{a.close()}catch{}}})});a.connection.once("failed",()=>fin(null));setTimeout(()=>fin(null),7000)})}

/* --- 收發 --- */
function trSend(d){NET.tr.forEach(t=>t.send(d))}
function netSend(d,toHost){d.id=d.id||rid();d.from=ME.cid;d.pk=ME.pk;d.room=NET.room;if(toHost&&!NET.isHost){const p=NET.peers[NET.hostCid];if(p&&p.open){try{p.dc.send(JSON.stringify(d));return}catch{}}}trSend(d)}
function hostBroadcast(d){d.id=d.id||rid();d.from=ME.cid;d.room=NET.room;let needTr=false;const targets=Object.keys(NET.peers);const all=allRemoteCids();all.forEach(c=>{const p=NET.peers[c];if(p&&p.open){try{p.dc.send(JSON.stringify(d))}catch{needTr=true}}else needTr=true});if(needTr||!all.length)trSend(d)}
function allRemoteCids(){const s=new Set;SKEYS.forEach(k=>{const p=NET.players[k];p&&p.cid&&p.cid!==ME.cid&&s.add(p.cid)});Object.keys(NET.spect).forEach(c=>s.add(c));return[...s]}
function onData(d){if(!d||d.room!==NET.room||d.from===ME.cid||!d.id||NET.seen.has(d.id))return;NET.seen.add(d.id);if(NET.seen.size>3000)NET.seen=new Set([...NET.seen].slice(-1500));if(d.to&&d.to!==ME.cid)return;handle(d)}

/* --- 連線流程 --- */
$("btnNet").onclick=()=>netConnect();
let joinBlocked=false;
async function netConnect(){hideReject();try{await CRY.ready}catch{}joinBlocked=false;const name=nameVal(),room=$("inRoom").value.trim();if(!name)return lobby("請輸入玩家名稱");if(!room)return lobby("請輸入房名");LS.set(KIT_PRE+"_name",name);LS.set(KIT_PRE+"_room",room);try{sessionStorage.setItem(KIT_PRE+"_name_tab",name)}catch{}
 netLeave(true);Object.assign(NET,{diag:[],on:true,isHost:false,room,name,hostCid:"",joined:false,color:0,players:{},spect:{},seq:0,peers:{},seen:new Set,tr:[],relay:"",ably:null,lastHostAt:0,linkShown:"",linkCand:""});
 $("btnNet").disabled=true;lobby("連線中…");
 const relay=await relayDetect();if(relay){NET.relay=relay;NET.tr.push(relayOpen(relay,KIT_PRE+"-"+room,onData))}
 lobby(relay?"已連上區網伺服器，正在取得 Ably 金鑰…":"正在取得 Ably 金鑰…");
 const hasAbly=await waitAbly();hasAbly||NET.diag.push("Ably 程式庫：載入失敗");const keys=hasAbly?await fetchKeys(room):[];for(let i=0;i<keys.length&&!NET.ably;i++){lobby("嘗試 Ably 金鑰 #"+(i+1)+"…");const a=await ablyOpen(keys[i],KIT_PRE+"-"+room,onData);if(a){NET.ably=a;NET.tr.push(a);NET.diag.push("Ably：使用第 "+(i+1)+" 組")}}keys.length&&!NET.ably&&NET.diag.push("Ably：所有金鑰都連不上")
 $("btnNet").disabled=false;
 if(!NET.tr.length){NET.on=false;return lobby("無法連線。"+NET.diag.join("；"))}
 lobby("尋找房名「"+room+"」的房主…");
 const until=Date.now()+(NET.ably?4500:2500);while(Date.now()<until&&!NET.hostCid&&!joinBlocked){netSend({k:"who"});await new Promise(r=>setTimeout(r,300))}
 if(joinBlocked)return;
 if(NET.hostCid){lobby("找到房主，入座中…");sendHello()}else becomeHost()}
function lobby(t){$("lobbyStatus").textContent=t}
function sendHello(){netSend({k:"hello",name:NET.name,pub:CRY.pub},true);clearTimeout(sendHello._t);sendHello._t=setTimeout(()=>{if(MODE!=="net"||NET.joined||NET.isHost)return;if(++sendHello._n>5){lobby("房主沒有回應，已停止入座。");showReject("房主沒有回應入座，已停止登入。");netLeave(true);return}sendHello()},2500)}
sendHello._n=0;
function becomeHost(){NET.lastSeen={};NET.isHost=true;NET.hostCid=ME.cid;NET.joined=true;NET.color=1;NET.players={"1":{name:NET.name,pk:ME.pk,cid:ME.cid}};newBoard();SELC.clear();MODE="net";showGame(true);render();lobby("");toast("你是房主（東家），空位由 AI 代打",1600);hostBroadcastState()}
function netLeave(silent){if(NET.on&&!silent){netSend({k:"leave"},true)}clearTimeout(sendHello._t);sendHello._n=0;Object.values(NET.peers).forEach(p=>{try{p.pc.close()}catch{}});NET.peers={};NET.tr.forEach(t=>t.close());NET.tr=[];NET.on=false;NET.ably=null}
window.addEventListener("pagehide",()=>{try{NET.on&&netSend({k:"leave"},true)}catch{}});

/* --- 房主 --- */
function seatOf(pk){for(const k of SKEYS){const p=NET.players[k];if(p&&p.pk===pk)return+k}return 0}
function uniqueName(name,pk){const used=new Set;SKEYS.forEach(k=>{const p=NET.players[k];p&&p.pk!==pk&&used.add(p.name)});Object.values(NET.spect).forEach(s=>s.pk!==pk&&used.add(s.name));if(!used.has(name))return name;for(let i=2;i<20;i++)if(!used.has(name+i))return name+i;return name+"'"}
function hostState(){return{k:"state",seq:++NET.seq,g:Object.assign(pubState(),{hands:typeof PUBLIC_HANDS!=="undefined"?publicHands():maskedHands(),turn:G.turn,over:G.over,result:G.result,score:G.score,moveNo:G.moveNo,act:G.act,tot:G.tot,wn:G.wn,gm:G.gm}),moveNo:G.moveNo,players:NET.players,spect:Object.values(NET.spect).map(s=>s.name),hostCid:ME.cid}}
function hostBroadcastState(){hostBroadcast(hostState());sendHands()}
/* ===== 只傳自己的牌：公開狀態只含張數；每位玩家的手牌以 ECDH+AES-GCM 加密後單獨傳送 ===== */
const CRY={ok:!!(window.crypto&&crypto.subtle),kp:null,pub:"",peers:{},hostKeys:{}};
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))),ub64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function cryInit(){if(!CRY.ok||CRY.kp)return;try{CRY.kp=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveKey"]);CRY.pub=JSON.stringify(await crypto.subtle.exportKey("jwk",CRY.kp.publicKey))}catch(e){CRY.ok=false}}
CRY.ready=cryInit();
async function cryDerive(pubStr){const jwk=JSON.parse(pubStr),pk=await crypto.subtle.importKey("jwk",jwk,{name:"ECDH",namedCurve:"P-256"},false,[]);return crypto.subtle.deriveKey({name:"ECDH",public:pk},CRY.kp.privateKey,{name:"AES-GCM",length:256},false,["encrypt","decrypt"])}
function cryRegister(pk,pub){if(!pub||!CRY.ok||!CRY.kp)return;const c=CRY.peers[pk];if(c&&c.pub===pub)return;const e={pub,key:null};CRY.peers[pk]=e;cryDerive(pub).then(k=>{e.key=k;if(NET.isHost)sendHands()}).catch(()=>{})}
function maskedHands(){return G.over?G.hands:G.hands.map((h,k)=>typeof maskCard==="function"?h.map((c,i)=>maskCard(k,i,c)):h.map(()=>-1))}
async function sendHands(){if(MODE!=="net"||!NET.isHost)return;for(const k of SKEYS){const p=NET.players[k];if(!p||p.cid===ME.cid||p.pk===ME.pk)continue;const h=G.hands[+k-1],mv=G.moveNo;let msg={k:"hand",seat:+k,mv};const c=CRY.peers[p.pk];
  if(c&&c.key){try{const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},c.key,new TextEncoder().encode(JSON.stringify(h)));msg.hpub=CRY.pub;msg.iv=b64(iv);msg.ct=b64(ct)}catch(e){continue}}
  else if(!CRY.ok||!p.pub){msg.h=h}else continue;netSendTo(p.cid,msg)}}
let MYHAND=null;
async function onHand(d){if(NET.isHost||!NET.color||d.seat!==NET.color)return;let h=null;if(d.h)h=d.h;else if(d.ct&&CRY.ok&&CRY.kp){try{let key=CRY.hostKeys[d.hpub];if(!key)key=CRY.hostKeys[d.hpub]=await cryDerive(d.hpub);const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:ub64(d.iv)},key,ub64(d.ct));h=JSON.parse(new TextDecoder().decode(pt))}catch(e){return}}if(!Array.isArray(h))return;MYHAND={mv:d.mv,h};applyMyHand()}
function applyMyHand(){if(!MYHAND||NET.isHost||!NET.color||G.over)return;if(MYHAND.mv!==G.moveNo)return;G.hands[NET.color-1]=MYHAND.h.slice();render()}
NET.lastSeen={};
function hostRank(){let np=0;SKEYS.forEach(k=>{const p=NET.players[k];p&&p.cid!==ME.cid&&!p.off&&np++});return{np,mv:G.moveNo}}
/* 兩個房主相遇：人數少、手數少者讓出房主改為入座（同分比 cid） */
function hostCollide(d){const me=hostRank(),np=+d.np||0,mv=+d.mv||0;const theyWin=np>me.np||(np===me.np&&(mv>me.mv||(mv===me.mv&&String(d.from)<String(ME.cid))));if(!theyWin)return;NET.isHost=false;NET.joined=false;NET.color=0;NET.players={b:null,w:null};NET.spect={};NET.hostCid=d.from;NET.seq=0;NET.lastHostAt=Date.now();Object.values(NET.peers).forEach(p=>{try{p.pc.close()}catch{}});NET.peers={};sendHello._n=0;sendHello()}
/* 房主離線：在座的來賓接手當房主，離線一方由 AI 代下 */
function migrateHost(){const needDeal=!G.over&&G.hands.some(h=>h.some(c=>c<0));const old=NET.hostCid;NET.isHost=true;NET.hostCid=ME.cid;NET.joined=true;NET.seq+=1000;NET.spect={};NET.lastSeen={};const now=Date.now();SKEYS.forEach(k=>{const p=NET.players[k];if(!p)return;if(p.pk===ME.pk){p.cid=ME.cid;p.off=false}else if(p.cid===old){p.off=true}else NET.lastSeen[p.pk]=now});Object.values(NET.peers).forEach(p=>{try{p.pc.close()}catch{}});NET.peers={};NET._aiKey="";if(needDeal){newBoard(true);SELC.clear();toast("房主離線，你已接管為房主；因無法得知其他人的牌，重新發牌",2600)}else toast("房主離線，你已接管為房主",1800);render();hostBroadcastState();trSend({k:"hb",id:rid(),from:ME.cid,room:NET.room,...hostRank()})}
setInterval(()=>{if(MODE!=="net"||!NET.on)return;const now=Date.now();
 if(NET.isHost){trSend({k:"hb",id:rid(),from:ME.cid,room:NET.room,...hostRank()});let ch=false;SKEYS.forEach(k=>{const p=NET.players[k];if(!p||p.off||p.cid===ME.cid||p.pk===ME.pk)return;const ls=NET.lastSeen[p.pk]||(NET.lastSeen[p.pk]=now);if(now-ls>9000){p.off=true;ch=true;toast(p.name+"離線，由 AI 接管",1500)}});if(ch){NET._aiKey="";render();hostBroadcastState()}return}
 if(!NET.joined)return;netSend({k:"ping",name:NET.name,pub:CRY.pub},true);
 if(NET.lastHostAt&&now-NET.lastHostAt>9000){if(NET.color>0)migrateHost();else{NET.lastHostAt=now-4000;NET.hostCid="";netSend({k:"who"})}}},2500);
function hostNewGame(){nextGame();SELC.clear();render();hostBroadcastState()}
function handle(d){if(window.chatHandle&&window.chatHandle(d))return;if(NET.isHost)return hostHandle(d);return guestHandle(d)}
function hostHandle(d){
 if(d.k==="who"){netSendTo(d.from,Object.assign({k:"host",name:NET.name},hostRank()));return}
 if(d.k==="hb"&&d.from!==ME.cid){hostCollide(d);return}
 if(d.k==="ping"){NET.lastSeen[d.pk]=Date.now();cryRegister(d.pk,d.pub);{const c0=seatOf(d.pk);if(c0&&d.pub)NET.players[c0].pub=1}const c=seatOf(d.pk);if(c){const p=NET.players[c];if(p.cid!==d.from)p.cid=d.from;if(p.off){p.off=false;toast(p.name+"回到對局",1200);render();hostBroadcastState()}}else if(!NET.spect[d.from]){NET.spect[d.from]={name:String(d.name||"觀眾").slice(0,12),pk:d.pk};hostBroadcastState()}return}
 if(d.k==="host"&&d.from!==ME.cid){hostCollide(d);return}
 if(d.k==="hello"){cryRegister(d.pk,d.pub);let c=seatOf(d.pk);const name=uniqueName(String(d.name||"玩家").slice(0,12),d.pk);
  NET.lastSeen[d.pk]=Date.now();
  if(c){const k=String(c);NET.players[k].cid=d.from;NET.players[k].name=name;if(NET.players[k].off){NET.players[k].off=false}}
  else{for(const k of["2", "1"])if(!NET.players[k]){NET.players[k]={name,pk:d.pk,cid:d.from};c=+k;break}}
  if(!c)NET.spect[d.from]={name,pk:d.pk};else if(d.pub)NET.players[String(c)].pub=1;
  netSendTo(d.from,{k:"welcome",color:c,name,hostName:NET.name});toast(name+(c?"入座":"觀戰中"),1200);render();hostBroadcastState();return}
 if(d.k==="leave"){SKEYS.forEach(k=>{const p=NET.players[k];if(p&&p.pk===d.pk&&p.cid!==ME.cid&&!p.off){toast(p.name+"離線，由 AI 接管",1500);p.off=true}});delete NET.spect[d.from];try{NET.peers[d.from]&&NET.peers[d.from].pc.close()}catch{}delete NET.peers[d.from];render();hostBroadcastState();return}
 if(d.k==="intent"){const c=seatOf(d.pk);if(!c)return;if(d.a==="play"||d.a==="pass"||d.a==="sp"){if(G.turn!==c-1){hostBroadcastState();return}const ok=d.a==="pass"?applyPass(c-1):d.a==="sp"?applySpecial(c-1,d.v):(!checkPlay(c-1,d.cards||[])&&applyPlay(c-1,d.cards));if(!ok){netSendTo(d.from,{k:"bad",why:d.a==="play"?checkPlay(c-1,d.cards||[]):"不能這樣做"});hostBroadcastState();return}afterMoveFx();render();finishCheck();hostBroadcastState();return}
  if(d.a==="resign"&&!G.over){endGame(c,"resign");render();finishCheck();hostBroadcastState();return}
  if(d.a==="end"&&!G.over){endGame();render();finishCheck();hostBroadcastState();return}
  if(d.a==="sync"){netSendTo(d.from,hostState());sendHands();return}}
 if(d.k==="rtc")return rtcOnSignal(d)}
function netSendTo(cid,d){d.to=cid;d.id=rid();d.from=ME.cid;d.room=NET.room;const p=NET.peers[cid];if(p&&p.open){try{p.dc.send(JSON.stringify(d));return}catch{}}trSend(d)}
function netAct(o){if(G.over)return;if(NET.isHost){const s=mySeat();if(G.turn!==s)return;const ok=o.a==="pass"?applyPass(s):o.a==="sp"?applySpecial(s,o.v):applyPlay(s,o.cards);if(!ok){toast(o.a==="play"?checkPlay(s,o.cards)||"不能這樣出":"不能這樣做",1200);return}afterMoveFx();render();finishCheck();hostBroadcastState();return}if(o.a==="play"){const e=checkPlay(mySeat(),o.cards);if(e){toast(e,1200);return}}SELC.clear();netSend(Object.assign({k:"intent"},o),true)}

/* --- 來賓 / 觀戰 --- */
function guestHandle(d){
 if(d.k==="host"||d.k==="hb"){if(!NET.hostCid){NET.hostCid=d.from;NET.seq=0;if(NET.joined){sendHello._n=0;sendHello()}}if(d.from===NET.hostCid)NET.lastHostAt=Date.now();return}
 if(d.k==="leave"&&d.from===NET.hostCid&&NET.joined){if(NET.color>0)migrateHost();else{NET.hostCid="";NET.lastHostAt=Date.now()-4000;netSend({k:"who"})}return}
 if(d.k==="welcome"){NET.hostCid=d.from;NET.lastHostAt=Date.now();NET.joined=true;NET.color=d.color||0;NET.name=d.name;clearTimeout(sendHello._t);MODE="net";showGame(true);lobby("");toast(NET.color?"入座："+SEATN[NET.color-1]+"家":"四個座位已滿，以觀戰身分進入",1600);SELC.clear();rtcStart();netSend({k:"intent",a:"sync"},true);render();return}
 if(d.k==="state"){if(d.from!==NET.hostCid&&NET.hostCid){if(NET.color===0&&Date.now()-NET.lastHostAt>6000&&d.moveNo>=G.moveNo){NET.hostCid=d.from;NET.seq=0;Object.values(NET.peers).forEach(p=>{try{p.pc.close()}catch{}});NET.peers={};setTimeout(rtcStart,300)}else return}NET.lastHostAt=Date.now();if(!NET.joined)return;if(d.seq<=NET.seq&&d.seq>1)return;NET.seq=d.seq;NET.players=d.players||NET.players;const wasOver=G.over;const _mv=G.moveNo;const d2=d.g||{};if(G.over&&!d2.over){$("msg").classList.add("hidden");window.autoNextStop&&window.autoNextStop()}Object.assign(G,d2);
  if(NET.color&&(!NET.players[NET.color]||NET.players[NET.color].pk!==ME.pk)){NET.color=0}
  if(_mv!==G.moveNo){SELC.clear()}if(NET.color&&!G.over){if(MYHAND&&MYHAND.mv===G.moveNo)G.hands[NET.color-1]=MYHAND.h.slice()}!cv.width?layout():0;render();if(G.over&&!wasOver)finishCheck();return}
 if(d.k==="hand"){onHand(d);return}
 if(d.k==="bad"){toast(d.why||"不能這樣出",1200);return}
 if(d.k==="rtc")return rtcOnSignal(d)}
setInterval(()=>{if(MODE==="net"&&NET.on&&!NET.isHost&&NET.joined)netSend({k:"intent",a:"sync"},true)},15000);

/* --- WebRTC 直連（來賓主動發起，房主回應）--- */
const ICE={iceServers:[{urls:["stun:stun.l.google.com:19302","stun:stun.cloudflare.com:3478"]}]};
function rtcBind(cid,p,dc){p.dc=dc;dc.onopen=()=>{p.open=true;netLabel()};dc.onclose=()=>{p.open=false;netLabel()};dc.onmessage=ev=>{try{onData(JSON.parse(ev.data))}catch{}}}
function rtcNew(cid){const pc=new RTCPeerConnection(ICE),p={pc,open:false};NET.peers[cid]=p;pc.onicecandidate=e=>e.candidate&&netSendTo(cid,{k:"rtc",ice:e.candidate.toJSON?e.candidate.toJSON():e.candidate});pc.onconnectionstatechange=()=>{if(["failed","closed","disconnected"].includes(pc.connectionState)){p.open=false;if(!NET.isHost&&pc.connectionState!=="disconnected")setTimeout(()=>{if(NET.peers[cid]===p){delete NET.peers[cid];rtcStart()}},3000)}};return p}
async function rtcStart(){if(NET.isHost||!NET.hostCid||NET.peers[NET.hostCid])return;try{const p=rtcNew(NET.hostCid);rtcBind(NET.hostCid,p,p.pc.createDataChannel(KIT_PRE));const of=await p.pc.createOffer();await p.pc.setLocalDescription(of);netSendTo(NET.hostCid,{k:"rtc",sdp:p.pc.localDescription})}catch{}}
async function rtcOnSignal(d){try{let p=NET.peers[d.from];if(d.sdp&&d.sdp.type==="offer"&&NET.isHost){if(p)try{p.pc.close()}catch{}p=rtcNew(d.from);p.pc.ondatachannel=e=>rtcBind(d.from,p,e.channel);await p.pc.setRemoteDescription(d.sdp);const an=await p.pc.createAnswer();await p.pc.setLocalDescription(an);netSendTo(d.from,{k:"rtc",sdp:p.pc.localDescription});return}
 if(d.sdp&&d.sdp.type==="answer"&&p){await p.pc.setRemoteDescription(d.sdp);return}if(d.ice&&p){try{await p.pc.addIceCandidate(d.ice)}catch{}}}catch{}}

/* 拒絕提示 */
function showReject(t){let b=$("reject");if(!b){b=document.createElement("div");b.id="reject";b.onclick=()=>b.remove();document.body.appendChild(b)}b.textContent=t+"（點此關閉）"}
function hideReject(){const b=$("reject");b&&b.remove()}

newBoard(19);

/* POOL FX/SFX module (ChatGPT delivery, adapted by Muse: event recording handled by engine) */
(function () {
  "use strict";
  const FX = window.POOL_FX = {
    particles: [], rings: [], trails: [], flashes: [], pulse: 0, lastNow: 0, lastRoll: 0,
    maxParticles: 120, events: [], muted: false, volume: 0.55,
    audio: null, master: null, rollGain: null, rollSource: null, rollFilter: null, rollNoise: null,
    tableCanvas: null, tableKey: "", feltPattern: null, feltTile: null, ballCache: new Map(), initialized: false
  };
  const FX_CYAN = "#22e6ff", FX_PINK = "#ff3db8", FX_PURPLE = "#8b5cff";
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  function fxCanvas(w, h) { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
  function fxRoundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  function fxBuildFeltPattern() {
    if (FX.feltPattern) return FX.feltPattern;
    const tile = fxCanvas(128, 128); const t = tile.getContext("2d");
    t.fillStyle = "#0c6947"; t.fillRect(0, 0, 128, 128);
    let seed = 91731; const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 1800; i++) { const x = rand() * 128, y = rand() * 128, a = .012 + rand() * .055; t.fillStyle = rand() > .5 ? "rgba(220,255,235," + a + ")" : "rgba(0,12,9," + a + ")"; t.fillRect(x, y, .55 + rand() * 1.15, .45 + rand() * .8); }
    t.strokeStyle = "rgba(220,255,235,.025)"; t.lineWidth = .45;
    for (let i = 0; i < 90; i++) { const x = rand() * 128, y = rand() * 128; t.beginPath(); t.moveTo(x, y); t.lineTo(x + 2 + rand() * 8, y + rand() * 1.2); t.stroke(); }
    FX.feltTile = tile; FX.feltPattern = t.createPattern(tile, "repeat"); return FX.feltPattern;
  }
  function invalidateTableCache() { FX.tableCanvas = null; FX.tableKey = ""; }
  function drawTableReal(ox, oy, k) {
    const c = ctx; const w = TW * k, h = TL * k, rail = RW * k;
    const x0 = ox - rail, y0 = oy - rail, fullW = w + rail * 2, fullH = h + rail * 2;
    const key = [Math.round(k * 1000), Math.round(w), Math.round(h), Math.round(rail), SNK ? "snk" : "pool"].join("|");
    if (!FX.tableCanvas || FX.tableKey !== key) {
      const cw = Math.ceil(fullW), ch = Math.ceil(fullH);
      const off = fxCanvas(cw, ch); const g = off.getContext("2d");
      const rx = rail, ry = rail, feltW = w, feltH = h;
      const wood = g.createLinearGradient(0, 0, cw, ch);
      wood.addColorStop(0, "#b27a43"); wood.addColorStop(.16, "#75421f"); wood.addColorStop(.50, "#422516"); wood.addColorStop(.82, "#7a4927"); wood.addColorStop(1, "#2a160e");
      fxRoundRect(g, 0, 0, cw, ch, Math.max(5, rail * .28)); g.fillStyle = wood; g.fill();
      g.save(); fxRoundRect(g, 1, 1, cw - 2, ch - 2, Math.max(4, rail * .25)); g.clip();
      const lines = Math.max(12, Math.round(cw / 22));
      for (let i = 0; i < lines; i++) { const yy = (i / lines) * ch; g.strokeStyle = i % 2 ? "rgba(255,208,142,.055)" : "rgba(15,5,0,.12)"; g.lineWidth = Math.max(.5, rail * .012); g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(cw * .28, yy - rail * .10, cw * .7, yy + rail * .08, cw, yy); g.stroke(); }
      g.restore();
      const bevel = g.createLinearGradient(0, 0, 0, ch);
      bevel.addColorStop(0, "#1a1110"); bevel.addColorStop(.10, "#4c3326"); bevel.addColorStop(.24, "#8a603e"); bevel.addColorStop(.48, "#4b3023"); bevel.addColorStop(.78, "#241714"); bevel.addColorStop(1, "#100b0a");
      const inset = Math.max(2, rail * .14);
      fxRoundRect(g, inset, inset, cw - inset * 2, ch - inset * 2, Math.max(4, rail * .2)); g.fillStyle = bevel; g.fill();
      g.strokeStyle = "rgba(255,226,177,.50)"; g.lineWidth = Math.max(.7, rail * .025);
      fxRoundRect(g, rail * .12, rail * .12, cw - rail * .24, ch - rail * .24, Math.max(4, rail * .19)); g.stroke();
      const neon = g.createLinearGradient(0, 0, cw, ch);
      neon.addColorStop(0, FX_CYAN); neon.addColorStop(.42, FX_PURPLE); neon.addColorStop(.76, FX_PINK); neon.addColorStop(1, FX_CYAN);
      g.strokeStyle = neon; g.globalAlpha = .72; g.lineWidth = Math.max(1, rail * .035);
      fxRoundRect(g, rail * .23, rail * .23, cw - rail * .46, ch - rail * .46, Math.max(4, rail * .17)); g.stroke(); g.globalAlpha = 1;
      const feltX = rx, feltY = ry;
      g.fillStyle = SNK ? "#0c5636" : "#0b6243"; g.fillRect(feltX, feltY, feltW, feltH);
      const pat = fxBuildFeltPattern();
      if (pat) { g.save(); g.globalAlpha = .46; g.fillStyle = pat; g.fillRect(feltX, feltY, feltW, feltH); g.restore(); }
      let light = g.createRadialGradient(feltX + feltW * .49, feltY + feltH * .42, Math.min(feltW, feltH) * .04, feltX + feltW * .49, feltY + feltH * .48, Math.max(feltW, feltH) * .76);
      light.addColorStop(0, "rgba(170,255,215,.17)"); light.addColorStop(.36, "rgba(80,220,160,.075)"); light.addColorStop(.72, "rgba(0,20,14,.08)"); light.addColorStop(1, "rgba(0,0,0,.34)");
      g.fillStyle = light; g.fillRect(feltX, feltY, feltW, feltH);
      const vignette = g.createRadialGradient(feltX + feltW / 2, feltY + feltH / 2, Math.min(feltW, feltH) * .25, feltX + feltW / 2, feltY + feltH / 2, Math.max(feltW, feltH) * .72);
      vignette.addColorStop(0, "rgba(0,0,0,0)"); vignette.addColorStop(.72, "rgba(0,0,0,.04)"); vignette.addColorStop(1, "rgba(0,0,0,.38)");
      g.fillStyle = vignette; g.fillRect(feltX, feltY, feltW, feltH);
      g.strokeStyle = "rgba(0,0,0,.45)"; g.lineWidth = Math.max(1, rail * .055); g.strokeRect(feltX + .5, feltY + .5, feltW - 1, feltH - 1);
      g.strokeStyle = "rgba(150,255,205,.20)"; g.lineWidth = Math.max(.7, rail * .03); g.strokeRect(feltX + 2.5, feltY + 2.5, feltW - 5, feltH - 5);
      const pocketR = Math.max(3, MC * k * .80), sideR = Math.max(3, MSD * k * .82);
      const pockets = [[feltX, feltY, pocketR], [feltX + feltW, feltY, pocketR], [feltX, feltY + feltH, pocketR], [feltX + feltW, feltY + feltH, pocketR], [feltX, feltY + feltH / 2, sideR], [feltX + feltW, feltY + feltH / 2, sideR]];
      pockets.forEach((p, i) => {
        const px = p[0], py = p[1], pr = p[2];
        const pg = g.createRadialGradient(px - pr * .2, py - pr * .22, pr * .06, px, py, pr * 1.35);
        pg.addColorStop(0, "#010205"); pg.addColorStop(.58, "#080b10"); pg.addColorStop(.80, "#161c23"); pg.addColorStop(.92, "#4d5961"); pg.addColorStop(1, "rgba(230,250,255,.70)");
        g.fillStyle = pg; g.beginPath(); g.arc(px, py, pr * 1.10, 0, TAU); g.fill();
        g.strokeStyle = "rgba(0,0,0,.88)"; g.lineWidth = Math.max(1, pr * .16); g.beginPath(); g.arc(px, py, pr * .83, .1, Math.PI * 1.88); g.stroke();
        g.strokeStyle = "rgba(255,255,255,.50)"; g.lineWidth = Math.max(.65, pr * .055); g.beginPath(); g.arc(px, py, pr * .99, Math.PI * 1.12, Math.PI * 1.92); g.stroke();
        g.strokeStyle = i % 2 ? "rgba(34,230,255,.20)" : "rgba(255,61,184,.18)"; g.lineWidth = Math.max(.8, pr * .07); g.beginPath(); g.arc(px, py, pr * 1.12, -.3, .65); g.stroke();
        const brass = g.createLinearGradient(px - pr, py - pr, px + pr, py + pr);
        brass.addColorStop(0, "#ffe9a8"); brass.addColorStop(.4, "#c9973f"); brass.addColorStop(.65, "#8a5f22"); brass.addColorStop(1, "#f4d67c");
        g.strokeStyle = brass; g.lineWidth = Math.max(1.2, pr * .13); g.beginPath(); g.arc(px, py, pr * 1.08, 0, TAU); g.stroke();
      });
      const dot = Math.max(1.2, 2.1 * k);
      const diamond = (dx, dy) => { const dg = g.createRadialGradient(dx - dot * .3, dy - dot * .3, dot * .1, dx, dy, dot * 1.5);
        dg.addColorStop(0, "#ffffff"); dg.addColorStop(.45, "#ffe9b8"); dg.addColorStop(.8, "#d9a84e"); dg.addColorStop(1, "#8a5f22");
        g.save(); g.shadowColor = "rgba(255,214,120,.9)"; g.shadowBlur = dot * 2.2; g.fillStyle = dg;
        g.beginPath(); g.moveTo(dx, dy - dot * 1.25); g.lineTo(dx + dot * .8, dy); g.lineTo(dx, dy + dot * 1.25); g.lineTo(dx - dot * .8, dy); g.closePath(); g.fill(); g.restore(); };
      for (let i = 1; i < 4; i++) { const xx = feltX + feltW * i / 4; [feltY - rail * .55, feltY + feltH + rail * .55].forEach(yy => diamond(xx, yy)); }
      for (let i = 1; i < 8; i++) { if (i === 4) continue; const yy = feltY + feltH * i / 8; [feltX - rail * .55, feltX + feltW + rail * .55].forEach(xx => diamond(xx, yy)); }
      g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1; fxRoundRect(g, .5, .5, cw - 1, ch - 1, Math.max(4, rail * .28)); g.stroke();
      FX.tableCanvas = off; FX.tableKey = key;
    }
    c.save(); c.shadowColor = "rgba(34,230,255,.55)"; c.shadowBlur = Math.max(10, rail * .5);
    c.strokeStyle = "rgba(34,230,255,.35)"; c.lineWidth = Math.max(1.5, rail * .06);
    fxRoundRect(c, x0 + 1, y0 + 1, fullW - 2, fullH - 2, Math.max(5, rail * .28)); c.stroke(); c.restore();
    c.drawImage(FX.tableCanvas, x0, y0, fullW, fullH);
  }

  function fxAddParticle(p) {
    const a = FX.particles;
    if (a.length >= FX.maxParticles) { let minI = 0, minLife = Infinity; for (let i = 0; i < a.length; i++) { if (a[i].life < minLife) { minLife = a[i].life; minI = i; } } a.splice(minI, 1); }
    a.push(p);
  }
  function fxRing(x, y, s, color, pocket) { FX.rings.push({ x, y, age: 0, life: pocket ? 520 : 300, max: pocket ? 520 : 300, size: (pocket ? 9 : 5) + s * (pocket ? 26 : 20), color, width: pocket ? 2.2 : 1.5, pocket: !!pocket }); }
  function fxSparks(x, y, s, color) {
    const n = Math.round(4 + s * 13);
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(22, 90) * (.35 + s), life = rnd(140, 330); fxAddParticle({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, size: rnd(.8, 2.4) * (.65 + s), color: i % 3 === 0 ? FX_CYAN : color }); }
  }
  function fxConsume(ev) {
    if (!ev || !Number.isFinite(ev.x) || !Number.isFinite(ev.y)) return;
    const type = ev.type, s = clamp(Number(ev.s) || 0, 0, 1), x = ev.x, y = ev.y;
    if (type === "cue") { fxRing(x, y, s, FX_CYAN, false); if (s > .72) fxRing(x, y, 1, "#ffffff", false); fxSparks(x, y, s, FX_PINK); FX.flashes.push({ x, y, age: 0, life: 150, size: 10 + s * 28, color: FX_CYAN }); if (s > .72) FX.pulse = Math.max(FX.pulse, .12 + s * .12); sfxCue(s); if (s > .72) sfxBreak(s); }
    else if (type === "ball") { fxRing(x, y, s, FX_PINK, false); if (s > .43) fxSparks(x, y, s, FX_PINK); sfxBall(s); }
    else if (type === "cushion") { fxRing(x, y, s, FX_PURPLE, false); if (s > .78) fxSparks(x, y, s, FX_CYAN); sfxCushion(s); }
    else if (type === "pocket") { fxRing(x, y, s, FX_CYAN, true); fxRing(x, y, s * .7, FX_PINK, true); fxRing(x, y, Math.max(s, .55), "#ffd54a", true); fxSparks(x, y, Math.max(s, .6), "#ffd54a"); FX.flashes.push({ x, y, age: 0, life: 200, size: 14 + s * 30, color: "#ffd54a" }); sfxPocket(s); }
  }
  function fxTrail(x, y, r, id, alpha) { const a = clamp(alpha == null ? .18 : alpha, 0, .45); if (a <= .005) return; ctx.save(); ctx.globalAlpha = a; drawBall(x, y, r, id); ctx.restore(); }
  function fxDraw(now) {
    const c = ctx, t = Number.isFinite(now) ? now : performance.now();
    const dt = FX.lastNow ? clamp(t - FX.lastNow, 0, 40) : 16; FX.lastNow = t;
    if (FX.pulse > .003) { c.save(); c.globalAlpha = FX.pulse * .18; c.fillStyle = FX_CYAN; c.fillRect(0, 0, cv.width / px, cv.height / px); c.restore(); FX.pulse *= Math.pow(.001, dt / 650); }
    for (let i = FX.rings.length - 1; i >= 0; i--) {
      const p = FX.rings[i]; p.age += dt; const q = clamp(p.age / p.life, 0, 1);
      const radius = p.size * (.22 + q * (p.pocket ? 2.4 : 2.0));
      c.save(); c.globalAlpha = (1 - q) * (p.pocket ? .72 : .85); c.strokeStyle = p.color; c.lineWidth = p.width * (1 - q * .55);
      c.beginPath(); c.arc(p.x, p.y, radius, 0, TAU); c.stroke();
      if (p.pocket) { c.globalAlpha *= .45; c.lineWidth *= .7; c.beginPath(); c.arc(p.x, p.y, radius * .66, 0, TAU); c.stroke(); }
      c.restore(); if (q >= 1) FX.rings.splice(i, 1);
    }
    for (let i = FX.particles.length - 1; i >= 0; i--) {
      const p = FX.particles[i]; p.life -= dt; if (p.life <= 0) { FX.particles.splice(i, 1); continue; }
      p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000; p.vx *= Math.pow(.08, dt / 1000); p.vy *= Math.pow(.08, dt / 1000);
      const q = p.life / p.max; c.save(); c.globalAlpha = q * .9; c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size * (.5 + q * .5), 0, TAU); c.fill(); c.restore();
    }
    for (let i = FX.flashes.length - 1; i >= 0; i--) {
      const p = FX.flashes[i]; p.age += dt; const q = clamp(p.age / p.life, 0, 1);
      c.save(); c.globalAlpha = (1 - q) * .75; c.strokeStyle = p.color; c.lineWidth = 1.4 * (1 - q);
      c.beginPath(); c.arc(p.x, p.y, p.size * (.25 + q * 1.6), 0, TAU); c.stroke(); c.restore(); if (q >= 1) FX.flashes.splice(i, 1);
    }
  }
  function fxReset() { FX.particles.length = 0; FX.rings.length = 0; FX.trails.length = 0; FX.flashes.length = 0; FX.pulse = 0; FX.lastNow = 0; }

  function sfxInit() {
    if (FX.audio) { if (FX.audio.state === "suspended") FX.audio.resume().catch(() => {}); return true; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      const ac = new AC(); const master = ac.createGain(); master.gain.value = FX.muted ? 0 : FX.volume; master.connect(ac.destination);
      FX.audio = ac; FX.master = master;
      const buffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ac.createBufferSource(); noise.buffer = buffer; noise.loop = true;
      const filter = ac.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 520; filter.Q.value = .55;
      const rollGain = ac.createGain(); rollGain.gain.value = 0;
      noise.connect(filter); filter.connect(rollGain); rollGain.connect(master); noise.start();
      FX.rollNoise = noise; FX.rollFilter = filter; FX.rollGain = rollGain;
      if (ac.state === "suspended") ac.resume().catch(() => {});
      return true;
    } catch (_) { FX.audio = null; FX.master = null; return false; }
  }
  function sfxReady() { if (!FX.audio) return false; if (FX.audio.state === "suspended") FX.audio.resume().catch(() => {}); return FX.audio.state !== "closed"; }
  function sfxSetMuted(value) { FX.muted = !!value; if (FX.master && FX.audio) { const now = FX.audio.currentTime; FX.master.gain.cancelScheduledValues(now); FX.master.gain.setTargetAtTime(FX.muted ? 0 : FX.volume, now, .025); } }
  function sfxSetVolume(value) { FX.volume = clamp(Number(value) || 0, 0, 1); if (FX.master && FX.audio) { const now = FX.audio.currentTime; FX.master.gain.cancelScheduledValues(now); FX.master.gain.setTargetAtTime(FX.muted ? 0 : FX.volume, now, .025); } }
  function sfxNoiseBurst(duration, filterType, freq, gain, startDelay) {
    if (!sfxReady()) return;
    try {
      const ac = FX.audio, now = ac.currentTime + (startDelay || 0);
      const len = Math.max(1, Math.floor(ac.sampleRate * duration)); const buf = ac.createBuffer(1, len, ac.sampleRate); const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) { const env = Math.pow(1 - i / len, 2.4); d[i] = (Math.random() * 2 - 1) * env; }
      const src = ac.createBufferSource(); src.buffer = buf;
      const f = ac.createBiquadFilter(); f.type = filterType || "lowpass"; f.frequency.setValueAtTime(freq || 1800, now);
      const g = ac.createGain(); g.gain.setValueAtTime(.0001, now); g.gain.exponentialRampToValueAtTime(Math.max(.0002, gain), now + .006); g.gain.exponentialRampToValueAtTime(.0001, now + duration);
      src.connect(f); f.connect(g); g.connect(FX.master); src.start(now); src.stop(now + duration + .015);
    } catch (_) {}
  }
  function sfxTone(freq, duration, gain, type, delay, endFreq) {
    if (!sfxReady()) return;
    try {
      const ac = FX.audio, now = ac.currentTime + (delay || 0);
      const osc = ac.createOscillator(), g = ac.createGain();
      osc.type = type || "sine"; osc.frequency.setValueAtTime(Math.max(30, freq), now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
      g.gain.setValueAtTime(.0001, now); g.gain.exponentialRampToValueAtTime(Math.max(.0002, gain), now + .004); g.gain.exponentialRampToValueAtTime(.0001, now + duration);
      osc.connect(g); g.connect(FX.master); osc.start(now); osc.stop(now + duration + .015);
    } catch (_) {}
  }
  function sfxBall(s) { const v = .035 + s * .12; sfxNoiseBurst(.035 + s * .025, "highpass", 700, v * .55, 0); sfxTone(650 + s * 950, .075, v, "sine", 0, 240 + s * 180); }
  function sfxCushion(s) { const v = .035 + s * .13; sfxNoiseBurst(.075, "lowpass", 360 + s * 180, v, 0); sfxTone(105 + s * 55, .10, v * .48, "triangle", 0, 65); }
  function sfxPocket(s) { const v = .045 + s * .08; sfxNoiseBurst(.11, "lowpass", 900, v, 0); sfxTone(190, .12, v * .48, "triangle", .015, 85); sfxNoiseBurst(.19, "lowpass", 260, v * .32, .06); }
  function sfxCue(s) { const v = .045 + s * .12; sfxNoiseBurst(.025, "highpass", 2200, v, 0); sfxTone(900 + s * 350, .035, v * .55, "sine", 0, 420); }
  function sfxBreak(s) { const v = .045 + s * .10; sfxNoiseBurst(.10, "lowpass", 1300, v, .012); sfxNoiseBurst(.16, "highpass", 2800, v * .48, .02); sfxTone(115, .18, v * .65, "triangle", .005, 48); }
  function fxRoll(speed01) {
    try {
    const s = clamp(Number(speed01) || 0, 0, 1);
    if (!FX.audio || !FX.rollGain || !FX.rollFilter) return;
    if (!sfxReady()) return;
    const now = FX.audio.currentTime;
    FX.rollGain.gain.setTargetAtTime(s < .025 ? .0001 : (.002 + s * s * .025), now, .055);
    FX.rollFilter.frequency.setTargetAtTime(260 + s * 1150, now, .08);
    } catch (_) {}
  }

  window.drawTableReal = drawTableReal;
  window.invalidateTableCache = invalidateTableCache;
  window.fxConsume = fxConsume;
  window.fxDraw = fxDraw;
  window.fxReset = fxReset;
  window.fxTrail = fxTrail;
  window.fxRoll = fxRoll;
  window.sfxInit = sfxInit;
  window.sfxSetMuted = sfxSetMuted;
  window.sfxSetVolume = sfxSetVolume;
  if (typeof cv !== "undefined" && cv && typeof ResizeObserver !== "undefined") { try { new ResizeObserver(() => invalidateTableCache()).observe(cv); } catch (_) {} }
})();

