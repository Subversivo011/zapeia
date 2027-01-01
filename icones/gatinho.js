/* Criador de gatinhos: veio pronto do projeto Não Salvo (https://github.com/willianjack0/xixa-2, common.js).
   Aqui fica só o desenho. A tela de escolha, no visual do Zapeia, está no app.js. Opção nova entra sempre no fim da lista, porque o perfil guarda o número dela. */
(function () {
'use strict';
const SG={
 fur:[["Cinza","#9b9ba1"],["Laranja","#e8932f"],["Preto","#24242a"],["Branco","#f2eee6"],["Marrom","#8a6a45"],["Grafite","#5b5c66"],["Creme","#e6c99a"],["Azulado","#7d8ca6"],["Chocolate","#4a3226"],["Rosa (Sphynx)","#efb6c4"],["Prata","#c9ccd4"],["Caramelo","#c98a45"],["Canela","#a0623e"],["Lilás","#b9a7b8"],["Dourado","#dcae5a"]],
 pat:["Liso","Tigrado","Pintado","Smoking","Máscara","Tartaruga","Tricolor","Siamês","Peludo"],
 eye:[["Âmbar","#e6a21a"],["Verde","#5bbf3a"],["Azul","#2f8cff"],["Esmeralda","#19c29a"],["Roxo","#9a5cff"],["Mel","#c98a2a"],["Cinza","#9aa7b3"],["Heterocromia (azul e âmbar)","#2f8cff","#e6a21a"]],
 acc:[["Nenhum"],["Óculos redondo"],["Óculos escuro"],["Boné"],["Gorro"],["Fone"],["Bandana"],["Corrente"],["Monóculo"],["Viseira"],["Piercing na sobrancelha"],["Laço"],["Coroa"],["Gravata-borboleta"],["Cartola"],["Brinco de argola"],["Óculos 3D"],["Coleira com sininho"],["Chupeta"],["Óculos de coração"],["Flor na orelha"]],
 clo:[["Hoodie","#1c1c24"],["Camiseta","#ececec"],["Jaqueta jeans","#3d6aa8"],["Moletom","#cfc7b4"],["Jaqueta bomber","#4b5a3a"],["Camisa xadrez","#b3262d"],["Regata","#22222a"],["Pelado","#0000"],["Camisa canarinho","#f4d01e"],["Camisa florida","#1fa3a0"],["Terno","#2b2f3a"],["Listrada","#f4f4f4"],["Puffer","#e2542f"],["Suéter de tricô","#7a4ea8"],["Jaqueta de couro","#5a3a2a"],
  // uniformes de time (UNIFORMES, logo abaixo): ficam juntos num quadro só do editor
  ["Uniforme branco","#fbfbf8"],["Uniforme verde","#0f7a43"],["Uniforme branco com faixas vermelha e preta no peito","#fbfbf8"],["Uniforme preto com listras finas brancas","#17171b"],["Uniforme com faixas vermelhas e pretas","#c8102e"],["Uniforme com listras grená, verdes e brancas","#7b1230"],["Uniforme preto com faixa branca na diagonal","#17171b"],["Uniforme com listras largas pretas e brancas","#ffffff"],["Uniforme com listras azuis, pretas e brancas","#39a9e0"],["Uniforme vermelho","#d6101f"],["Uniforme azul","#1b3fae"],["Uniforme com listras pretas e brancas","#ffffff"],["Uniforme com listras azuis, vermelhas e brancas","#ffffff"],["Uniforme com listras vermelhas e pretas","#c8102e"],["Uniforme com faixas azuis, brancas e vermelhas","#1b4db3"],["Uniforme branco com duas faixas verdes","#fbfbf8"],["Uniforme com faixas pretas, brancas e vermelhas","#17171b"],["Uniforme com listras vermelhas e brancas","#ffffff"],["Uniforme com listras azul-claras e brancas","#ffffff"],["Uniforme branco com faixa preta na diagonal","#fbfbf8"],["Uniforme de onça-pintada","#f7b81f"],["Uniforme amarelo com faixa verde, branca e vermelha","#ffd21f"],["Uniforme com faixas amarelas, pretas e brancas","#ffd21f"],["Uniforme azul com azulejos","#1d4fc4"],["Uniforme grená","#6b1028"],["Uniforme azul-marinho","#13214d"],["Uniforme amarelo com laterais verdes","#ffd21f"],["Uniforme com listras verdes e brancas","#ffffff"]],
 bg:[["Azul",["#2a6bff","#0a2a8a"]],["Roxo",["#7a4dff","#2a1070"]],["Rosa",["#ff6bd0","#7a2aa8"]],["Verde",["#19c29a","#06503f"]],["Sol",["#ffb12a","#d9561a"]],["Noite",["#1a1f4a","#05060f"]],["Menta",["#7ef0c8","#1a8a7a"]],["Vermelho",["#ff5a6a","#7a1030"]],
  // bandeiras do orgulho, uma por letra da sigla LGBTQIAPN+ (e o "+" com a Progress Pride): listras de cima para baixo
  ["Bandeira lésbica",["#ff9a56","#a30262"],{l:["#d52d00","#ff9a56","#ffffff","#d362a4","#a30262"]}],
  ["Bandeira gay",["#26ceaa","#3d1a78"],{l:["#078d70","#26ceaa","#98e8c1","#ffffff","#7bade2","#5049cc","#3d1a78"]}],
  ["Bandeira bissexual",["#d60270","#0038a8"],{l:["#d60270","#d60270","#9b4f96","#0038a8","#0038a8"]}],
  ["Bandeira trans",["#5bcefa","#f5a9b8"],{l:["#5bcefa","#f5a9b8","#ffffff","#f5a9b8","#5bcefa"]}],
  ["Bandeira queer",["#b57edc","#4a8123"],{l:["#b57edc","#ffffff","#4a8123"]}],
  ["Bandeira intersexo",["#ffd800","#7902aa"],{t:"intersexo"}],
  ["Bandeira assexual",["#a3a3a3","#800080"],{l:["#000000","#a3a3a3","#ffffff","#800080"]}],
  ["Bandeira pansexual",["#ff218c","#21b1ff"],{l:["#ff218c","#ffd800","#21b1ff"]}],
  ["Bandeira não-binária",["#fcf434","#9c59d1"],{l:["#fcf434","#ffffff","#9c59d1","#2c2c2c"]}],
  ["Progress Pride",["#e40303","#732982"],{t:"progress"}],
  // mais cores: entram no fim porque o gato salvo guarda o número do fundo
  ["Amarelo",["#ffe95a","#d9a400"]],["Céu",["#7fdcff","#1b7fc4"]],["Prata",["#eef2f7","#8a95a5"]],["Chocolate",["#b9794a","#4a2713"]]]
};

const SPHYNX=9; // "Rosa" vira gato Sphynx (sem pelo)
// cores derivadas do pelo (sombra e brilho) para o gatinho "Fofinho"
function mixHex(a,b,t){const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const A=p(a),B=p(b);return"#"+A.map((x,i)=>Math.round(x+(B[i]-x)*t).toString(16).replace(/^.$/,"0$&")).join("")}
const lumHex=h=>{const p=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);return .2126*p[0]+.7152*p[1]+.0722*p[2]};
// uniformes de time (sem nome, escudo nem patrocínio de ninguém: só as cores). Cada um é uma roupa de SG.clo a partir do UNI0, na mesma ordem: [cor da gola, desenho por cima da cor da camisa].
// Uniforme novo entra no fim daqui e de SG.clo. O desenho é feito no corpo do gato (y de 280 a 430); no quadro do editor ele é esticado para a camisa inteira.
const UNI0=15,UNIFORMES=(()=>{
  const n=(q,f)=>Array.from({length:q},(_,i)=>f(i)).join(""),dg=(c,d)=>`<path d="${d}" fill="${c}"/>`;
  const vs=(cs,w,x0)=>n(Math.ceil(300/w),i=>dg(cs[i%cs.length],`M${x0+i*w} 280h${w+.5}v150h-${w+.5}z`)); // listras em pé, da esquerda para a direita
  const ve=(c,w,g)=>n(Math.ceil(150/(w+g)),i=>{const x=200-w/2+i*(w+g);return dg(c,`M${x} 280h${w}v150h-${w}z`+(i?`M${400-x-w} 280h${w}v150h-${w}z`:""))}); // listras em pé, espelhadas a partir do meio
  const hs=l=>l.map(([y,h,c])=>dg(c,`M40 ${y}h320v${h}h-320z`)).join(""); // faixas retas no peito
  const hr=(cs,h)=>n(Math.ceil(140/h),i=>dg(cs[i%cs.length],`M40 ${292+i*h}Q200 ${280+i*h} 360 ${292+i*h}v${h+1}Q200 ${281+(i+1)*h} 40 ${293+(i+1)*h}z`)); // faixas deitadas no corpo todo
  const ox=i=>62+i%9*35+(Math.floor(i/9)%2?17:0)+i*7%5,oy=i=>300+Math.floor(i/9)*28;
  const ONCA=`<g stroke="#1d1712" stroke-width="5.5" fill="none" stroke-linecap="round">${n(45,i=>`<path transform="translate(${ox(i)} ${oy(i)}) rotate(${i*77%360})" d="M-9-5C-6-12 4-12 8-6M9 0C10 7 4 11-2 10M-9 8C-13 4-13 0-11-2"/>`)}<path stroke="#a86a12" stroke-width="7" d="${n(45,i=>`M${ox(i)} ${oy(i)}h0`)}"/></g>`;
  const AZUL=`<path fill="none" stroke="#7fb2ff" stroke-width="2.6" opacity=".85" d="${n(28,i=>`M${60+i%7*42} ${300+Math.floor(i/7)*36}m-20-17h40v34h-40zm20 3q12 14 0 28q-12-14 0-28m-17 14q17-9 34 0q-17 9-34 0`)}"/>`;
  return[
    ["#1a1a1e",""],
    ["#ffffff",""],
    ["#d7202c",hs([[362,17,"#d7202c"],[379,8,"#fbfbf8"],[387,17,"#17171b"]])],
    ["#ffffff",ve("#fbfbf8",7,23)],
    ["#17171b",hr(["#c8102e","#17171b"],25)],
    ["#ffffff",vs(["#7b1230","#7b1230","#7b1230","#fff","#0d6b3e","#0d6b3e","#0d6b3e","#fff"],8.5,38)],
    ["#ffffff",dg("#fff","M96 270L330 440H266L46 280z")],
    ["#17171b",ve("#17171b",25,25)],
    ["#17171b",vs(["#39a9e0","#39a9e0","#39a9e0","#fff","#17171b","#17171b","#17171b","#fff"],9.5,38)],
    ["#ffffff",""],
    ["#ffffff",""],
    ["#17171b",ve("#17171b",17,17)],
    ["#1552b5",vs(["#1552b5","#1552b5","#fff","#d6202f","#d6202f","#fff"],11,34)],
    ["#17171b",ve("#17171b",21,21)],
    ["#ffffff",hr(["#1b4db3","#fff","#d6202f","#fff"],17)],
    ["#0b6b3a",hs([[364,14,"#0b6b3a"],[388,14,"#0b6b3a"]])],
    ["#ffffff",hr(["#17171b","#fff","#d6202f"],20)],
    ["#d6101f",ve("#d6101f",20,20)],
    ["#ffffff",ve("#4cb3e8",20,20)],
    ["#17171b",dg("#17171b","M304 270L70 440H134L354 280z")],
    ["#17171b",ONCA],
    ["#0b7a3c",hs([[356,14,"#0b7a3c"],[370,8,"#fff"],[378,14,"#d6202f"]])],
    ["#17171b",hr(["#ffd21f","#17171b","#fff"],16)],
    ["#d6202f",AZUL],
    ["#ffffff",""],
    ["#ffffff",""],
    ["#0b7a3c",dg("#0b7a3c","M40 270H112L94 430H40zM288 270H360V430H306z")],
    ["#0b7a3c",vs(["#0b7a3c","#fff"],19,52)],
  ].map(([gola,d])=>({gola,d,solto:d===ONCA||d===AZUL}));
})();
// a camisa do quadro "Uniforme de time" enquanto ninguém escolheu a cor: todas as cores, para não ser de time nenhum
const UNI_NEUTRO={gola:"#2b2c3b",d:["#e5383b","#ffd21f","#1f9d4b","#2f6bff","#17171b","#ffffff"].map((c,i)=>`<path d="M${i?84+i*39:40} 270h${i?39.5:83.5}v170h-${i?39.5:83.5}z" fill="${c}"/>`).join("")};
// Gatinho "fofinho" (nov/2026): só o desenho mudou. As opções salvas (fur, pat, eye, acc, clo, bg) continuam as mesmas,
// então quem já montou o gato vê o mesmo gato, com o traço novo.
// fundo-bandeira do gatinho (viewBox 200x200). A interssexo tem o anel no meio: com o gato na frente, vira uma auréola.
function bandeiraSVG(f){
  if(f.t==="intersexo")return`<rect width="200" height="200" fill="#ffd800"/><circle cx="100" cy="92" r="74" fill="none" stroke="#7902aa" stroke-width="16"/>`;
  if(f.t==="progress"){const r=["#e40303","#ff8c00","#ffed00","#008026","#24408e","#732982"],v=["#000000","#784f17","#5bcefa","#f5a9b8","#ffffff"];
    let s=r.map((c,i)=>`<rect y="${(i*200/6).toFixed(2)}" width="200" height="${(200/6+.6).toFixed(2)}" fill="${c}"/>`).join("");
    // a seta da Progress Pride: cinco chevrons saindo da esquerda (de fora para dentro: preto, marrom, azul, rosa, branco)
    v.forEach((c,i)=>{const x=96-i*16;s+=`<path d="M0 ${-4} L${x-100+4} -4 L${x} 100 L${x-100+4} 204 L0 204Z" fill="${c}"/>`});
    return s}
  const L=f.l,h=200/L.length;return L.map((c,i)=>`<rect y="${(i*h).toFixed(2)}" width="200" height="${(h+.6).toFixed(2)}" fill="${c}"/>`).join("");
}
// Gatinho (jan/2027): contorno escuro como o das chamas e do J.C. do site, sombra e luz de borda limpa. As opções salvas (fur, pat, eye, acc, clo, bg) são as mesmas
// de antes, então quem já montou o gato vê o mesmo gato; "exp" (a expressão) é opcional e, sem ela, vale 0, "Tranquilo". Neutro de propósito: sem cílios.
// Tudo num quadro de 400x400, com os olhos em (151,205) e (249,205).
const GATINHO=(()=>{
let N=0;const K="#33151a" /* cor do contorno */,W=6.2,f1=n=>Math.round(n*10)/10;
const mix=mixHex,lum=lumHex;
const tr=(x0,y0,cx,cy,x1,y1,w,c)=>{const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1,nx=-dy/l*w,ny=dx/l*w;return`<path d="M${f1(x0)} ${f1(y0)}Q${f1(cx+nx)} ${f1(cy+ny)} ${f1(x1)} ${f1(y1)}Q${f1(cx-nx)} ${f1(cy-ny)} ${f1(x0)} ${f1(y0)}Z" fill="${c}"/>`};
const el=(x,y,a,b)=>`M${x-a} ${y}a${a} ${b} 0 1 0 ${2*a} 0a${a} ${b} 0 1 0 ${-2*a} 0Z`;
const ln=(w=W)=>` stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const L=(d,c,w,x="")=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${/linecap/.test(x)?"":' stroke-linecap="round"'} stroke-linejoin="round"${x}/>`;
const T=(...a)=>tr(...a,K),so=c=>mix(c,"#4a1f6e",.2),lu=c=>mix(c,"#ffffff",.3);
const espelha=x=>`<g transform="translate(400 0) scale(-1 1)">${x}</g>`;
const EXP=[["Tranquilo",{}],["Sorriso",{b:"aberta"}],["Gargalhada",{o:["arco","arco"],b:"grande",x:"lagrimas"}],["Piscadinha",{o:["n","arco"],b:"aberta"}],["Apaixonado",{o:["cora","cora"],b:"aberta"}],["Deslumbrado",{o:["estrela","estrela"],b:"grande"}],["Linguinha",{o:["n","arco"],b:"lingua"}],["Debochado",{o:["meia","meia"],s:[2,-9,-13,-7],b:"torta"}],["Bravo",{o:["bravo","bravo"],s:[15,-3,15,-3],b:"triste",x:"veia"}],["Triste",{s:[-9,5,-9,5],b:"triste",x:"gota"}],["Chocado",{o:["susto","susto"],s:[-9,-6,-9,-6],b:"o",x:"suor"}],["Com sono",{o:["sono","sono"],b:"o2",x:"zzz"}]];
// partes: "tudo" (padrão), "semfundo" (404), "acc" ou "clo" (só o acessório ou só a roupa, para os quadros do editor)
function svg(o,partes){
  const id="g"+(N++)+"_",sph=o.fur===9,fur=sph?"#f0b9c6":SG.fur[o.fur][1],pat=sph?0:o.pat,acc=o.acc|0,clo=o.clo|0,esc=lum(fur)<.2;let defs="",s="";
  const clip=(k,d)=>{defs+=`<clipPath id="${id}${k}"><path d="${d}"/></clipPath>`;return` clip-path="url(#${id}${k})"`};
  let np=0;
  // peça: cor, luz em cima à esquerda, sombra embaixo à direita e o contorno
  const p=(d,cor,l,q={})=>{const[x,y,a,b]=l,cp=clip("p"+np++,d),lx=x+12,ly=y+14,la=a+6,lb=b+7;
    return`<path d="${d}" fill="${cor}"/><g${cp}>${q.d||""}${q.lz===0?"":`<path d="M${lx-la} ${ly}A${la} ${lb} 0 0 1 ${lx} ${ly-lb}V-60H-60V${ly}Z" fill="${q.lz||lu(cor)}" opacity="${q.ol||.6}"/>`}<path d="M${f1(x+a*.866)} ${f1(y-b*.5)}A${a} ${b} 0 0 1 ${f1(x-a*.5)} ${f1(y+b*.866)}L-60 ${f1(y+b)}V470H470V-60H${f1(x+a*.866)}Z" fill="${q.sb||so(cor)}" opacity="${q.os||.9}"/>${q.c||""}</g><path d="${d}" fill="none"${ln(q.w)}/>`};
  // ---------- corpo e roupa
  const OM="M66 420C66 350 104 316 150 303H250C296 316 334 350 334 420Z",GO="M66 420C66 350 104 316 148 304C156 336 178 350 200 350C222 350 244 336 252 304C296 316 334 350 334 420Z",VE="M66 420C66 350 104 316 148 304L200 366L252 304C296 316 334 350 334 420Z",lc=[170,392,138,102];
  const pele=p(OM,fur,lc,{lz:0}),manga=(c=K)=>T(110,360,106,388,111,420,2.6)+T(290,360,294,388,289,420,2.6),bt=(x,y,c="#f4efe6",r=4.5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${ln(2.6)}/>`;
  const gola=(d,c,w)=>L(d,K,w+9)+L(d,c,w)+L(d,lu(c),w*.25,` transform="translate(-1.5 -${w*.22})" opacity=".8"`),RED="M148 304C156 336 178 350 200 350C222 350 244 336 252 304";
  const lap=(d,c,l,q)=>p(d,c,l,q)+espelha(p(d,c,[l[0]+12,l[1],l[2],l[3]],q));
  const cola=(c,e="")=>[1,-1].map(q=>{const m=x=>200+q*x;return p(`M${m(36)} 294C${m(50)} 294 ${m(64)} 299 ${m(71)} 305L${m(76)} 334C${m(60)} 346 ${m(42)} 354 ${m(27)} 358L${m(3)} 346Z`,c,[m(40)-6,316,40,30],{w:5})+(e?L(`M${m(62)} 312L${m(67)} 329C${m(54)} 339 ${m(42)} 345 ${m(29)} 349`,e,2,' stroke-dasharray="6 5"'):"")}).join("");
  const flor=(x,y,c,z=1)=>`<g transform="translate(${x} ${y}) scale(${z})" fill="${c}">${[0,72,144,216,288].map(a=>`<ellipse cy="-9" rx="6.5" ry="9" transform="rotate(${a})"/>`).join("")}<circle r="5" fill="#ffd23f"/></g>`;
  const R=[
   ()=>{const l="#50536d",b="#191a26";return p(OM,"#2b2c3b",lc,{lz:l,sb:b,ol:1})+manga()+p("M122 316C104 286 134 272 200 272C266 272 296 286 278 316C268 342 238 358 200 360C162 358 132 342 122 316Z","#2b2c3b",[186,302,84,44],{lz:l,sb:b,ol:1})+`<path d="M142 304C154 332 178 342 200 342C222 342 246 332 258 304Z" fill="#12131c"/>`+[178,222].map(x=>L(`M${x} 348v38`,K,10)+L(`M${x} 348v38`,"#efeae0",5)).join("")},
   ()=>pele+p(GO,"#f3f3f1",lc,{sb:"#cfcadb",lz:"#ffffff"})+manga()+L("M144 310C152 344 176 361 200 361C224 361 248 344 256 310","#b9b3c6",2.4)+L("M74 386Q90 380 108 384M326 386Q310 380 292 384","#b9b3c6",2.4),
   ()=>pele+p(VE,"#4279bd",lc)+manga()+T(200,364,199,390,200,420,2.4)+L("M211 368V420","#f3c26b",2,' stroke-dasharray="6 5"')+cola("#5a93d8","#f3c26b")+[1,-1].map(q=>{const x=200+q*56;return`<path d="M${x} 376h${q*36}v8l${-q*18} 8l${-q*18}-8z" fill="#5488c6"${ln(3.6)}/>`+bt(x+q*18,383,"#f3c26b",3.4)}).join(""),
   ()=>pele+p(GO,"#d3cab6",lc)+T(150,318,126,360,112,420,2.4)+T(250,318,274,360,288,420,2.4)+gola(RED,"#bfb59e",13)+[[162,328,157,336],[176,340,173,349],[192,345,191,354],[208,345,209,354],[224,340,227,349],[238,328,243,336]].map(a=>L(`M${a[0]} ${a[1]}L${a[2]} ${a[3]}`,"#94896f",2.4)).join(""),
   ()=>pele+p(VE,"#5c6e45",lc)+manga()+L("M200 366V420",K,9)+L("M200 366V420","#d9d4c4",3.4,' stroke-dasharray="3 4" stroke-linecap="butt"')+`<path d="M214 384L250 374" stroke="${K}" stroke-width="4" stroke-linecap="round"/>`+gola("M146 306C154 330 176 350 199 362C224 350 246 330 254 306","#e08a2c",13),
   ()=>{const q=clip("xa",VE);return pele+p(VE,"#c8303a",lc,{d:`<g${q}>${[84,116,148,180,212,244,276,308].map(x=>`<path d="M${x} 290V420" stroke="#5a1020" stroke-width="9" opacity=".55"/>`).join("")}${[322,350,378,406].map(y=>`<path d="M60 ${y}H340" stroke="#5a1020" stroke-width="9" opacity=".55"/>`).join("")}${[100,164,228,292].map(x=>`<path d="M${x} 290V420" stroke="#ffd9a8" stroke-width="2" opacity=".7"/>`).join("")}${[336,392].map(y=>`<path d="M60 ${y}H340" stroke="#ffd9a8" stroke-width="2" opacity=".7"/>`).join("")}</g>`})+T(200,364,199,390,200,420,2.4)+bt(208,384)+bt(208,408)+cola("#d8414a")},
   // regata: alças largas, cava funda e o ombro à mostra
   ()=>{const d="M116 313C130 346 122 374 96 392L92 430H308L304 392C278 374 270 346 284 313L250 303C248 342 224 364 200 364C176 364 152 342 150 303Z";return pele+p(d,"#f4f2ee",[180,386,96,66],{sb:"#cfcadb",lz:"#ffffff"})+L("M125 317C137 350 128 378 103 396M275 317C263 350 272 378 297 396","#2f63d8",5)+L("M146 309C146 350 174 373 200 373C226 373 254 350 254 309","#2f63d8",5)},
   ()=>pele+(sph?"":`<path d="M152 312C158 326 162 338 170 350L177 342L185 366L193 354L200 380L207 354L215 366L223 342L230 350C238 338 242 326 248 312Z" fill="${mix(fur,"#fffaf2",esc?.2:.55)}"/>`)+T(104,372,100,394,104,420,2.6)+T(296,372,300,394,296,420,2.6),
   ()=>pele+p(VE,"#fbd22a",lc,{sb:"#efa81e",lz:"#ffec88",ol:.9})+manga()+L("M72 388C84 380 96 378 109 382M328 388C316 380 304 378 291 382","#1f9d4b",7)+gola("M148 306L200 364L252 306","#1f9d4b",11),
   ()=>pele+p(VE,"#1fa3a0",lc,{c:flor(98,362,"#ffd9e6")+flor(140,398,"#ff6b8a")+flor(262,392,"#ffb347")+flor(306,366,"#ff6b8a",.9)+flor(178,384,"#fff3b0",.8)+flor(226,412,"#ffd9e6",.9)+L("M118 340q8 10 4 18M286 340q-10 6-8 18M160 412q10-4 8-14","#0d6b5a",4)})+manga()+T(200,364,199,390,200,420,2.4)+cola("#2bb8b4"),
   ()=>{const m=(q,x)=>200+q*x;return p(OM,"#343a4e",lc,{lz:"#59617e",sb:"#1f2333",ol:1})+manga()+`<path d="M152 298L200 412L248 298Z" fill="#fdfbf7"/><path d="M152 298L166 332C188 324 214 322 234 330L248 298Z" fill="#cfc9de"/>`+p("M189 324H211L207 342L219 386L200 408L181 386L193 342Z","#d5303c",[192,362,18,46],{w:4.6})+[1,-1].map(q=>`<path d="M${m(q,5)} 324L${m(q,44)} 297L${m(q,54)} 304L${m(q,26)} 346Z" fill="#fff"${ln(4.6)}/>`+p(`M${m(q,48)} 298L${m(q,76)} 310L${m(q,82)} 344L${m(q,58)} 350L${m(q,66)} 362L${m(q,4)} 424H${m(q,-2)}V410Z`,"#434a63",[m(q,52)-6,340,34,52],{lz:"#6b7394",sb:"#282d40",w:5})).join("")},
   ()=>pele+p(GO,"#f6f4ef",lc,{sb:"#cfcadb",lz:"#ffffff",d:[322,346,370,394,418].map(y=>L(`M56 ${y+10}Q200 ${y-12} 344 ${y+10}`,"#2b4a92",10,' stroke-linecap="butt"')).join("")})+manga()+gola(RED,"#2b4a92",8),
   ()=>p("M50 420C50 344 96 306 146 296H254C304 306 350 344 350 420Z","#e2542f",[176,380,136,92],{c:[330,362,394].map(y=>L(`M50 ${y+12}Q120 ${y-8} 199 ${y+4}M350 ${y+12}Q280 ${y-8} 201 ${y+4}`,"#8c2614",4)+L(`M84 ${y+14}Q130 ${y+4} 180 ${y+13}`,"#ff9a72",4,' opacity=".8"')).join("")})+L("M200 340V420",K,8)+L("M200 340V420","#ffd9a8",3,' stroke-dasharray="3 4" stroke-linecap="butt"')+p("M126 306C120 282 150 276 200 276C250 276 280 282 274 306C270 334 238 350 200 350C162 350 130 334 126 306Z","#c9431f",[184,302,72,40]),
   ()=>p(OM,"#7a4ea8",lc,{c:[104,152,248,296].map(x=>[340,364,388,412].map(y=>L(`M${x-9} ${y}l9 10 9-10`,"#a57fd0",4)).join("")).join("")+[128,272].map(x=>L(`M${x} 320V420`,"#5a3585",3)).join("")+[346,372,398].map(y=>L(`M190 ${y}q10 12 20 0M190 ${y+13}q10-12 20 0`,"#a57fd0",4)).join("")})+p("M130 306C126 284 152 280 200 280C248 280 274 284 270 306C266 330 236 344 200 344C164 344 134 330 130 306Z","#8a5cba",[186,300,70,36],{c:[146,162,178,194,210,226,242,258].map(x=>L(`M${x} 290V346`,"#5a3585",2.6)).join("")}),
   ()=>pele+p(VE,"#6b4632",lc,{sb:"#452a1e",lz:"#96694c"})+manga()+`<path d="M166 326L200 420H234V326Z" fill="#ece6da"${ln(4.6)}/>`+L("M176 348Q200 362 224 348","#b9b3c6",2.4)+[1,-1].map(q=>{const m=x=>200+q*x;return p(`M${m(40)} 296L${m(74)} 308L${m(84)} 346L${m(60)} 352L${m(66)} 366L${m(18)} 424H${m(8)}L${m(30)} 350Z`,"#7d543d",[m(50)-6,338,36,54],{w:5,sb:"#50301f",lz:"#a87a5a"})+bt(m(62),330,"#d9d2c4",3.6)+L(`M${m(58)} 384L${m(88)} 378`,"#d9d2c4",3,' stroke-dasharray="3 4" stroke-linecap="butt"')}).join("")];
  // no editor cada roupa aparece inteira, fora do gato: gola, mangas e barra
  if(partes==="clo"){
    const GL="M148 66C162 104 238 104 252 66",CT=GL+"L300 84L362 158L310 200L290 176V336C250 344 150 344 110 336V176L90 200L38 158L100 84Z",LG=GL+"L298 82C332 104 352 204 360 312L306 320L290 196V336C250 344 150 344 110 336V196L94 320L40 312C48 204 68 104 102 82Z",
      VG="M148 66L200 150L252 66",CV=VG+CT.slice(GL.length),LV=VG+LG.slice(GL.length),l=[176,190,150,150],tras=c=>`<path d="M148 66C166 52 234 52 252 66L236 112H164Z" fill="${mix(c,"#1a0a2c",.45)}"${ln()}/>`,
      cost=T(110,176,116,250,110,320,2.4)+T(290,176,284,250,290,320,2.4),pun=c=>`<path d="M40 312L94 320L91 298L43 290ZM360 312L306 320L309 298L357 290Z" fill="${c}"${ln(5)}/>`,barra=c=>`<path d="M110 312C150 320 250 320 290 312V336C250 344 150 344 110 336Z" fill="${c}"${ln(5)}/>`,
      zip=L("M200 150V338",K,9)+L("M200 150V338","#d9d4c4",3.4,' stroke-dasharray="4 5" stroke-linecap="butt"'),gl=(c,d=GL)=>L(d,K,24)+L(d,c,14),
      ab=(c,e="")=>[1,-1].map(q=>{const m=x=>200+q*x;return p(`M${m(52)} 62L${m(70)} 78L${m(64)} 126L${m(38)} 146L${m(0)} 150Z`,c,[m(40)-6,96,40,40],{w:5,lz:0})+(e?L(`M${m(60)} 84L${m(56)} 120L${m(36)} 135`,e,3,' stroke-dasharray="7 6"'):"")}).join(""),
      bot=c=>[186,226,266,306].map(y=>bt(208,y,c,5)).join(""),fx=L("M200 150V338",K,4.5);
    if(clo>=UNI0){const u=UNIFORMES[clo-UNI0]||UNI_NEUTRO,c=(SG.clo[clo]||["","#ffffff"])[1],
      // listras e faixas esticam para a camisa inteira; onça e azulejo se repetem, para não deformar
      d=u.solto?[-142,0,142].map(y=>`<g transform="translate(-40 ${y-220}) scale(1.2)">${u.d}</g>`).join(""):`<g transform="translate(-30 -549) scale(1.15 2.1)">${u.d}</g>`;
      s=tras(mix(u.gola,"#1a0a2c",.2))+p(CT,c,l,{lz:0,d})+cost+gl(u.gola);return{defs,s}}
    s=[()=>tras("#2b2c3b")+p(LG,"#3a3c50",l,{lz:"#5a5d78",sb:"#232432"})+cost+pun("#2b2c3b")+barra("#2b2c3b")+p("M146 236H254L276 306H124Z","#33354a",[190,266,70,34],{w:5,lz:0})+p("M136 84C128 40 164 28 200 28C236 28 272 40 264 84C256 122 226 136 200 138C174 136 144 122 136 84Z","#3a3c50",[186,74,66,46],{lz:"#5a5d78",sb:"#232432"})+`<path d="M160 78C166 58 234 58 240 78C234 104 218 116 200 116C182 116 166 104 160 78Z" fill="#12131c"/>`+[182,218].map(x=>L(`M${x} 134v54`,K,11)+L(`M${x} 134v54`,"#efeae0",5.5)).join(""),
      ()=>tras("#d9d6e2")+p(CT,"#f6f6f4",l,{lz:0,sb:"#cfcadb"})+cost+L("M140 76C156 118 244 118 260 76","#b9b3c6",3),
      ()=>tras("#4279bd")+p(LV,"#4a83c8",l)+cost+pun("#5a93d8")+barra("#5a93d8")+fx+L("M212 156V310","#f3c26b",3,' stroke-dasharray="7 6"')+[1,-1].map(q=>{const x=200+q*62;return`<path d="M${x-20} 180h40v22l-20 9-20-9z" fill="#5a93d8"${ln(5)}/>`+bt(x,196,"#f3c26b",4)}).join("")+ab("#5a93d8","#f3c26b"),
      ()=>tras("#bfb59e")+p(LG,"#d9d1be",l)+cost+pun("#bfb59e")+barra("#bfb59e")+gl("#bfb59e"),
      ()=>tras("#e08a2c")+p(LV,"#64784b",l)+cost+pun("#46552f")+barra("#46552f")+zip+T(232,226,246,221,268,216,3.4)+T(168,226,154,221,132,216,3.4)+gl("#46552f",VG),
      ()=>tras("#c8303a")+p(LV,"#d23640",l,{d:[70,116,162,208,254,300,340].map(x=>`<path d="M${x} 50V350" stroke="#5a1020" stroke-width="13" opacity=".5"/><path d="M${x+23} 50V350" stroke="#ffd9a8" stroke-width="2.6" opacity=".7"/>`).join("")+[110,156,202,248,294,340].map(y=>`<path d="M30 ${y}H370" stroke="#5a1020" stroke-width="13" opacity=".5"/><path d="M30 ${y-23}H370" stroke="#ffd9a8" stroke-width="2.6" opacity=".7"/>`).join("")})+cost+fx+bot("#f4efe6")+ab("#d8414a"),
      ()=>`<path d="M142 54C150 96 250 96 258 54L236 128H164Z" fill="#b9b3c6"${ln()}/>`+p("M118 50H152C154 116 176 140 200 140C224 140 246 116 248 50H282C280 108 292 142 316 160V340C260 350 140 350 84 340V160C108 142 120 108 118 50Z","#f6f6f4",l,{lz:0,sb:"#cfcadb"})+L("M157 56C160 122 180 148 200 148C220 148 240 122 243 56","#2f63d8",6)+L("M127 56C128 112 116 148 92 166M273 56C272 112 284 148 308 166","#2f63d8",6)+L("M88 322C142 331 258 331 312 322","#2f63d8",6),
      null,
      ()=>tras("#efa81e")+p(CV,"#fbd22a",l,{sb:"#efa81e",lz:"#ffec88"})+cost+L("M44 152L96 192M356 152L304 192","#1f9d4b",11)+gl("#1f9d4b",VG),
      ()=>tras("#1fa3a0")+p(CV,"#22aeaa",l,{c:[[84,140,"#ffd9e6",1.4],[150,206,"#ff6b8a",1.6],[250,212,"#ffb347",1.5],[318,140,"#ff6b8a",1.4],[142,288,"#fff3b0",1.5],[256,296,"#ffd9e6",1.6],[196,250,"#ffb347",1.2]].map(a=>flor(...a)).join("")})+cost+fx+bot("#f4efe6")+ab("#38c2be"),
      ()=>`<path d="M146 60C170 50 230 50 254 60L200 250Z" fill="#fdfbf7"${ln()}/>`+p("M150 62L200 236L250 62L298 82C332 104 352 204 360 312L306 320L290 196V340L200 330L110 340V196L94 320L40 312C48 204 68 104 102 82Z","#3d4560",l,{lz:"#646d8c",sb:"#262b3e"})+cost+p("M188 92H212L207 112L220 180L200 212L180 180L193 112Z","#d5303c",[192,150,20,50],{w:5,lz:0})+[1,-1].map(q=>{const m=x=>200+q*x;return p(`M${m(50)} 60L${m(84)} 82L${m(80)} 126L${m(56)} 130L${m(68)} 148L${m(0)} 240Z`,"#4f5874",[m(50)-6,130,40,70],{lz:0,sb:"#30364c",w:5})}).join("")+T(200,238,200,290,200,332,3)+bt(200,266,"#c8ccd8",6)+bt(200,298,"#c8ccd8",6),
      ()=>tras("#cfcadb")+p(LG,"#f6f4ef",l,{sb:"#cfcadb",lz:0,d:[118,154,190,226,262,298].map(y=>L(`M20 ${y+8}Q200 ${y-10} 380 ${y+8}`,"#2b4a92",15,' stroke-linecap="butt"')).join("")})+cost+pun("#2b4a92")+barra("#2b4a92")+gl("#2b4a92"),
      ()=>p("M146 74H254C306 78 340 110 352 180C362 236 366 280 364 312C348 326 322 326 306 316L296 214V334C250 348 150 348 104 334V214L94 316C78 326 52 326 36 312C34 280 38 236 48 180C60 110 94 78 146 74Z","#e2542f",l,{c:[140,190,240,290].map(y=>L(`M30 ${y+10}Q110 ${y-8} 199 ${y+4}M370 ${y+10}Q290 ${y-8} 201 ${y+4}`,"#8c2614",5)+L(`M122 ${y+16}Q152 ${y+7} 184 ${y+14}`,"#ff9a72",5,' opacity=".85"')).join("")})+T(104,214,106,270,104,326,3)+T(296,214,294,270,296,326,3)+zip+p("M136 84C130 46 160 40 200 40C240 40 270 46 264 84C260 118 230 126 200 126C170 126 140 118 136 84Z","#c9431f",[184,78,66,40]),
      ()=>p(LG,"#7a4ea8",l,{c:[146,254].map(x=>[132,162,192,222,252,282].map(y=>L(`M${x-13} ${y}l13 14 13-14`,"#a57fd0",6)).join("")).join("")+[150,186,222,258,294].map(y=>L(`M186 ${y}q14 18 28 0M186 ${y+18}q14-18 28 0`,"#a57fd0",6)).join("")})+cost+pun("#5a3585")+barra("#5a3585")+p("M140 82C134 44 160 38 200 38C240 38 266 44 260 82C254 114 228 122 200 122C172 122 146 114 140 82Z","#8a5cba",[186,76,60,38],{c:[152,170,188,206,224,242].map(x=>L(`M${x} 36V124`,"#5a3585",3.4)).join("")}),
      ()=>tras("#4a2f22")+`<path d="M160 90H240V332H160Z" fill="#ece6da"${ln()}/>`+[1,-1].map(q=>{const m=x=>200+q*x;return p(`M${m(52)} 66L${m(98)} 82C${m(132)} 104 ${m(152)} 204 ${m(160)} 312L${m(106)} 320L${m(90)} 196V338L${m(14)} 344L${m(30)} 160Z`,"#6b4632",[m(80)-10,190,80,140],{sb:"#452a1e",lz:0})+p(`M${m(50)} 62L${m(84)} 84L${m(88)} 134L${m(60)} 140L${m(70)} 160L${m(28)} 226L${m(30)} 150Z`,"#80563f",[m(56)-6,120,36,60],{w:5,lz:0,sb:"#50301f"})+bt(m(62),112,"#d9d2c4",4.5)+T(m(90),200,m(86),260,m(90),324,2.4)+L(`M${m(38)} 268L${m(74)} 258`,"#d9d2c4",4.4,' stroke-dasharray="4 5" stroke-linecap="butt"')}).join("")][clo];
    s=s?s():L("M200 60A130 130 0 1 1 199 60M110 282L290 98","#e5383b",30);return{defs,s}}
  if(clo<UNI0)s+=R[clo]();
  else{const u=UNIFORMES[clo-UNI0]||UNI_NEUTRO,c=(SG.clo[clo]||["","#ffffff"])[1];
    s+=pele+p(GO,c,lc,{lz:0,d:u.d,c:`<path d="M66 420C66 350 104 316 148 304L140 330C112 344 92 372 88 420z" fill="#fff" opacity=".16"/>`})+manga(lum(c)<.12?"#5b5b68":K)+gola(RED,u.gola,10)}
  s+=`<path${clip("om",OM)} d="M108 290H292C288 332 250 345 212 345C172 345 124 332 108 290Z" fill="#1a0a2c" opacity=".24"/>`;
  // acessórios de pescoço
  if(partes==="acc")s="";
  if(acc===6)s+=p("M138 288C160 312 240 312 262 288C264 326 236 370 200 388C164 370 136 326 138 288Z","#d6282f",[184,326,72,50],{d:[[154,322],[184,330],[216,326],[246,320],[170,348],[202,354],[230,344],[200,376]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#fff"/>`).join("")});
  if(acc===7){const P=[];for(let i=0;i<=10;i++){const a=Math.PI*(.02+.096*i);P.push([200+Math.cos(a)*54,282+Math.sin(a)*92,a])}if(partes==="acc")for(let i=1;i<9;i++){const a=-Math.PI*(.02+.107*i);P.unshift([200+Math.cos(a)*54,282+Math.sin(a)*34,a])}s+=`<g${partes==="acc"?"":clip("co",OM)}>`+P.map(([x,y,a],i)=>`<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(a*57.3+90)})"><ellipse rx="13" ry="${i%2?5:8}" fill="none"${ln(10)}/><ellipse rx="13" ry="${i%2?5:8}" fill="none" stroke="#f3c032" stroke-width="5"/><path d="M-9-${i%2?4:6}q5-3 9-2" stroke="#fff3b8" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`).join("")+"</g>"}
  if(acc===13)s+=[1,-1].map(q=>{const m=x=>200+q*x;return p(`M${m(6)} 326C${m(26)} 304 ${m(52)} 298 ${m(60)} 304C${m(66)} 318 ${m(66)} 342 ${m(60)} 354C${m(50)} 360 ${m(26)} 350 ${m(6)} 334Z`,"#c21f3a",[m(32)-5,322,26,24])+T(m(14),330,m(28),326,m(42),320,2.6)}).join("")+p("M188 318C194 314 206 314 212 318C215 326 215 336 212 343C206 347 194 347 188 343C185 336 185 326 188 318Z","#d93650",[197,326,11,12]);
  if(acc===17&&partes==="acc")s+=L("M146 292C146 258 254 258 254 292",K,21)+L("M146 292C146 258 254 258 254 292","#8f1a20",11);if(acc===17)s+=gola("M146 292C150 334 250 334 254 292","#d6282f",12)+p(el(200,346,17,17),"#f7c531",[195,341,14,14],{sb:"#d98f1a",lz:"#fff0a0"})+L("M185 344H215",K,3.4)+`<circle cx="200" cy="352" r="3.6" fill="${K}"/>`+T(200,353,200,358,200,363,1.6);
  // ---------- cabeça
  const cE=pat===6?"#ea8a35":pat===4?"#4b3a30":pat===5?"#2f211c":pat===7?mix(fur,"#2a1a12",.6):fur,cD=pat===6?"#4a3530":pat===5?"#d9731f":cE,rosa=esc?"#c9788f":sph?"#e58aa1":"#f6a3b3";
  const or=sph?"M218 116C246 72 280 38 312 24C320 20 326 25 325 34C322 86 318 136 298 186Z":"M230 112C246 80 268 52 283 44C292 40 298 46 301 58C308 92 310 134 302 174Z",oi=sph?"M248 116C268 84 290 60 310 46C310 86 306 122 288 158Z":"M252 112C264 90 276 74 285 67C292 90 294 120 290 146Z";
  const orelha=(c,k,e)=>p(or,c,e?[292,120,46,84]:[262,122,40,84])+`<path d="${oi}" fill="${rosa}"/><path${clip("oi"+k,oi)} d="M285 50L320 40V170H272C290 126 292 96 285 50Z" fill="${mix(rosa,"#8a1f56",.28)}"/>`+(sph?"":[[250,132,262,108,266,92,5],[258,140,274,118,279,104,5],[268,146,282,132,288,118,4]].map(a=>tr(...a,mix(c,"#ffffff",esc?.35:.7))).join(""));
  const FOC="M200 226C184 218 150 226 148 252C147 276 174 292 200 292C226 292 253 276 252 252C250 226 216 218 200 226Z"; // focinho
  let h=orelha(cD,"d")+espelha(orelha(cE,"e",1));
  const cab=pat===8?"M200 96C272 96 315 140 317 196L338 204L322 219L342 236L320 243L330 262L304 266C286 291 246 303 200 303C154 303 114 291 96 266L70 262L80 243L58 236L78 219L62 204L83 196C85 140 128 96 200 96Z":"M200 96C272 96 315 140 317 196C318 216 324 228 321 246C314 282 258 303 200 303C142 303 86 282 79 246C76 228 82 216 83 196C85 140 128 96 200 96Z";
  const rk=mix(fur,esc?"#ffffff":"#3a1420",esc?.16:.42),br="#f8f3ea";let m="",foc=mix(fur,"#fffaf2",esc?.22:.62);
  if(pat===1)m+=[[200,90,201,116,200,142,9],[176,94,179,116,185,134,8],[224,94,221,116,215,134,8]].map(a=>tr(...a,rk)).join("")+[[74,196,96,196,114,204,7],[72,222,94,222,110,226,6]].map(a=>tr(...a,rk)+tr(400-a[0],a[1],400-a[2],a[3],400-a[4],a[5],a[6],rk)).join("");
  if(pat===2)m+=[[136,136,17,13],[268,142,15,12],[200,118,12,9],[102,218,13,14],[302,208,11,13],[166,112,7,6],[238,116,7,6]].map(([x,y,a,b])=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${rk}"/>`).join("");
  if(pat===3||pat===6){foc=br}
  if(pat===3)m+=`<path d="M200 92C186 130 180 170 176 236H224C220 170 214 130 200 92Z" fill="${br}"/>`;
  if(pat===4){m+=`<ellipse cx="200" cy="222" rx="96" ry="66" fill="#4b3a30" opacity=".72"/>`;foc="#6b574a"}
  if(pat===5){m+=`<path d="M84 150C110 100 160 90 178 104C176 140 150 170 120 176C98 176 84 168 84 150Z" fill="#2f211c"/><path d="M236 92C290 98 326 146 322 184C294 188 262 170 246 146C236 128 230 108 236 92Z" fill="#d9731f"/><path d="M76 226C100 206 126 218 134 238C124 270 92 268 78 254Z" fill="#d9731f"/><path d="M272 236C296 216 322 226 324 248C310 278 286 280 276 262Z" fill="#2f211c"/><path d="M192 96C208 112 208 136 200 152C188 136 184 112 192 96Z" fill="#d9731f"/>`}
  if(pat===6)m+=`<path d="M196 90C140 88 82 128 78 184C100 186 126 178 146 162C170 144 190 122 196 90Z" fill="#ea8a35"/><path d="M232 90C290 94 326 140 324 190C300 190 278 178 262 158C246 138 234 116 232 90Z" fill="#4a3530"/>`;
  if(pat===7){const c7=mix(fur,"#2a1a12",.6);defs+=`<radialGradient id="${id}s" cx=".5" cy=".55" r=".5"><stop offset=".35" stop-color="${c7}"/><stop offset="1" stop-color="${c7}" stop-opacity="0"/></radialGradient>`;m+=`<ellipse cx="200" cy="226" rx="104" ry="86" fill="url(#${id}s)"/>`;foc=mix(c7,"#ffffff",.12)}
  if(sph)m+=L("M164 126Q200 112 236 126M172 142Q200 131 228 142M184 157Q200 150 216 157","#d08aa0",4);
  else m+=`<path d="${FOC}" fill="${foc}"/>`;
  if(pat===8&&![3,4,9,12,14].includes(acc))h+=p("M162 124C160 96 168 76 182 62C185 74 188 80 192 84C194 70 203 58 217 50C215 64 217 74 221 82C225 76 231 72 240 70C234 86 238 104 240 124Z",mix(fur,"#ffffff",.12),[190,96,34,34],{ol:.4,os:.5});
  h+=p(cab,fur,[186,192,134,116],{d:m,ol:.45,os:.55});
  // ---------- rosto (sem cílios: neutro)
  const E=(EXP[o.exp]||EXP[0])[1],to=E.o||["n","n"],ex=49,ey=205,rx=29,ry=32,cs=esc?mix(fur,"#ffffff",.4):mix(fur,"#3a1420",.55),arco=d=>L(d,esc?mix(fur,"#ffffff",.78):K,7.5);
  h+=[131,269].map(x=>`<ellipse cx="${x}" cy="248" rx="19" ry="11" fill="#ff6f91" opacity="${esc?.5:.38}"/>`).join("");
  const eyes=[SG.eye[o.eye][1],SG.eye[o.eye][2]||SG.eye[o.eye][1]];
  // o focinho fica na frente: os olhos são cortados onde ele começa (o Sphynx não tem focinho claro)
  if(!sph){defs+=`<clipPath id="${id}o"><path clip-rule="evenodd" d="M-60-60H460V460H-60Z${FOC}"/></clipPath>`;h+=`<g clip-path="url(#${id}o)">`}
  [-1,1].forEach((q,i)=>{const x=200+q*ex,k="e"+i,tp=to[i],by=ey-ry-13,b=E.s?[E.s[i*2],E.s[i*2+1]]:null,su=tp==="susto",ic=mix(eyes[i],"#ffffff",.1),ie=mix(eyes[i],"#1a1040",.42);
    h+=b?L(`M${x-q*15} ${by+b[0]}Q${x+q*2} ${by-5+(b[0]+b[1])/2} ${x+q*19} ${by+b[1]}`,cs,6):L(`M${x-q*12} ${by}Q${x+q*3} ${by-6} ${x+q*16} ${by+1}`,cs,4.5,' opacity=".8"');
    if(tp==="arco"){h+=arco(`M${x-23} ${ey+10}Q${x} ${ey-24} ${x+23} ${ey+10}`);return}
    if(tp==="sono"){h+=arco(`M${x-23} ${ey+2}Q${x} ${ey+22} ${x+23} ${ey+2}`);return}
    if(tp==="cora"){h+=`<g transform="translate(${x} ${ey}) rotate(${q*6}) scale(1.1)"><path d="M0 27C-12 18-30 4-30-11C-30-24-19-29-11-27C-5-25-1-21 0-15C1-21 5-25 11-27C19-29 30-24 30-11C30 4 12 18 0 27Z" fill="#f43f63"${ln(5)}/><path d="M4 21C14 12 27 2 27-11C27-17 24-22 20-24C23-7 14 8 4 21Z" fill="#c81e4d"/><path d="M-21-11Q-20-19-12-19" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>`;return}
    if(tp==="estrela"){let d="";for(let j=0;j<10;j++){const a=-Math.PI/2+j*Math.PI/5,z=j%2?16:32;d+=(j?"L":"M")+f1(Math.cos(a)*z)+" "+f1(Math.sin(a)*z)}h+=`<g transform="translate(${x} ${ey+2}) rotate(${q*7})"><path d="${d}Z" fill="#ffd12e"${ln(10)}/><path d="${d}Z" fill="#ffd12e" stroke="#ffd12e" stroke-width="2" stroke-linejoin="round"/><path d="M0-31L9-12L30-10L14 5L19 27L2 16Q12-4 0-31Z" fill="#f0a11c"/><path d="M-9-9l4-9" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`;return}
    const cp=clip(k,el(x,ey,rx,ry));
    h+=`<ellipse cx="${x}" cy="${ey}" rx="${rx}" ry="${ry}" fill="#fff"/><g${cp}><ellipse cx="${x-q*1.5}" cy="${ey+2}" rx="${su?16:rx-4.5}" ry="${su?18:ry-3}" fill="${ic}"/>${su?"":`<path d="M${x-40} ${ey-42}H${x+40}V${ey-7}Q${x} ${ey+3} ${x-40} ${ey-7}Z" fill="${ie}" opacity=".55"/><ellipse cx="${x-q*1.5}" cy="${ey+20}" rx="16" ry="8.5" fill="${mix(ic,"#ffffff",.55)}" opacity=".9"/>`}<ellipse cx="${x-q*1.5}" cy="${ey+1}" rx="${su?7:13.5}" ry="${su?9:19}" fill="#150a1c"/></g><ellipse cx="${x}" cy="${ey}" rx="${rx}" ry="${ry}" fill="none"${ln(3.6)}/><ellipse cx="${x-(su?5:9)}" cy="${ey-(su?6:12)}" rx="${su?4:9}" ry="${su?4.5:10}" fill="#fff"/><circle cx="${x+(su?5:10)}" cy="${ey+(su?7:14)}" r="${su?2:4}" fill="#fff"/>`;
    const palp=(a,b)=>`<g${clip(k+"p",el(x,ey,rx+1.8,ry+1.8))}><path d="M${x-q*50} ${ey-60}H${x+q*50}V${b}L${x-q*50} ${a}Z" fill="${mix(pat===6?(q<0?"#ea8a35":"#4a3530"):fur,"#4a1f6e",.14)}"/><path d="M${x-q*50} ${a}L${x+q*50} ${b}" stroke="${K}" stroke-width="5"/></g><ellipse cx="${x}" cy="${ey}" rx="${rx}" ry="${ry}" fill="none"${ln(3.6)}/>`;
    if(tp==="meia")h+=palp(ey-6,ey-6);if(tp==="bravo")h+=palp(ey+4,ey-26)});
  if(!sph)h+="</g>";
  const ny=232,b0="#8c2540",lg="#ff8fa3",kb=esc||pat===7||pat===4?"#1d0a10":K,Lb=d=>L(d,kb,4.2),W3=`M200 246V253M200 253C197 262 184 263 179 254M200 253C203 262 216 263 221 254`,G="M170 254C182 261 195 260 200 252C205 260 218 261 230 254C230 280 218 290 200 290C182 290 170 280 170 254Z";
  h+=`<path d="M189 233C192 229 208 229 211 233C212 239 205 245 200 246C195 245 188 239 189 233Z" fill="#ee7f96"${ln(2.6)}/><ellipse cx="195.5" cy="234.5" rx="4" ry="1.8" fill="#fff" opacity=".85"/>`;
  const bc=E.b||"w";
  h+={w:()=>Lb(W3),aberta:()=>`<path d="M184 259C191 262 198 260 200 253C202 260 209 262 216 259Q214 277 200 277Q186 277 184 259Z" fill="${b0}"${ln(3)}/><path d="M189 271Q200 262 211 271Q207 276 200 276Q193 276 189 271Z" fill="${lg}"/>`+Lb(W3),
   grande:()=>`<path d="${G}" fill="${b0}"/><path d="M179 280Q200 264 221 280Q213 290 200 290Q187 290 179 280Z" fill="${lg}"/><path d="M178 258l5 9 7-8zM222 258l-5 9-7-8z" fill="#fff"/>`+Lb(G+"M200 245V252"),
   lingua:()=>`<path d="M189 259C195 261 199 258 200 254C201 258 206 261 211 259V274C211 288 189 288 189 274Z" fill="${lg}"${ln(3.6)}/>`+L("M200 263V275","#e05a7a",3)+Lb(W3),
   torta:()=>Lb("M200 246V254M182 259Q206 268 226 251")+`<path d="M208 262l5 9 5-12z" fill="#fff"${ln(2.6)}/>`+Lb("M182 259Q206 268 226 251"),triste:()=>Lb("M200 246V252M181 266Q200 246 219 266"),
   o:()=>`<ellipse cx="200" cy="270" rx="12" ry="16" fill="${b0}"${ln(4)}/><ellipse cx="200" cy="278" rx="7.5" ry="5.5" fill="${lg}"/>`+Lb("M200 245V250"),o2:()=>`<ellipse cx="200" cy="263" rx="8" ry="9" fill="${b0}"${ln(4)}/>`+Lb("M200 245V250")}[bc]();
  if(!sph){const kw=esc?"#ffffff":K;[[128,250,100,242,60,244],[128,260,98,262,62,272]].forEach(a=>{h+=tr(...a,2.1,kw)+tr(400-a[0],a[1],400-a[2],a[3],400-a[4],a[5],2.1,kw)})}
  // ---------- acessórios de cabeça e rosto
  const cc0=clip("cb",cab),cai=d=>partes==="acc"?"":`<path${cc0} d="${d}" fill="#3a0f3a" opacity=".24"/>`,aro=(d,c,w,f="none")=>`<path d="${d}" fill="${f}"${ln(w+6)}/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`,haste=(c,w=6)=>L("M112 200L86 190M288 200L314 190",K,w+5)+L("M112 200L86 190M288 200L314 190",c,w),
   brilho=(x,y)=>L(`M${x} ${y}l12-14M${x+14} ${y+2}l8-9`,"#fff",5,' opacity=".75"');
  const AC={
   1:()=>haste("#4a4a58",4)+[151,249].map(x=>`<circle cx="${x}" cy="206" r="38" fill="#cfeaff" fill-opacity=".22"/>`+aro(el(x,206,38,38),"#4a4a58",4)).join("")+aro("M188 200Q200 190 212 200","#4a4a58",4)+brilho(128,196)+brilho(226,196),
   2:()=>haste("#22222c",6)+[1,-1].map(q=>{const m=x=>200+q*x;return p(`M${m(9)} 176C${m(30)} 169 ${m(72)} 169 ${m(94)} 178C${m(94)} 214 ${m(80)} 238 ${m(52)} 238C${m(26)} 238 ${m(12)} 214 ${m(9)} 176Z`,"#23232e",[m(50)-8,204,40,30],{lz:"#5c5f78",sb:"#101018",ol:.9})+brilho(m(50)-22,212)}).join("")+aro("M191 186Q200 178 209 186","#23232e",5),
   3:()=>{const k="#2d5fdc";return cai("M80 150H320V196C250 176 150 176 80 196Z")+p("M92 160C84 88 132 42 200 42C268 42 316 88 308 160C244 136 156 136 92 160Z",k,[182,126,112,88],{ol:.7})+T(200,46,152,78,138,142,2.6)+T(200,46,248,78,262,142,2.6)+[[116,112],[284,112]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4.5" fill="#162b6e"/>`).join("")+`<g fill="#fff"${ln(4)}><path d="M200 94C214 94 224 108 222 118C220 127 209 125 200 125C191 125 180 127 178 118C176 108 186 94 200 94Z"/><ellipse cx="177" cy="94" rx="7" ry="9" transform="rotate(-24 177 94)"/><ellipse cx="191" cy="82" rx="7" ry="9.5" transform="rotate(-8 191 82)"/><ellipse cx="209" cy="82" rx="7" ry="9.5" transform="rotate(8 209 82)"/><ellipse cx="223" cy="94" rx="7" ry="9" transform="rotate(24 223 94)"/></g>`+p("M90 154C152 128 248 128 310 154C322 160 329 172 328 184C327 192 319 193 311 189C250 166 150 166 89 189C81 193 73 192 72 184C71 172 78 160 90 154Z","#2149b4",[188,150,132,32],{sb:"#16307e",lz:0})+L("M92 176C152 153 248 153 308 176","#86a8ff",2.6,' stroke-dasharray="6 6"')+L("M104 160C126 151 148 146 170 144","#5f88ee",5)+p(el(200,43,13,7),"#2149b4",[197,41,12,6],{w:5,lz:0})},
   4:()=>{const k="#d2452f";return cai("M80 150H320V190C250 168 150 168 80 190Z")+p("M100 152C96 84 142 48 200 48C258 48 304 84 300 152Z",k,[182,126,104,82],{ol:.55,c:[128,152,176,200,224,248,272].map(x=>L(`M${200+(x-200)*.55} 58Q${x} 90 ${x} 140`,"#8f2415",3)).join("")})+p("M94 134C150 114 250 114 306 134C314 146 314 162 306 174C250 152 150 152 94 174C86 162 86 146 94 134Z","#a83220",[186,142,116,28],{ol:.7,c:[112,130,148,166,184,202,220,238,256,274,292].map(x=>L(`M${x} 118V178`,"#741a0e",3)).join("")})+p("M200 14C209 14 214 18 217 24C226 25 230 32 228 40C232 48 227 57 218 58C212 65 198 66 190 60C180 61 173 54 175 45C170 37 175 27 184 26C187 18 193 14 200 14Z","#f6f1e8",[194,34,24,20],{sb:"#cbbfd0",lz:"#ffffff"})},
   5:()=>p("M80 208C66 108 126 54 200 54C274 54 334 108 320 208L304 206C314 122 262 76 200 76C138 76 86 122 96 206Z","#5a6174",[176,136,126,90],{lz:0})+p("M156 58C184 49 216 49 244 58C250 60 250 74 243 75C216 68 184 68 157 75C150 74 150 60 156 58Z","#6d7590",[190,66,46,12],{lz:0,c:L("M164 62Q200 54 226 58","#b9c1d6",5)})+[1,-1].map(q=>{const m=x=>200+q*x;return p(`M${m(100)} 172C${m(124)} 170 ${m(138)} 184 ${m(138)} 210C${m(138)} 236 ${m(124)} 250 ${m(100)} 248C${m(94)} 236 ${m(94)} 184 ${m(100)} 172Z`,"#3f8cff",[m(116)-5,204,20,36],{lz:"#9cc6ff",ol:.9})+p(el(m(122),210,12,25),"#30364a",[m(122)-4,205,10,20],{lz:"#717b99",ol:1,w:5})+L(`M${m(122)-4} 196q1-6 5-7`,"#fff",3,' opacity=".85"')}).join(""),
   8:()=>L("M285 214C312 250 306 300 282 344",K,8)+L("M285 214C312 250 306 300 282 344","#f3c032",3.4,' stroke-dasharray="5 4" stroke-linecap="butt"')+`<circle cx="249" cy="206" r="39" fill="#cfeaff" fill-opacity=".25"/>`+aro(el(249,206,39,39),"#f3c032",5.5)+brilho(224,196),
   9:()=>cai("M80 150H320V200C250 176 150 176 80 200Z")+p("M92 158C94 142 100 128 106 120C160 98 240 98 294 120C300 128 306 142 308 158C240 134 160 134 92 158Z","#f4f4f2",[184,134,118,30],{sb:"#cbc4d6",lz:0})+`<path d="M92 152C150 128 250 128 308 152C322 166 332 182 336 198C250 172 150 172 64 198C68 182 78 166 92 152Z" fill="#17c79c" fill-opacity=".82"${ln()}/>`+L("M100 164C150 146 220 143 268 152","#d6fff2",6,' opacity=".85"')+L("M84 182C120 170 150 166 180 164","#d6fff2",3.6,' opacity=".6"'),
   10:()=>L("M262 158Q282 162 286 182",K,10)+L("M262 158Q282 162 286 182","#cfd6e0",4.6)+[[260,157],[286,184]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7" fill="#eef1f5"${ln(3.4)}/><circle cx="${x-2}" cy="${y-2}" r="2.2" fill="#fff"/>`).join(""),
   11:()=>`<g transform="translate(276 104) rotate(20) scale(.92)">`+[1,-1].map(q=>p(`M${q*4} 0C${q*22}-26 ${q*50}-36 ${q*60}-28C${q*66}-12 ${q*66} 14 ${q*60} 30C${q*48} 36 ${q*22} 24 ${q*4} 6Z`,"#ff5fa8",[q*34-6,-6,28,28])+tr(q*14,1,q*28,-6,q*42,-12,2.6,K)+tr(q*14,5,q*28,9,q*40,14,2.4,K)).join("")+p("M-13-12C-6-17 6-17 13-12C17-3 17 9 13 16C6 21-6 21-13 16C-17 9-17-3-13-12Z","#e0338c",[-4,-2,13,14])+"</g>",
   12:()=>cai("M90 120H310V152C250 132 150 132 90 152Z")+p("M130 142L119 60C118 55 123 54 126 57L163 92L195 42C198 38 202 38 205 42L237 92L274 57C277 54 282 55 281 60L270 142C226 127 174 127 130 142Z","#f7c531",[176,92,80,66],{sb:"#e39a1f",lz:"#ffe88a",ol:.95,c:`<path d="M120 124C174 108 226 108 280 124V150H120Z" fill="#e8901a" opacity=".5"/>`})+[[121,56,8],[200,38,9],[279,56,8]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd84d"${ln(5)}/><circle cx="${x-2.5}" cy="${y-3}" r="2.6" fill="#fff"/>`).join("")+[[200,90,"#e8284f",12],[157,109,"#2f8cff",7.5],[243,109,"#19b88c",7.5]].map(([x,y,g,r])=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${f1(r*1.15)}" fill="${g}"${ln(4)}/><ellipse cx="${f1(x-r*.3)}" cy="${f1(y-r*.4)}" rx="${f1(r*.3)}" ry="${f1(r*.24)}" fill="#fff" opacity=".9"/>`).join(""),
   14:()=>cai("M90 118H310V152C250 134 150 134 90 152Z")+p("M136 118L130 18C150 8 250 8 270 18L264 118Z","#2b2935",[180,62,72,72],{lz:"#5d5a72",sb:"#15131d",ol:.9})+p("M134 88C170 102 230 102 266 88L264 122C230 136 170 136 136 122Z","#c22b38",[184,104,72,22],{w:4.6})+p("M92 122C98 112 116 110 134 114C176 128 224 128 266 114C284 110 302 112 308 122C306 140 262 150 200 150C138 150 94 140 92 122Z","#2b2935",[180,122,96,20],{lz:"#5d5a72",sb:"#15131d",ol:.9}),
   15:()=>[1,-1].map(q=>{const x=200+q*(sph?110:105),y=sph?134:132;return aro(el(x,y,13,15),"#f5c842",5)+L(`M${x-9} ${y-1}q1-7 6-9`,"#fff6c8",2.4)+`<circle cx="${x-q*1}" cy="${y-15}" r="3.4" fill="${K}"/>`}).join(""),
   16:()=>haste("#f2f0ea",6)+[[-1,"#ff2d46"],[1,"#22c8ee"]].map(([q,c])=>{const a=q<0?108:206;return`<rect x="${a}" y="174" width="86" height="62" rx="9" fill="${c}" fill-opacity=".62"/><rect x="${a}" y="174" width="86" height="62" rx="9" fill="none"${ln(14)}/><rect x="${a}" y="174" width="86" height="62" rx="9" fill="none" stroke="#f7f5ef" stroke-width="7.5"/>`+brilho(a+18,206)}).join(""),
   18:()=>p("M200 240C210 226 254 224 255 250C256 274 228 290 200 288C172 290 144 274 145 250C146 224 190 226 200 240Z","#ff9cc0",[186,248,50,34],{sb:"#e0608f",lz:"#ffd3e3",ol:.9})+L("M176 256V276C176 306 224 306 224 276V256",K,15)+L("M176 256V276C176 306 224 306 224 276V256","#e2336f",8)+L("M179 280q2 12 14 16","#ff9cc0",2.6)+p(el(200,254,17,16),"#ee3d78",[195,249,14,13]),
   19:()=>haste("#d81b60",5)+[151,249].map(x=>{const d=`M${x} 246C${x-14} 234 ${x-42} 218 ${x-42} 194C${x-42} 176 ${x-28} 168 ${x-15} 171C${x-6} 173 ${x-1} 180 ${x} 187C${x+1} 180 ${x+6} 173 ${x+15} 171C${x+28} 168 ${x+42} 176 ${x+42} 194C${x+42} 218 ${x+14} 234 ${x} 246Z`;return aro(d,"#e0245e",6.5,"#ff5c9a88")+L(`M${x-29} 196q0-12 11-13`,"#fff",5,' opacity=".85"')}).join("")+aro("M191 194Q200 188 209 194","#e0245e",5),
   20:()=>{let r=cai("M262 100H340V176C300 178 268 160 262 100Z")+`<g transform="translate(284 116) rotate(-10)"><path d="M-8 14C-34 14-46 32-50 46C-28 48-8 38 0 20Z" fill="#48b862"${ln(5)}/><path d="M-6 20C-22 27-34 35-44 43C-28 45-10 37-2 22Z" fill="#2f9150"/><path d="M12 14C34 18 42 34 42 46C24 46 10 36 4 20Z" fill="#48b862"${ln(5)}/>`;for(let i=0;i<5;i++)r+=`<g transform="rotate(${i*72})"><path d="M0 2C-22-8-23-38-3-43C-1-41 1-41 3-43C23-38 22-8 0 2Z" fill="#ff8fb8"${ln(5)}/><path d="M2-2C17-12 19-32 6-40C11-26 9-14 2-2Z" fill="#e65a92"/><path d="M-9-32Q-13-24-10-16" fill="none" stroke="#ffd9e6" stroke-width="3.4" stroke-linecap="round"/></g>`;return r+`<circle r="12" fill="#ffd23f"${ln(5)}/><circle cx="-4" cy="-4" r="3" fill="#fff8d0"/></g>`}};
  if(partes==="acc"){s+=AC[acc]?AC[acc]():"";return{defs,s}}
  if(AC[acc])h+=AC[acc]();
  // ---------- efeitos da expressão
  const ag=(x,y,z,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${z})"><path d="M0-16C8-4 12 2 12 8A12 12 0 0 1-12 8C-12 2-8-4 0-16Z" fill="#6fcaff"${ln(4)}/><path d="M-6 6q0-5 4-10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`;
  if(E.x==="lagrimas")h+=ag(117,217,1,42)+ag(283,217,1,-42);if(E.x==="gota")h+=ag(141,250,1.05);if(E.x==="suor")h+=ag(306,166,1.15,8);
  if(E.x==="veia"){const v="M-17-6Q-6-6-6-17M6-17Q6-6 17-6M17 6Q6 6 6 17M-6 17Q-6 6-17 6";h+=`<g transform="translate(${[11,20].includes(acc)?112:288} 150) rotate(12)">${L(v,"#fff",13)}${L(v,"#e02a45",7)}</g>`}
  if(E.x==="zzz")h+=[[340,128,.95],[364,98,.72],[382,74,.5]].map(([x,y,z])=>`<path transform="translate(${x} ${y}) scale(${z})" d="M-13-14H13L-13 14H13" fill="none"${ln(17)}/><path transform="translate(${x} ${y}) scale(${z})" d="M-13-14H13L-13 14H13" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
  s+=h;let fundo="";if(partes!=="semfundo"){const[,[a,b],F]=SG.bg[o.bg];
    if(F)fundo=`<g transform="scale(2)">${bandeiraSVG(F)}</g><rect width="400" height="400" fill="url(#${id}v)"/>`,defs+=`<radialGradient id="${id}v" cx=".5" cy=".42" r=".75"><stop offset=".55" stop-opacity="0"/><stop offset="1" stop-opacity=".22"/></radialGradient>`;
    else fundo=`<rect width="400" height="400" fill="url(#${id}f)"/>`,defs+=`<radialGradient id="${id}f" cy=".34" r=".78"><stop stop-color="${mix(a,"#ffffff",.12)}"/><stop offset="1" stop-color="${b}"/></radialGradient>`}
  return`<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${fundo}${s}</svg>`}
// quadro de cada acessório sozinho (medido no navegador; tests/front-gatinho.test.js confere)
const ACC_BOX=["","80 86 240 240","80 84 240 240","65 -21 269 269","82 -24 236 236","56 6 288 288","132 270 137 137","122 232 156 156","162 161 189 189","58 9 284 284","247 144 53 53","204 32 144 144","107 -7 186 186","130 258 141 141","86 -34 228 228","281 108 48 48","80 85 240 240","138 254 122 122","139 203 123 123","80 88 240 240","221 56 123 123"];

const parte=(i,o,k,cx)=>{const x=svg(Object.assign({fur:0,pat:0,eye:0,acc:0,clo:0,bg:0},o,{[k]:i}),k);return`<svg viewBox="${cx}" aria-hidden="true" focusable="false"><defs>${x.defs}</defs>${x.s}</svg>`};
return{svg,EXP,acessorio:i=>parte(i,{},"acc",ACC_BOX[i]),roupa:i=>parte(i,{},"clo","20 10 360 360")}})();
window.Gatinho = { SG: SG, EXP: GATINHO.EXP, SPHYNX: SPHYNX, UNI0: UNI0, svg: function (o) { return GATINHO.svg(o); }, acessorio: GATINHO.acessorio, roupa: GATINHO.roupa, bandeira: bandeiraSVG };
})();
