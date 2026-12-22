var un=!1;function An(e){un=!/^ja(\b|-)/i.test(e)}function ft(){return un}function i(e,t){return un?t:e}var Ue=e=>(e&255).toString(16).toUpperCase().padStart(2,"0"),b=e=>(e&65535).toString(16).toUpperCase().padStart(4,"0");function dr(e){let t=e.trim();if(t.length===0||t[0]!==":")return{error:i("「:」で始まっていない",'does not start with ":"')};if(t.length<11||(t.length-1)%2!==0)return{error:i("長さが合わない","wrong length")};if(!/^[0-9A-Fa-f]+$/.test(t.slice(1)))return{error:i("16 進でない文字がある","a character that is not hex")};let n=new Uint8Array((t.length-1)/2);for(let o=0;o<n.length;o++)n[o]=parseInt(t.substr(1+o*2,2),16);let r=n[0];return n.length!==r+5?{error:i("長さが合わない","wrong length")}:n.reduce((o,s)=>o+s,0)%256!==0?{error:i("チェックサムが合わない","bad checksum")}:{record:{type:n[3],address:n[1]<<8|n[2],data:n.slice(4,4+r)}}}function It(e,t=16,n=`\r
`){let r="";for(let[o,s]of e)for(let a=0;a<s.length;a+=t){let h=Math.min(t,s.length-a),l=o+a,d=h+(l>>8&255)+(l&255);r+=":"+Ue(h)+b(l)+"00";for(let E=0;E<h;E++)r+=Ue(s[a+E]),d+=s[a+E];r+=Ue(-d)+n}return r+":00000001FF"+n}var $n=class{records=[];errors=[];raw="";ended=!1;started=new Date;get byteCount(){return this.records.reduce((t,n)=>t+n.data.length,0)}image(){if(this.errors.length!==0)return{problem:this.errors[0]+(this.errors.length>1?i(` ほか ${this.errors.length-1} 件`,` and ${this.errors.length-1} more`):"")};let t=this.records.filter(s=>s.type===0&&s.data.length!==0).sort((s,a)=>s.address-a.address);if(t.length===0)return{problem:i("データがない","no data")};let n=t[0].address,r=n;for(let s of t){if(s.address<r)return{problem:i(`${b(s.address)}h が重なっている`,`${b(s.address)}h overlaps`)};if(s.address>r)return{problem:i(`${b(r)}h〜${b(s.address-1)}h が抜けている`,`${b(r)}h-${b(s.address-1)}h is missing`)};r=s.address+s.data.length}if(r>65536)return{problem:i("アドレスが FFFFh を超えている","the address goes past FFFFh")};let o=new Uint8Array(r-n);for(let s of t)o.set(s.data,s.address-n);return{start:n,data:o}}},Cn=()=>i("終わりの行（:00000001FF）が来なかった","the end record (:00000001FF) did not come"),gn=e=>e.length<=48?e:e.slice(0,48)+"…",Ft=class{line="";current;onCompleted;onProgress;onFileEnded;onIgnored;get active(){return this.current!==void 0}feed(t){for(let n of t){if(n==="\r"||n===`
`||n===""){if(this.line.length!==0){let r=this.line;this.line="",this.take(r)}n===""&&(this.current&&(this.current.ended||this.current.errors.push(Cn()),this.finish()),this.onFileEnded?.());continue}if(n!=="\0"&&(this.line+=n,this.line.length>600)){let r=this.line;this.line="",this.take(r)}}}flush(){if(this.line.length!==0){let n=this.line;this.line="",this.take(n)}let t=this.current;return t&&(t.ended||t.errors.push(Cn()),this.finish()),t}take(t){let n=t.trim();if(n.length===0)return;if(!n.startsWith(":")){this.current&&n.startsWith("#")&&(this.current.errors.push(Cn()),this.finish()),this.current?(this.current.raw+=t+`\r
`,this.current.errors.push(i(`読めない行: ${gn(n)}`,`unreadable line: ${gn(n)}`))):this.onIgnored?.(n);return}this.current??=new $n,this.current.raw+=n+`\r
`;let{record:r,error:o}=dr(n);if(!r){this.current.errors.push(`${o}: ${gn(n)}`),this.onProgress?.(this.current);return}if(this.current.records.push(r),r.type===1){this.current.ended=!0,this.finish();return}r.type!==0&&this.current.errors.push(i(`使わない種類の行 ${Ue(r.type)}`,`unused record type ${Ue(r.type)}`)),this.onProgress?.(this.current)}finish(){let t=this.current;this.current=void 0,this.onCompleted?.(t)}};function cr(e){let t=[],n,r=0;for(let o of e.replace(/\x1a/g,`
`).replace(/\r\n/g,`
`).replace(/\r/g,`
`).split(`
`)){r++;let s=o.trim();if(s.length===0)continue;let{record:a,error:h}=dr(s);if(!a)throw new Error(i(`${r} 行目: ${h}`,`line ${r}: ${h}`));switch(a.type){case 0:a.data.length!==0&&t.push(a);break;case 1:return{data:t,start:n};case 3:case 5:a.data.length===4&&(n=(a.data[2]<<8|a.data[3])&65535);break;case 2:case 4:if(a.data.some(l=>l!==0))throw new Error(i(`${r} 行目: 64KB より上の番地の行（種類 ${Ue(a.type)}）は使えません`,`line ${r}: a record above 64 KB (type ${Ue(a.type)}) cannot be used`));break;default:throw new Error(i(`${r} 行目: 知らない種類の行 ${Ue(a.type)}`,`line ${r}: unknown record type ${Ue(a.type)}`))}}return{data:t,start:n}}var Un=e=>e.startsWith("/");function Fe(...e){let t=[];for(let n of e){Un(n)&&(t.length=0);for(let r of n.split("/"))r===""||r==="."||(r===".."?t.pop():t.push(r))}return"/"+t.join("/")}var Dt=e=>Fe(e,"..");var A=class extends Error{constructor(n,r="ASM020"){super(n);this.code=r}},Ye=class extends A{constructor(t){super(t,"ASM040")}},Er=()=>new Ye(i("0 で除算しています。","Division by zero.")),fr=(1n<<63n)-1n,Ts=-(1n<<63n);function ut(e){if(e>fr||e<Ts)throw new Ye(i("演算結果が 64 ビットを超えました。","The result does not fit in 64 bits."));return e}function Fs(e){return/^[\p{L}_.]$/u.test(e)}function Is(e){return/^[\p{L}\p{Nd}_.]$/u.test(e)}function Ds(e){return/^[0-9A-Fa-f]$/.test(e)}var Sn=e=>new A(i(`数値 ${e} を解釈できません。`,`Cannot read the number ${e}.`),"ASM010");function xs(e,t,n){if(!(t===16?/^[0-9A-Fa-f]+$/:t===2?/^[01]+$/:/^[0-9]+$/).test(e))throw Sn(n);let o=BigInt((t===16?"0x":t===2?"0b":"")+e);if(t===10){if(o>fr)throw Sn(n);return o}if(o>=1n<<64n)throw Sn(n);return BigInt.asIntN(64,o)}var pn=class{constructor(t,n,r){this.text=t;this.symbol=n;this.pc=r}pos=0;depth=0;evaluate(){let t=this.binary(0);if(this.space(),this.pos!==this.text.length)throw new A(i(`式の末尾に解釈できない文字があります: ${this.text.slice(this.pos)}`,`Unexpected characters at the end of the expression: ${this.text.slice(this.pos)}`),"ASM010");return t}space(){for(;this.pos<this.text.length&&/\s/.test(this.text[this.pos]);)this.pos+=1}binary(t){let n=this.atom();for(;;){this.space();let r=this.pos+1<this.text.length?this.text.slice(this.pos,this.pos+2):"",o=r==="<<"||r===">>"?r:this.pos<this.text.length?this.text[this.pos]:"",s=o==="|"?1:o==="^"?2:o==="&"?3:o==="<<"||o===">>"?4:o==="+"||o==="-"?5:o==="*"||o==="/"||o==="%"?6:-1;if(s<t)return n;this.pos+=o.length;let a=this.binary(s+1);switch(o){case"+":n=ut(n+a);break;case"-":n=ut(n-a);break;case"*":n=ut(n*a);break;case"/":if(a===0n)throw Er();n=a===-1n?ut(-n):n/a;break;case"%":if(a===0n)throw Er();n=a===-1n?0n:n%a;break;case"&":n&=a;break;case"|":n|=a;break;case"^":n^=a;break;case"<<":if(a<0n||a>63n)throw new Ye(i("シフト量は 0～63 です。","A shift count must be 0-63."));n=BigInt.asIntN(64,n<<a);break;case">>":if(a<0n||a>63n)throw new Ye(i("シフト量は 0～63 です。","A shift count must be 0-63."));n>>=a;break;default:throw new A(i("不正な演算子です。","Invalid operator."),"ASM010")}}}atom(){if(this.depth+=1,this.depth>200)throw new A(i("式の入れ子が深すぎます。","The expression is nested too deeply."),"ASM010");try{return this.primary()}finally{this.depth-=1}}primary(){if(this.space(),this.pos===this.text.length)throw new A(i("式がありません。","Expression expected."),"ASM010");let t=this.text[this.pos];if(this.pos+=1,t==="+"||t==="-"||t==="~"){let n=this.atom();return t==="-"?ut(-n):t==="~"?~n:n}if(t==="("){let n=this.binary(0);if(this.space(),this.pos>=this.text.length||this.text[this.pos]!==")")throw new A(i("式の ')' がありません。","Missing ')' in the expression."),"ASM010");return this.pos+=1,n}if(t==="'"){let n=this.pos-1;for(;this.pos<this.text.length;){let o=this.text[this.pos];if(this.pos+=1,o==="\\"&&this.pos<this.text.length)this.pos+=1;else if(o==="'")break}let r=Rn(this.text.slice(n,this.pos));if(r.length!==1)throw new A(i("文字定数は 1 バイトの文字 1 つです。","A character constant is a single 1-byte character."),"ASM040");return BigInt(r.charCodeAt(0))}if(t==="$"&&(this.pos===this.text.length||!Ds(this.text[this.pos])))return BigInt(this.pc);if(t==="*")return BigInt(this.pc);if(/^\p{Nd}$/u.test(t)||t==="$"||t==="&"){let n=this.pos-1;for(;this.pos<this.text.length&&/^[\p{L}\p{Nd}_]$/u.test(this.text[this.pos]);)this.pos+=1;let r=this.text.slice(n,this.pos),o=r.replace(/_/g,""),s=10;return/^&H/i.test(o)?(o=o.slice(2),s=16):o[0]==="$"||o[0]==="&"?(o=o.slice(1),s=16):/^0x/i.test(o)?(o=o.slice(2),s=16):/h$/i.test(o)?(o=o.slice(0,-1),s=16):/^0b/i.test(o)&&(o=o.slice(2),s=2),xs(o,s,r)}if(Fs(t)){let n=this.pos-1;for(;this.pos<this.text.length&&Is(this.text[this.pos]);)this.pos+=1;let r=this.text.slice(n,this.pos);if(this.space(),this.pos<this.text.length&&this.text[this.pos]==="("){this.pos+=1;let o=this.binary(0);if(this.space(),this.pos>=this.text.length||this.text[this.pos]!==")")throw new A(i("関数の ')' がありません。","Missing ')' after the function argument."),"ASM010");switch(this.pos+=1,r.toUpperCase()){case"LOW":return o&255n;case"HIGH":return o>>8n&255n;default:throw new A(i(`不明な関数 ${r} です。`,`Unknown function ${r}.`),"ASM020")}}return this.symbol(r)}throw new A(i(`式に使用できない文字です: ${t}`,`Character not allowed in an expression: ${t}`),"ASM010")}};function xt(e,t,n){return new pn(e,t,n).evaluate()}function Ze(e,t){return e[t]==="'"&&t>=2&&e.slice(t-2,t).toUpperCase()==="AF"&&(t<3||!/^[\p{L}\p{Nd}_.'"]$/u.test(e[t-3]))}function ur(e){let t="";for(let n=0;n<e.length;n+=1)if(t)e[n]==="\\"?n+=1:e[n]===t&&(t="");else if(e[n]==="'"||e[n]==='"')Ze(e,n)||(t=e[n]);else if(e[n]===";")return e.slice(0,n);if(t)throw new A(i("文字列が閉じていません。","Unterminated string."),"ASM010");return e}function Ar(e){if(!e.trim())return[];let t=[],n=0,r=[],o="";for(let s=0;s<e.length;s+=1){let a=e[s];if(o){a==="\\"?s+=1:a===o&&(o="");continue}if(a==="'"||a==='"')Ze(e,s)||(o=a);else if(a==="("||a==="[")r.push(a);else if(a===")"||a==="]"){if(r.length===0||r.pop()!==(a===")"?"(":"["))throw new A(i("括弧の対応が取れていません。","Unbalanced brackets."),"ASM010")}else a===","&&r.length===0&&(t.push(e.slice(n,s).trim()),n=s+1)}if(o||r.length!==0)throw new A(i("文字列または括弧が閉じていません。","Unterminated string or bracket."),"ASM010");if(t.push(e.slice(n).trim()),t.some(s=>s.length===0))throw new A(i("空のオペランドがあります。","Empty operand."),"ASM010");return t}function Rn(e){return Cr(e,t=>{let n=t.charCodeAt(0);if(n<=127)return t;if(n>=65377&&n<=65439)return String.fromCharCode(n-65377+161);throw new A(i(`文字 '${t}' はそのまま書けません。PC-G850 の文字コードを数値か \\xNN で指定してください。`,`'${t}' is not a character of the PC-G850 as it is. Write its code as a number or \\xNN.`),"ASM040")})}function Bn(e){return Cr(e,t=>t)}function Cr(e,t){if(e.length<2||e[0]!=='"'&&e[0]!=="'"||e[e.length-1]!==e[0])throw new A(i("引用符で囲んだ文字列が必要です。","A quoted string is required."),"ASM010");let n="";for(let r=1;r<e.length-1;r+=1){let o=e[r];if(o===e[0])throw new A(i("文字列の途中に引用符があります。","Quote inside the string."),"ASM010");if(o==="\\"){if(r+=1,r>=e.length-1)throw new A(i("エスケープが不完全です。","Incomplete escape sequence."),"ASM010");let s=e[r];switch(s){case"n":o=`
`;break;case"r":o="\r";break;case"t":o="	";break;case"0":o="\0";break;case"\\":o="\\";break;case"'":o="'";break;case'"':o='"';break;case"x":{let a=e.slice(r+1,r+3),h=/^[\t\n\v\f\r ]*([0-9A-Fa-f]{1,2})[\t\n\v\f\r ]*$/.exec(a);if(r+2>=e.length-1||a.length!==2||!h)throw new A(i("\\x には 16 進数 2 桁が必要です。","\\x needs two hexadecimal digits."),"ASM010");o=String.fromCharCode(parseInt(h[1],16)),r+=2;break}default:throw new A(i(`不明なエスケープ \\${s} です。`,`Unknown escape sequence \\${s}.`),"ASM010")}n+=o;continue}n+=t(o)}return n}var gr=["A","B","C","D","E","H","L","I","R","IXH","IXL","IYH","IYL","AF","AF'","BC","DE","HL","SP","IX","IY"],Ls=["NZ","Z","NC","C","PO","PE","P","M"],$r=["ADD","ADC","SUB","SBC","AND","XOR","OR","CP"],Tn=["RLC","RRC","RL","RR","SLA","SRA","SLL","SRL"],Ur=new Map([["NOP",[0]],["HALT",[118]],["DI",[243]],["EI",[251]],["EXX",[217]],["DAA",[39]],["CPL",[47]],["SCF",[55]],["CCF",[63]],["RLCA",[7]],["RRCA",[15]],["RLA",[23]],["RRA",[31]],["NEG",[237,68]],["RETN",[237,69]],["RETI",[237,77]],["RRD",[237,103]],["RLD",[237,111]],["LDI",[237,160]],["CPI",[237,161]],["INI",[237,162]],["OUTI",[237,163]],["LDD",[237,168]],["CPD",[237,169]],["IND",[237,170]],["OUTD",[237,171]],["LDIR",[237,176]],["CPIR",[237,177]],["INIR",[237,178]],["OTIR",[237,179]],["LDDR",[237,184]],["CPDR",[237,185]],["INDR",[237,186]],["OTDR",[237,187]]]),rt=new Set([...Ur.keys(),...$r,...Tn,"SL1","LD","PUSH","POP","EX","INC","DEC","BIT","RES","SET","JP","JR","DJNZ","CALL","RET","RST","IM","IN","OUT"]),Z=(e,t,n=0,r=0,o,s=!1)=>({kind:e,text:t,code:n,prefix:r,expr:o,hasDisplacement:s}),wt=e=>e.toUpperCase().replace(/\s+/g,"");function Qs(e,t){if(e.length<2||e[0]!=="("||e[e.length-1]!==")")return!1;let n=0,r="";for(let o=0;o<e.length;o+=1){let s=e[o];if(r){s==="\\"&&!t?o+=1:s===r&&(r="");continue}if(s==="'"||s==='"')Ze(e,o)||(r=s);else if(s==="(")n+=1;else if(s===")"&&--n===0)return o===e.length-1}return!1}function ws(e,t=!1){let n=e.trim(),r=wt(n);if(t&&["IXH","IXL","IYH","IYL"].includes(r))return Z("Imm",n,0,0,n);switch(r){case"B":return Z("R8",n,0);case"C":return Z("R8",n,1);case"D":return Z("R8",n,2);case"E":return Z("R8",n,3);case"H":return Z("R8",n,4);case"L":return Z("R8",n,5);case"A":return Z("R8",n,7);case"IXH":return Z("R8",n,4,221);case"IXL":return Z("R8",n,5,221);case"IYH":return Z("R8",n,4,253);case"IYL":return Z("R8",n,5,253);case"I":return Z("I",n);case"R":return Z("R",n);case"BC":return Z("RP",n,0);case"DE":return Z("RP",n,1);case"HL":return Z("RP",n,2);case"SP":return Z("RP",n,3);case"IX":return Z("RP",n,2,221);case"IY":return Z("RP",n,2,253);case"AF":return Z("AF",n);case"AF'":return Z("AFX",n)}if(Qs(n,t)){let o=n.slice(1,-1).trim(),s=wt(o);if(s==="HL")return Z("M",n,6);if(["BC","DE","SP","C"].includes(s))return Z("Ind",s);let a=/^(I[XY])\s*([+-].*)?$/i.exec(o);if(a)return Z("M",n,6,a[1].toUpperCase()==="IX"?221:253,a[2]!==void 0?a[2]:"0",a[2]!==void 0);if(["A","B","D","E","H","L","I","R","AF","IXH","IXL","IYH","IYL"].includes(s))throw new A(i(`間接参照に使えないレジスタです: ${n}`,`Invalid indirect register: ${n}`),"ASM021");return Z("Mem",n,0,0,o)}return Z("Imm",n,0,0,n.startsWith("#")&&!t?n.slice(1):n)}var je=e=>e.kind==="R8"||e.kind==="M",At=e=>e.kind==="R8"&&e.code===7,bn=e=>e.kind==="R8"&&e.prefix===0,Lt=e=>e.kind==="Ind"&&e.text==="C";function Qt(e,t){let n=Ls.indexOf(wt(e.text));if(n<0||n>=t)throw new A(i(`不正な条件です: ${e.text}`,`Invalid condition: ${e.text}`),"ASM021");return n}function ys(e,t){if(e.kind==="M"&&t.kind==="M")throw new A(i("メモリのオペランドが 2 つあります。","Two memory operands."),"ASM021");let n=e.kind==="M"?e:t.kind==="M"?t:void 0;if(n){if((n===e?t:e).prefix!==0)throw new A(i("IXH/IXL/IYH/IYL は (HL)、(IX+d)、(IY+d) と一緒に使えません。","IXH/IXL/IYH/IYL cannot be used with (HL), (IX+d) or (IY+d)."),"ASM021");return n.prefix}if(e.prefix!==0&&t.prefix!==0&&e.prefix!==t.prefix)throw new A(i("IX と IY の半分は混ぜられません。","Cannot mix halves of IX and IY."),"ASM021");let r=e.prefix|t.prefix;if(r!==0&&(e.prefix===0&&(e.code===4||e.code===5)||t.prefix===0&&(t.code===4||t.code===5)))throw new A(i("H/L は IX や IY の半分と混ぜられません。","Cannot mix H/L with halves of IX or IY."),"ASM021");return r}var Ns=(...e)=>e.find(t=>t.kind==="M");function pe(e,t,n=t){if(e.length<t||e.length>n)throw new A(i(`オペランドは ${t===n?String(t):`${t}～${n}`} 個です。`,`Expected ${t===n?String(t):`${t} to ${n}`} operand${n===1?"":"s"}.`),"ASM021")}function ce(e,t){return new A(i(`${e} に使えないオペランドです: ${t.map(n=>n.text).join(",")}`,`Invalid operands for ${e}: ${t.map(n=>n.text).join(",")}`),"ASM021")}function Os(e,t){let n=o=>wt(t[o]),r=o=>i(`（本体: ${o}）`,` (the machine: ${o})`);if(e==="SLL"||e==="SL1")throw new A(i(`内蔵アセンブラにない命令です: ${e}`,`Not an instruction of the built-in assembler: ${e}`)+r("OPECODE ERROR"),"ASM020");if(["ADD","ADC","SBC"].includes(e)&&t.length!==2)throw new A(i(`内蔵アセンブラの ${e} はオペランドが 2 つです: ${e} A,${t[0]??"n"}`,`${e} takes two operands in the built-in assembler: ${e} A,${t[0]??"n"}`)+r("FORMAT ERROR (3)"),"ASM021");if(["SUB","AND","XOR","OR","CP"].includes(e)&&t.length!==1)throw new A(i(`内蔵アセンブラの ${e} はオペランドが 1 つです: ${e} ${t[t.length-1]??"n"}`,`${e} takes one operand in the built-in assembler: ${e} ${t[t.length-1]??"n"}`)+r("FORMAT ERROR (3)"),"ASM021");if(e==="IN"&&t.length===1)throw new A(i("IN (C) は内蔵アセンブラにありません。","IN (C) is not in the built-in assembler.")+r("FORMAT ERROR (3)"),"ASM021");if(e==="IN"&&t.length===2&&n(0)==="F")throw new A(i("IN F,(C) は内蔵アセンブラにありません。","IN F,(C) is not in the built-in assembler.")+r("QUESTIONABLE OPERAND (1)"),"ASM021");if(e==="OUT"&&t.length===2&&n(0)==="(C)"&&!/^[ABCDEHL]$/.test(n(1)))throw new A(i("内蔵アセンブラの OUT (C) にはレジスタを書きます。","OUT (C) takes a register in the built-in assembler.")+r("QUESTIONABLE OPERAND (1)"),"ASM021");if(e==="EX"&&t.length===2&&n(0)==="AF"&&n(1)==="AF")throw new A(i("EX AF,AF' と書きます。","Write EX AF,AF'.")+r("QUESTIONABLE OPERAND (1)"),"ASM021");if(["BIT","RES","SET"].includes(e)&&t.length>2||Tn.includes(e)&&t.length>1)throw new A(i(`内蔵アセンブラの ${e} は結果をレジスタに写せません。`,`${e} cannot copy its result to a register in the built-in assembler.`)+r("FORMAT ERROR (3)"),"ASM021")}var He=class{constructor(t,n,r,o=!1){this.evaluate=t;this.pc=n;this.strict=r;this.builtin=o}bytes=[];emit(...t){for(let n of t)this.bytes.push(n&255)}value(t,n,r,o,s){let a=this.evaluate(t);if(this.strict&&(a<BigInt(n)||a>BigInt(r))&&!(this.builtin&&(s==="Value"||s==="Index displacement")))throw new A(i(`${o} ${a} が ${n}～${r} の範囲外です。`,`${s} ${a} is outside ${n} to ${r}.`),"ASM040");return a}byte(t){this.emit(Number(this.value(t,-128,255,"値","Value")&0xffn))}word(t){let n=this.value(t,-32768,65535,"値","Value");this.emit(Number(n&0xffn),Number(n>>8n&0xffn))}displacement(t){this.emit(Number(this.value(t.expr,-128,127,"インデックスの変位","Index displacement")&0xffn))}relative(t){let n=this.value(t,0,65535,"ジャンプ先","Jump target"),r=Number(BigInt.asUintN(16,n-BigInt(this.pc+2)));if(r>=32768&&(r-=65536),this.strict&&(r<-128||r>127))throw new A(i(`相対ジャンプが届きません（${r}）。`,`Relative jump out of range (${r}).`),"ASM040");this.emit(r&255)}indexed(t,n,r){t!==0&&this.emit(t),this.emit(n),r&&r.kind==="M"&&r.prefix!==0&&this.displacement(r)}encode(t,n){let r=t.toUpperCase();this.builtin&&Os(r,n),r==="SL1"&&(r="SLL");let o=n;r==="IN"&&o.length===2&&o[0].trim().toUpperCase()==="F"&&(o=[o[1]]);let s=o.map(d=>ws(d,this.builtin)),a=Ur.get(r);if(a)return pe(s,0),this.emit(...a),this.bytes;let h=$r.indexOf(r),l=Tn.indexOf(r);if(h>=0)this.arithmetic(r,h,s);else if(l>=0)this.rotate(r,l,s);else switch(r){case"LD":pe(s,2),this.load(s[0],s[1],s);break;case"PUSH":case"POP":if(pe(s,1),s[0].kind==="AF")this.emit(r==="PUSH"?245:241);else if(s[0].kind==="RP"&&s[0].code!==3)this.indexed(s[0].prefix,(r==="PUSH"?197:193)+16*s[0].code,void 0);else throw ce(r,s);break;case"EX":if(pe(s,2),s[0].kind==="RP"&&s[0].code===1&&s[1].kind==="RP"&&s[1].code===2&&s[1].prefix===0)this.emit(235);else if(s[0].kind==="AF"&&(s[1].kind==="AFX"||s[1].kind==="AF"))this.emit(8);else if(s[0].kind==="Ind"&&s[0].text==="SP"&&s[1].kind==="RP"&&s[1].code===2)this.indexed(s[1].prefix,227,void 0);else throw ce(r,s);break;case"INC":case"DEC":if(pe(s,1),je(s[0]))this.indexed(s[0].prefix,(r==="INC"?4:5)+8*s[0].code,s[0]);else if(s[0].kind==="RP")this.indexed(s[0].prefix,(r==="INC"?3:11)+16*s[0].code,void 0);else throw ce(r,s);break;case"BIT":case"RES":case"SET":{if(pe(s,2,r==="BIT"?2:3),s[0].kind!=="Imm"||!je(s[1]))throw ce(r,s);let d=Number(this.value(s[0].expr,0,7,"ビット番号","Bit number")&7n),E=r==="BIT"?64:r==="RES"?128:192;this.bitOperation(r,E+8*d,s[1],s.length===3?s[2]:void 0,s);break}case"JP":if(pe(s,1,2),s.length===1&&s[0].kind==="M"&&!s[0].hasDisplacement)this.indexed(s[0].prefix,233,void 0);else if(s.length===1&&s[0].kind==="Imm")this.emit(195),this.word(s[0].expr);else if(s.length===2&&s[1].kind==="Imm")this.emit(194+8*Qt(s[0],8)),this.word(s[1].expr);else throw ce(r,s);break;case"CALL":if(pe(s,1,2),s[s.length-1].kind!=="Imm")throw ce(r,s);this.emit(s.length===1?205:196+8*Qt(s[0],8)),this.word(s[s.length-1].expr);break;case"JR":case"DJNZ":if(pe(s,1,r==="JR"?2:1),s[s.length-1].kind!=="Imm")throw ce(r,s);this.emit(r==="DJNZ"?16:s.length===1?24:32+8*Qt(s[0],4)),this.relative(s[s.length-1].expr);break;case"RET":pe(s,0,1),this.emit(s.length===0?201:192+8*Qt(s[0],8));break;case"RST":{if(pe(s,1),s[0].kind!=="Imm")throw ce(r,s);let d=this.evaluate(s[0].expr);if(this.strict&&(d<0n||d>0x38n||(d&7n)!==0n))throw new A(i(`RST の番地は 00h、08h … 38h です: ${d}`,`RST address must be 00h, 08h .. 38h: ${d}`),"ASM040");this.emit(199+Number(d&0x38n));break}case"IM":{if(pe(s,1),s[0].kind!=="Imm")throw ce(r,s);let d=this.value(s[0].expr,0,2,"割り込みモード","Interrupt mode");this.emit(237,d===1n?86:d===2n?94:70);break}case"IN":if(pe(s,1,2),s.length===1&&Lt(s[0]))this.emit(237,112);else if(s.length===2&&At(s[0])&&s[1].kind==="Mem")this.emit(219),this.byte(s[1].expr);else if(s.length===2&&bn(s[0])&&Lt(s[1]))this.emit(237,64+8*s[0].code);else throw ce(r,s);break;case"OUT":if(pe(s,2),s[0].kind==="Mem"&&At(s[1]))this.emit(211),this.byte(s[0].expr);else if(Lt(s[0])&&bn(s[1]))this.emit(237,65+8*s[1].code);else if(Lt(s[0])&&s[1].kind==="Imm"){if(this.strict&&this.evaluate(s[1].expr)!==0n)throw new A(i("OUT (C) に書けるのはレジスタか 0 です。","OUT (C) takes a register or 0."),"ASM021");this.emit(237,113)}else throw ce(r,s);break;default:throw new A(i(`Z80 にない命令 '${t}' です。`,`Unknown instruction: ${t}`),"ASM020")}return this.bytes}load(t,n,r){if(je(t)&&je(n)){this.indexed(ys(t,n),64+8*t.code+n.code,Ns(t,n));return}if(je(t)&&n.kind==="Imm"){this.indexed(t.prefix,6+8*t.code,t),this.byte(n.expr);return}if(At(t)&&t.prefix===0){if(n.kind==="Ind"&&n.text==="BC"){this.emit(10);return}if(n.kind==="Ind"&&n.text==="DE"){this.emit(26);return}if(n.kind==="Mem"){this.emit(58),this.word(n.expr);return}if(n.kind==="I"){this.emit(237,87);return}if(n.kind==="R"){this.emit(237,95);return}}if(At(n)&&n.prefix===0){if(t.kind==="Ind"&&t.text==="BC"){this.emit(2);return}if(t.kind==="Ind"&&t.text==="DE"){this.emit(18);return}if(t.kind==="Mem"){this.emit(50),this.word(t.expr);return}if(t.kind==="I"){this.emit(237,71);return}if(t.kind==="R"){this.emit(237,79);return}}if(t.kind==="RP"){if(n.kind==="Imm"){this.indexed(t.prefix,1+16*t.code,void 0),this.word(n.expr);return}if(n.kind==="Mem"){t.code===2?this.indexed(t.prefix,42,void 0):this.emit(237,75+16*t.code),this.word(n.expr);return}if(t.code===3&&n.kind==="RP"&&n.code===2){this.indexed(n.prefix,249,void 0);return}}if(t.kind==="Mem"&&n.kind==="RP"){n.code===2?this.indexed(n.prefix,34,void 0):this.emit(237,67+16*n.code),this.word(t.expr);return}throw ce("LD",r)}arithmetic(t,n,r){if(pe(r,1,2),r.length===2&&r[0].kind==="RP"&&r[0].code===2&&(t==="ADD"||t==="ADC"||t==="SBC")){let[s,a]=r;if(a.kind!=="RP"||a.code===2&&a.prefix!==s.prefix)throw ce(t,r);if(t==="ADD")this.indexed(s.prefix,9+16*a.code,void 0);else{if(s.prefix!==0)throw ce(t,r);this.emit(237,(t==="ADC"?74:66)+16*a.code)}return}if(r.length===2&&!(At(r[0])&&r[0].prefix===0))throw ce(t,r);let o=r[r.length-1];if(je(o))this.indexed(o.prefix,128+8*n+o.code,o);else if(o.kind==="Imm")this.emit(198+8*n),this.byte(o.expr);else throw ce(t,r)}rotate(t,n,r){if(pe(r,1,2),!je(r[0]))throw ce(t,r);this.bitOperation(t,8*n,r[0],r.length===2?r[1]:void 0,r)}bitOperation(t,n,r,o,s){if(r.kind==="R8"&&r.prefix!==0||o&&(r.prefix===0||!bn(o)))throw ce(t,s);if(r.prefix===0){this.emit(203,n+r.code);return}this.emit(r.prefix,203),this.displacement(r),this.emit(n+(o?.code??6))}};var mr=256,Fn=65279,pr=new Set(["ORG","EQU","DB","DEFB","DM","DEFM","DW","DEFW","DS","DEFS","END"]),Ms=new Set(["A","B","C","D","E","H","L","I","R","AF","BC","DE","HL","IX","IY","SP","NZ","Z","NC","PO","PE","P","M"]),Ps=/^\s*\d*\s*;\s*syntax\s*[:=]\s*(builtin|g850asm|sdas)\b/i,vs=/^\s*(?:(?:[A-Za-z_.$][\w.$]*::?|\d+\$:)\s*)*\.(?:area|module|globl|ascii|asciz|ascis|str|strz|strs|blkb|blkw|fcb|fdb|rmb|rmw|bndry|even|odd|allow_undocumented|macro|rept|irp|irpc|if|ifdef|ifndef|ifeq|ifne|ifgt|iflt|ifge|ifle|iif|title|sbttl|list|nlist|page|local|gblequ|lclequ|radix|z80|hd64|optsdcc|nval|setdp|msg|error|enabl|dsabl|bank|define|undefine|3byte|4byte|quad)\b(?!\s*:)/i,Hs=/^\s*(?:[A-Za-z_.$][\w.$]*::|\d+\$:)/,ks=/[\s,][-+~<>]?(?!(?:jp|ld|inc|dec|add|adc|sub|sbc|and|or|xor|cp|rl|rlc|rr|rrc|sla|sra|sll|srl)\s*\()[\w$.]+\s*\(\s*i[xy]\s*\)/i;function _s(e){let t=e.replace(/;.*$/,"");return vs.test(t)||Hs.test(t)||ks.test(t)}var In=e=>{let t=e.replace(/\r\n?/g,`
`).split(`
`);return t.length>0&&t[t.length-1]===""&&t.pop(),t},Rr=e=>e.replace(/[ \t\u001a]/g,"")==="",q=e=>i(`（本体: ${e}）`,` (the machine: ${e})`);function Xs(e,t){let n=!1,r=!0,o;for(let s of In(e)){let a=Ps.exec(s);if(a)return{syntax:a[1].toLowerCase(),reason:i(`コメント「; syntax: ${a[1].toLowerCase()}」`,`the comment "; syntax: ${a[1].toLowerCase()}"`)};Rr(s)||(n=!0,/^[0-9]/.test(s)||(r=!1),o===void 0&&_s(s)&&(o=s.trim().replace(/\s+/g," ")))}return!(n&&r)&&t!==void 0&&/\.s$/i.test(t)?{syntax:"sdas",reason:i("拡張子が .s","the file is named *.s")}:!(n&&r)&&o!==void 0?{syntax:"sdas",reason:i(`sdasz80 の書き方の行がある（${o}）`,`a line is written the sdasz80 way (${o})`)}:n&&r?{syntax:"builtin",reason:i("どの行も行番号で始まる","every line starts with a line number")}:{syntax:"g850asm",reason:i("内蔵アセンブラと決める手掛かりがない","nothing tells the built-in assembler")}}function Br(e,t,n){return t==="builtin"||t==="g850asm"||t==="sdas"?{syntax:t,reason:i(`設定（${t}）`,`the setting (${t})`)}:Xs(e,n)}function Ks(e){let n=In(e).map(h=>h.replace(/\u001a+$/,"")).map((h,l)=>({t:h,index:l})).filter(h=>!Rr(h.t)),r=n.length>0&&n.every(h=>/^[0-9]/.test(h.t)),o=[],s=0;return{lines:n.map(({t:h,index:l})=>{if(!r)return{index:l,body:h,column:0};let d=/^[0-9]+/.exec(h)[0],E=Number(d),U={line:l,start:0,end:d.length};return d.length>5||E<1||E>Fn?o.push({code:"ASM082",severity:"error",range:U,message:i(`行番号は 1〜${Fn} です。`,`A line number is 1 to ${Fn}.`)+q("LINE NO. ERROR")}):E<=s?o.push({code:"ASM082",severity:"error",range:U,message:i(`行番号は増えていかなければなりません（${s} の次に ${E}）。`,`The line numbers must rise: ${E} comes after ${s}.`)}):s=E,{index:l,number:E,body:h.slice(d.length),column:d.length}}),numbered:r,issues:o}}var Gs=e=>/^[A-Za-z@?[\]_]$/.test(e),Ws=e=>/^[A-Za-z0-9@?[\]_]$/.test(e),Ys=/^[A-Za-z@?[\]_][A-Za-z0-9@?[\]_]*$/;function Ot(e,t){let n="";for(let r=t+1;r<e.length;r++){let o=e[r];if(o==="'"){if(e[r+1]==="'"){n+="'",r++;continue}return{text:n,end:r+1}}let s=o.charCodeAt(0);if(s<=127)n+=o;else if(s>=65377&&s<=65439)n+=String.fromCharCode(s-65377+161);else throw new A(i(`'${o}' は PC-G850 の文字ではありません。`,`'${o}' is not a character of the PC-G850.`),"ASM040")}throw new A(i("文字列が ' で閉じていません。","The string is not closed with '.")+q("FORMAT ERROR (6)"),"ASM010")}function Nt(e,t){let n=0,r=()=>{for(;n<e.length&&(e[n]===" "||e[n]==="	");)n++},o=()=>{if(r(),n>=e.length)throw new A(i("値がありません。","Value expected.")+q("QUESTIONABLE OPERAND (6)"),"ASM010");let a=e[n];if(a==="+"||a==="-"){n++;let h=o();return a==="-"?-h&65535:h}if(a==="'"){let h=Ot(e,n);if(n=h.end,h.text.length>2)throw new A(i("値にする文字は 2 文字までです。文字列は DB に 1 つだけ書きます。","A value is up to 2 characters: write a string alone in DB.")+q("QUESTIONABLE OPERAND (4)"),"ASM040");return h.text.length===0?0:h.text.length===1?h.text.charCodeAt(0):h.text.charCodeAt(0)<<8|h.text.charCodeAt(1)}if(/[0-9]/.test(a)){let h=n;for(;n<e.length&&/[A-Za-z0-9]/.test(e[n]);)n++;let l=e.slice(h,n),d=l.toUpperCase(),E,U=10;if(/^[0-9A-F]+H$/.test(d)?(E=d.slice(0,-1),U=16):/^[01]+B$/.test(d)?(E=d.slice(0,-1),U=2):/^[0-9]+$/.test(d)&&(E=d),E===void 0)throw new A(i(`内蔵アセンブラの数ではありません: ${l}（123、0BCH、1010B の形）`,`Not a number of the built-in assembler: ${l} (123, 0BCH or 1010B)`)+q("QUESTIONABLE OPERAND (6)"),"ASM010");let g=parseInt(E,U);if(g>65535)throw new A(i(`65535 を超える数です: ${l}`,`A number above 65535: ${l}`)+q("QUESTIONABLE OPERAND (6)"),"ASM040");return g}if(Gs(a)){let h=n;for(;n<e.length&&Ws(e[n]);)n++;return t(e.slice(h,n).toUpperCase())&65535}throw new A(i(`内蔵アセンブラの値ではありません: ${e.slice(n)}（$、&H、0x、"…"、#、括弧は使えません）`,`Not a value of the built-in assembler: ${e.slice(n)} (no $, &H, 0x, "...", # or parentheses)`)+q("QUESTIONABLE OPERAND (6)"),"ASM010")},s=o();for(;;){if(r(),n>=e.length)return s;let a=e[n];if(!"+-*/".includes(a))throw new A(i(`内蔵アセンブラの演算子ではありません: ${e.slice(n)}（+ - * / だけ）`,`Not an operator of the built-in assembler: ${e.slice(n)} (it has + - * / only)`)+q("FORMAT ERROR (1)"),"ASM010");n++;let h=o();if(a==="+")s=s+h;else if(a==="-")s=s-h;else if(a==="*")s=Math.imul(s,h);else{let l=s<<16>>16,d=h<<16>>16;if(d===0)throw new A(i("0 で割っています。","Division by zero.")+q("QUESTIONABLE OPERAND (5)"),"ASM040");s=Math.trunc(l/d)}s&=65535}}function zs(e){for(let t=0;t<e.length;t++){if(e[t]===";")return e.slice(0,t);e[t]==="'"&&!Ze(e,t)&&(t=Ot(e,t).end-1)}return e}function Vs(e,t){if(e.trim()==="")return{args:[],columns:[]};let n=[],r=[],o=0,s=a=>{let h=e.slice(o,a),l=h.length-h.trimStart().length;n.push(h.trim()),r.push(t+o+l)};for(let a=0;a<e.length;a++)e[a]===","?(s(a),o=a+1):e[a]==="'"&&!Ze(e,a)&&(a=Ot(e,a).end-1);if(s(e.length),n.some(a=>a===""))throw new A(i("オペランドが抜けています。","An operand is missing.")+q("FORMAT ERROR (1)"),"ASM010");return{args:n,columns:r}}function Zs(e){if(!Ys.test(e))return i(`内蔵アセンブラのラベルにできません: ${e}（A〜Z、0〜9、@ ? [ ] _。数字で始めない）`,`Not a label of the built-in assembler: ${e} (A-Z, 0-9, @ ? [ ] _, not starting with a digit)`)+q("FORMAT ERROR (4)");if(e.length>6)return i(`内蔵アセンブラのラベルは 6 文字までです: ${e}`,`A label of the built-in assembler is up to 6 characters: ${e}`)+q("FORMAT ERROR (5)");if(Ms.has(e.toUpperCase()))return i(`レジスタや条件の名前はラベルにできません: ${e}`,`The name of a register or condition is not a label: ${e}`)+q("FORMAT ERROR (4)")}var Ie=class extends A{constructor(n,r,o="ASM080"){super(n,o);this.at=r}};function js(e,t){let n=(H,le)=>({line:e.index,start:e.column+H,end:e.column+Math.max(le,H+1)}),r;try{r=zs(e.body).replace(/[ \t]+$/,"")}catch(H){return{error:new Ie(H.message,n(0,e.body.length),"ASM010")}}if(r.trim()==="")return{};let o,s,a=!1,h=r,l=0,d=n(0,0);if(r[0]!==" "&&r[0]!=="	"){let H=0;for(;H<r.length&&!" 	:".includes(r[H]);)H++;let le=r.slice(0,H),C=H;for(;C<r.length&&(r[C]===" "||r[C]==="	");)C++;if(d=n(0,H),r[C]===":")a=!0,h=r.slice(C+1),l=C+1;else if(h=r.slice(C),l=C,!/^EQU(?:[ \t]|$)/i.test(h))return{error:new Ie(i(`ラベルの後ろには ':' が、命令の前には空白が要ります: ${le}`,`A label needs ':' after it, and an instruction a blank before it: ${le}`)+q("FORMAT ERROR (4)"),d)};let X=Zs(le);if(X)return{error:new Ie(X,d)};o=le.toUpperCase(),s=le}let E=h.length-h.replace(/^[ \t]+/,"").length;h=h.slice(E),l+=E,h=h.replace(/[ \t]+$/,"");let U=n(0,r.length),g={index:e.index,text:t,label:o,written:s,whole:U,labelAt:d};if(h==="")return{statement:{...g,op:"",args:[],argColumns:[],opAt:n(l,l),argsAt:n(l,l)}};let m=0;for(;m<h.length&&h[m]!==" "&&h[m]!=="	";)m++;let S=h.slice(0,m).toUpperCase(),y=n(l,l+m),ae=n(l+m+(h.slice(m).length-h.slice(m).trimStart().length),r.length),Ae=H=>({error:H,...o!==void 0?{statement:{...g,op:"",args:[],argColumns:[],opAt:y,argsAt:ae}}:{}}),G,he;try{({args:G,columns:he}=Vs(h.slice(m),e.column+l+m))}catch(H){return Ae(new Ie(H.message,ae,"ASM010"))}return!pr.has(S)&&(!rt.has(S)||S==="SLL"||S==="SL1")?Ae(new Ie(i(`内蔵アセンブラの命令や疑似命令ではありません: ${S}`,`Not an instruction or directive of the built-in assembler: ${S}`)+q("OPECODE ERROR"),y,"ASM020")):S==="EQU"&&(o===void 0||a)?{error:new Ie(i("EQU の前には ':' なしで名前を書きます。","EQU needs a name in front, without ':'.")+q("FORMAT ERROR (4)"),o===void 0?y:d)}:(S==="ORG"||S==="END")&&o!==void 0?{error:new Ie(i(`${S} にはラベルを付けられません。`,`${S} cannot have a label.`)+q("FORMAT ERROR (4)"),d)}:["EQU","ORG","DS","DEFS"].includes(S)&&G.length!==1?Ae(new Ie(i(`${S} のオペランドは 1 つです。`,`${S} takes one operand.`)+q(`FORMAT ERROR (${G.length===0?3:1})`),G.length===0?y:ae)):S==="END"&&G.length!==0?{error:new Ie(i("内蔵アセンブラの END には番地を書けません。プログラムは最初のバイトから動きます。","END takes no address in the built-in assembler: the program starts at its first byte.")+q("FORMAT ERROR (3)"),ae)}:["DB","DEFB","DM","DEFM","DW","DEFW"].includes(S)&&G.length===0?Ae(new Ie(i(`${S} にはデータが要ります。`,`${S} needs data.`)+q("FORMAT ERROR (3)"),y)):{statement:{...g,op:S,args:G,argColumns:he,opAt:y,argsAt:ae}}}var qs=e=>/^'(?:[^']|'')+'$/.test(e);function Sr(e,t,n,r){let o=s=>Nt(s,n);switch(e.op){case"DB":case"DEFB":case"DM":case"DEFM":{let s=[];for(let a of e.args)if(qs(a)){let h=Ot(a,0).text;if(h.length>32)throw new A(i("文字列は 32 文字までです。","A string is up to 32 characters.")+q("QUESTIONABLE OPERAND (4)"),"ASM040");for(let l of h)s.push(l.charCodeAt(0))}else s.push(o(a)&255);return Uint8Array.from(s)}case"DW":case"DEFW":return Uint8Array.from(e.args.flatMap(s=>{let a=o(s);return[a&255,a>>8&255]}));default:return Uint8Array.from(new He(s=>BigInt(o(s)),t,r,!0).encode(e.op,e.args))}}function br(e,t={}){let n=t.filePath?Fe(t.filePath):"<input>",{lines:r,issues:o}=Ks(e),s=In(e),a=[],h=C=>({line:C.line,start:C.start,end:Math.max(C.start+1,C.end)}),l=(C,X,J="ASM080",ee="error")=>{o.push({code:J,message:X,severity:ee,range:h(C)})};for(let C of r){let{statement:X,error:J}=js(C,s[C.index]);if(J&&l(J.at,J.message,J.code),X&&(a.push(X),X.op==="END"))break}let d=new Map,E=new Map,U=new Set,g=new Set,m=mr;for(let C of a){let X,J=ee=>Nt(ee,z=>{let se=d.get(z);return se!==void 0?se:(X??=z,0)});try{if(C.label!==void 0&&(d.has(C.label)?(l(C.labelAt,i(`ラベル ${C.written} が 2 回決められています。`,`The label ${C.written} is defined twice.`)+q("MULTI DEFINE SYMBOL"),"ASM030"),g.add(C)):(d.set(C.label,C.op==="EQU"?0:m),E.set(C.label,C.written))),g.has(C)&&C.op==="EQU")continue;switch(C.op){case"EQU":d.set(C.label,J(C.args[0]));break;case"ORG":m=J(C.args[0]);break;case"DS":case"DEFS":m+=J(C.args[0]);break;case"":case"END":break;default:m+=Sr(C,m,()=>0,!1).length}if(X!==void 0&&["EQU","ORG","DS","DEFS"].includes(C.op)){let ee=new RegExp(`(?<![A-Za-z0-9@?[\\]_])${X.replace(/[[\]?]/g,"\\$&")}(?![A-Za-z0-9@?[\\]_])`,"i").exec(C.text.slice(C.argsAt.start)),z=ee?{line:C.whole.line,start:C.argsAt.start+ee.index,end:C.argsAt.start+ee.index+X.length}:C.argsAt;l(z,i(`${X} はこの後ろで決まります。本体の内蔵アセンブラはここでは 0 として計算します（EQU、ORG、DS は 1 回目の読みで決まるため）。`,`${X} is defined further on: the built-in assembler takes it as 0 here (EQU, ORG and DS are worked out on its first pass).`),"ASM081","warning")}}catch(ee){if(!(ee instanceof A))throw ee;l(C.argsAt.end>C.argsAt.start?C.argsAt:C.whole,ee.message,ee.code),U.add(C)}}m=mr;let S=[];for(let C of a){let X=m,J=new Uint8Array(0),ee=z=>{let se=d.get(z);if(se===void 0)throw new A(`Undefined:${z}`,"ASM031");return se};try{switch(C.op){case"ORG":{if(U.has(C))break;let z=Nt(C.args[0],ee);if(z<m)throw new A(i(`ORG は戻れません: ${yt(z)} は ${yt(m)} より前です。`,`ORG cannot go back: ${yt(z)} is before ${yt(m)}.`)+q("QUESTIONABLE OPERAND (3)"),"ASM040");m=X=z;break}case"DS":case"DEFS":U.has(C)||(J=new Uint8Array(Nt(C.args[0],ee)));break;case"":case"EQU":case"END":break;default:J=Sr(C,m,ee,!0)}if(m+J.length>65536)throw new A(i("出力が 16 ビットアドレス空間（FFFFh）を超えています。","The output goes beyond the 16-bit address space (FFFFh)."),"ASM050")}catch(z){if(!(z instanceof A))throw z;J=new Uint8Array(0);let se=/^Undefined:(.+)$/.exec(z.message);if(se){let ye=se[1],Pe=C.argsAt,Ke=new RegExp(`(?<![A-Za-z0-9@?[\\]_])${ye.replace(/[[\]?]/g,"\\$&")}(?![A-Za-z0-9@?[\\]_])`,"i").exec(C.text.slice(C.argsAt.start));Ke&&(Pe={line:C.whole.line,start:C.argsAt.start+Ke.index,end:C.argsAt.start+Ke.index+ye.length}),l(Pe,i(`未定義のシンボル ${ye} です。`,`Undefined symbol ${ye}.`)+q("UNDEFINED SYMBOL"),"ASM031")}else U.has(C)||l(C.argsAt.end>C.argsAt.start?C.argsAt:C.whole,z.message,z.code)}S.push({s:C,address:X,data:J}),m+=J.length}let y=S.filter(C=>C.data.length>0),ae=y.length>0?y[0].address:Math.min(m,65535),Ae=y.length>0?y[y.length-1].address+y[y.length-1].data.length:ae,G=new Uint8Array(Ae-ae).fill(t.fill??0);for(let C of y)G.set(C.data,C.address-ae);o.sort((C,X)=>C.range.line-X.range.line||C.range.start-X.range.start);let he=y.map(C=>({file:n,line:C.s.index,address:C.address,length:C.data.length,code:!pr.has(C.s.op)})),H=new Map;for(let C of a)C.label!==void 0&&C.op!=="EQU"&&!g.has(C)&&d.has(C.label)&&H.set(C.label,d.get(C.label));let le=S.map(C=>({file:n,line:C.s.index,address:C.address,data:C.data}));return{issues:o,origin:ae,binary:G,symbols:new Map([...d].map(([C,X])=>[C,BigInt(X)])),lines:he,labels:H,listing:le,names:E,inputFiles:[n],run:y.length>0?ae:void 0,syntax:"builtin"}}var yt=e=>e.toString(16).toUpperCase().padStart(4,"0")+"H";var Js=new Set([".module",".title",".sbttl",".list",".nlist",".page",".optsdcc",".z80",".local",".msg",".globl"]),ei=new Set([".hd64",".z180",".ez80",".zxn",".r800",".r2k",".r3ka",".tlcs90"]),ti=new Set([".radix",".incbin",".setdp",".nval",".enabl",".dsabl",".bank",".define",".undefine",".3byte",".4byte",".quad",".narg",".nchr",".ntyp",".lohi",".hilo",".mdelete",".ifidn",".ifdif",".ifsame",".iftf",".ift",".iff",".msub"]),ni=new Set([".if",".ifne",".ifeq",".ifgt",".iflt",".ifge",".ifle",".ifdef",".ifndef",".ifb",".ifnb"]),ri=new Set(["A","B","C","D","E","H","L","I","R","AF","AF'","BC","DE","HL","SP","IX","IY","IXH","IXL","IYH","IYL","F"]),si=new Set(["NZ","Z","NC","C","PO","PE","P","M"]),ii=new Set(["IXH","IXL","IYH","IYL"]);var Dn=/^\d+\$$/,Tr=e=>{let t=e.replace(/\r\n?/g,`
`).split(`
`);return t.length>0&&t[t.length-1]===""&&t.pop(),t},Qn=class extends Error{};function Ir(e,t,n){let r=0,o=e,s=()=>{for(;r<o.length&&/\s/.test(o[r]);)r+=1},a=(U,g)=>{throw new A(i(U,g),"ASM010")},h=()=>{if(s(),r>=o.length)return a("式がありません。","An expression is missing.");let U=o[r];if(U==="("){r+=1;let m=d(0);return s(),o[r]!==")"&&a("')' がありません。","Missing ')'."),r+=1,m}if(U==="-")return r+=1,-h()|0;if(U==="+")return r+=1,h();if(U==="~")return r+=1,~h();if(U==="<")return r+=1,h()&255;if(U===">")return r+=1,h()>>8&255;if(U==="'"){r+1>=o.length&&a("' の後に文字がありません。","No character after '.");let m=o.charCodeAt(r+1)&255;return r+=2,o[r]==="'"&&(r+=1),m}if(U==='"'){r+2>=o.length&&a('" の後に 2 文字がありません。','No two characters after ".');let m=o.charCodeAt(r+1)&255|(o.charCodeAt(r+2)&255)<<8;return r+=3,o[r]==='"'&&(r+=1),m}if(/[0-9]/.test(U)){let m=/^(\d+\$)|^0[xXhH]([0-9A-Fa-f]+)|^0[bB]([01]+)|^0[oOqQ]([0-7]+)|^0[dD]([0-9]+)|^([0-9]+)(?![\w$])/.exec(o.slice(r));if(!m)return a(`数の書き方が違います: ${/^[\w$.]+/.exec(o.slice(r))?.[0]}`,`Not a number: ${/^[\w$.]+/.exec(o.slice(r))?.[0]}`);if(r+=m[0].length,m[1])return t(m[1]);let[S,y]=m[2]?[16,m[2]]:m[3]?[2,m[3]]:m[4]?[8,m[4]]:[10,m[5]??m[6]];return Number(BigInt.asIntN(32,BigInt(parseInt(y,S))))}let g=/^[A-Za-z_.$][\w.$]*/.exec(o.slice(r))?.[0];return g?(r+=g.length,g==="."?n:t(g)):a(`式に使えない文字です: ${U}`,`Character not allowed in an expression: ${U}`)},l=[["|"],["^"],["&"],["<<",">>"],["+","-"],["*","/","%"]],d=U=>{if(U>=l.length)return h();let g=d(U+1);for(;;){s();let m=l[U].find(y=>o.startsWith(y,r)&&!(y.length===1&&(y==="<"||y===">")));if(!m)return g;r+=m.length;let S=d(U+1);switch(m){case"|":g|=S;break;case"^":g^=S;break;case"&":g&=S;break;case"<<":g=g<<S;break;case">>":g=g>>S;break;case"+":g=g+S|0;break;case"-":g=g-S|0;break;case"*":g=Math.imul(g,S);break;case"/":S===0&&a("0 で割っています。","Division by zero."),g=Math.trunc(g/S)|0;break;case"%":S===0&&a("0 で割っています。","Division by zero."),g=g%S;break}}},E=d(0);return s(),r<o.length&&a(`式の後ろに余分なものがあります: ${o.slice(r)}`,`Unexpected text after the expression: ${o.slice(r)}`),E}function Mt(e){for(let t=0;t<e.length;t+=1)if(e[t]==="'")t+=e[t+2]==="'"?2:1;else if(e[t]==='"')t+=e[t+3]==='"'?3:2;else if(e[t]===";")return t;return-1}function xn(e,t=0){let n=[];if(!e.trim())return n;let r=0,o=0,s=a=>{let h=e.slice(o,a),l=h.length-h.trimStart().length;n.push({text:h.trim(),start:t+o+l,end:t+o+h.trimEnd().length})};for(let a=0;a<e.length;a+=1){let h=e[a];h==="'"?a+=e[a+2]==="'"?2:1:h==='"'?a+=e[a+3]==='"'?3:2:h==="("?r+=1:h===")"?r-=1:h===","&&r===0&&(s(a),o=a+1)}return s(e.length),n}function Dr(e){let t=e.trimStart();if(!t)throw new A(i("文字列がありません。","A string is missing."),"ASM021");let n=t[0],r=[],o=1;for(;o<t.length&&t[o]!==n;o+=1){let s=t.charCodeAt(o);if(t[o]==="\\"&&o+1<t.length){let a=t[++o],h={n:10,t:9,r:13,b:8,f:12,a:7,v:11,"\\":92,'"':34,"'":39};if(a in h)s=h[a];else if(/[xX]/.test(a)&&/[0-9A-Fa-f]/.test(t[o+1]??"")){let l=/^[0-9A-Fa-f]{1,2}/.exec(t.slice(o+1))[0];s=parseInt(l,16),o+=l.length}else if(/[0-7]/.test(a)){let l=/^[0-7]{1,3}/.exec(t.slice(o))[0];s=parseInt(l,8),o+=l.length-1}else s=t.charCodeAt(o)}s>127&&t[o-1]!=="\\"?r.push(...Buffer.from(t[o],"utf8")):r.push(s&255)}if(o>=t.length)throw new A(i(`文字列が ${n} で閉じていません。`,`The string is not closed with ${n}.`),"ASM010");return{bytes:r,rest:t.slice(o+1)}}var oi=new Set([".ascii",".str",".asciz",".strz",".ascis",".strs"]),ai=new Set([".include",".msg"]);function Ln(e){let t=[],n=0,r=()=>{for(;n<e.length&&/\s/.test(e[n]);)n+=1};for(r();;){let g=/^([A-Za-z_.$][\w.$]*|\d+\$)\s*(::?)(?![=])/.exec(e.slice(n));if(!g)break;t.push({name:g[1],global:g[2]==="::",start:n,end:n+g[1].length}),n+=g[0].length,r()}let o=/^([A-Za-z_.$][\w.$]*)(\s*)(==|=:|=|\.equ\b|\.gblequ\b|\.lclequ\b)/i.exec(e.slice(n));if(o){let g=n+o[0].length,m=Mt(e.slice(g)),S=m<0?e.slice(g):e.slice(g,g+m),y=S.length-S.trimStart().length;return{labels:t,assign:{name:o[1],kind:o[3].toLowerCase(),expr:S.trim(),start:n,end:n+o[1].length,exprStart:g+y},op:"",opText:"",opStart:n,opEnd:n,rest:"",restStart:g,restEnd:g+S.trimEnd().length}}let s=/^[^\s;]+/.exec(e.slice(n));if(!s||e[n]===";")return{labels:t,op:"",opText:"",opStart:n,opEnd:n,rest:"",restStart:n,restEnd:n};let a=s[0],h=n,l=n+a.length,d=a.toLowerCase(),E=e.slice(l);if(oi.has(d))try{let{rest:g}=Dr(E),m=Mt(g);m>=0&&(E=E.slice(0,E.length-g.length+m))}catch{}else if(ai.has(d)){let g=E.length-E.trimStart().length,m=E[g],S=m===void 0||m===";"?-1:E.indexOf(m==="<"?">":m,g+1),y=Mt(S<0?E:E.slice(S+1));y>=0&&(E=E.slice(0,S<0?y:S+1+y))}else{let g=Mt(E);g>=0&&(E=E.slice(0,g))}let U=E.length-E.trimStart().length;return{labels:t,op:d,opText:a,opStart:h,opEnd:l,rest:E.trim(),restStart:l+U,restEnd:l+E.trimEnd().length}}var Fr=e=>ri.has(e.toUpperCase().replace(/\s+/g,""))||si.has(e.toUpperCase());function hi(e,t,n){let r=e.toUpperCase(),o=["JP","CALL","JR","DJNZ"].includes(r),s=t.map((h,l)=>{let d=h.trim(),E=/^(.+?)\(\s*(i[xy])\s*\)$/i.exec(d);E&&!/^\(/.test(d)&&(d=`(${E[2]}+(${E[1].trim().replace(/^#/,"")}))`);let U=/^\(\s*#(.*)\)$/s.exec(d);U&&(d=`(${U[1]})`);let g=d.toUpperCase().replace(/\s+/g,"");if(!n&&ii.has(g))throw new A(i(`${d} は隠し命令です。使うには先に .allow_undocumented を書きます（sdasz80: <a> Invalid Addressing Mode）。`,`${d} is undocumented: write .allow_undocumented first (sdasz80: <a> Invalid Addressing Mode).`),"ASM021");if(d.startsWith("#")){if(o)throw new A(i(`${r} の飛び先には # を付けません: ${h.trim()}（sdasz80: <a> Invalid Addressing Mode）`,`${r} takes its target without '#': ${h.trim()} (sdasz80: <a> Invalid Addressing Mode)`),"ASM021");return d}if(d.startsWith("(")||Fr(d)||g==="AF'")return d;if(!(o||r==="RST"||r==="IM"||["BIT","SET","RES"].includes(r)&&l===0))throw new A(i(`値には # を付けます: #${d}（sdasz80: <a> Invalid Addressing Mode）`,`A value takes '#': #${d} (sdasz80: <a> Invalid Addressing Mode)`),"ASM021");return d});if(r==="EX"&&s.length===2&&s[0].toUpperCase()==="AF"&&s[1].toUpperCase()==="AF"&&(s[1]="AF'"),r==="JP"&&s.length===1&&/^(HL|IX|IY)$/i.test(s[0]))throw new A(i(`JP (${s[0]}) と書きます。`,`Write JP (${s[0]}).`),"ASM021");if(r==="SLL"&&!n)throw new A(i("SLL は隠し命令です。使うには先に .allow_undocumented を書きます（sdasz80: Undocumented instructions not enabled）。","SLL is undocumented: write .allow_undocumented first (sdasz80: Undocumented instructions not enabled)."),"ASM021");let a=h=>{throw new A(i(`sdasz80 にない形です: ${h}`,`sdasz80 has no such form: ${h}`),"ASM021")};return r==="IN"&&(s.length<=1||s[0].toUpperCase()==="F")&&a(`IN ${s.join(",")}`),r==="OUT"&&s.length===2&&/^\(\s*c\s*\)$/i.test(s[0])&&!Fr(s[1])&&a(`OUT ${s.join(",")}`),(["BIT","RES","SET"].includes(r)&&s.length>2||["RLC","RRC","RL","RR","SLA","SRA","SLL","SRL"].includes(r)&&s.length>1)&&a(`${r} ${s.join(",")}`),s}function li(e){let t=new Map,n=e??["-b","_CODE=0x100"];for(let r=0;r<n.length;r+=1){let o=n[r]==="-b"?n[r+1]:/^-b(.+)$/.exec(n[r])?.[1];n[r]==="-b"&&(r+=1);let s=o?/^\s*([\w.$]+)\s*=\s*(\S+)\s*$/.exec(o):null;if(s)try{t.set(s[1],Ir(s[2],()=>{throw new Qn},0)&65535)}catch{}}return t}function xr(e,t={}){let n=t.filePath?Fe(t.filePath):"<input>",r=li(t.linkOptions),o=new Set([n]),s=Tr(e),a=new Map,h=B=>{if(!a.has(B)){let D=t.host?.readText(B);a.set(B,D===void 0?void 0:Tr(D))}return a.get(B)},l=[...t.includeDirectories??[]],d=B=>{let D=B.replace(/\\/g,"/"),V=n==="<input>"?void 0:Dt(n);if(Un(D))return t.host?.readText(D)!==void 0?Fe(D):void 0;for(let c of[...V?[V]:[],...l]){let T=Fe(c,D);if(t.host?.readText(T)!==void 0)return T}},E=new Map,U=new Map,g=[],m=[],S=[],y=new Map,ae=new Map,Ae=new Map,G=!1;for(let B=0;;B+=1){let D=G||B===7,V=C(D);if(D){({issues:g,chunks:m,listing:S,symbols:y,labelSet:ae}=V);break}G=B>=1&&H(E,V.symbols)&&le(U,V.areas),E=V.symbols,U=V.areas}function he(B){return B.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}function H(B,D){return B.size===D.size&&[...B].every(([V,c])=>D.get(V)===c)}function le(B,D){return B.size===D.size&&[...B].every(([V,c])=>D.get(V)?.size===c.size&&D.get(V)?.base===c.base)}function C(B){let D=[],V=[],c=[],T=new Map,_=new Map,k=new Set,ie=new Map,Re=1e4,Ce=new Map,Ee=new Map,p=(f,u)=>{let w=U.get(f),N={name:f,abs:u,order:Ee.size,offset:0,size:0,base:u?0:w?.base??r.get(f)??0};return Ee.set(f,N),N},F=p("_CODE",!1),K=!1,W=0,ge=0,$e=0,Se=!1,I=()=>(F.abs?F.offset:F.base+F.offset)&65535,Q=(f,u,w,N,M,x="error")=>{if(!B)return;let $=(O,L,Y)=>({line:O,start:L,end:Math.max(L+1,Y)}),v=O=>O.length-O.trimStart().length,R=f.made?i(`（マクロ ${f.made} の中）`,` (in the macro ${f.made})`):"";if(f.via.length===0){let O=f.made?$(f.line,v(f.text),f.text.trimEnd().length):$(f.line,u,w);D.push({code:N,message:M+R,severity:x,range:O})}else{let O=f.via.map(Y=>Y.name).join(" > ")+`(${f.line+1}): `,L=f.made?$(f.line,v(f.text),f.text.trimEnd().length):$(f.line,u,w);D.push({code:N,message:O+M+R,severity:x,range:$(f.shown.line,v(f.shown.text),f.shown.text.trimEnd().length),origin:{file:f.file,range:L,message:M+R,via:f.via}})}},j=f=>Dn.test(f)?`${W}:${f}`:f,de=f=>{let u=T.get(j(f))??E.get(j(f));if(u!==void 0)return u;if(!B)return 0;throw new A(`Undefined:${f}`,"ASM031")},re=(f,u=I())=>Ir(f,de,u),Ge=(f,u,w,N,M)=>{if(!(u instanceof A))throw u;let x=/^Undefined:(.+)$/.exec(u.message);if(x){let $=x[1],v=new RegExp(`(?<![\\w.$])${he($)}(?![\\w.$])`).exec(M),R=v?M.indexOf(v[0]):-1,O=f.text.indexOf(M,Math.max(0,w-1)),L=R>=0&&O>=0?O+R:w;Q(f,L,R>=0&&O>=0?L+$.length:N,"ASM031",i(`${$} が決められていません（sdasz80: <u> undefined symbol）。`,`${$} is not defined (sdasz80: <u> undefined symbol).`))}else Q(f,w,N,u.code,u.message)},fn=(f,u,w)=>{let N=I(),M=Uint8Array.from(u.map(x=>x&255));(!f.made||M.length>0)&&c.push({place:f,address:N,data:M}),M.length>0&&V.push({place:f,address:N,data:M,code:w}),F.offset+=M.length,F.size=Math.max(F.size,F.abs?0:F.offset)},or=(f,u,w,N,M)=>{Dn.test(u)||(W+=1);let x=I(),$=j(u);if(k.has($)){Q(f,N,M,"ASM030",i(`ラベル ${u} が 2 回決められています（sdasz80: <m> multiple definitions）。`,`The label ${u} is defined twice (sdasz80: <m> multiple definitions).`));return}k.add($),T.set($,x),Dn.test(u)||(_.set(u,x),Ae.has(u.toUpperCase())||Ae.set(u.toUpperCase(),u)),w&&ie.set(u,f)},Rs=(f,u,w,N,M)=>{if(u===".ifdef"||u===".ifndef"){let $=w.trim(),v=T.has($)||!B&&E.has($);return u===".ifdef"?v:!v}if(u===".ifb"||u===".ifnb"){let $=w.trim()==="";return u===".ifb"?$:!$}let x=0;try{x=re(w)}catch($){return Ge(f,$,N.restStart,N.restEnd,w),!1}switch(u){case".ifeq":return x===0;case".ifgt":return x>0;case".iflt":return x<0;case".ifge":return x>=0;case".ifle":return x<=0;default:return x!==0}},ar=(f,u)=>{let w=1;for(let N=u;N<f.length;N+=1){let M=Ln(f[N].text).op;if([".macro",".rept",".irp",".irpc"].includes(M))w+=1;else if(M===".endm"&&--w===0)return{body:f.slice(u,N),next:N+1,closed:!0}}return{body:f.slice(u),next:f.length,closed:!1}},bt=(f,u,w,N)=>f.map(M=>{let x=M.text;for(let[$,v]of N)x=x.replace(new RegExp(`(?<![\\w.$])${he($)}(?![\\w.$])`,"g"),()=>v);return{...u,text:x,made:w}}),nt=(f,u)=>{if(Se)return;if(($e+=f.length)>2e5){Se=!0,f[0]&&Q(f[0],0,f[0].text.length,"ASM060",i("マクロや .rept、.irp の行が多すぎます（全部で 20 万行まで。くり返していませんか）。","Macros, .rept and .irp make too many lines (up to 200,000 in all; do they repeat?)."));return}if(u>32){Se=!0,f[0]&&Q(f[0],0,f[0].text.length,"ASM060",i("マクロや .include が深すぎます（くり返していませんか）。","Macros or .include go too deep (do they repeat?)."));return}let w=[],N=()=>w.every(M=>M.active);for(let M=0;M<f.length;M+=1){let x=f[M],$;try{$=Ln(x.text)}catch(R){Ge(x,R,0,x.text.length,x.text);continue}let v=$.op;if(ni.has(v)){let R=N(),O=R&&Rs(x,v,$.rest,$);w.push({active:O,taken:O,outer:R});continue}if(v===".else"){let R=w[w.length-1];if(!R){Q(x,$.opStart,$.opEnd,"ASM020",i(".if のない .else です（sdasz80: <i>）。",".else without .if (sdasz80: <i>)."));continue}R.active=R.outer&&!R.taken,R.taken=!0;continue}if(v===".endif"){w.pop()||Q(x,$.opStart,$.opEnd,"ASM020",i(".if のない .endif です（sdasz80: <i>）。",".endif without .if (sdasz80: <i>)."));continue}if(!N()){[".macro",".rept",".irp",".irpc"].includes(v)&&(M=ar(f,M+1).next-1);continue}if([".macro",".rept",".irp",".irpc"].includes(v)){let{body:R,next:O,closed:L}=ar(f,M+1);L||Q(x,$.opStart,$.opEnd,"ASM020",i(`${v} に .endm がありません。`,`${v} has no .endm.`)),M=O-1;for(let oe of $.labels)or(x,oe.name,oe.global,oe.start,oe.end);let Y=xn($.rest,$.restStart);if(v===".macro"){let[oe,...Ne]=Y.length>0?[...Y[0].text.split(/\s+/),...Y.slice(1).map(ve=>ve.text)]:[];if(!oe){Q(x,$.opStart,$.opEnd,"ASM021",i(".macro に名前がありません。",".macro has no name."));continue}let Tt=Ne.filter(ve=>ve);Ce.set(oe.toLowerCase(),{name:oe,params:Tt.map(ve=>ve.replace(/^\?/,"")),local:new Set(Tt.filter(ve=>ve.startsWith("?")).map(ve=>ve.slice(1))),body:R});continue}if(v===".rept"){let oe=0;try{oe=re($.rest)}catch(Ne){Ge(x,Ne,$.restStart,$.restEnd,$.rest);continue}if(oe>65536||(ge+=Math.max(oe,0))>1e6){Ge(x,new A(i(`.rept の回数が多すぎます（${oe} 回。全部で 100 万回まで）。`,`.rept repeats too many times (${oe}; up to a million in all).`),"ASM040"),$.restStart,$.restEnd,$.rest);continue}for(let Ne=0;Ne<oe;Ne+=1)nt(bt(R,x,".rept",new Map),u+1);continue}let We=Y[0]?.text??"";if(v===".irp")for(let oe of Y.slice(1))nt(bt(R,x,".irp",new Map([[We,oe.text]])),u+1);else for(let oe of Y[1]?.text??"")nt(bt(R,x,".irpc",new Map([[We,oe]])),u+1);continue}if(v===".endm"){Q(x,$.opStart,$.opEnd,"ASM020",i(".macro のない .endm です。",".endm without .macro."));continue}if(v===".mexit")return;hr(x,$,u)}if(w.length>0&&f[f.length-1]&&u===0){let M=f[f.length-1];Q(M,0,M.text.length,"ASM020",i(".if に .endif がありません（sdasz80: <i>）。",".if has no .endif (sdasz80: <i>)."))}},hr=(f,u,w)=>{for(let $ of u.labels)or(f,$.name,$.global,$.start,$.end);if(u.assign){let $=u.assign;try{let v=re($.expr);T.set($.name,v),Ae.has($.name.toUpperCase())||Ae.set($.name.toUpperCase(),$.name),($.kind==="=="||$.kind===".gblequ")&&ie.set($.name,f)}catch(v){Ge(f,v,$.exprStart,u.restEnd,$.expr),T.set($.name,0)}c.push({place:f,address:I(),data:new Uint8Array(0)});return}let N=u.op;if(!N){u.labels.length>0&&c.push({place:f,address:I(),data:new Uint8Array(0)});return}let M=xn(u.rest,u.restStart),x=()=>[u.restStart>u.opEnd?u.restStart:u.opStart,u.restEnd>u.restStart?u.restEnd:u.opEnd];try{if(N.startsWith("."))Bs(f,u,N,M,w);else{let $=Ce.get(N);if($){let L=new Map;$.params.forEach((Y,We)=>L.set(Y,M[We]?.text||($.local.has(Y)?`${Re++}$`:""))),M.length>$.params.length&&Q(f,u.restStart,u.restEnd,"ASM021",i(`マクロ ${$.name} の引数が多すぎます（${$.params.length} 個まで）。`,`Too many arguments for the macro ${$.name} (up to ${$.params.length}).`),"warning"),nt(bt($.body,f,$.name,L),w+1);return}if(!rt.has(N.toUpperCase())||N.toUpperCase()==="SL1")throw new A(i(`知らない命令です: ${u.opText}（sdasz80: <o> mnemonic error）`,`Unknown instruction: ${u.opText} (sdasz80: <o> mnemonic error)`),"ASM020");let v=hi(N,M.map(L=>L.text),K),R=I(),O;try{O=new He(L=>BigInt(re(L,R)),R,!0).encode(N,v)}catch(L){if(!(L instanceof A)||L.code!=="ASM040"||["JR","DJNZ","RST","IM","BIT","SET","RES"].includes(N.toUpperCase()))throw L;O=new He(Y=>BigInt(re(Y,R)),R,!1).encode(N,v),Q(f,...x(),"ASM040",L.message+i("（sdasz80 は下位のビットだけを使います）"," (sdasz80 takes the low bits only)"),"warning")}fn(f,O,!0)}}catch($){if(!($ instanceof A))throw $;Ge(f,$,...x(),u.rest||u.opText)}},Bs=(f,u,w,N,M)=>{let x=()=>{if(N.length!==1||!N[0].text)throw new A(i(`${u.opText} には値を 1 つ書きます。`,`${u.opText} takes one value.`),"ASM021");return N[0].text},$=R=>{if(N.length===0||N.some(L=>!L.text))throw new A(i(`${u.opText} の値がありません。`,`${u.opText} is missing a value.`),"ASM021");let O=[];for(let L of N){let Y=0;try{Y=re(L.text,I()+O.length)}catch(We){Ge(f,We,L.start,L.end,L.text)}R===1&&(Y<-128||Y>255)&&Q(f,L.start,L.end,"ASM040",i(`値 ${Y} が 1 バイトに入りません（sdasz80 は下位 8 ビットを使います）。`,`The value ${Y} does not fit in a byte (sdasz80 takes the low 8 bits).`),"warning"),R===2&&(Y<-32768||Y>65535)&&Q(f,L.start,L.end,"ASM040",i(`値 ${Y} が 2 バイトに入りません（sdasz80 は下位 16 ビットを使います）。`,`The value ${Y} does not fit in a word (sdasz80 takes the low 16 bits).`),"warning"),O.push(Y&255),R===2&&O.push(Y>>8&255)}fn(f,O,!1)},v=R=>{if(R<0)throw new A(i(`大きさが負です: ${R}`,`A negative size: ${R}`),"ASM040");c.push({place:f,address:I(),data:new Uint8Array(0)}),F.offset+=R,F.size=Math.max(F.size,F.abs?0:F.offset)};switch(w){case".db":case".byte":case".fcb":$(1);return;case".dw":case".word":case".fdb":$(2);return;case".ds":case".blkb":case".rmb":v(re(x()));return;case".blkw":v(2*re(x()));return;case".ascii":case".str":case".asciz":case".strz":case".ascis":case".strs":{let{bytes:R,rest:O}=Dr(f.text.slice(u.opEnd));O.trim()&&!O.trim().startsWith(";")&&Q(f,u.restStart,u.restEnd,"ASM021",i(`文字列の後ろに余分なものがあります: ${O.trim()}`,`Unexpected text after the string: ${O.trim()}`)),(w===".ascis"||w===".strs")&&R.length>0&&(R[R.length-1]|=128),(w===".asciz"||w===".strz")&&R.push(0),fn(f,R,!1);return}case".even":case".odd":case".bndry":{let R=w===".bndry"?re(x()):2;if(R<=0)throw new A(i(".bndry には 1 以上を書きます。",".bndry takes 1 or more."),"ASM040");let L=(((w===".odd"?1:0)-F.offset)%R+R)%R;w===".bndry"&&(L=(R-F.offset%R)%R),v(L);return}case".org":{if(!F.abs)throw new A(i(".org は (ABS) の区域だけで使えます（sdasz80: <o> .org in REL area）。.area 名前 (ABS) の後に書きます。",".org is only for an (ABS) area (sdasz80: <o> .org in REL area): write it after .area NAME (ABS)."),"ASM020");c.push({place:f,address:I(),data:new Uint8Array(0)}),F.offset=re(x())&65535;return}case".area":{let R=/^([A-Za-z_.$][\w.$]*)\s*(?:\(([^)]*)\))?\s*$/.exec(u.rest);if(!R)throw new A(i(".area には区域の名前を書きます。",".area takes an area's name."),"ASM021");let O=/\bABS\b/i.test(R[2]??"");F=Ee.get(R[1])??p(R[1],O),c.push({place:f,address:I(),data:new Uint8Array(0)});return}case".include":{let R=/^(?:"([^"]*)"|<([^>]*)>|'([^']*)'|(\S+))$/.exec(u.rest),O=R?R[1]??R[2]??R[3]??R[4]:void 0;if(!O)throw new A(i(".include にはファイル名を書きます。",".include takes a file name."),"ASM021");if(!t.host||n==="<input>"){Q(f,u.opStart,u.restEnd,"ASM060",i(".include を読むにはファイルを保存してください。","Save the file to read .include."),"warning");return}let L=d(O),Y=L?h(L):void 0;if(!L||!Y)throw new A(i(`ファイルが見つかりません: ${O}（sdasz80: <i> .include file error）`,`File not found: ${O} (sdasz80: <i> .include file error)`),"ASM060");if(f.via.some(Ne=>Ne.file===L)||L===n)throw new A(i(`.include がくり返しています: ${O}`,`Recursive .include: ${O}`),"ASM060");o.add(L);let We={file:f.file,range:{line:f.line,start:u.restStart,end:Math.max(u.restStart+1,u.restEnd)},name:O},oe=f.via.length===0?{line:f.line,text:f.text}:f.shown;nt(Y.map((Ne,Tt)=>({file:L,line:Tt,text:Ne,shown:oe,via:[...f.via,We]})),M+1);return}case".iif":{let R=xn(u.rest,u.restStart);if(R.length<2)throw new A(i(".iif 値, 文 と書きます。","Write .iif value, statement."),"ASM021");let O=0;try{O=re(R[0].text)}catch(L){Ge(f,L,R[0].start,R[0].end,R[0].text);return}if(O!==0){let L=f.text.slice(R[1].start);hr({...f,text:L},Ln(L),M)}return}case".allow_undocumented":K=!0;return;case".error":throw new A(i(`.error: ${u.rest}`,`.error: ${u.rest}`),"ASM020");case".equ":case".gblequ":case".lclequ":throw new A(i(`名前 ${u.opText} 値 と書きます。`,`Write NAME ${u.opText} value.`),"ASM021");default:if(Js.has(w))return;if(ei.has(w)){Q(f,u.opStart,u.opEnd,"ASM090",i(`${u.opText} の後の命令は Z80 として調べます（PC-G850 は Z80 です）。`,`The instructions after ${u.opText} are checked as Z80 (the PC-G850 is a Z80).`),"information");return}if(ti.has(w)){Q(f,u.opStart,u.opEnd,"ASM090",i(`${u.opText} はエディタの検査では扱いません。sdasz80 では使えます（F5 で組むと確かめられます）。`,`The editor's check does not follow ${u.opText}; sdasz80 takes it (F5 builds with it).`),"information");return}throw new A(i(`知らない疑似命令です: ${u.opText}（sdasz80: <o> directive error）`,`Unknown directive: ${u.opText} (sdasz80: <o> directive error)`),"ASM020")}};nt(s.map((f,u)=>({file:n,line:u,text:f,shown:{line:u,text:f},via:[]})),0);let lr=0;for(let f of[...Ee.values()].filter(u=>!u.abs).sort((u,w)=>u.order-w.order))f.base=r.get(f.name)??lr,lr=f.base+f.size;if(B)for(let[f,u]of ie)T.has(f)||Q(u,0,u.text.length,"ASM031",i(`${f} が決められていません（リンカ: Undefined Global）。`,`${f} is not defined (the linker: Undefined Global).`));return{issues:D,chunks:V,listing:c,symbols:T,labelSet:_,areas:Ee}}g.sort((B,D)=>B.range.line-D.range.line||B.range.start-D.range.start);let X=m.length>0?m.reduce((B,D)=>Math.min(B,D.address),65535):256,J=m.length>0?m.reduce((B,D)=>Math.max(B,D.address+D.data.length),0):X,ee=new Uint8Array(Math.max(0,J-X)).fill(t.fill??0),z=new Uint8Array(ee.length);for(let B of m){let D=!1;for(let V=0;V<B.data.length;V+=1){let c=B.address+V-X;if(z[c]&&!D){D=!0;let T=B.place.via.length===0?B.place.line:B.place.shown.line;g.push({code:"ASM050",message:i(`出力が重なっています: ${(B.address+V).toString(16).toUpperCase().padStart(4,"0")}h（区域の置き場所を確かめてください）`,`Output overlaps at ${(B.address+V).toString(16).toUpperCase().padStart(4,"0")}h (check where the areas go)`),severity:"error",range:{line:T,start:0,end:1}})}z[c]=1,ee[c]=B.data[V]}}let se=[];for(let B of m){let D=se[se.length-1];B.place.made&&D&&D.file===B.place.file&&D.line===B.place.line&&D.address+D.length===B.address?se[se.length-1]={...D,length:D.length+B.data.length,code:D.code||B.code}:se.push({file:B.place.file,line:B.place.line,address:B.address,length:B.data.length,code:B.code})}let ye=new Map;for(let[B,D]of ae)ye.set(B.toUpperCase(),D);let Pe=new Map;for(let[B,D]of y)/^\d+:/.test(B)||Pe.set(B.toUpperCase(),BigInt(D));let Ke=S.filter(B=>!B.place.made||B.data.length>0).map(B=>({file:B.place.file,line:B.place.line,address:B.address,data:B.data}));return{issues:g,origin:X,binary:ee,symbols:Pe,lines:se,labels:ye,names:Ae,listing:Ke,inputFiles:[...o],syntax:"sdas"}}var Lr=e=>gr.includes(e.toUpperCase());var yn=new Set(["ORG","EQU","DB","DEFB","DEFM","BYTE","DW","DEFW","WORD","DS","DEFS","SPACE","ALIGN","INCLUDE","INCBIN","END","ASSERT"]),Qr=/^[A-Za-z_.][A-Za-z_0-9.]*$/;function yr(e,t,n,r,o){if(!o)return{line:t,start:n,end:r};let{line:s,start:a,end:h}=o.shown;return{line:s,start:a,end:h,inner:{file:e,line:t,start:n,end:r,via:o.via}}}var Nn=e=>({line:e.line,start:e.start,end:Math.max(e.start+1,e.end)});function me(e,t,n,r,o=""){let s={code:e,message:o+t,severity:n,range:Nn(r)};return r.inner?{...s,origin:{file:r.inner.file,range:Nn(r.inner),message:t,via:r.inner.via}}:s}function di(e,t,n,r,o){let s=ur(e),a=s.trimEnd(),h=(G,he)=>yr(t,r,G,he,o),l=a.length-a.trimStart().length,d=h(l,a.length),E=a.slice(l),U,g=h(l,l),m=/^([A-Za-z_.][A-Za-z_0-9.]*)\s*:/.exec(E);if(m){U=m[1],g=h(l,l+U.length);let G=E.slice(m[0].length);l+=m[0].length+(G.length-G.trimStart().length),E=G.trimStart()}else{let G=/^([A-Za-z_.][A-Za-z_0-9.]*)\s+(?:\.?EQU\b|=)\s*(.*)$/i.exec(E);if(G){let he=G[1],H=E.slice(he.length),le=l+he.length+(H.length-H.trimStart().length),C=l+E.length-G[2].length;return{file:t,sourceLine:r,where:n,text:s,label:he,op:"EQU",args:[G[2]],argsColumn:C,whole:d,labelAt:h(l,l+he.length),opAt:h(le,C),argsAt:h(C,a.length)}}}if(E.length===0)return{file:t,sourceLine:r,where:n,text:s,label:U,op:"",args:[],argsColumn:l,whole:d,labelAt:g,opAt:h(l,l),argsAt:h(l,l)};let S=0;for(;S<E.length&&!/\s/.test(E[S]);)S+=1;let y=E.slice(0,S).toUpperCase();y.startsWith(".")&&yn.has(y.slice(1))&&(y=y.slice(1));let ae=E.slice(S),Ae=l+S+(ae.length-ae.trimStart().length);return{file:t,sourceLine:r,where:n,text:s,label:U,op:y,args:Ar(ae),argsColumn:Ae,whole:d,labelAt:g,opAt:h(l,l+S),argsAt:h(Ae,a.length)}}function wr(e,t,n){let r=n.host;if(!r)return;let o=e.replace(/\\/g,"/"),s=[Fe(Dt(t),o),...(n.includeDirectories??[]).map(a=>Fe(a,o))];for(let a of s)if(r.readText(a)!==void 0)return Fe(a)}var Pt=class extends Error{constructor(n){super(n);this.needed=n}};function Nr(e,t={}){if(t.syntax!==void 0&&t.syntax!=="g850asm"){let c=Br(e,t.syntax,t.filePath).syntax;if(c==="builtin")return br(e,t);if(c==="sdas")return xr(e,t)}let n=[],r=[],o=t.filePath?Fe(t.filePath):"<input>",s=new Set([o]),a=new Set([o]),h=!1,l=(c,T,_,k)=>{let ie=c.replace(/\r\n/g,`
`).replace(/\r/g,`
`).split(`
`);for(let Re=0;Re<ie.length&&!h;Re+=1){let Ce=ie[Re],Ee=_?`${_}(${Re+1}): `:"",p=yr(T,Re,Ce.length-Ce.trimStart().length,Ce.trimEnd().length,k),F;try{F=di(Ce,T,_,Re,k)}catch(K){if(!(K instanceof A))throw K;n.push(me(K.code,K.message,"error",p,Ee));let W=/^\s*([A-Za-z_.][A-Za-z_0-9.]*)\s*:/.exec(Ce)?.[1];W&&r.push({file:T,sourceLine:Re,where:_,text:Ce,label:W,op:"",args:[],argsColumn:Ce.length,whole:p,labelAt:p,opAt:p,argsAt:p});continue}if(F.op==="INCLUDE"){if(F.args.length!==1){n.push(me("ASM021",i("INCLUDE にはファイル名を 1 つ指定します。","INCLUDE takes one file name."),"error",F.whole,Ee));continue}if(F.label!==void 0){n.push(me("ASM020",i("INCLUDE にラベルは付けられません。","INCLUDE cannot have a label."),"error",F.labelAt,Ee));continue}let K;try{K=Bn(F.args[0])}catch(j){if(!(j instanceof A))throw j;n.push(me(j.code,j.message,"error",F.argsAt,Ee));continue}if(!t.host||!t.filePath){n.push(me("ASM060",i("INCLUDE を解決するにはファイルを保存してください。","Save the file to resolve INCLUDE."),"warning",F.whole,Ee));continue}let W=wr(K,T,t);if(W===void 0){n.push(me("ASM060",i(`ファイルが見つかりません: ${K}`,`File not found: ${K}`),"error",F.argsAt,Ee));continue}if(s.size>=64||s.has(W)){n.push(me("ASM060",i(`INCLUDE が再帰しています: ${K}`,`Recursive INCLUDE: ${K}`),"error",F.argsAt,Ee));continue}s.add(W),a.add(W);let{line:ge,start:$e,end:Se,inner:I}=F.whole,Q={file:T,range:Nn(I??F.whole),name:K};try{l(t.host.readText(W)??"",W,_?`${_} > ${K}`:K,{shown:k?.shown??{line:ge,start:$e,end:Se},via:[...k?.via??[],Q]})}finally{s.delete(W)}continue}r.push(F),F.op==="END"&&(h=!0)}};l(e,o,"");let d={line:0,start:0,end:1},E=new Map;for(let[c,T]of Object.entries(t.defines??{})){if(!Qr.test(c)||Lr(c)){n.push(me("ASM030",i(`設定 pcG850.asm.defines のシンボル名 ${c} が不正です。`,`Invalid symbol name ${c} in the setting pcG850.asm.defines.`),"error",d));continue}if(typeof T!="number"||!Number.isFinite(T)){n.push(me("ASM030",i(`設定 pcG850.asm.defines の ${c} の値は数にしてください。`,`The value of ${c} in the setting pcG850.asm.defines must be a number.`),"error",d));continue}E.set(c.toUpperCase(),BigInt(Math.trunc(T)))}let U=new Set(E.keys()),g=new Set,m=new Set;for(let c of r){let T=c.where?`${c.where}: `:"";if(c.label!==void 0){let _=c.label.toUpperCase();Lr(_)?(n.push(me("ASM030",i(`レジスタの名前はシンボルにできません: ${c.label}`,`The name of a register is not a symbol: ${c.label}`),"error",c.labelAt,T)),g.add(c)):U.has(_)?(n.push(me("ASM030",i(`シンボル ${c.label} が重複しています。`,`Duplicate symbol ${c.label}.`),"error",c.labelAt,T)),g.add(c),m.add(c)):U.add(_)}if(c.op==="EQU"&&c.label===void 0&&(n.push(me("ASM032",i("EQU にはラベルが必要です。","EQU needs a label."),"error",c.opAt,T)),g.add(c)),c.op!==""&&c.op!=="EQU"&&!yn.has(c.op)&&!rt.has(c.op)){let _=c.args.length===0&&c.label===void 0&&Qr.test(c.op)?i("ラベルには末尾に ':' を付けます。"," A label ends with ':'."):"";n.push(me("ASM020",i(`Z80 にない命令または疑似命令 '${c.op}' です。`,`'${c.op}' is not a Z80 instruction or directive.`)+_,"error",c.opAt,T)),g.add(c)}}let S=new Map;r.forEach((c,T)=>{c.op==="EQU"&&c.label!==void 0&&!g.has(c)&&S.set(c.label.toUpperCase(),{s:c,i:T})});let y=new Set,ae=(c,T)=>{if(y.has(c))return;y.add(c);let _=c.where?`${c.where}: `:"",k=c.argsAt.end>c.argsAt.start?c.argsAt:c.whole,ie=T.message,Re=/^Undefined:(.+)$/.exec(ie);if(Re){let Ce=Re[1];ie=i(`未定義のシンボル ${Ce} です。`,`Undefined symbol ${Ce}.`);let Ee=Ce.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),p=new RegExp(`(?<![A-Za-z_0-9.])${Ee}(?![A-Za-z_0-9.])`,"i").exec(c.text.slice(c.argsColumn));if(p){let F=c.argsColumn+p.index,K=F+Ce.length;c.where?k.inner&&(k={...k,inner:{...k.inner,start:F,end:K}}):k={line:c.whole.line,start:F,end:K}}}n.push(me(T.code,ie,"error",k,_))},Ae=(c,T)=>{let _=c.where?`${c.where}: `:"",k=T.message,ie=/^Undefined:(.+)$/.exec(k);ie&&(k=i(`未定義のシンボル ${ie[1]} です。`,`Undefined symbol ${ie[1]}.`)),n.push(me(T.code,k+i("（END の番地は、実行する番地と、--start-record の開始番地のレコードに使います）"," (The address of END is where to run, and the start record of --start-record.)"),"warning",c.argsAt.end>c.argsAt.start?c.argsAt:c.whole,_))},G=new Map(E),he=[],H=new Map(E),le=[],C=!1,X=0,J,ee=new Map;for(let c=0;c<65;c+=1){let T=C;H=new Map(E),le=[];let _=[],k=t.origin??0;J=void 0;let ie=new Map,Re=p=>{let F=p.toUpperCase(),K=ie.get(F);if(K!==void 0)return K;if(S.has(F))throw new Pt(p);let W=G.get(F);if(W===void 0)throw new A(`Undefined:${p}`,"ASM031");return W},Ce=p=>{if(!S.has(p.toUpperCase())||ie.has(p.toUpperCase()))return Re(p);let F=[p.toUpperCase()],K=new Set(F);for(;F.length>0;){let W=F[F.length-1],ge=S.get(W);if(ge.s.args.length!==1)throw new A(i("EQU には式を 1 つ指定します。","EQU takes one expression."),"ASM021");try{ie.set(W,xt(ge.s.args[0],Re,he[ge.i]?.[0]??0)),F.pop(),K.delete(W)}catch($e){if(!($e instanceof Pt))throw $e;let Se=$e.needed.toUpperCase();if(K.has(Se))throw new A(i(`EQU の定義が循環しています: ${$e.needed}`,`Circular EQU definition: ${$e.needed}`),"ASM032");F.push(Se),K.add(Se)}}return ie.get(p.toUpperCase())};if(r.forEach((p,F)=>{let K=k,W=new Uint8Array(0);try{if(g.has(p))throw p.label!==void 0&&p.op!=="EQU"&&!m.has(p)&&H.set(p.label.toUpperCase(),BigInt(k)),new A("","ASM000");let ge=I=>{let Q=j=>{if(T)return Ce(j);let de=j.toUpperCase(),re=H.get(de)??G.get(de);return re!==void 0?re:0n};try{return xt(I,Q,k)}catch(j){if(j instanceof Ye&&!T)return 0n;throw j}},$e=(I,Q,j)=>{let de=ge(I);if(de<BigInt(Q)||de>BigInt(j)){if(T)throw new A(i(`値 ${de} が ${Q}～${j} の範囲外です。`,`The value ${de} is outside ${Q} to ${j}.`),"ASM040");return Q}return Number(de)},Se=(I,Q=I)=>{if(p.args.length<I||p.args.length>Q)throw new A(i(`${p.op} のオペランドは ${I===Q?String(I):`${I}～${Q}`} 個です。`,`${p.op} takes ${I===Q?String(I):`${I} to ${Q}`} operand${Q===1?"":"s"}.`),"ASM021")};switch(p.label!==void 0&&p.op!=="EQU"&&H.set(p.label.toUpperCase(),BigInt(k)),p.op){case"":break;case"EQU":Se(1),H.set(p.label.toUpperCase(),ge(p.args[0]));break;case"ORG":Se(1),k=$e(p.args[0],0,65535),K=k;break;case"DB":case"DEFB":case"DEFM":case"BYTE":case"DW":case"DEFW":case"WORD":{if(p.args.length===0)throw new A(i(`${p.op} にはデータが必要です。`,`${p.op} needs data.`),"ASM021");let I=["DW","DEFW","WORD"].includes(p.op)?2:1,Q=[];for(let j of p.args)if(j.startsWith('"')){if(I!==1)throw new A(i("文字列は DB でのみ使用できます。","Strings are allowed in DB only."),"ASM020");for(let de of Rn(j))Q.push(de.charCodeAt(0))}else{let de=$e(j,-(1<<I*8-1),(1<<I*8)-1);for(let re=0;re<I;re+=1)Q.push(de>>8*re&255)}W=Uint8Array.from(Q);break}case"DS":case"DEFS":case"SPACE":case"ALIGN":{Se(1,2);let I=$e(p.args[0],p.op==="ALIGN"?1:0,65536);p.op==="ALIGN"&&(I=(I-k%I)%I);let Q=p.args.length===2?$e(p.args[1],0,255):t.fill??0;W=new Uint8Array(I).fill(Q);break}case"INCBIN":{Se(1,3);let I=ee.get(p);if(I===void 0){let de=Bn(p.args[0]);if(!t.host||!t.filePath)throw new A(i("INCBIN を解決するにはファイルを保存してください。","Save the file to resolve INCBIN."),"ASM060");let re=wr(de,p.file,t);if(I=re===void 0?void 0:t.host.readBinary(re),I===void 0)throw new A(i(`ファイルが見つかりません: ${de}`,`File not found: ${de}`),"ASM060");if(I.length>65536)throw new A(i(`INCBIN のファイルが 64 KiB より大きいです: ${de}`,`INCBIN file is larger than 64 KiB: ${de}`),"ASM060");ee.set(p,I),a.add(re)}let Q=p.args.length>=2?$e(p.args[1],0,I.length):0,j=p.args.length>=3?$e(p.args[2],0,I.length-Q):I.length-Q;W=I.slice(Q,Q+j);break}case"ASSERT":if(Se(1),ge(p.args[0])===0n&&T)throw new A(i("ASSERT が成立しません。","ASSERT failed."),"ASM070");break;case"END":if(Se(0,1),p.args.length===1)try{J=$e(p.args[0],0,65535)}catch(I){if(!(I instanceof A))throw I;T&&Ae(p,I)}break;default:W=Uint8Array.from(new He(ge,k,T).encode(p.op,p.args));break}if(k+W.length>(T?65536:131072))throw new A(i("出力が 16 ビットアドレス空間（FFFFh）を超えています。","The output goes beyond the 16-bit address space (FFFFh)."),"ASM050")}catch(ge){if(!(ge instanceof A))throw ge;T&&ge.code!=="ASM000"&&ae(p,ge),W=new Uint8Array(T?he[F]?.[1]??0:0)}le.push({s:p,address:K,data:W}),_.push([K,W.length]),k+=W.length}),X=k,T)break;let Ee=he.length===_.length&&he.every((p,F)=>p[0]===_[F][0]&&p[1]===_[F][1])&&G.size===H.size&&[...G].every(([p,F])=>H.get(p)===F);if(C=Ee,!Ee&&c===63){n.push(me("ASM001",i("アドレス配置が収束しません（EQU/ORG の循環など）。","Addresses do not settle (a circular EQU or ORG, for example)."),"error",d));break}G=H,he=_}let z=le.filter(c=>c.data.length!==0),se=Math.min(X,65535),ye=se;z.length>0&&(se=z.reduce((c,T)=>Math.min(c,T.address),Number.MAX_SAFE_INTEGER),ye=z.reduce((c,T)=>Math.max(c,T.address+T.data.length),0));let Pe=new Uint8Array(ye-se).fill(t.fill??0),Ke=new Uint8Array(Pe.length);for(let c of z){let T=!1;for(let _=0;_<c.data.length;_+=1){let k=c.address+_-se;if(Ke[k]){if(!T){let ie=c.s.where?`${c.s.where}: `:"";n.push(me("ASM050",i(`出力が重複しています: ${(c.address+_).toString(16).toUpperCase().padStart(4,"0")}h`,`Output overlaps at ${(c.address+_).toString(16).toUpperCase().padStart(4,"0")}h`),"error",c.s.whole,ie)),T=!0}continue}Ke[k]=1,Pe[k]=c.data[_]}}n.sort((c,T)=>c.range.line-T.range.line||c.range.start-T.range.start);let B=z.map(c=>({file:c.s.file,line:c.s.sourceLine,address:c.address,length:c.data.length,code:!yn.has(c.s.op)})),D=new Map;for(let c of le)c.s.label!==void 0&&c.s.op!=="EQU"&&D.set(c.s.label.toUpperCase(),Number(H.get(c.s.label.toUpperCase())??BigInt(c.address)));let V=new Map;for(let c of[...Object.keys(t.defines??{}),...le.flatMap(T=>T.s.label===void 0?[]:[T.s.label])])V.has(c.toUpperCase())||V.set(c.toUpperCase(),c);return{issues:n,origin:se,binary:Pe,symbols:H,lines:B,labels:D,names:V,listing:le.map(c=>({file:c.s.file,line:c.s.sourceLine,address:c.address,data:c.data})),inputFiles:[...a],run:J}}var Or=`; e200.inc: PC-E200 / E220 の ROM の呼び出し口、ワークエリア、I/O ポート、液晶の命令の名前です（EQU だけ）
;
; 使い方:  INCLUDE "e200.inc"   （g850.inc と hardware.inc の代わりに使う。一緒には INCLUDE しない）
;
;           INCLUDE "e200.inc"
;           ORG   0100H
;           LD    HL,msg
;           LD    B,5
;           LD    DE,0000H          ; D = 行（0〜3）、E = 桁（0〜23）
;           CALL  PRINT
;           RET
;   msg:    DB    "HELLO"
;
; - PC-E200 の ROM（5 頁）と PC-E220 の ROM（8 頁）を読み、エミュレータ（pokecom-g850 と g850dbg）で
;   呼んで確かめた名前だけを入れました。確かめ方は docs/design/10_EXTENSION_INCLUDE_FILES.md §10.12 と、
;   拡張のテスト「include files」の「e200.inc and g815.inc」にあります。
; - 呼び出し口の表（頁 0 の BC00h〜BFFFh）は PC-G850 と同じ並びで、同じ番地・同じ働きのものは
;   g850.inc と同じ名前です。行き先の番地は G850 と違います（表を通して呼べば気にしなくてよい）。
; - 液晶は 24 桁 × 4 行の字の升（1 字 5 × 7 点）で、PC-G850 の 144 × 48 点の液晶とは命令も並びも違います。
;   液晶の命令（ポート 58h）は PC-G850 のもの（ポート 40h）と違うので、hardware.inc は使えません。
; - 「入」は呼ぶときに入れておくもの、「出」は戻ったときの値です。

;=====================================================================
; 1. ROM の呼び出し口（頁 0 の BC00h〜BFFFh）
;=====================================================================

; 文字と画面
PUTCHRX      EQU $BE5F  ; 1 文字表示（文字コード 10h からをフォントで出す）
                        ;   入 A = 文字、D = 行（0〜3）、E = 桁（0〜23）
PUTCHR       EQU $BE62  ; 1 文字表示（20h 未満と F8h 以上は空白）。カーソルは動かない
                        ;   入 A = 文字、D = 行（0〜3）、E = 桁（0〜23）
                        ;   出 無し。DE は残る
PRINT        EQU $BFF1  ; 文字列を表示。右端で次の行へ、右下を越えると 1 行スクロール
                        ;   入 HL = 文字列、B = 文字数（0 で 256）、D = 行、E = 桁
                        ;   出 HL = 最後の文字の番地、DE = 最後の文字の位置
PUTCHRS      EQU $BFEE  ; 同じ文字を B 個表示（下の端で止まる）。A = 20h、B = 96、DE = 0 で画面を消す
                        ;   入 A = 文字、B = 個数、D = 行、E = 桁
SCROLL       EQU $BFEB  ; 画面を 1 行上へスクロール（YLINES を 1 増やし、下の行を消す）
CLSPROMPT    EQU $BFE2  ; 画面を消し、左上に > を出す（BASIC の画面に戻るとき）
WRPSTR       EQU $BFD0  ; 点の並び（1 バイトが縦 8 点の 1 列。1 字 5 列）を液晶へ書く
                        ;   入 HL = 並び、B = バイト数、D = 行（0〜3）、E = 桁（確かめたのは左の桁 3）
LDPSTR       EQU $BD00  ; 液晶から点の並びを読む（WRPSTR の逆）
                        ;   入 HL = 置く場所、B = バイト数、D = 行（0〜3）、E = 桁（確かめたのは桁 1 と 3）
                        ;   エミュレータでは桁 0 から読むと 0 ばかりになる（エミュレータの空読みの作りによる。実機は未確認）
LCDINIT      EQU $BFD6  ; 液晶を初期化する（画面を消し、表示開始ラインを 0 にして表示を点ける）
LCDSTART     EQU $BFD3  ; YLINES から表示開始ラインを出し、表示を点ける
INDDRAW      EQU $BFE8  ; インジケータ（RUN、CAPS など）を 7901h からのビットで描き直す

; キー
GETCHR       EQU $BCFD  ; キーを待って読む（キーコード。keycode.inc の KEY_ の名前）
                        ;   出 A = キーコード
GETKEY       EQU $BFCD  ; キーを待って読む（キーコード）。自動電源オフも扱う
                        ;   出 A = キーコード
INKEY        EQU $BE53  ; キーを 1 回調べる（待たない）
                        ;   出 キーがあれば キャリー = 1、A = キーコード。無ければ キャリー = 0、A = 0
KEYSCAN      EQU $BFFA  ; キーを 1 回走査する（INKEY の下の処理）
                        ;   出 A = キーコード（無ければ 0）
KEY2CHR      EQU $BE56  ; キーコードを文字のコードに直す
                        ;   入 A = キーコード
                        ;   出 A = 文字（KEY_A は 41h など）
BRKCHK       EQU $BFB5  ; ON（BREAK）キーを調べる
                        ;   出 押されていれば Z = 0

;=====================================================================
; 2. 頁 0 の内部のルーチン
;=====================================================================

FARCALL      EQU $9249  ; 頁をまたぐ呼び出し。CALL の直後に頁（1 バイト）と番地（2 バイト）を置く。
                        ;   その 6 バイトを含むルーチンを CALL して使う（g850.inc の 4 の部の見出しと同じ）

;=====================================================================
; 3. ワークエリア（RAM）
;=====================================================================

FIXVAR       EQU $7800  ; 変数 A〜Z。1 個 8 バイトで、7800h が Z、78C8h が A
CURPAGE      EQU $7900  ; 今 C000h に見えている頁の番号（FARCALL が書く）
YLINES       EQU $790D  ; 表示開始の段（0〜7）。画面の行 r は液晶の段 (YLINES + r) AND 7 と (YLINES + r + 4) AND 7
BASSTART     EQU $79E1  ; BASIC のプログラムの始まり（FFh の印の場所）
BASEND       EQU $79E3  ; BASIC のプログラムの終わり（FFh の印の場所）

;=====================================================================
; 4. I/O ポートと液晶の命令
;=====================================================================

PORT_KEY        EQU   10H       ; 読む: キーの行列の列。押されたキーの列のビットが 1
PORT_KEYROW     EQU   11H       ; 書く: キーの行列の行 0〜7（ビット 0〜7）
PORT_KEYROW2    EQU   12H       ; 書く: 行 8、9（ビット 0、1）
PORT_SHIFT      EQU   13H       ; 読む: ビット 0 が SHIFT
PORT_TIMER      EQU   14H       ; 読む: ビット 0 がタイマの合図。書く: 合図を 0 に戻す
PORT_INT        EQU   16H       ; 割り込みの要因
PORT_INTMASK    EQU   17H       ; 割り込みのマスク（ROM は 07h を書く）
PORT_OUT        EQU   18H       ; 11 ピンの出力（ビット 7、6 を上げ下げすると音）
PORT_PAGE       EQU   19H       ; ROM の頁（C000h〜FFFFh に見せる頁）。書いたら CURPAGE もそろえる
PORT_BREAK      EQU   1FH       ; 読む: ビット 7 が BREAK（ON）

PORT_LCD        EQU   58H       ; 書く: 液晶の命令
PORT_LCDSTAT    EQU   59H       ; 読む: ビット 7 が BUSY
PORT_LCDDATA    EQU   5AH       ; 書く: 表示 RAM のデータ。列が 1 つ進む
PORT_LCDREAD    EQU   5BH       ; 読む: 表示 RAM のデータ。列を決めた後の 1 回目は空読み

IN_BREAK        EQU   80H       ; PORT_BREAK: BREAK（ON）を押している
IN_SHIFT        EQU   01H       ; PORT_SHIFT: SHIFT を押している
IN_TIMER        EQU   01H       ; PORT_TIMER: 合図が来ている
LCD_BUSY        EQU   80H       ; PORT_LCDSTAT を読んだ値: 液晶が前の仕事をしている
OUT_BUZZER      EQU   0C0H      ; PORT_OUT のビット 7 と 6。上げ下げをくり返すと音になる

; 液晶の命令（PORT_LCD に書く）。液晶の段 0〜3 が行 0〜3 の左半分（桁 0〜11）、段 4〜7 が右半分
; （桁 12〜23）を右の端から左へ受け持つ。1 字は 5 列で、字の間のすき間は液晶に無い
LCD_OFF         EQU   3EH       ; 表示を消す（表示 RAM は残る）
LCD_ON          EQU   3FH       ; 表示を点ける
LCD_COLUMN      EQU   40H       ; + 列（0〜59。60 は表示シンボルの列）
LCD_PAGE        EQU   0B8H      ; + 段（0〜7）
LCD_START       EQU   0C0H      ; + 表示開始の段 × 8。ROM は YLINES × 8 にしている

; 画面の大きさ（点は字の間のすき間も数えた位置。すき間の点は液晶に無い）
LCD_WIDTH       EQU   144       ; 横の点の数（24 桁 × 6）
LCD_HEIGHT      EQU   32        ; 縦の点の数（4 行 × 8）
LCD_ROWS        EQU   4         ; 文字の行の数
LCD_COLUMNS     EQU   24        ; 文字の桁の数
CPU_KHZ         EQU   4000      ; エミュレータの CPU の速さ（kHz）。game.inc の時間待ちが使う
`;var Mr=`; g815.inc: PC-G815 の ROM の呼び出し口、ワークエリア、I/O ポート、液晶の命令の名前です（EQU だけ）
;
; 使い方:  INCLUDE "g815.inc"   （g850.inc と hardware.inc の代わりに使う。一緒には INCLUDE しない）
;
;           INCLUDE "g815.inc"
;           ORG   0100H
;           LD    HL,msg
;           LD    B,5
;           LD    DE,0000H          ; D = 行（0〜3）、E = 桁（0〜23）
;           CALL  PRINT
;           RET
;   msg:    DB    "HELLO"
;
; - PC-G815 の ROM（16 頁）を読み、エミュレータ（pokecom-g850 と g850dbg）で呼んで確かめた名前だけを
;   入れました。確かめ方は docs/design/10_EXTENSION_INCLUDE_FILES.md §10.12 と、拡張のテスト
;   「include files」の「e200.inc and g815.inc」にあります。
; - 呼び出し口の表（頁 0 の BC00h〜BFFFh）は PC-G850 と同じ並びで、同じ番地・同じ働きのものは
;   g850.inc と同じ名前です。行き先の番地は G850 と違います（表を通して呼べば気にしなくてよい）。
; - 液晶は 144 × 32 点で、制御部が左右に 2 つあります。PC-G850 の液晶（ポート 40h）とは命令も
;   並びも違うので、hardware.inc は使えません。
; - 「入」は呼ぶときに入れておくもの、「出」は戻ったときの値です。

;=====================================================================
; 1. ROM の呼び出し口（頁 0 の BC00h〜BFFFh）
;=====================================================================

; 文字と画面
PUTCHRX      EQU $BE5F  ; 1 文字表示（文字コード 10h からをフォントで出す）
                        ;   入 A = 文字、D = 行（0〜3）、E = 桁（0〜23）
PUTCHR       EQU $BE62  ; 1 文字表示（20h 未満と F8h 以上は空白）。カーソルは動かない
                        ;   入 A = 文字、D = 行（0〜3）、E = 桁（0〜23）
                        ;   出 無し。DE は残る
PRINT        EQU $BFF1  ; 文字列を表示。右端で次の行へ、右下を越えると 1 行スクロール
                        ;   入 HL = 文字列、B = 文字数（0 で 256）、D = 行、E = 桁
                        ;   出 HL = 最後の文字の番地、DE = 最後の文字の位置
PUTCHRS      EQU $BFEE  ; 同じ文字を B 個表示（下の端で止まる）。A = 20h、B = 96、DE = 0 で画面を消す
                        ;   入 A = 文字、B = 個数、D = 行、E = 桁
SCROLL       EQU $BFEB  ; 画面を 1 行上へスクロール（YLINES を 1 増やし、下の行を消す）
CLSPROMPT    EQU $BFE2  ; 画面を消し、左上に > を出す（BASIC の画面に戻るとき）
WRPSTR       EQU $BFD0  ; 点の並び（1 バイトが縦 8 点の 1 列。1 字 6 列）を液晶へ書く
                        ;   入 HL = 並び、B = バイト数、D = 行（0〜3）、E = 桁（確かめたのは左の桁 3）
LDPSTR       EQU $BD00  ; 液晶から点の並びを読む（WRPSTR の逆）
                        ;   入 HL = 置く場所、B = バイト数、D = 行（0〜3）、E = 桁（確かめたのは桁 1 と 3）
                        ;   エミュレータでは桁 0 から読むと 0 ばかりになる（エミュレータの空読みの作りによる。実機は未確認）
LCDRDPT      EQU $BC40  ; → 頁 2。点 (HL, DE) を含む液晶のバイトを読む
                        ;   入 HL = x（0〜143）、DE = y（0〜31）
                        ;   出 キャリー = 0、A = その点のビット、C = 液晶のそのバイト。範囲の外なら キャリー = 1、A = 0
LCDWRPT      EQU $BC46  ; → 頁 2。点 (HL, DE) を含む液晶のバイトに B を書く（範囲の外なら何もしない）
                        ;   入 HL = x（0〜143）、DE = y（0〜31）、B = 書くバイト
LCDINIT      EQU $BFD6  ; 液晶を初期化する（画面を消し、表示開始ラインを 0 にして表示を点ける）
LCDSTART     EQU $BFD3  ; YLINES から表示開始ラインを出し、表示を点ける
LCDOFF       EQU $BC4C  ; 液晶の表示を消す
INDDRAW      EQU $BFE8  ; インジケータ（RUN、CAPS など）を 7901h からのビットで描き直す

; キー
GETCHR       EQU $BCFD  ; キーを待って読む（キーコード。keycode.inc の KEY_ の名前）
                        ;   出 A = キーコード
GETKEY       EQU $BFCD  ; キーを待って読む（キーコード）。自動電源オフも扱う
                        ;   出 A = キーコード
INKEY        EQU $BE53  ; キーを 1 回調べる（待たない）
                        ;   出 キーがあれば キャリー = 1、A = キーコード。無ければ キャリー = 0、A = 0
KEYSCAN      EQU $BFFA  ; キーを 1 回走査する（INKEY の下の処理）
                        ;   出 A = キーコード（無ければ 0）
KEY2CHR      EQU $BE56  ; キーコードを文字のコードに直す
                        ;   入 A = キーコード
                        ;   出 A = 文字（KEY_A は 41h など）
BRKCHK       EQU $BFB5  ; ON（BREAK）キーを調べる
                        ;   出 押されていれば Z = 0

;=====================================================================
; 2. 頁 0 の内部のルーチン
;=====================================================================

FARCALL      EQU $9490  ; 頁をまたぐ呼び出し。CALL の直後に頁（1 バイト）と番地（2 バイト）を置く。
                        ;   その 6 バイトを含むルーチンを CALL して使う（g850.inc の 4 の部の見出しと同じ）

;=====================================================================
; 3. ワークエリア（RAM）
;=====================================================================

FIXVAR       EQU $7800  ; 変数 A〜Z。1 個 8 バイトで、7800h が Z、78C8h が A
CURPAGE      EQU $7900  ; 今 C000h に見えている頁の番号（FARCALL が書く）
YLINES       EQU $790D  ; 表示開始の段（0〜7）。画面の行 r は液晶の段 (YLINES + r) AND 7 と (YLINES + r + 4) AND 7
BASSTART     EQU $79E1  ; BASIC のプログラムの始まり（FFh の印の場所）
BASEND       EQU $79E3  ; BASIC のプログラムの終わり（FFh の印の場所）

;=====================================================================
; 4. I/O ポートと液晶の命令
;=====================================================================

PORT_KEY        EQU   10H       ; 読む: キーの行列の列。押されたキーの列のビットが 1
PORT_KEYROW     EQU   11H       ; 書く: キーの行列の行 0〜7（ビット 0〜7）
PORT_KEYROW2    EQU   12H       ; 書く: 行 8、9（ビット 0、1）
PORT_SHIFT      EQU   13H       ; 読む: ビット 0 が SHIFT
PORT_TIMER      EQU   14H       ; 読む: ビット 0 がタイマの合図。書く: 合図を 0 に戻す
PORT_INT        EQU   16H       ; 割り込みの要因
PORT_INTMASK    EQU   17H       ; 割り込みのマスク（ROM は 07h を書く）
PORT_OUT        EQU   18H       ; 11 ピンの出力（ビット 7、6 を上げ下げすると音）
PORT_PAGE       EQU   19H       ; ROM の頁（C000h〜FFFFh に見せる頁）。書いたら CURPAGE もそろえる
PORT_BREAK      EQU   1FH       ; 読む: ビット 7 が BREAK（ON）

; 液晶は制御部が 2 つ。左（L）は液晶の列 0〜59、右（R）は列 0〜11 を受け持つ。
; 液晶の段 0〜3 が行 0〜3 の左半分（L が x 0〜59、R が x 60〜71）、段 4〜7 が右半分を
; 右の端から左へ（L が x 143〜84、R が x 83〜72）受け持つ
PORT_LCDBOTH    EQU   50H       ; 書く: 両方の制御部への液晶の命令
PORT_LCDL       EQU   54H       ; 書く: 左の制御部への命令
PORT_LCDLSTAT   EQU   55H       ; 読む: 左の制御部。ビット 7 が BUSY
PORT_LCDLDATA   EQU   56H       ; 書く: 左の制御部の表示 RAM。列が 1 つ進む
PORT_LCDLREAD   EQU   57H       ; 読む: 左の制御部の表示 RAM。列を決めた後の 1 回目は空読み
PORT_LCDR       EQU   58H       ; 書く: 右の制御部への命令
PORT_LCDRSTAT   EQU   59H       ; 読む: 右の制御部。ビット 7 が BUSY
PORT_LCDRDATA   EQU   5AH       ; 書く: 右の制御部の表示 RAM。列が 1 つ進む
PORT_LCDRREAD   EQU   5BH       ; 読む: 右の制御部の表示 RAM。列を決めた後の 1 回目は空読み

IN_BREAK        EQU   80H       ; PORT_BREAK: BREAK（ON）を押している
IN_SHIFT        EQU   01H       ; PORT_SHIFT: SHIFT を押している
IN_TIMER        EQU   01H       ; PORT_TIMER: 合図が来ている
LCD_BUSY        EQU   80H       ; PORT_LCDLSTAT、PORT_LCDRSTAT を読んだ値: 液晶が前の仕事をしている
OUT_BUZZER      EQU   0C0H      ; PORT_OUT のビット 7 と 6。上げ下げをくり返すと音になる

; 液晶の命令（PORT_LCDBOTH、PORT_LCDL、PORT_LCDR に書く）
LCD_OFF         EQU   3EH       ; 表示を消す（表示 RAM は残る）
LCD_ON          EQU   3FH       ; 表示を点ける
LCD_COLUMN      EQU   40H       ; + 列（L は 0〜59、R は 0〜11。R の 63 は表示シンボルの列）
LCD_PAGE        EQU   0B8H      ; + 段（0〜7）
LCD_START       EQU   0C0H      ; + 表示開始の段 × 8。ROM は YLINES × 8 を PORT_LCDBOTH に書く

; 画面の大きさ
LCD_WIDTH       EQU   144       ; 横の点の数
LCD_HEIGHT      EQU   32        ; 縦の点の数
LCD_ROWS        EQU   4         ; 文字の行の数（1 行 = 縦 8 点）
LCD_COLUMNS     EQU   24        ; 文字の桁の数（1 桁 = 横 6 点）
CPU_KHZ         EQU   4000      ; エミュレータの CPU の速さ（kHz）。game.inc の時間待ちが使う
`;var Pr=`; g850.inc
; SHARP PC-G850 シリーズの ROM の呼び出し口、頁 0 の内部のルーチン、ワークエリア、
; 頁 1〜21 のルーチンの名前を、g850asm の EQU で並べたファイルです。
;
; 使い方:  INCLUDE "g850.inc"   （g850asm -I <このフォルダ> で探す場所に入れる）
;
; - 番地は、手元の ROM（PC-G850V 系、V1.02、22 頁）を読んで調べたものです。
;   PC-G850 / G850S やほかの版の ROM では、番地が違うかもしれません。
; - 根拠と細かい説明は docs/analysis の各章にあります（9 章 ROM のエントリ、
;   17 章 主なルーチン、8 章 ROM の頁ごとの中身、10 章 ワークエリア、18〜23 章）。
; - このファイルにあるのは番地と名前と短い説明だけで、ROM の中身は入れていません。
; - 名前は資料（ユーザーガイド、解析資料第 6 版）にあるもの（PUTCHR、PRINT など）の
;   ほかは、この資料で付けた名前です。
; - 「入」は呼ぶときに入れておくもの、「出」は戻ったときの値です。
;   壊すレジスタは 9 章を見てください。

;=====================================================================
; 1. ROM の呼び出し口（頁 0 の BC00h〜BFFFh）
;
; 機械語からは、この部の番地を CALL するのが安全です。表の中身は本当の処理へ
; 飛ぶ命令なので、処理そのものの番地を直接呼ぶより ROM の版の違いに強いと
; 考えられます。6 バイトの形のものは、頁を切り替えて呼び、元の頁に戻します
; （頁は 7900h の値を控えて戻すので、自分で頁を変えたときは 7900h もそろえる）。
; コメントの「→」の後は行き先（頁 n の…は、頁 n を選んで呼ぶ処理）です。
;=====================================================================

RFLOAD       EQU $BC01  ; → 頁 4 の F7D1h。Rfile の Load。790Eh 番目のデータファイルを TEXT に読み込む（TEXT は消える）
RFINIT       EQU $BC07  ; → 頁 4 の F1C4h。Rfile の Init。BC = 大きさでデータファイルを作る、作り直す
RFSAVE       EQU $BC0D  ; → 頁 4 の F6ECh。Rfile の Save。TEXT の全部の行をデータファイルに書く
ROPEN        EQU $BC13  ; → 頁 4 の F2ECh。データファイルを開く。B = 番号（2、3）、C = モード、HL = 名前 11 バイト
                        ;   入 B = 番号（2 か 3）、C = モード（1 = INPUT、2 = OUTPUT、3 = APPEND）、HL = 名前 11 バイト
                        ;   出 キャリー = 0、A = モード
RGETC        EQU $BC19  ; → 頁 4 の F42Ch。データファイルから 1 バイト読む。B = 番号 → A
                        ;   入 B = 番号
                        ;   出 キャリー = 0、A = バイト（0 なら Z = 1）。終わり（1Ah）では A = 1Ah で進まない
RPUTC        EQU $BC1F  ; → 頁 4 の F54Fh。データファイルへ 1 バイト書く。A = バイト、B = 番号
                        ;   入 A = バイト、B = 番号
                        ;   出 キャリー = 0
RCLOSE       EQU $BC25  ; → 頁 4 の F5DFh。データファイルを閉じる。B = 番号
                        ;   入 B = 番号
                        ;   出 キャリー = 0（開いていなくても）
REOF         EQU $BC2B  ; → 頁 4 の F696h。ファイルの終わりか（EOF 関数）。A = FFh で終わり
                        ;   入 B = 番号（INPUT で開いたもの）
                        ;   出 A = FFh で終わり、00h で続きあり
RLOF         EQU $BC31  ; → 頁 4 の F917h。残りのバイト数（LOF 関数）→ HL
                        ;   入 B = 番号
                        ;   出 HL = バイト数
INTENTRY     EQU $BC37  ; → B9B9h。割り込みの入口（0038h から来る）
GETCOORD     EQU $BC3A  ; → 頁 2 の F627h。(式,式) を読んで HL = x、DE = y にする
                        ;   入 IX
                        ;   出 HL = x、DE = y（−32768〜32767）、A = 次の文字。誤りは 10h、33h
LCDRDPT      EQU $BC40  ; → 頁 14 の CA08h。点 (HL, DE) を含む液晶のバイトを読む。A = ビット、C = バイト
                        ;   入 HL = x（0〜143）、DE = y（0〜47）
                        ;   出 キャリー = 0、A = その点のビット（1 << (y AND 7)）、C = 液晶のそのバイト。範囲の外ならキャリー = 1、A = 0
LCDWRPT      EQU $BC46  ; → 頁 14 の CA38h。点 (HL, DE) を含む液晶のバイトに B を書く
                        ;   入 HL = x、DE = y、B = 書くバイト
                        ;   出 無し。範囲の外なら何もしない（キャリーでは知らせない）
LCDOFF       EQU $BC4C  ; → 87C1h。液晶の表示を消す
EDROWCOL     EQU $BC4F  ; → B860h。入力の行の中の位置 A を、画面の行と桁（B、C）に直す
CURSET       EQU $BC52  ; → B8E6h。入力の行のカーソルの位置を 7920h に決め、カーソルを描く
EDVIEW       EQU $BC55  ; → B7BFh。入力の行のカーソルが画面に入るように表示の範囲を決める
EDFIXROW     EQU $BC58  ; → B93Ah。入力の行の行ごとの区切りの表を直す
CURRESTORE   EQU $BC5B  ; → B99Ah。カーソルの所に元の文字（または空白）を書き戻す
INSLN2       EQU $BC5E  ; → 868Bh。INSLN（BE65h）と同じ行き先
LISTNEXT     EQU $BC61  ; → 頁 1 の D7FDh。7F3Ah の行より後の行を、D+1 行目から画面に出す
                        ;   入 D
LINEOFPTR    EQU $BC67  ; → 頁 2 の F30Fh。7F3Ah の番地を含む行の先頭を返す（HL = IX = 7F3Ch）
                        ;   入 7F3Ah
                        ;   出 HL = IX = 7F3Ch = 行の先頭
BATCHK       EQU $BC6D  ; → 8E9Eh。電池を調べ、弱ければインジケータを点ける
BATTEST      EQU $BC70  ; → 8ED1h。電池を調べる。弱ければ キャリー = 1
                        ;   入 A = 待つ長さ（ROM は 0Fh を使う）
                        ;   出 電池が弱ければ キャリー = 1、十分なら キャリー = 0。A = 3
CHECKMENU    EQU $BC73  ; → 頁 6 の C002h。検査メニュー
LCDOFFPW     EQU $BC79  ; → 8E4Fh。液晶を消し、頁 14 の後始末をして電源を切る
INDDRAWT     EQU $BC7C  ; → 8553h。HL の 4 バイトの表からインジケータを描く
CASLMODE     EQU $BC7F  ; → 9614h。CASL を始める（頁 3 の D610h）
CFARCALL     EQU $BC85  ; → B1B9h。頁をまたぐ呼び出し（3 バイト形。C 言語の頁が使う）
TICKWAIT     EQU $BC8B  ; → 頁 3 の C509h。キーを離すのを待ち、タイマの合図を B 回待つ。キーで中止
                        ;   入 B = 待つ回数（0 なら 256 回）
                        ;   出 どちらでも キャリー = 1。待ち終えたときは B = 0、途中でキーを押したときは B ≠ 0、A = キーコード
MINIPUT      EQU $BC91  ; → 頁 2 の FB8Ch。11 ピンの 3 本（BUSY、DOUT、XOUT）に A の下位 3 ビットを出す
MINIGET      EQU $BC97  ; → 頁 2 の FB63h。11 ピンの 3 本（XIN、DIN、ACK）を読んで A の下位 3 ビットに返す
CMODE        EQU $BC9D  ; → 9608h。C 言語を始める（頁 8 の C000h）
BASENRUN     EQU $BCA3  ; → CALL A218h。内蔵の n 進計算の BASIC プログラムを読み込んで動かす（戻らない）
P7START      EQU $BCA9  ; → CALL 9602h。頁 7 の C000h へ（検査の繰り返しと見られる。呼ぶ所は無い）
ASMMENU      EQU $BCAC  ; → CALL 9AC0h。アセンブラのメニュー（頁 5 の FF00h）。戻らない
BASENMODE    EQU $BCAF  ; → CALL A210h。n 進計算へ（BCA3h の条件つきの入口）。戻らない
LPRTBYTE     EQU $BCB2  ; → 頁 2 の F98Dh。LPRT: のプリンタへ 1 バイト送る
EDITKEY4     EQU $BCB8  ; → 95F0h。頁 1 を選んで EDITKEY（B626h）を呼び、頁 4 に戻す
EDITLN4      EQU $BCBB  ; → 95FAh。頁 1 を選んで 9D59h（行を編集し直す）を呼び、頁 4 に戻す
STAT         EQU $BCBE  ; → 頁 4 の E82Fh。STAT モード
MENUKEY      EQU $BCC4  ; → 頁 3 の C468h。メニューのキー入力。モードのキーや OFF はここで片付ける
MENUKEY2     EQU $BCCA  ; → 頁 3 の C44Eh。MENUKEY と同じで、カナとキーワードのキーも扱う
MONBP        EQU $BCD0  ; → 頁 4 の D29Ch。モニタのブレークポイントの処理（A で選ぶ）
HALTOFF      EQU $BCD6  ; → 8E55h。ポートを止めて HALT で止まる（電源を切る）
CONSTCALC    EQU $BCD9  ; → A67Fh。RUN モードの計算の答えに定数計算を当てる（推定）
KEYRPTINI    EQU $BCDC  ; → 9D8Dh。オートリピートの数えを始めに戻し、7965h の bit 1 を立てる
SIORXT       EQU $BCDF  ; → 927Dh。11 ピンから 1 バイト受ける（待ち時間つき）
                        ;   出 時間切れで キャリー = 1、A = FFh
SIORXON      EQU $BCE2  ; → 910Ch。11 ピンから 1 バイト受ける（ポート 18h を設定してから）
                        ;   出 同上
SIORX        EQU $BCE5  ; → 9110h。11 ピンから 1 バイト受ける（いつまでも待つ）
                        ;   出 A = 受けた値。誤りは キャリー = 1（A = 0 は BREAK、1 はフレーム、2 はパリティ）
SIOOPEN      EQU $BCE8  ; → 8F0Ch。11 ピンを開く
                        ;   出 無し
SIOCLOSE     EQU $BCEB  ; → 8F2Ah。11 ピンを閉じる
                        ;   出 無し
SIOEOL       EQU $BCEE  ; → 9377h。(HL) に改行コード（78EEh で決まる）を書き、HL を進める
                        ;   出 bit 2 = 1 なら CR、bit 0 = 1 なら LF、どちらも 0 なら CR LF
CLRBAS       EQU $BCF1  ; → 頁 3 の D309h。BASIC DELETE OK? (Y) を聞く。消すのは呼んだ側
                        ;   入 A = 表示する行（0〜5）
                        ;   出 Y を押すと キャリー = 1、Z = 1。ほかのキーは キャリー = 0
CLRTXT       EQU $BCF7  ; → 頁 3 の D2F3h。TEXT DELETE OK? (Y) を聞く。消すのは呼んだ側
                        ;   入 A = 表示する行（0〜5）
                        ;   出 Y を押すと キャリー = 1、Z = 1。ほかのキーは キャリー = 0
GETCHR       EQU $BCFD  ; → 88C1h。キーを待って読む（キーコード）
                        ;   入 無し
                        ;   出 A = キーコード（ASCII ではない）
LDPSTR       EQU $BD00  ; → 86FAh。液晶から点の並びを読む
                        ;   入 HL、B、D = 行、E = 桁
                        ;   出 同上
REGOUT       EQU $BD03  ; → 頁 3 の F3EDh。全部のレジスタを表示してキーを待つ（RST 30h の行き先）
AOUT         EQU $BD09  ; → 頁 3 の F4A8h。A を表示し、16 進の入力を A に入れる
HLOUT        EQU $BD0F  ; → 頁 3 の F4B7h。HL を表示し、16 進の入力を HL に入れる
SIORECVS     EQU $BD15  ; → 8FF1h。11 ピンから文字列を HL へ受ける。終わりのコードで戻る
                        ;   出 HL = 最後に置いた次。DE が 0 になると キャリー = 1、A = 9
SIOBUFINIT   EQU $BD18  ; → 8F36h。受信のバッファ（7B00h）と 78ECh を空にする
                        ;   出 無し
CMTLDPRG     EQU $BD1B  ; → 頁 1 の E90Bh。カセットからプログラムを読む（CLOAD の本体）
CMTVFPRG     EQU $BD21  ; → 頁 1 の E971h。カセットのプログラムとメモリを比べる
CMTSVPRG     EQU $BD27  ; → 頁 1 の EAEDh。カセットへプログラムを書く（CSAVE の本体）
OFF          EQU $BD2D  ; → 頁 1 の 9502h（頁 1 を選んで）h。電源を切る
                        ;   出 戻らない
IND31OFF     EQU $BD33  ; → 94F2h。7903h の bit 1 を消してインジケータを描き直す
OFFCHK       EQU $BD36  ; → 8E78h。OFF キーの列を調べる（Z = 0 で押されている）
CURBLINK     EQU $BD39  ; → 9403h。カーソルの点滅を 1 段進める
MEMINS       EQU $BD3C  ; → 頁 4 の C1A8h。HL の位置に BC バイトのすき間を作り、境目の番地をずらす
                        ;   出 キャリー = 0。HL、BC、DE は残る。空きが足りないとエラー 60
HEXVAL       EQU $BD42  ; → 頁 2 の E0F0h。IX+1 からの 16 進の数字を数にして R0 へ
                        ;   入 IX = 先頭の数字の 1 つ手前（&H の H の所）。数字は 10 桁まで
                        ;   出 R0 = 数（覚える形）。IX = 最後の数字。1E10 以上はキャリー = 1、7F34h = 20h
BASWARM      EQU $BD48  ; → 9AA0h。SP を初期化して全部閉じ、BASIC の主ループへ（戻らない）
LPRTGR       EQU $BD4B  ; → 頁 1 の E6BCh。7F10h の 24 文字を記号を直して 1 行印字する
CLOSEALL     EQU $BD51  ; → 頁 1 の F9DAh。全部のファイルと装置を閉じる
KEY2CHRF     EQU $BD57  ; → 8D4Eh。キーコードを文字のコードに直す（英字は CAPS を見ない）
NUM2BYTE     EQU $BD5A  ; → 頁 2 の ED84h。R0 を 0〜255 の整数にする → A、HL、DE
                        ;   入 R0
                        ;   出 A = HL = DE = 値
FNCHK        EQU $BD60  ; → 頁 4 の C008h。A がファイル名に使える文字か。使えれば キャリー = 0
                        ;   入 A
                        ;   出 キャリー = 0 で使える
USINGOFF     EQU $BD66  ; → AE17h。USING の書式（79F8h〜79FBh）を消す
KILLALLQ     EQU $BD69  ; → 頁 3 の CD09h。ARE YOU SURE? (Y) を聞き、Y ならプログラムファイルを全部消す
LINE2ASC     EQU $BD6F  ; → 頁 1 の D860h。7F3Ah の行を文字に戻して 7C00h に作る
                        ;   入 7F3Ah
                        ;   出 A = 長さ
LPRTLINE     EQU $BD75  ; → 頁 1 の E5E5h。7C00h の行を 24 桁ずつ印字する
NEXTLINE     EQU $BD7B  ; → 頁 1 の E5C8h。7F3Ah を次の行へ進める。終わりなら キャリー = 1
                        ;   入 7F3Ah
                        ;   出 次が終わり（FFh）なら キャリー = 1（7F3Ah は変えない）
PRTACKWAIT   EQU $BD81  ; → 頁 1 の E8B2h。プリンタの ACK が 0 で落ち着くまで待つ
PIN11OFF     EQU $BD87  ; → 頁 1 の E86Bh。11 ピンの出力（BUSY、DOUT、XOUT）とポート 15h を下ろす
CMTSVTXT     EQU $BD8D  ; → 頁 1 の EC5Bh。TEXT をカセットへ書く
CMTLDTXT     EQU $BD93  ; → 頁 1 の ED08h。TEXT をカセットから読む
CMTVFTXT     EQU $BD99  ; → 頁 1 の ED04h。カセットの TEXT とメモリを比べる
TXT2BAS      EQU $BD9F  ; → 頁 1 の DDB8h。TEXT の行を中間コードにして BASIC のプログラムを作る
BAS2TXT      EQU $BDA5  ; → 頁 1 の DE54h。BASIC のプログラムを文字に戻して TEXT を作る
BASCLS       EQU $BDAB  ; → 頁 2 の E987h。CLS 文。画面を消し、カーソルを左上へ
                        ;   入 IX
                        ;   出 続きがあればエラー 10h
FLPREV       EQU $BDB1  ; → 頁 4 の C14Fh。ファイルの一覧のカーソルを上へ
FLNEXT       EQU $BDB7  ; → 頁 4 の C179h。ファイルの一覧のカーソルを下へ
FKILL        EQU $BDBD  ; → 頁 4 の C4CBh。プログラムファイルを消す（* を許す）
FKILLALL     EQU $BDC3  ; → 頁 4 の C53Ch。プログラムファイルを全部消す
MEMDEL       EQU $BDC9  ; → 頁 4 の C233h。HL から BC バイトを消して詰め、境目の番地をずらす
                        ;   出 同上
FSAVE        EQU $BDCF  ; → 頁 4 の C28Bh。BASIC か TEXT をプログラムファイルに保存する
FLIST        EQU $BDD5  ; → 頁 4 の C07Bh。ファイルの一覧の最初の 6 個を 7E00h に作る
FLOADN       EQU $BDDB  ; → 頁 4 の C562h。一覧で選んだプログラムファイルを読み込む
LPRT24       EQU $BDE1  ; → 頁 1 の E6AAh。7F10h の 24 文字を 1 行印字する
XCHGANS      EQU $BDE7  ; → A909h。R0 と 79C8h（前の答え）の 8 バイトを入れ替える
NUMSTR       EQU $BDEA  ; → A91Ch。R0 を左詰めの文字にして 7D00h から書く
                        ;   入 R0 = 数（覚える形）か文字列
                        ;   出 7D00h から文字。IY = 7CFFh + 文字数（IY は最後の文字を指す）
LINESHOW     EQU $BDED  ; → AF4Ch。入力の行（7CFFh から）を文字に戻して表示し直す
KEYSTINI     EQU $BDF0  ; → 94D9h。7965h を (7965h AND E0h) OR 1 にする
USINGREST    EQU $BDF3  ; → A943h。控えた USING の書式（79D2h）を 79F8h に戻す
LINEREDRAW   EQU $BDF6  ; → AE3Ah。入力の行を作り直して表示する
FILESMENU    EQU $BDF9  ; → 頁 3 の CC4Ah。プログラムファイルの一覧の画面（FILES）
LPRTINLN     EQU $BDFF  ; → 頁 1 の E644h。入力した中間コードの行を文字に戻して印字する
PLINEFLUSH   EQU $BE05  ; → AFFCh。印字の行バッファ（7938h）に残った文字を印字して空にする
ERRDISP      EQU $BE08  ; → A7CEh。ERROR nn（と行番号）を表示する
HEXSEND      EQU $BE0B  ; → 頁 14 の CEA7h。DE〜HL を Intel HEX で 11 ピンへ送る
HEXRECV      EQU $BE11  ; → 頁 14 の CF7Ah。Intel HEX を 11 ピンから受けてメモリへ書く
USINGRND     EQU $BE17  ; → 頁 2 の AAB8h（頁 2 を選んで）h。R0 を USING の小数部の桁数に丸める
TEXTEDIT     EQU $BE1D  ; → 頁 15 の C5FCh。TEXT エディタに入る
EDITKEY3     EQU $BE23  ; → 95D6h。頁 1 を選んで EDITKEY（B626h）を呼び、頁 3 に戻す
BASFLGCLR    EQU $BE26  ; → ADC6h。BASIC の実行の状態のビットをまとめて消す
PLINECLR     EQU $BE29  ; → B01Ch。印字の行バッファ（7938h）を空白にして数えを 0 にする
MODEKEY      EQU $BE2C  ; → 9A83h。A のモードのキーのコードで各モードへ移る
GETCHAR3     EQU $BE2F  ; → 95E0h。頁 1 を選んで GETCHAR（B490h）を呼び、頁 3 に戻す
APOFF        EQU $BE32  ; → 頁 1 の 94FBh（頁 1 を選んで）h。自動電源オフで電源を切る
PROMPT       EQU $BE38  ; → A967h。入力の行を空にし、次の行の左端に > を出す
FMTVAL       EQU $BE3B  ; → 頁 2 の EF25h。R0 を PRINT の形の文字にして 7D00h の行バッファへ書く
CLR7D00      EQU $BE41  ; → 94E4h。7D00h〜7DFFh を 0Dh で埋める
IND0OFF      EQU $BE44  ; → 949Ah。7901h の bit 0 を消してインジケータを描き直す
ANSSAVE      EQU $BE47  ; → A8C5h。計算の答えを 79A0h と 79C8h に控える
NEXTROW      EQU $BE4A  ; → A8A1h。次に書く画面の行を D に返す。下の端ならスクロールする
                        ;   入 無し。7923h（最後に使った行）を読む
                        ;   出 D = 次の行（7923h + 1）。6 になるときは SCROLL を呼んで D = 5、A = D
READNUM      EQU $BE4D  ; → 頁 2 の E078h。IX+1 からの 10 進の数字を数にして R0 へ
INKEY        EQU $BE53  ; → 89BEh。キーを 1 回調べる（待たない）
                        ;   入 無し。待たない
                        ;   出 キーがあれば キャリー = 1、A = キーコード。無ければ キャリー = 0、A = 0。複数のキーを同時に押していると A = 52h
KEY2CHR      EQU $BE56  ; → 8D70h。キーコードを文字のコードに直す
                        ;   入 A = キーコード（GETCHR などの戻り値）
                        ;   出 A = 文字のコード、B = 2 バイト目（キーワードのキーのとき）
GETCHAR      EQU $BE59  ; → B490h。キーを待って文字で返す（2ndF、カナ、キーワードを含む。頁 1 が要る）
                        ;   入 無し
                        ;   出 A = 文字のコード、B = 2 バイト目（FEh のとき）。7906h と 7907h にも置く
TOGGLEKEY    EQU $BE5C  ; → 9AD0h。2ndF、CAPS、カナなどの切り替えのコード（10h〜14h）を処理する
PUTCHRX      EQU $BE5F  ; → 843Ah。1 文字表示（文字コード 10h からをフォントで出す）
PUTCHR       EQU $BE62  ; → 8440h。1 文字表示
                        ;   入 A = 文字コード、D = 行（0〜5）、E = 桁（0〜23）
                        ;   出 無し。カーソルは動かず、スクロールもしない
INSLN        EQU $BE65  ; → 868Bh。D 行目に空行を入れる
ANSDISP      EQU $BE68  ; → A9D1h。RUN モードの計算の答えを表示する
EDPUTLN      EQU $BE6B  ; → B889h。入力の行の続きを、字下げしながら画面に出す
FINDLINE     EQU $BE6E  ; → 頁 2 の EABEh。R0 の行番号かラベルの行を探す
                        ;   入 R0、7F36h の bit 1（1 で先頭から）
                        ;   出 FINDLNUM と同じ
PNPTOGGLE    EQU $BE74  ; → 頁 1 の A1E6h（頁 1 を選んで）h。P↔NP（印字にも出す）を切り替える
FADDP        EQU $BE7A  ; → 頁 2 の C005h。R0 = R0 + R1（覚える形どうしの足し算）
                        ;   入 R0、R1（覚える形）
                        ;   出 R0
RETPOS       EQU $BE80  ; → 頁 14 の C6E7h。GOSUB の戻り位置を (DE) に書く
                        ;   入 IX、DE
USINGCLR     EQU $BE86  ; → 頁 1 の C47Ch。USING の書式があれば消す
PASSCHK      EQU $BE8C  ; → 頁 14 の D241h。パスワードで止める場合か（NZ）を調べる
                        ;   出 NZ なら呼んだ側がエラー 93 にする
INKEYCHR     EQU $BE92  ; → 8E1Eh。INKEY$ 用に、キーコードを文字のコードに直す
CLEARVAR     EQU $BE95  ; → 頁 2 の EEC2h。CLEAR 文。変数を全部消す
LOCVAR       EQU $BE9B  ; → 頁 2 の E1C6h。7F0Ah の名前の変数の場所を IY に返す
                        ;   入 名前
                        ;   出 IY = データの 1 バイト前。見つからなければ IY = HL = 0、Z = 1
GETVAR       EQU $BEA1  ; → 頁 2 の E1C2h。IX+1 から変数名を読み、場所を IY に返す
                        ;   入 IX、7F33h
                        ;   出 IY = データの 1 バイト前
USINGFMT     EQU $BEA7  ; → 頁 15 の C3C3h。R0 の文字列を USING の書式として読む
PRTINIT      EQU $BEAD  ; → 頁 1 の E671h。プリンタと手順を合わせる
PRTOPEN      EQU $BEB3  ; → 頁 1 の E658h。プリンタが使えるかを調べて手順を合わせる
FSQUARE      EQU $BEB9  ; → 頁 2 の C54Eh。R0 = R0 × R0（計算の形）
FSQR         EQU $BEBF  ; → 頁 2 の C658h。R0 = √R0（計算の形）
FINT         EQU $BEC5  ; → 頁 2 の CABEh。R0 = INT(R0)（覚える形）
FDIV         EQU $BECB  ; → 頁 2 の C5CBh。R0 = R1 ÷ R0（計算の形）
FMUL         EQU $BED1  ; → 頁 2 の C551h。R0 = R0 × R1（計算の形）
FSUB         EQU $BED7  ; → 頁 2 の C4D7h。R0 = R1 − R0（計算の形）
FADD         EQU $BEDD  ; → 頁 2 の C4DAh。R0 = R0 + R1（計算の形）
TOKENIZE     EQU $BEE3  ; → 頁 1 の D8FBh。IX+1 の文字の行を中間コードにして IY+1 へ書く
                        ;   入 IX、IY
                        ;   出 IX、IY = 終わり。長すぎると キャリー = 1（55h）
TOKNAME      EQU $BEE9  ; → 頁 1 の CFE1h。キーワードの番号 B から名前を探す（DE、B）
                        ;   入 B
                        ;   出 DE = 名前の番地（頁 1）、B = 長さ、A = 長さ。無ければ A = 0、Z = 1。HL を壊す
ARRELEM      EQU $BEEF  ; → 頁 2 の E3E0h。配列の要素の場所を IY に返す
                        ;   入 名前、79D0h、79D1h = 添え字
                        ;   出 IY = IX = 要素の 1 バイト前、A = 7F08h = 要素の大きさ。エラー 31h（無い）、32h（添え字が範囲外）、30h（DIM 中）
EVLEVEL      EQU $BEF5  ; → 頁 2 の DB58h。式の評価の状態（79F5h）を B に返す
                        ;   入 A
                        ;   出 2 つ目の添え字が続くかの判断に使う
SUBSCR       EQU $BEFB  ; → 頁 2 の E3B4h。R0 を 0〜255 の添え字にして (DE) に置く
                        ;   入 R0
                        ;   出 (DE) = 値
EVALVAR      EQU $BF01  ; → 頁 2 の DEA1h。式の評価の中の「変数を読む」所（外からは使えない）
                        ;   出 評価のループへ JP するので、外からは呼べない
BCDSHR       EQU $BF07  ; → 頁 2 の DC37h。DE からの C バイトの BCD を 1 桁右へずらす
CHKTYPE      EQU $BF0D  ; → 頁 2 の DDC3h。R0 が数なら キャリー = 1、文字列なら 0
FINDVAR      EQU $BF13  ; → 頁 2 の E37Ah。7F0Ah の名前の変数を探す（HL）
                        ;   入 名前
                        ;   出 見つかれば キャリー = 0、HL = IX = 項目の 2 文字目。無ければ キャリー = 1
GETVNAME     EQU $BF19  ; → 頁 2 の E2DCh。IX+1 から変数名を読んで 7F0Ah に置く
                        ;   入 IX
                        ;   出 7F0Ah = 1 文字目、7F0Bh = 2 文字目（$ は +40h、( は +80h）、7F33h の bit 4 = 固定変数、bit 2 = 文字列…
LPRTCRLF     EQU $BF1F  ; → 頁 2 の FA04h。LPRT: のプリンタへ 0Dh 0Ah を送る
LPRTSTR      EQU $BF25  ; → 頁 2 の F973h。HL から B バイトを LPRT: のプリンタへ送る
SKIPSTMT     EQU $BF2B  ; → 頁 2 の E9F1h。文の終わり（: か 0Dh）まで IX を進める（DATA 文）
                        ;   入 IX
                        ;   出 IX = 終わりの手前
NUM2INT      EQU $BF31  ; → 頁 2 の ED9Ah。R0 を 7F32h の範囲の整数にする
                        ;   出 同上
NUM2WORD     EQU $BF37  ; → 頁 2 の ED90h。R0 を 0〜65535 の整数にする → HL
                        ;   入 R0
                        ;   出 HL = DE = 値、A = 下位バイト
ZEROFILL     EQU $BF3D  ; → 頁 2 の E3CAh。IY+1 から (7F08h) バイトを 0 で埋める
                        ;   入 IY、7F08h
                        ;   出 IY = 最後のバイト
NEWVARHDR    EQU $BF43  ; → 頁 2 の E3A1h。IY に新しい変数の名前を書き、79FCh を IY にする
                        ;   入 IY
                        ;   出 IY = 名前の 2 文字目
CHKVARMEM    EQU $BF49  ; → 頁 2 の E3BEh。IY がプログラムの終わりより上か（キャリー = 1 で空きあり）
                        ;   入 IY
                        ;   出 キャリー = 1 で空きあり。HL は残る
MUL16        EQU $BF4F  ; → 頁 2 の E443h。HL = BC × (7F0Ah)（16 ビット）
NUM2BYTE1    EQU $BF55  ; → 頁 2 の ED88h。R0 を 1〜255 の整数にする → A
                        ;   出 同上
FINDLNUM     EQU $BF5B  ; → 頁 2 の EAD2h。行番号 (7F18h) の行を先頭から探す
                        ;   入 7F18h
                        ;   出 HL = IX = 7F3Ah = 行の先頭、BC = 7F3Ch = 行番号。無ければ次に大きい行を指して キャリー = 1、40h
FINDLNUMHL   EQU $BF61  ; → 頁 2 の EAD6h。行番号 (7F18h) の行を HL の行から探す
                        ;   入 HL、7F18h
                        ;   出 同上
JUMPLINE     EQU $BF67  ; → 頁 2 の EBA5h。R0 の行を探して 7F3Ah をそこへ（GOTO の行き先）
                        ;   入 R0
                        ;   出 キャリー = 1 で無い
GETLNUM_A    EQU $BF6D  ; → 頁 2 の E6E7h。GETLNUM の、A を読んだ後の入口
                        ;   入 A、IX
                        ;   出 同上
GETLNUM      EQU $BF73  ; → 頁 2 の E6DCh。IX+1 から行番号かラベルを読む
                        ;   入 IX
                        ;   出 1Fh で始まる 2 進の行番号なら 7F18h = 行番号、A = 0。10 進の数字なら R0 = 数、A = FFh。ラベルなら R0 = 文字列。ほか…
SKIPLINE     EQU $BF79  ; → 頁 2 の EC11h。行の終わり（0Dh）まで IX を進める（REM 文）
                        ;   入 IX
                        ;   出 同上
NUM2LNUM     EQU $BF7F  ; → 頁 2 の ED7Dh。R0 を行番号（1〜65279）にする
                        ;   出 同上
FMTVAL2      EQU $BF85  ; → 頁 2 の EF33h。FMTVAL と同じ（7964h の bit 6 を消す）
USINGSAVE    EQU $BF8B  ; → 頁 15 の C3B7h。USING の書式を 79D2h に控えて消す
READNUM2     EQU $BF91  ; → 頁 2 の E073h。7F33h の bit 1 を消してから READNUM
TXTGROW      EQU $BF97  ; → 頁 3 の C8BAh。空きを全部 TEXT の後ろに回す
TXTSHRINK    EQU $BF9D  ; → 頁 3 の C8A7h。TEXT の後ろのすき間を詰める（TXTGROW の逆）
SIOSKIPC     EQU $BFA3  ; → 8FE1h。受けた文字のバッファから 1 文字捨てる
                        ;   出 無し
BATCHK2      EQU $BFA6  ; → 8E9Eh。BATCHK（BC6Dh）と同じ行き先
SIOPEEKC     EQU $BFA9  ; → 8FC9h。受けた文字のバッファの次の文字を見る（進めない）
                        ;   出 同上
SIOGETC      EQU $BFAC  ; → 8FA3h。受けた文字のバッファから 1 文字取る
                        ;   出 A = 文字、キャリー = 0。ファイルの終わりの後は キャリー = 1、A = FFh
SIOPUTB      EQU $BFAF  ; → 90F2h。11 ピンへ A を送る
                        ;   入 A
                        ;   出 BREAK で キャリー = 1、7F35h の bit 5 を立てる
SIOPUTS      EQU $BFB2  ; → 8FE7h。11 ピンへ HL からの文字列を 00h の手前まで送る
                        ;   出 HL = 00h の番地。途中で失敗すると キャリー = 1
BRKCHK       EQU $BFB5  ; → 8E91h。ON（BREAK）キーを調べる。押されていれば Z = 0
                        ;   出 Z = 0 で押されている
BASBOOT      EQU $BFB8  ; → 961Ah。BASIC の実行の準備をして主ループへ（起動のときに 1 回）
EVAL         EQU $BFBB  ; → 頁 2 の DA7Ch。IX+1 からの式を計算して R0 へ
                        ;   入 IX = 式の 1 バイト前。式は中間コードか文字で、0Dh か : で終わる
                        ;   出 R0 = 答え（数は覚える形、文字列は D0h の目印の形）。キャリー = 0。IX = 最後に使った文字。誤りはキャリー = 1、7F34h = コード
INITWORK     EQU $BFC1  ; → 882Fh。フック、キーの数え、自動電源オフの数を既定にし、0038h を書く
SIODEFAULT   EQU $BFC4  ; → 880Ch。通信の設定を既定に戻し、BFC1h へ続く
                        ;   出 無し
INITWORK2    EQU $BFC7  ; → 882Fh。BFC1h と同じ行き先
IND0ON       EQU $BFCA  ; → 9491h。7901h の bit 0 を立ててインジケータを描き直す
GETKEY       EQU $BFCD  ; → 8873h。キーを待って読む（キーコード）。自動電源オフも扱う
WRPSTR       EQU $BFD0  ; → 8728h。点の並びを液晶へ書く
                        ;   入 HL、B、D = 行、E = 桁
                        ;   出 HL = 最後のバイトの番地、E = 点の横位置（E × 6 + B）
LCDSTART     EQU $BFD3  ; → 87AAh。表示開始ラインを出して表示を点ける
LCDINIT      EQU $BFD6  ; → 8753h。液晶の初期化（コントラストを含む）
EDITLN3      EQU $BFD9  ; → 95E8h。頁 1 を選んで 9D59h（行を編集し直す）を呼び、頁 3 に戻す
EDCLREOL     EQU $BFDC  ; → AB96h。入力の行のカーソルから後ろを消す
EDITKEY      EQU $BFDF  ; → B626h。7906h の文字 1 つを入力の行に入れる（行の編集）
CLSPROMPT    EQU $BFE2  ; → A950h。画面を消し、左上に > を出す
CUROFF       EQU $BFE5  ; → AF9Eh。カーソルを消す（元の文字か空白を書き戻す）
INDDRAW      EQU $BFE8  ; → 8550h。インジケータを描く（7901h から）
SCROLL       EQU $BFEB  ; → 84EBh。画面を 1 行上へスクロール
PUTCHRS      EQU $BFEE  ; → 8738h。同じ文字を B 個表示
                        ;   入 A = 文字コード、B = 個数、D = 行、E = 桁
                        ;   出 DE = 最後に表示した位置
PRINT        EQU $BFF1  ; → 84BFh。文字列を表示
                        ;   入 HL = 文字列の番地、B = 文字数、D = 行、E = 桁
                        ;   出 HL = 最後に表示した文字の番地、DE = 最後に表示した文字の位置、C = スクロールした回数、B = 0
RESTART      EQU $BFF4  ; → 93BFh。再起動（頁 1 の FFFDh へ）
BASINIT      EQU $BFF7  ; → AD88h。BASIC の状態を初めに戻し、画面を消して > を出す
KEYSCAN      EQU $BFFA  ; → 89E8h。キーを 1 回走査

;=====================================================================
; 2. 頁 0 の内部のルーチン（8000h〜BBFFh）
;
; 注意: 呼び出し口の表を通さないので、ROM の版が違うと番地が違うかもしれません。
; 呼び出し口（1 の部）に同じ働きのものがあれば、そちらを使ってください。
; 呼び出し口と同じ名前が付いている行き先は、名前がぶつかるので入れていません。
; 頁 0 の処理の多くは、頁 1 が選ばれていることを前提にしています（17 章 §17.1）。
;=====================================================================

NUMCLR1      EQU $8010  ; R1 を 0 にし、R1 の符号を消す
NUMCLR2      EQU $801A  ; R2 を 0 にし、R2 の符号を消す
NUMCLR0      EQU $8024  ; R0 を 0 にする
NUMCLR0F     EQU $8029  ; R0 を 0 にする（符号はそのまま）
NUMONE1      EQU $803E  ; R1 を 1 にする
NUMMCLR1     EQU $8053  ; R1 の印と仮数を 0 にする
NUMMCLR2     EQU $8058  ; R2 の印と仮数を 0 にする
NUMMCLR3     EQU $805D  ; R3 の印と仮数を 0 にする
NUMMCLR0     EQU $8062  ; R0 の印と仮数を 0 にする
NUMECLR1     EQU $8073  ; R1 の指数を 0 にする（印と仮数は残す）
NUMECLR0     EQU $8078  ; R0
NUMR3R1      EQU $8083  ; R3 ← R1
NUMR1R3      EQU $8093  ; R1 ← R3
NUMR0R1      EQU $80A7  ; R0 ← R1
NUMR0R3      EQU $80BA  ; R0 ← R3
NUMR1R0      EQU $80CD  ; R1 ← R0
NUMR0R2      EQU $80DD  ; R0 ← R2
NUMR2R1      EQU $80F0  ; R2 ← R1（8 バイトだけ。印は移さない）
NUMR2R0      EQU $80F8  ; R2 ← R0
NUMR3R0      EQU $8108  ; R3 ← R0
NUMR1R2      EQU $811F  ; R1 ← R2
NUMR3R2      EQU $8132  ; R3 ← R2
NUMSWAP      EQU $8145  ; R0 と R1 を入れ替える
NUMUNPK2     EQU $816A  ; R0 と R1 を計算の形にする
NUMUNPK0     EQU $818A  ; R0 を計算の形にする
NUMPACK2     EQU $819E  ; R1 と R0 を覚える形に戻す
NUMPACK0     EQU $81AC  ; R0 を覚える形に戻す
NUMROUND     EQU $81BB  ; R0 を 10 桁に丸める
NUMNEG0      EQU $81E8  ; R0 の符号を変える
ST0_7A70     EQU $81F0  ; R0 を 7A70h へ
LD0_7A70     EQU $8222  ; 7A70h を R0 へ
NUMST0       EQU $822A  ; R0 を (DE) へ
NUMLD0       EQU $822C  ; (HL) の 8 バイトを R0 へ写し、計算の形にする
ST0_7A68     EQU $822E  ; R0 を 7A68h へ
LD0_7A68     EQU $8233  ; 7A68h を R0 へ
ST0_79A8     EQU $8238  ; R0 を 79A8h へ
LD0_79A8     EQU $823D  ; 79A8h を R0 へ
ST0_7A60     EQU $8242  ; R0 を 7A60h へ
LD0_7A60     EQU $8247  ; 7A60h を R0 へ
ST0_7998     EQU $824C  ; R0 を 7998h へ
LD0_7998     EQU $8251  ; 7998h を R0 へ
LD0_79C8     EQU $8256  ; 79C8h を R0 へ
ST1_7A70     EQU $825B  ; R1 を 7A70h へ
LD1_7A70     EQU $828D  ; 7A70h を R1 へ
ST1_7A68     EQU $8295  ; R1 を 7A68h へ
LD1_7A68     EQU $829A  ; 7A68h を R1 へ
ST1_7A60     EQU $829F  ; R1 を 7A60h へ
LD1_7A60     EQU $82A4  ; 7A60h を R1 へ
ST1_79A0     EQU $82A9  ; R1 を 79A0h へ
LD1_79A0     EQU $82AE  ; 79A0h を R1 へ
NUMST1       EQU $82B3  ; R1 を (DE) へ（822Ah の R1 版）
NUMLD1       EQU $82B5  ; (HL) の 8 バイトを R1 へ
NUMSHR1      EQU $82B7  ; R1
NUMSHR3      EQU $82BC  ; R3 の仮数を 1 桁右へ
NUMSHR0      EQU $82C1  ; R0 の仮数を 1 桁右へずらす（バイト 1 の下位 4 ビットからバイト 7 まで）
NUMZERO      EQU $82D2  ; R0 の仮数が全部 0 か（バイト 1 の下位 4 ビットとバイト 2〜7）
NUMNORM      EQU $82E9  ; R0 を正規化する
ERR20        EQU $834A  ; ERROR 20（番号は BCD）（あふれ） にして キャリー = 1
ERR10B       EQU $834E  ; ERROR 10（番号は BCD） にして キャリー = 1
ERR11        EQU $8352  ; ERROR 11（番号は BCD） にして キャリー = 1
ERR31        EQU $8356  ; ERROR 31（番号は BCD） にして キャリー = 1
ERR32        EQU $835A  ; ERROR 32（番号は BCD） にして キャリー = 1
ERR33        EQU $835E  ; ERROR 33（番号は BCD）（値が範囲の外） にして キャリー = 1
ERR40        EQU $8362  ; ERROR 40（番号は BCD） にして キャリー = 1
ERR00        EQU $8366  ; ERROR 0 にして キャリー = 1
ERR12        EQU $8369  ; ERROR 12（番号は BCD） にして キャリー = 1
ERR54        EQU $836D  ; ERROR 54（番号は BCD） にして キャリー = 1
ERR56        EQU $8371  ; ERROR 56（番号は BCD） にして キャリー = 1
ERR70        EQU $8375  ; ERROR 70（番号は BCD） にして キャリー = 1
ERR10        EQU $8379  ; エラー 10 にする
SETERR       EQU $837B  ; A の値（A は呼ぶ側で決める）
ERR50        EQU $8380  ; ERROR 50（番号は BCD） にして キャリー = 1
ERR55        EQU $8384  ; ERROR 55（番号は BCD） にして キャリー = 1
ERR60        EQU $8388  ; ERROR 60（番号は BCD）（メモリが足りない） にして キャリー = 1
ERR90        EQU $838C  ; ERROR 90（番号は BCD）（型が合わない） にして キャリー = 1
ERR91        EQU $8390  ; ERROR 91（番号は BCD） にして キャリー = 1
ERR93        EQU $8394  ; ERROR 93（番号は BCD） にして キャリー = 1
ERR94        EQU $8398  ; ERROR 94（番号は BCD）（ファイルが無い） にして キャリー = 1
ERR95        EQU $839C  ; ERROR 95（番号は BCD） にして キャリー = 1
ERR96        EQU $83A0  ; ERROR 96（番号は BCD） にして キャリー = 1
ERR97        EQU $83A4  ; ERROR 97（番号は BCD） にして キャリー = 1
ERR21        EQU $83A8  ; ERROR 21（番号は BCD）（0 で割った） にして キャリー = 1
ERR22        EQU $83AC  ; ERROR 22（番号は BCD）（計算できない値） にして キャリー = 1
ERR51        EQU $83B0  ; ERROR 51（番号は BCD） にして キャリー = 1
SWAPIX       EQU $83B4  ; IX と 7F38h を入れ替える
R1PTR        EQU $840B  ; R1（7F1Dh）にある番地から 1 引いて IX に入れる
R0PTR        EQU $8411  ; R0（7F15h）
NUMISSTR     EQU $842A  ; 79D8h の bit 4 が立っていれば キャリー = 1。そうでなければ 7F14h が D0h か比べる
LCDROW       EQU $8525  ; (A と 7) + B0h を出す（液晶の段を選ぶ命令）
LCDCMD       EQU $8529  ; A をポート 40h に出してから 852Bh で待つ
LCDWAIT      EQU $852B  ; 液晶の手が空くまで待つ
LCDSTLN      EQU $8549  ; 852Bh で待ってから、790Dh（表示開始ライン）を A に読む
LCDXY        EQU $870F  ; 行 D、桁 E の文字の左上を、次に書く所にする（段 = 790Dh + D、横 = E × 6）
LCDDLY       EQU $87B5  ; 256 × 144 回の空回り（液晶の初期化の間の待ち）
LCDSETLN     EQU $87DB  ; 40h + 790Dh × 8 をポート 40h に出す（表示開始ラインの命令）
LCDCOLH      EQU $87E6  ; A の上位 4 ビットを、横位置の上位を決める命令（10h + 上位）にする
CURSOR       EQU $87EF  ; D 行 E 桁にカーソルを描く。779Ah の bit 0 が 1 なら ROM の 8806h にある 6 バイトの点の並びを、0 なら文字 87h（四角）を出す
TICKCNT      EQU $899C  ; 7A9Ch〜7A9Dh の 4 桁の 10 進（BCD）を 1 増やす。キーが無い間、タイマの印ごとに呼ばれる
KEYBLINK     EQU $89AC  ; D を 7965h に書いて 9403h（カーソルの点滅）を呼び、7965h を D に読み直す
KEYSLEEP     EQU $8A5B  ; 休む。87DBh で液晶を整え、電池を調べ、78F0h の bit 2 が 0 なら全部の行を選んで EI と HALT。起きたら行を戻す。休む前にキーか割り込みの要因があれば休…
WAIT50       EQU $8AAD  ; 8ABCh を BC = 0050h で
WAIT14C      EQU $8AB6  ; 8ABCh を BC = 014Ch で
WAITBC       EQU $8ABC  ; BC を 0 まで 1 ずつ減らす
KEYHOOK      EQU $8D3A  ; 8D70h の前処理（上の説明）
MUL6         EQU $8E13  ; HL = A × 6（キーの表を引くため）
KEYASCII     EQU $8E1E  ; bit 7 を消したキーコードで、1 バイトの表を引く
REPINIT      EQU $8E34  ; 78F1h（リピートが始まるまで）を 797Eh に写す。AF は積んで戻す
REPNEXT      EQU $8E3D  ; 78F2h（リピートの間）を 797Eh に写す。AF は積んで戻す
AUTOOFFC     EQU $8E46  ; 78F0h の bit 1 が 0 なら BE32h（自動電源オフ）を呼ぶ。1 なら何もしない
BATIND       EQU $8E9E  ; 7903h の bit 0 が 0 のとき、8ED1h（A = 0Fh）で調べ、弱ければ 8EF3h で印を出す（BC6Dh、BFA6h の行き先）
BATONKEY     EQU $8EB0  ; 8EE9h で弱ければ B = 7Fh にする（ON を押したときの処理）
BATCHKC      EQU $8EBC  ; 8EE9h で弱ければキャリー = 1 で戻る。そうでなければ 8E9Eh と同じことをして キャリー = 0
BATPORT      EQU $8EE9  ; ポート 1Dh の bit 0 を少し間をおいて 2 回読む
BATON        EQU $8EF3  ; 7903h の bit 0 を立てる、消す。インジケータを描き直す
BATOFF       EQU $8F00  ; 7903h の bit 0 を立てる、消す。インジケータを描き直す
SIOGETLN     EQU $8F46  ; 1 行を 7B00h に受ける（下の説明）
SIOHALFBIT   EQU $92EA  ; 速さに合わせた BC で WAITBC を呼ぶ。半ビットの待ち
SIOBITW      EQU $9352  ; SIOHALFBIT を 2 回。1 ビットの送受信のループと合わせて 1 ビットになる
SIOCWAIT     EQU $9393  ; 8ABCh（BC = 20h）を 777Bh の下 2 ビットの回数
WAITA        EQU $93AA  ; 8ABCh（BC = 20h）を A 回
COLDST       EQU $93AD  ; 冷えた状態からの起動。IM 1、DI、ポート 19h に 1、ポート 15h の bit 6 を 0 にして、頁 1 の FFFAh（C000h）へ
FARCALL      EQU $93CB  ; 頁をまたぐ呼び出し。表の 120 個も使う
FARRET       EQU $93F1  ; 頁をまたぐ呼び出しの戻り
SELP1        EQU $94A1  ; 頁 1 を選ぶ（7900h とポート 69h）
SELP2        EQU $94AC  ; 頁 2 を選ぶ（7900h とポート 69h）
SELP3        EQU $94B1  ; 頁 3 を選ぶ（7900h とポート 69h）
SELP4        EQU $94B6  ; 頁 4 を選ぶ（7900h とポート 69h）
SELP5        EQU $94BB  ; 頁 5 を選ぶ（7900h とポート 69h）
SELP7        EQU $94C0  ; 頁 7 を選ぶ（7900h とポート 69h）
SELP8        EQU $94C5  ; 頁 8 を選ぶ（7900h とポート 69h）
SELP13       EQU $94CA  ; 頁 13 を選ぶ（7900h とポート 69h）
SELP14       EQU $94CF  ; 頁 14 を選ぶ（7900h とポート 69h）
SELP15       EQU $94D4  ; 頁 15 を選ぶ（7900h とポート 69h）
CLRBUF       EQU $94E4  ; 7D00h〜7DFFh の 256 バイトを 0Dh で埋める（BE41h の行き先）
AUTOOFF      EQU $94FB  ; 9502h と同じだが、7F20h は A5h のまま（BE32h が頁 1 を選んで来る）
POWEROFF     EQU $9502  ; 9514h で目印を書き、7F20h を 5Ah にしてから、頁 1 の FF43h、FF55h の後始末を呼び、8E4Fh へ（BD2Dh が頁 1 を選んで来る）
OFFMARK      EQU $9514  ; 7F20h〜7F27h を A5h で埋める
B_CALL       EQU $9555  ; BASIC の CALL 命令
RUNMODE      EQU $961A  ; RUN モードの始まり。状態を初期化して、キーを読んで振り分ける輪（9668h）に入る
INPRESET     EQU $9D8D  ; 7965h の bit 1 が 0 なら、オートリピートの数えを入れ直して bit 1 を立てる
ENTERKEY     EQU $9D9D  ; ENTER の処理（行を中間コードにして実行するか、行として登録する）
FILLCR       EQU $9E9D  ; IY の次から、その 256 バイトの区切りの終わり（下位が FFh の所）までを 0Dh で埋める
LINENUM      EQU $9EFB  ; 入力の行（7C00h〜）の頭の数字を、6 桁まで BCD にして R0 のバイト 2〜4 に詰める。BASIC の行番号を打ったときの処理の入口
LINELEN      EQU $A0E4  ; HL の次から 0Dh までの長さを B に数える。1Fh の後ろの 2 バイトは飛ばして 3 と数える（BASIC の行の中の行番号の形）
EXSTMT       EQU $A27F  ; 文を 1 つ実行する
DISPCMD      EQU $A334  ; 命令の表を引く
GOCMD        EQU $A3CE  ; 表の頁を選んで処理へ飛ぶ
ENDSTMT      EQU $A3DB  ; 文の後。:、行の終わり、飛び先を扱う
DOLET        EQU $A47E  ; 英字で始まる文（代入、直接入力の計算）
NXTCHR       EQU $A620  ; 空白を飛ばして次の文字を読む
SKIPLBL      EQU $A62A  ; 次の文字が " なら閉じる " まで、* ならラベルの名前（英字と数字）の終わりまで飛ばす。その後に : があればもう 1 つ進む
ISALPHA      EQU $A671  ; A が A〜Z か
ISDIGIT      EQU $A678  ; A が 0〜9 か
ERRPRG       EQU $A763  ; ERROR nn IN 行番号 を表示
ERRNUM       EQU $A80C  ; 7F34h（エラーの番号、BCD）を 2 文字の数字にして (DE) へ書く。十の位が 0 なら空白
CLRR0BUF     EQU $A828  ; 7F10h〜7F27h の 24 バイトを空白で埋める（表示の組み立てに使う）
BRKSHOW      EQU $A834  ; BREAK IN 行番号 を表示
NEXTLN       EQU $A8A1  ; 次の行の番号を作る。7923h + 1 が 6 以上なら 1 行スクロールして 5 にする
SAVEANS      EQU $A8C5  ; R1 を 79C8h（と条件によって 79A0h）に写す。計算の結果を残す処理と見られる
SWAPANS      EQU $A909  ; 79C8h の 8 バイトと R0 を入れ替える（BDE7h の行き先）
SWAP8        EQU $A90F  ; (HL) と (DE) を BC バイト入れ替える。A909h の後半
CLSPRM       EQU $A950  ; 画面を 144 個の空白で消し、7923h を FFh にしてから A967h（0 行目に >）
PROMPT2      EQU $A963  ; A967h と同じで、< を出す
SHOWANS      EQU $A9D1  ; RUN モードの計算の結果を、BF85h で文字にして次の行に出す
CURHIDE      EQU $AF9E  ; 入力中なら、カーソルの位置にその下の文字（79E8h）か空白を描いてカーソルを消す
INKEYLN      EQU $B490  ; B60Dh でキーを待って文字にし、7906h〜7907h に置く
ISLETTER     EQU $B5DB  ; A が A〜Z か a〜z か
KEYWAITCH    EQU $B60D  ; 8873h で待ち、8D70h で文字にする。7901h の bit 4 が立っていれば消してインジケータを描き直す
PUTLN        EQU $B626  ; 7906h の文字を入力の行（7C00h + 7924h）に入れ、カーソルの位置に表示して進める。行の端では空行を作る（868Bh）
CURPLACE     EQU $B8E6  ; 7929h などから画面のカーソルの位置を計算して 7920h に書き、行の終わりなら _、途中なら 87EFh を描く
FINDFF       EQU $B972  ; 7913h から FFh を探す。HL = 見つけた所、DE = その 1 つ前
CURDRAW      EQU $B99A  ; カーソルの位置に、その下の文字か空白を描く
INTRPT       EQU $B9B9  ; 割り込みの処理
SIORECV      EQU $B9E8  ; 通信の 1 文字を受信バッファへ
INTSAVE      EQU $BA94  ; ポート 16h を 7798h に控える
SETPAGE      EQU $BAB2  ; A の頁をポートに出す（7900h は変えない）
SELP18       EQU $BABD  ; 頁 18 を選ぶ（7900h とポート 69h）
FARCALL0     EQU $BAF0  ; 頁 0 の中の 15 か所（頁 19、21 を呼ぶ）
FARCALLX     EQU $BB3B  ; 頁をまたぐ呼び出し（頁 1〜21 から使う形）

;=====================================================================
; 3. ワークエリア（RAM。番地の順）
;
; 7700h〜7FFFh の多くは ROM が使う場所です。書き換えるときは 10 章を読んでから。
; 範囲を持つものは先頭の番地です。7E00h は INKEY2 のほか、文字列の作業や
; ファイル名の組み立て（FNAME）にも使います。7D00h（LINEBUF）は C や CASL も使います。
;=====================================================================

RFLNNO       EQU $7778  ; RFILE の Load でデータを TEXT に読み込むとき、行に付ける行番号。78E3h ずつ増やす
SIOCWT       EQU $777B  ; ソフトウェアの SIO で 1 文字ごとに足す待ちの回数（下位 2 ビット）。9393h（SIOCWAIT）が見る（11 ピンの通信の処理 §23.2.2）。BFC1h が 0 …
INTSRC       EQU $7798  ; 割り込みの要因（ポート 16h の控え）。キーを待つ処理が 0 にして使う
CNTLST       EQU $779C  ; 液晶のコントラスト（0〜10、既定 5）。§10.4
SIOTIMEO     EQU $779E  ; 通信の待ち時間の初期値。BFC1h が 02D0h を入れる
U1TIMER      EQU $77A0  ; 通信の待ち時間の数え。779Eh から写して 1 ずつ減らす（頁 14）
U1RD         EQU $77A2  ; 受信バッファの読む位置（7B00h からの下位バイト）
U1WR         EQU $77A3  ; 受信バッファの書く位置。割り込みが書き進める
U1FLAG       EQU $77A4  ; 受信の流れの制御のビット。bit 5 は相手に XOFF（13h）を送った印
U1NEXT       EQU $77A5  ; 行の終わりの変換で、次に返す LF
U1PEEKC      EQU $77A6  ; 見ただけの文字
U1RXST       EQU $77A7  ; bit 0 = U1NEXT がある、bit 1 = U1PEEKC がある、bit 7 = バッファが一杯
FILENO       EQU $77A8  ; PRINT # などで指定したファイルの番号（頁 1 の EEADh が数字を読んで入れる）
RFSIZE       EQU $77A9  ; RFILE の Init で指定したファイルの大きさ（バイト）
FILEMD       EQU $77AB  ; bit 0 が 1 のとき、ファイルの処理はデータファイル（種類 FCh）を扱う。0 ならプログラムファイル（FBh）
FCBNO        EQU $77AC  ; OPEN する番号の印。#2 は 40h、#3 は 80h（頁 4 の F992h）。bit 6 が立つと FCB は 77BBh、立たないと 77D0h
FCBMD        EQU $77AD  ; OPEN の形。INPUT で 1、OUTPUT で 2。3 は APPEND（ファイルの終わりから書く）
FCBPTR       EQU $77B0  ; 今使っている FCB の番地（77BBh か 77D0h）
DATTOP       EQU $77B9  ; データファイルの始まり（プログラムファイルの終わり）。20 章
FCB2         EQU $77BB  ; データファイルの FCB（ファイルを開いたときの控え）。#2 の分（77ACh = 40h で bit 6 が立つ）
FCB3         EQU $77D0  ; データファイルの FCB。#3 の分（77ACh = 80h）
SIOFLOW      EQU $77E5  ; 通信の設定のビット。BFC1h が 2 を入れる。受信の割り込みが bit 0 と bit 1 で流れの制御の仕方を決める
CTYPEPTR     EQU $77E7  ; 制御構造の大きさの表（77E8h〜）の位置の下位バイト。RUN で E8h にする
CTYPESTK     EQU $77E8  ; 制御構造（FOR など）1 段ごとの大きさ。FOR では 12h（18）が入った
FIXVAR       EQU $7800  ; 変数 A〜Z。1 個 8 バイトで、7800h が Z、78C8h が A
CASTIME      EQU $78D0  ; 11 ピンの信号の時間の表。起動時に頁 1 の FB14h が FB23h から写す。テープ（CAS:）用と考えられる
TXSTEP       EQU $78E3  ; TEXT の行番号の増分（既定 10）。BFC1h が入れる
OPENFL       EQU $78E5  ; 開いているファイルの印（OPEN が 77ACh の値を重ねる）。ほかのビットを通信と装置の処理が使う
IOBUFP       EQU $78E7  ; 入出力のバッファの番地（ふだん 7B00h）
IOBUFN       EQU $78E9  ; 入出力のバッファの大きさ（100h など。頁 1 の F274h）
SIOSTAT      EQU $78EC  ; 送受信の状態のビット。受信では bit 7 で終わりを知らせる
SIOBAUD      EQU $78ED  ; 通信の速さ（既定 4 = 1200 ボー）
SIOFORM      EQU $78EE  ; 通信の形（既定 82h）。bit 2 と bit 0 で行の終わりのコードを決める
SIOEOF       EQU $78EF  ; ファイルの終わりのコード（既定 1Ah）
KEYOPT       EQU $78F0  ; キー入力の設定のビット。bit 1 が 1 だと自動電源オフをしない。bit 3 が 1 だとフック 78FAh を呼ばない。bit 4、5 は 11 ピンとのやりとり（§10.…
RPTDLY       EQU $78F1  ; オートリピートが始まるまでの数（既定 50h）
RPTINT       EQU $78F2  ; オートリピートの間の数（既定 08h）
APOCNT       EQU $78F4  ; 自動電源オフまでのタイマの回数（既定 069Eh）
HOOKSIO      EQU $78F7  ; フック。通信の処理（9022h）から JP で入る。ふだん RET
HOOKCHR      EQU $78FA  ; フック。キーコードを文字に直す処理（8D3Ah）の 8D42h が CALL する。78F0h の bit 3 が 1 なら呼ばない。ふだん RET
HOOKKEY      EQU $78FD  ; フック。キーを待つ処理（88C4h）が呼ぶ。ふだん RET
CURPAGE      EQU $7900  ; 今 C000h に見えている頁の番号
CPSKNA       EQU $7901  ; インジケータのビット。bit 1 が CAPS、bit 2 がカナ
MODEFLAG     EQU $7902  ; インジケータとモードのビット。bit 3 が 1 なら TEXT の処理中で、ファイルの処理は TEXT の領域を使う
YLINES       EQU $790D  ; 表示開始ライン（0〜7。8 倍が点の数）
FILECNT      EQU $790E  ; ファイルを探すときの番号（見つけた順に 1、2、…）
FNAMEFL      EQU $790F  ; ファイル名を読むときの印。bit 5 で * を許し、bit 7 は名前、bit 6 は拡張子に * があった印
FILEPTR      EQU $7911  ; 今のファイルの見出しの番地。探す処理（頁 4 の C683h）が書く
CURX         EQU $7920  ; カーソルの桁（0〜23）
CURY         EQU $7921  ; カーソルの行（0〜5）
SIOTEXT      EQU $792F  ; bit 0 = 1 で行番号を付けない（line number = no）。bit 7 は画面の 9 番目の項目 option が使う（画面には出ない）
USERHI       EQU $7930  ; 機械語の場所（USER）の下の端の上位バイト。ふだん 0。モニタの USER の表示が [7FFEh] と比べる
PORT13       EQU $7932  ; 起動時に読んだポート 13h の値。bit 7 でカナの有無を分ける
BPFLAG       EQU $7933  ; BP を書き込んだ印（bit 0〜3 が 1〜4 番目）
BPADR        EQU $7934  ; BP の番地（4 つ）
GOSUBSTK     EQU $7950  ; GOSUB の戻り先の表。1 段 2 バイトで 10 段
KEYST        EQU $7965  ; キー入力の状態のビット。キーの処理が bit 1〜4 を消したり立てたりする
INKEY1       EQU $7966  ; INKEY$ で読んだキーコード。同時押しは 52h
TXTTOP       EQU $7973  ; TEXT の領域の始まり（FFh の印の場所）
TXTEND       EQU $7975  ; TEXT の領域の終わり（FFh の印の場所）
RPTCNT       EQU $797E  ; オートリピートの数えの残り
CALLIX       EQU $79B5  ; BASIC が読んでいる位置。CALL などが IX をここに控える
BPSAVE       EQU $79BE  ; BP の番地にあった元のバイト
PASSWD       EQU $79C0  ; パスワード。PASS 命令（頁 14 の D193h）と頁 1 の E951h が使う
BASFL        EQU $79D9  ; BASIC の状態のビット。bit 4 はパスワードが掛かっている印と考えられる（SAVE、LOAD、PASS が見る）
BASSTART     EQU $79E1  ; BASIC のプログラムの始まり（FFh の印の場所）
BASEND       EQU $79E3  ; BASIC のプログラムの終わり（FFh の印の場所）
WAITVAL      EQU $79E5  ; WAIT の値
CURCHR       EQU $79E8  ; カーソルの所の文字。点滅のときに書き戻す
CSTKPTR      EQU $79F3  ; 制御構造のスタック（7AA6h〜7AFFh）の位置の下位バイト。RUN で A6h
GSTKPTR      EQU $79F4  ; GOSUB の表（7950h〜）の位置の下位バイト。RUN で 50h、1 段ごとに 2 増える
VSTKPTR      EQU $79F5  ; 値のスタックの次の場所（7A00h + 値）
OSTKPTR      EQU $79F6  ; 演算子のスタックの次の場所（7A00h + 値）
STRPTR       EQU $79F7  ; 文字列の作業場所の次の場所（7E00h + 値）
VARBTM       EQU $79FC  ; 変数の領域の下の端（空きの上の端）。何も無いとき 7700h
DATAPTR      EQU $79FE  ; READ が次に読む DATA の場所。RUN で [79E1h] + 3（最初の行の長さのバイト）に戻す（BASIC インタプリタ）
OPSTK        EQU $7A00  ; 演算子のスタック
VALSTK       EQU $7A10  ; 値のスタック
BPCOUNT      EQU $7A27  ; BP の回数（BP 番地-回数）
BPLEFT       EQU $7A2B  ; 回数の残り
CALLINE      EQU $7A60  ; 最後の計算の結果の行（24 文字）。数を文字列に直す処理（BF85h）が右寄せで書く。12+3 の後に右詰めで 15. が入っていた
CASSUM       EQU $7A6A  ; 検査値（1 のビットの数を 16 ビットで数えたもの）
RADDEG       EQU $7A78  ; 角度の換算の定数（180 ÷ π）。起動時に頁 1 の C281h から写す
STMTPTR      EQU $7AA0  ; 実行中の文の場所
CONTPTR      EQU $7AA2  ; CONT で続ける場所
ERRPTR       EQU $7AA4  ; エラーが起きた場所
CTLSTK       EQU $7AA6  ; 制御構造（FOR、REPEAT、WHILE、SWITCH）のスタック。FOR は 1 段 18 バイトで、先頭 2 バイトが変数の番地。STAT（頁 4）は同じ場所を別の作業に使う
MONEADR      EQU $7AE2  ; E の画面の番地とカーソル。始めは 00F0h
U1BUF        EQU $7B00  ; 受信バッファ（受けた値を 2 バイトずつ書く）、入出力のバッファ。モニタの表示の組み立てや、RAM-FILE-BACKUP のポインタの控え（7B00h〜7B05h）にも使う
INBUF        EQU $7C00  ; 入力の行のバッファ（直接入力やプログラムの行の編集）。カーソルの所の文字は 7C00h + 桁
LINEBUF      EQU $7D00  ; 入力の行を中間コードに直した結果を置く場所（頁 0 の 96E7h、9893h）
INKEY2       EQU $7E00  ; INKEY$ で読んだ文字の ASCII。§10.5
FNAME        EQU $7E00  ; ファイル名（8 文字 + 拡張子 3 文字）を組み立てる場所。7E0Ch〜7E16h は比べる相手の名前（§10.7）
MONSADR      EQU $7ED6  ; S の次の番地。始めは 00FFh
MONDADR      EQU $7EDA  ; D の次の番地。始めは 00F0h
VARNM        EQU $7F0A  ; 読んだ変数名の 2 バイト
R0           EQU $7F10  ; 数のレジスタ R0（8 バイト）。計算の処理の中心
R1           EQU $7F18  ; 数のレジスタ R1。2 バイトの値の受け渡しにも使う
R2           EQU $7F20  ; 数のレジスタ R2。OFF が 7F20h〜7F27h に目印を書く（§10.9）
R3           EQU $7F28  ; 数のレジスタ R3。行番号などの作業にも使う
FPFLAG       EQU $7F31  ; 4 つの場所それぞれの印のビット（bit 0 が R0、bit 1 が R1、bit 2 が R2、bit 3 が R3）
VARFLAG      EQU $7F33  ; 変数の種類のビット
ERRNO        EQU $7F34  ; エラーの番号の作業。エラーの処理が 10h、20h などを書く
RUNFLAG      EQU $7F35  ; 実行の状態のビット（19.6）
EXEFLAG      EQU $7F36  ; 実行の印のビット（19.6）
SAVEIX       EQU $7F38  ; BASIC が読んでいる位置（IX）の控え
NEXTPTR      EQU $7F3A  ; 実行中の行の、長さのバイトの番地。行 10 の実行中に [79E1h] + 3 だった
FILETOP      EQU $7FFE  ; ファイルの領域の始まり（USER の終わり + 1）。起動時と RAM の初期化で 0100h

;=====================================================================
; 4. 頁 1〜21 の中のルーチン
;
; C000h〜FFFFh は頁を切り替えて見る場所なので、ここの番地はその頁を選んで
; いるときだけ正しく、そのまま CALL しても呼べません。頁をまたぐ呼び出しの
; ルーチン（FARCALLX、BB3Bh）を使い、CALL の直後に頁番号（1 バイト）と
; 番地（2 バイト）を置きます。戻る先はデータの後ろではなく、その 6 バイトを
; 含むルーチンを呼んだ所なので、小さなルーチンにして CALL します。例:
;
;           CALL  TOADDR        ; ここへ戻る
;           ...
;   TOADDR: CALL  FARCALLX      ; 頁を選んで飛ぶ（93CBh の FARCALL でもよい）
;           DB    2             ; 頁 2
;           DW    0FF2Bh        ; 頁 2 の FF2Bh（文字列を数にする）
;
; 頁の切り替えのしくみは 9 章 §9.2 と 17 章 §17.1 にあります。
; 1〜3 の部と名前がぶつかるもの、BASIC のキーワードと同じ名前のものは入れていません。
;=====================================================================

; 頁 1
COLDSTART    EQU $C000  ; 冷えた状態からの起動
RESTART1     EQU $C0CC  ; 再起動（頁 0 の BFF4h から）
B_LIST       EQU $C8C8  ; BASIC の LIST 命令の処理
B_LPRINT     EQU $CAB1  ; BASIC の LPRINT 命令の処理
B_PRINT      EQU $CC33  ; BASIC の PRINT 命令の処理
B_LNINPUT    EQU $CE7D  ; BASIC の LNINPUT 命令の処理
B_INPUT      EQU $CE85  ; BASIC の INPUT 命令の処理
KWINDEX      EQU $D007  ; 先頭の文字 A〜Z ごとに、KWTABLE の中の始まりの番地（2 バイト × 26）。その文字で始まる語が無ければ 0000h
KWBYCODE     EQU $D03B  ; コード 00h〜FFh ごとに、KWTABLE の中の名前の番地（2 バイト × 256）。LIST で文字に戻すときに使う
KWTABLE      EQU $D23B  ; 名前の表。1 語は「長さ 1 バイト、名前、コード 1 バイト」。先頭の文字ごとにまとまり、まとまりの間に 00h が入る
KWENDX       EQU $D5C0  ; ENDIF と ENDSWITCH の 2 語だけの表。同じ形
DETOKEN      EQU $D860  ; 行を文字に戻す（推定）
CRUNCH       EQU $D8FB  ; 1 行を中間コードに変える
CRUNCH0      EQU $D904  ; 入力行を中間コードにする（推定）
KWMATCH      EQU $DCBF  ; 打った文字に合うキーワードを表から探す
B_NEW        EQU $DF36  ; BASIC の NEW 命令の処理
B_DIM        EQU $DF92  ; BASIC の DIM 命令の処理
B_TRON       EQU $E037  ; BASIC の TRON 命令の処理
B_TROFF      EQU $E03D  ; BASIC の TROFF 命令の処理
B_RENUM      EQU $E043  ; BASIC の RENUM 命令の処理
B_DELETE     EQU $E3E9  ; BASIC の DELETE 命令の処理
B_LLIST      EQU $E488  ; BASIC の LLIST 命令の処理
PRTCONV      EQU $E6FF  ; 文字を CE-126P の文字に置き換える。20h 未満、7Fh〜9Fh などは空白、0 と O は別のコードにする
PRTCRLF      EQU $E75A  ; 0Dh、0Eh を送る（行送り）
PRTBYTE      EQU $E766  ; 1 バイトを送る（XOUT = 0）
PRTDEV       EQU $E7EE  ; 機器のコードを送る（XOUT = 1）
PRTACKH      EQU $E87F  ; ACK を 2 回見て、どちらも 1 なら キャリー = 0
PRTACKL      EQU $E893  ; ACK を 2 回見て、どちらも 0 なら キャリー = 0
PRTWAIT      EQU $E8D0  ; 約 2 ms の待ち（E8CAh は 3 回で約 6 ms）
B_BLOAD      EQU $E8E3  ; BASIC の BLOAD 命令の処理
B_BSAVE      EQU $EAAA  ; BASIC の BSAVE 命令の処理
B_OPEN       EQU $F6C1  ; BASIC の OPEN 命令の処理
B_CLOSE      EQU $F8D7  ; BASIC の CLOSE 命令の処理

; 頁 2
NUMSUB       EQU $C4D7  ; R0 と R1 の四則（BEDDh、BED7h、BED1h、BECBh）。頁 4、13、16、18 が使う
NUMADD       EQU $C4DA  ; R0 と R1 の四則（BEDDh、BED7h、BED1h、BECBh）。頁 4、13、16、18 が使う
NUMMUL       EQU $C551  ; R0 と R1 の四則（BEDDh、BED7h、BED1h、BECBh）。頁 4、13、16、18 が使う
NUMDIV       EQU $C5CB  ; R0 と R1 の四則（BEDDh、BED7h、BED1h、BECBh）。頁 4、13、16、18 が使う
OPPRIO       EQU $DCAA  ; 演算子の優先順位を返す
NUMIN        EQU $E073  ; 文字の数を 8 バイトの数にする
STR2NUM      EQU $E078  ; 文字列を数にする（BE4Dh）
INT2NUM      EQU $E160  ; 16 ビットの整数を数にする
VARREF       EQU $E1C2  ; 変数名を読んで場所を求める（頁 0 の BEA1h から）
VARNAME      EQU $E2DC  ; 変数名を読んで 7F0Ah、7F0Bh、7F33h を作る
VARSRCH      EQU $E37A  ; 変数の領域から変数を探す
DOOP         EQU $E4EA  ; 演算子のスタックの一番上を 1 つ計算する
LINEARG      EQU $E6DC  ; 飛び先（行番号、ラベル）を読む
B_RUN        EQU $E768  ; BASIC の RUN 命令の処理
B_GOTO       EQU $E7CF  ; BASIC の GOTO 命令の処理
B_GOSUB      EQU $E808  ; BASIC の GOSUB 命令の処理
B_RETURN     EQU $E829  ; BASIC の RETURN 命令の処理
B_RESTORE    EQU $E841  ; BASIC の RESTORE 命令の処理
B_READ       EQU $E863  ; BASIC の READ 命令の処理
B_CONT       EQU $E8FE  ; BASIC の CONT 命令の処理
B_LOCATE     EQU $E930  ; BASIC の LOCATE 命令の処理
B_CLS        EQU $E987  ; BASIC の CLS 命令の処理
B_END        EQU $E9AE  ; BASIC の END 命令の処理
B_WAIT       EQU $E9C2  ; BASIC の WAIT 命令の処理
B_DATA       EQU $E9F1  ; BASIC の DATA 命令の処理
B_RANDOMIZE  EQU $EA26  ; BASIC の RANDOMIZE 命令の処理
LINESRCH     EQU $EAC6  ; 行番号の行を探す
LBLSRCH      EQU $EB2D  ; ラベルの行を探す
B_REM        EQU $EC11  ; BASIC の REM 命令の処理
B_LET        EQU $EC2B  ; BASIC の LET 命令の処理
INTBYTE      EQU $ED84  ; R0 を 0〜255 の整数にして 7F18h へ（頁 0 の BD5Ah から）
INTWORD      EQU $ED90  ; R0 を 0〜65535 の整数にして 7F18h へ（頁 0 の BF37h から）
B_STOP       EQU $EEA4  ; BASIC の STOP 命令の処理
B_RADIAN     EQU $EEAB  ; BASIC の RADIAN 命令の処理
B_GRAD       EQU $EEAF  ; BASIC の GRAD 命令の処理
B_DEGREE     EQU $EEB3  ; BASIC の DEGREE 命令の処理
B_CLEAR      EQU $EEC2  ; BASIC の CLEAR 命令の処理
NUM2STR      EQU $EF25  ; 数を文字列にする（PRINT 用 BE3Bh、STR$ 用 BF85h）
NUM2STRS     EQU $EF33  ; 数を文字列にする（PRINT 用 BE3Bh、STR$ 用 BF85h）
B_ON         EQU $F243  ; BASIC の ON 命令の処理
GETXY        EQU $F627  ; (x,y) を読む（BC3Ah。頁 13、14）
B_OUT        EQU $FA10  ; BASIC の OUT 命令の処理

; 頁 3
MENUKEY0     EQU $C456  ; メニューでキーを待つ（モードのキーは頁 0 へ渡す）
TEXTMODE     EQU $C9C4  ; TEXT モードへ（頁 15 の D4FDh）
STATMODE     EQU $D5A8  ; STAT モードへ（BCBEh）
CASLSTART    EQU $D610  ; CASL
B_MON        EQU $EE39  ; BASIC の MON
MONUSER      EQU $EF61  ; USER
MONSET       EQU $F069  ; S
MONDUMP      EQU $F12E  ; D
MONPRT       EQU $F2FC  ; P
MONGO        EQU $F305  ; G
MONREAD      EQU $F31B  ; R
MONWRITE     EQU $F39D  ; W
MONEDIT      EQU $F536  ; E
CONTRAST     EQU $FE05  ; コントラストの画面

; 頁 4
B_FILES      EQU $C033  ; BASIC の FILES 命令の処理
FILELIST     EQU $C07B  ; ファイルの一覧を作る（BDD5h）
B_SAVE       EQU $C28B  ; BASIC の SAVE 命令の処理
FNAMEIN      EQU $C3B1  ; IX の所からファイル名を読み、7E00h〜7E0Ah に組み立てる
FNCMP        EQU $C4A1  ; 7E00h と 7E0Ch の 11 バイトを比べる。同じなら Z = 1
ISTEXT       EQU $C4B1  ; 7902h の bit 3 を調べる。TEXT の処理中なら Z = 0
B_KILL       EQU $C4CB  ; BASIC の KILL 命令の処理
FILEALLDEL   EQU $C53C  ; 全ファイルを消す（BDC3h）
B_LOAD       EQU $C575  ; BASIC の LOAD 命令の処理
FSIZE        EQU $C5E6  ; 読み込むファイルと今の領域の大きさを比べ、あける量か詰める量を求める
CURAREA      EQU $C62F  ; 今の領域（BASIC か TEXT）の始まりを DE、終わりを HL に入れる。BC には見出しの大きさ（BASIC は印を足した 26h、TEXT は 22h）を入れる
B_LFILES     EQU $C649  ; BASIC の LFILES 命令の処理
FNEXT        EQU $C683  ; 次のファイルへ進む（§20.5）
BASEN        EQU $C743  ; BASE-n を始める
BRKPOINT     EQU $D29C  ; モニタのブレークポイント（BCD0h）
ROMAKANA     EQU $DC8B  ; ローマ字かな変換

; 頁 5
ASMSTART     EQU $C000  ; アセンブラのメニュー（< Asm Display Print >）。user area=、work area= を出す（文字列は E724h）
ASMERR       EQU $E646  ; エラーの番号から文を選んで出す
ASMSELECT    EQU $FF00  ; Assembler Casl Pic の選択（§22.1.1）

; 頁 7
OLDCHECK     EQU $C000  ; 別の検査。頁 0 の BCA9h → 9602h → 94C0h（頁 7）→ FFF9h

; 頁 8
C_START      EQU $C000  ; C モードの起動
C_MENU       EQU $C01B  ; メニューへ戻る（BREAK のときも）
C_TRACE      EQU $CD15  ; トレースの 1 行表示
C_LIBCALL    EQU $D109  ; ライブラリ関数を呼ぶ（7C47h = 番号 1〜89）
C_MALLOC     EQU $DE56  ; malloc
C_FREE       EQU $DECF  ; free

; 頁 9
C_RUN        EQU $C000  ; 中間コードを実行する。終わると 7C03h = エラー番号
C_VARFIND    EQU $F666  ; 変数を探す

; 頁 10
CLIBNAMEP    EQU $F6D9  ; 名前への番地（2 バイト、下位が先）が 89 個。名前の ABC 順
CLIBNAME     EQU $F78B  ; 名前の文字列（00h で終わる）が 89 個
CLIBPROTO    EQU $F9C4  ; 形の表への番地が 89 個。並びは CLIBNAMEP と同じ

; 頁 13
ED_BS        EQU $C000  ; BS
ED_DEL       EQU $C01D  ; カーソルの文字を消す
ED_REDRAW    EQU $C1C5  ; 行の再表示
B_LINE       EQU $C308  ; BASIC の LINE 命令の処理
B_CIRCLE     EQU $C8C5  ; BASIC の CIRCLE 命令の処理
B_PAINT      EQU $D614  ; BASIC の PAINT 命令の処理
ED_INS       EQU $D8CC  ; 挿入モードの切り替え
ED_CHAR      EQU $D8E3  ; 1 文字を入力行へ（挿入モードなら空ける）
ED_STR       EQU $D90E  ; 複数文字を入力行へ
ED_TAB       EQU $D947  ; 0Ah

; 頁 14
B_IF         EQU $C000  ; BASIC の IF 命令の処理
B_ELSE       EQU $C0C9  ; BASIC の ELSE 命令の処理
B_ENDIF      EQU $C12E  ; BASIC の ENDIF 命令の処理
CSTKCHK      EQU $C173  ; 制御のスタックに A バイトの空きがあるか
CSTKTOP      EQU $C19D  ; 制御のスタックの一番上の種類を返す
CSTKPUSH     EQU $C1B4  ; A バイト積み、種類のスタックに A を書く
CSTKPOP      EQU $C1CB  ; A バイト下ろす
B_WHILE      EQU $C1FA  ; BASIC の WHILE 命令の処理
B_WEND       EQU $C25A  ; BASIC の WEND 命令の処理
B_REPEAT     EQU $C2E1  ; BASIC の REPEAT 命令の処理
B_UNTIL      EQU $C300  ; BASIC の UNTIL 命令の処理
B_SWITCH     EQU $C33A  ; BASIC の SWITCH 命令の処理
B_CASE       EQU $C449  ; BASIC の CASE 命令の処理
B_DEFAULT    EQU $C47E  ; BASIC の DEFAULT 命令の処理
B_ENDSWITCH  EQU $C4B3  ; BASIC の ENDSWITCH 命令の処理
B_ERASE      EQU $C56A  ; BASIC の ERASE 命令の処理
B_FOR        EQU $C62B  ; BASIC の FOR 命令の処理
B_NEXT       EQU $C710  ; BASIC の NEXT 命令の処理
B_GPRINT     EQU $C889  ; BASIC の GPRINT 命令の処理
B_PSET       EQU $C9B6  ; BASIC の PSET 命令の処理
B_PRESET     EQU $C9E7  ; BASIC の PRESET 命令の処理
B_GCURSOR    EQU $C9FB  ; BASIC の GCURSOR 命令の処理
LCD_RDB      EQU $CA08  ; 液晶の 1 バイトを読む、書く（BC40h、BC46h）
LCD_WRB      EQU $CA38  ; 液晶の 1 バイトを読む、書く（BC40h、BC46h）
B_PIOPUT     EQU $CAE0  ; BASIC の PIOPUT 命令の処理
B_PIOSET     EQU $CB0F  ; BASIC の PIOSET 命令の処理
U1TXB        EQU $CBA4  ; 71h の bit 0 と bit 2 が立つのを待って 72h に書く。65,536 回で諦める
U1PUTC       EQU $CBCB  ; A を 1 文字送る（下の手順）
U1CTS        EQU $CC3A  ; RS/CS のときだけ 63h の bit 3（CTS）を見る
U1PEEK       EQU $CCC3  ; 次の文字を取り出さずに見る。待たない
U1PEEKT      EQU $CD2C  ; 次の文字を取り出さずに見る。時間切れまで待つ
U1GETC       EQU $CD7F  ; 1 文字受ける。時間切れまで待つ
U1OPEN       EQU $CD94  ; 0038h に JP BC37h を書く。63h = 0、60h = 2、74h = 1、リセット、モードと速さを書き、誤りの印を消し、受信バッファを空にする。63h = 0 で…
U1CLOSE      EQU $CDD7  ; ファイルの終わりのコードを送り、Xon/Xoff なら XOFF（13h）を送る。送り終わるのを待ってから 63h = 0、ワークを 0、71h = 10h、18h = 0、60…
U1MODE       EQU $CE21  ; 78EDh から 70h、78EEh から 71h のモードを書く
U1RESET      EQU $CE89  ; 73h に 0、1、0 を書く
U1OFF        EQU $CE95  ; 74h = 1、U1RESET、74h = 0
PIN11_END    EQU $CEA0  ; 電源を切る前の 11 ピンの後始末
HEX_SAVE     EQU $CEA7  ; Intel HEX の受信と送信（モニタの R、W）
HEX_LOAD     EQU $CF7A  ; Intel HEX の受信と送信（モニタの R、W）
B_BEEP       EQU $D07D  ; BASIC の BEEP 命令の処理
BEEPN        EQU $D0EA  ; D111h を DE 回繰り返す。音と音の間は少し休む。終わるとポート 18h の bit 7、6 を 0 にする
BEEP1        EQU $D111  ; 波を BC 回出す。1 回ごとにポート 1Fh の bit 7（ON）を見て、押されていれば キャリー = 1 で止める
B_PASS       EQU $D171  ; BASIC の PASS 命令の処理
B_POKE       EQU $D206  ; BASIC の POKE 命令の処理

; 頁 15
B_HDCOPY     EQU $C000  ; BASIC の HDCOPY 命令の処理
HARDCOPY     EQU $C061  ; 画面のハードコピー（キー操作と C から）
B_USING      EQU $C359  ; BASIC の USING 命令の処理
USING_CLR    EQU $C3B7  ; 書式を消す
USING_FMT    EQU $C3C3  ; 解釈する
TEXT_EDIT    EQU $C5FC  ; Edit の主ループ（BE1Dh）
B_LCOPY      EQU $C959  ; BASIC の LCOPY 命令の処理
B_SPINP      EQU $D1AF  ; BASIC の SPINP 命令の処理
B_SPOUT      EQU $D231  ; BASIC の SPOUT 命令の処理
TEXT_MENU    EQU $D4FD  ; TEXT モードの入口とメニュー

; 頁 18
DMS_EDIT     EQU $C04D  ; 数を度分秒の文字列にする（DMS$）
DMS_DISP     EQU $C1B6  ; 計算の結果を度分秒で表示する
DMS_CHK      EQU $C20F  ; 度分秒にできるかの検査
TO_DMS       EQU $C26A  ; 数を度分秒の数字に直す
DMS_IN       EQU $C307  ; 度分秒の入力を数にする（VDEG）
SHELL_INST   EQU $CE6C  ; SHELL のイメージを写して実行する。入口は頁 0 の BB35h だけで、それを呼ぶ所が無い

; 頁 19
B_AUTO       EQU $C007  ; AUTO 命令
AUTO_NEXT    EQU $C0EA  ; 次の行番号
AUTO_INIT    EQU $C1B3  ; AUTO の既定値
CALC_OP      EQU $C624  ; 796Dh の演算子で四則（手動計算）
X_PACK       EQU $C6B4  ; R0、R1 を写す前後に印を詰める・戻す（頁 0 の 81F8h などから）
X_UNPACK     EQU $C6D3  ; R0、R1 を写す前後に印を詰める・戻す（頁 0 の 81F8h などから）
Y_PACK       EQU $C6F9  ; R0、R1 を写す前後に印を詰める・戻す（頁 0 の 81F8h などから）
Y_UNPACK     EQU $C718  ; R0、R1 を写す前後に印を詰める・戻す（頁 0 の 81F8h などから）
OP_ADD       EQU $C742  ; + − * / ^
OP_SUB       EQU $C74E  ; + − * / ^
OP_MUL       EQU $C75A  ; + − * / ^
OP_DIV       EQU $C769  ; + − * / ^
OP_POW       EQU $C786  ; + − * / ^
FN_LN        EQU $C795  ; LN
FN_LOG       EQU $C79E  ; LOG
FN_EXP       EQU $C7A7  ; EXP
FN_CUB       EQU $C7B0  ; CUB
FN_MDF       EQU $C7B9  ; MDF
FN_SQR       EQU $C7CB  ; SQR
FN_SIN       EQU $C7D4  ; SIN
FN_COS       EQU $C7DD  ; COS
FN_TAN       EQU $C7E6  ; TAN
FN_ASN       EQU $C7EF  ; ASN
FN_ACS       EQU $C7F8  ; ACS
FN_ATN       EQU $C801  ; ATN
FN_FACT      EQU $C80A  ; FACT
FN_HYP       EQU $C813  ; HSN〜AHT（7F0Ah の中間コードで選ぶ）
FN_TEN       EQU $C81F  ; TEN
FN_RCP       EQU $C828  ; RCP
FN_SQU       EQU $C831  ; SQU
FN_CUR       EQU $C83A  ; CUR
NUMIN_DMS    EQU $C890  ; 度分秒を許して／許さずに数を読む
NUMIN19      EQU $C89C  ; 度分秒を許して／許さずに数を読む
FN_DMSS      EQU $CC24  ; DMS$

; 頁 20
PIC_ASM      EQU $C000  ; アセンブラ
PIC_DISASM   EQU $C338  ; 読み出し、逆アセンブル、消去（推定）。呼ぶ所が無い
PIC_READ     EQU $C355  ; 読み出し、逆アセンブル、消去（推定）。呼ぶ所が無い
PIC_LOAD     EQU $C68A  ; ローダ。A = エラーの番号（0〜15h）
PIC_ERASE    EQU $C7AB  ; 読み出し、逆アセンブル、消去（推定）。呼ぶ所が無い
PICON        EQU $CB99  ; 60h = 0 にし、つながりを確かめる（PICCHK）。CLK を 1、DATAOUT を 0、CP を 1 の順に出し、約 10 ms 待ってから、LOWBATT が 1 に…
PICOFF       EQU $CC02  ; CP、CLK、DATAOUT を 0 にし、15h を戻し、60h = 0
PICCMD       EQU $CC90  ; E の下位 6 ビットを、下位から 1 ビットずつ CLK と DATAOUT で送る
PICCHK       EQU $CDF3  ; DATAOUT を 1 にして、DATAIN が 1 になるかを見る（6 番と 7 番がつながっているか）

; 頁 21
IND_DRAW     EQU $C02B  ; HL の表からインジケータを描く
IND_7901     EQU $C07A  ; 7901h から
PIC_MENU     EQU $C258  ; PIC モードの入口
PIC_INIT     EQU $C356  ; 作業域の初期化（頁 1 の起動から）

; 終わり
`;var vr=256,Ct=class e{constructor(t,n,r){this.start=n;this.origin=r;if(this.blocks=t.filter(o=>o[1].length!==0).sort((o,s)=>o[0]-s[0]),this.blocks.length===0)throw new Error(i("機械語のバイトがありません","There are no bytes of machine code"));for(let[o,s]of this.blocks)if(o<0||o+s.length>65536)throw new Error(i(`${b(o)}h からの ${s.length} バイトが FFFFh を超えます`,`The ${s.length} bytes from ${b(o)}h go past FFFFh`));for(let o=1;o<this.blocks.length;o++)if(this.blocks[o][0]<this.blocks[o-1][0]+this.blocks[o-1][1].length)throw new Error(i(`${b(this.blocks[o][0])}h が重なっています`,`${b(this.blocks[o][0])}h overlaps`))}blocks;get low(){return this.blocks[0][0]}get high(){return Math.max(...this.blocks.map(([t,n])=>t+n.length-1))}get size(){return this.blocks.reduce((t,n)=>t+n[1].length,0)}get run(){return this.start??this.low}get userEnd(){return Math.max(this.high,vr)}get userCommand(){return`USER${this.userEnd.toString(16).toUpperCase()}`}get runCommand(){return`G${this.run.toString(16).toUpperCase()}`}get callCommand(){return`CALL &H${this.run.toString(16).toUpperCase()}`}get infoText(){return`INFO:${b(this.low)}-${b(this.high)}`}warnings(){let t=[];this.low<vr&&t.push(i(`${b(this.low)}h は機械語の領域（0100h〜）の外です。本体のシステムが使う所を書き換えます`,`${b(this.low)}h is outside the machine-code area (0100h-); it overwrites what the system uses`)),this.high>=32768?t.push(i(`${b(this.high)}h は ROM の範囲（8000h〜）です。R はそこに書きません`,`${b(this.high)}h is in the ROM (8000h-); R does not write there`)):this.high>=28672&&t.push(i(`${b(this.high)}h まで使います。USER で取れる大きさを超えるかもしれません（本体の RAM の残りしだい）`,`It goes up to ${b(this.high)}h, which may be more than USER can reserve (it depends on the free RAM)`));let n=this.start;return n!==void 0&&!this.blocks.some(([r,o])=>n>=r&&n<r+o.length)&&t.push(i(`実行の番地 ${b(n)}h は送るバイトの外です`,`The run address ${b(n)}h is outside the bytes sent`)),t}monitorHex(t){return It(this.blocks,16,t)}static fromBin(t,n,r="BIN"){if(!(n>=0&&n<=65535))throw new Error(i("置く番地は 0000h〜FFFFh です","The address is 0000h to FFFFh"));return new e([[n,t]],void 0,i(`${r}（${b(n)}h から）`,`${r} (from ${b(n)}h)`))}static fromHex(t,n="HEX"){let{data:r,start:o}=cr(t),s=[];for(let a of[...r].sort((h,l)=>h.address-l.address)){let h=s.at(-1);h&&h[0]+h[1].length===a.address?h[1].push(...a.data):s.push([a.address,[...a.data]])}return new e(s.map(([a,h])=>[a,Uint8Array.from(h)]),o,n)}static fromAsm(t,n,r=new Map){let o=Ai(t,n,r);return new e(Ci(o),o.run,i(`${t}（g850asm でアセンブル）`,`${t} (assembled as g850asm)`))}},ui=new Map([["g850.inc",Pr],["e200.inc",Or],["g815.inc",Mr]]);function Ai(e,t,n){let r=new Map([[`/src/${e}`.toLowerCase(),t]]);for(let[l,d]of n)r.set(`/src/${l}`.toLowerCase(),d);for(let[l,d]of ui)r.set(`/inc/${l}`,d);let o=l=>r.get(l.toLowerCase()),s={readText:l=>{let d=o(l);return d===void 0?void 0:typeof d=="string"?d:new TextDecoder().decode(d)},readBinary:l=>{let d=o(l);return d===void 0?void 0:typeof d=="string"?new TextEncoder().encode(d):d}},a=Nr(t,{filePath:`/src/${e}`,includeDirectories:["/inc"],host:s}),h=a.issues.find(l=>l.severity==="error");if(h){let l=h.origin?`${h.origin.file.replace(/^\/(src|inc)\//,"")}(${h.origin.range.line+1})`:`${e}(${h.range.line+1})`;throw new Error(`${l}: ${h.origin?.message??h.message}`)}return a}function Ci(e){let t=[];for(let n of[...e.listing].filter(r=>r.data.length!==0).sort((r,o)=>r.address-o.address)){let r=t.at(-1);r&&r[0]+r[1].length===n.address?r[1].push(...n.data):t.push([n.address,[...n.data]])}return t.map(([n,r])=>[n,Uint8Array.from(r)])}var Hr=e=>(/\.[^.]*$/.exec(e)?.[0]??"").toLowerCase(),vt=e=>[".asm",".s",".z80"].includes(Hr(e));function gi(e){let t=_r(e).split(`
`).map(n=>n.replace(/^[\r \t\x1a\0]+|[\r \t\x1a\0]+$/g,"")).filter(n=>n.length!==0);return t.length!==0&&t.every(n=>n[0]===":")}function On(e,t){let n=Hr(e);return vt(e)||n===".hex"||n===".ihx"?!1:n!==".txt"?!0:t===void 0||!gi(t)}function kr(e,t,n,r=new Map){return vt(e)?Ct.fromAsm(e,new TextDecoder().decode(t),r):On(e,t)?Ct.fromBin(t,n,e):Ct.fromHex(_r(t),e)}function _r(e){let t="";for(let n=0;n<e.length;n+=8192)t+=String.fromCharCode(...e.subarray(n,n+8192));return t}function Ht(e){let t=e.trim().replace(/_/g,"");if(/^&H/i.test(t)?t=t.slice(2):t.startsWith("$")||t.startsWith("&")?t=t.slice(1):/^0x/i.test(t)?t=t.slice(2):/h$/i.test(t)&&(t=t.slice(0,-1)),!/^[0-9A-Fa-f]+$/.test(t))return;let n=parseInt(t,16);return n<=65535?n:void 0}var _t=["sendBasic","sendMachineCode","sendSource","receiveBasic","receiveMachineCode"],ze=e=>e==="sendBasic"||e==="sendMachineCode"||e==="sendSource",kt=e=>e.toString(16).toUpperCase(),Kr=()=>i("（↑↓ で項目、←→ で値。値を変えたら、そのつど、その項目で ↵ を押して記録する）"," (↑↓ for the item, ←→ for the value; after each change press ↵ on that item to keep it)");function Xr(e,t){let n=e.hasFlowSetting?i(`、flow ${t.flowName}`,`, flow ${t.flowName}`):"",r=t.endOfFile.toString(16).toUpperCase().padStart(2,"0");return i(`${e.textKey} → S（Sio）→ F（Format）で baud rate ${t.baud}、data bit ${t.dataBits}、stop bit ${t.stopBits}、parity ${t.parity}、end of line ${t.lineEndName}、end of file ${r}${n} にする`,`${e.textKey} → S (Sio) → F (Format): baud rate ${t.baud}, data bit ${t.dataBits}, stop bit ${t.stopBits}, parity ${t.parity}, end of line ${t.lineEndName}, end of file ${r}${n}`)+Kr()}function Mn(e,t,n){let r=[];return e.bauds.includes(t.baud)||r.push(i(`${e.shortName} の Format は ${e.bauds.at(-1)} bps までです。速さを下げてください`,`The Format of ${e.shortName} goes up to ${e.bauds.at(-1)} bps. Lower the speed`)),!e.hasFlowSetting&&t.flow!=="rtscts"&&r.push(i(`${e.shortName} の Format には flow の項目がありません。本体は送る前にいつも CTS を待つので、PC のフロー制御は RS/CS（RTS/CTS）にします`,`The Format of ${e.shortName} has no flow item. The machine always waits for CTS before it sends, so set the PC's flow control to RS/CS (RTS/CTS)`)),e.hasFlowSetting&&t.flow==="none"&&r.push(i("本体は flow が none でも、送る前に CTS を待ちます（ROM）。ケーブルが RTS/CTS をつないでいないと本体から送れません","Even with flow none the machine waits for CTS before it sends (ROM). Without RTS/CTS in the cable it cannot send")),t.dataBits===7&&(n==="sendBasic"||n==="receiveBasic"||n==="sendSource")&&r.push(i("data bit が 7 だと、半角カナ（A1h〜DFh）が正しく届きません。カナがあるなら 8 にします","With data bit 7 the half-width katakana (A1h-DFh) do not come through. Use 8 if there are any")),r}function Gr(e,t,n,r,o,s){let a=n.endOfFile.toString(16).toUpperCase().padStart(2,"0"),h=[i("■ 準備","■ Getting ready"),i("1. 11 ピンと PC を USB シリアルのケーブルでつなぎ、上で設定を選んで［接続］（ポートはブラウザーの一覧で選ぶ）","1. Connect the 11-pin port to the PC with a USB serial cable, set the line above and press [Connect] (choose the port in the browser's list)"),i(`2. 本体: ${Xr(e,n)}（同じなら要りません）`,`2. Machine: ${Xr(e,n)} (not needed when they are the same)`)];switch(e.family==="other"&&h.push(i("   ・機種で違う所: PC-E220 の TEXT は SHIFT ＋ CAL（CAL の上の TEXT）。ほかは TEXT キー","   ・Differences: on the PC-E220, TEXT is SHIFT + CAL (TEXT above CAL); the others have a TEXT key"),i("   ・PC-E200 はメモリを消した直後が data bit 7・end of line CR です。Format で data bit 8・end of line CR LF にします","   ・The PC-E200 starts with data bit 7 and end of line CR after a memory clear. Set data bit 8 and CR LF in Format"),i("   ・Format に flow の項目はありません。速さは 4800 まで","   ・Format has no flow item. The speed goes up to 4800")),t){case"sendBasic":h.push("",i("■ BASIC を送る（本体は TEXT の Sio で受けて、BASIC に変える）","■ Sending BASIC (the machine takes it in TEXT's Sio and turns it into BASIC)"),i("3. 上の「ファイル」で .bas を選ぶ（UTF-8 か Shift JIS。行番号のない行と本体にない文字は省きます）",'3. Choose the .bas in "File" above (UTF-8 or Shift JIS; lines with no number and characters the machine lacks are left out)'),i(`4. 本体: ${e.textKey} → S（Sio）→ L（Load）。--- RECEIVING --- が出て待ちます`,`4. Machine: ${e.textKey} → S (Sio) → L (Load). --- RECEIVING --- shows and it waits`),i(`5. PC: ［送る］。最後にファイルの終わりのコード（${a}h）を送ると、本体は Sio のメニューに戻ります`,`5. PC: [Send]. Last it sends the end-of-file code (${a}h), and the machine goes back to the Sio menu`),i("6. 本体: BREAK → B（Basic）→ B（Basic←text）で BASIC のプログラムにする","6. Machine: BREAK → B (Basic) → B (Basic←text) makes it a BASIC program"),i(`7. 本体: ${e.basicKey} キーで BASIC に戻り、RUN ↵`,`7. Machine: back to BASIC with the ${e.basicKey} key, and RUN ↵`),"",i('・BASIC の LOAD "COM:" は使えません（ERROR 95）。TEXT の Sio を通します',`・BASIC's LOAD "COM:" does not work (ERROR 95); it goes through TEXT's Sio`));break;case"sendMachineCode":{let d=r?.userCommand??i("USER（終わりの番地）","USER(end address)"),E=r?i(`（0100h〜${b(r.userEnd)}h を機械語の領域にする。送るのは ${b(r.low)}h〜${b(r.high)}h の ${r.size} バイト）`,` (makes 0100h-${b(r.userEnd)}h the machine-code area; it sends the ${r.size} bytes at ${b(r.low)}h-${b(r.high)}h)`):"";if(h.push("",i("■ 機械語の領域を取る","■ Reserving the machine-code area"),i(`3. 本体: ${e.basicKey} キーで BASIC の RUN モードにし、MON ↵（* が出る）`,`3. Machine: the ${e.basicKey} key for BASIC's RUN mode, then MON ↵ (* shows)`),i(`4. 本体: ${d} ↵${E}`,`4. Machine: ${d} ↵${E}`),r?i(`   FREE:0100-${b(r.userEnd)} と出れば取れています`,`   FREE:0100-${b(r.userEnd)} shows when it is reserved`):i("   FREE:0100-… と出れば取れています","   FREE:0100-… shows when it is reserved"),"",i("■ 送る（モニタの R）","■ Sending (the monitor's R)"),i("5. 本体: R ↵（本体が待ちます）","5. Machine: R ↵ (it waits)"),e.monitorReadTakesEndOfFile?i(`6. PC: ［送る］。Intel HEX を 1 行ずつ送り、最後にファイルの終わりのコード（${a}h）を送ります（R はこれで終わります。種類 05 の行は送りません）`,`6. PC: [Send]. It sends the Intel HEX line by line and last the end-of-file code (${a}h), which ends R (type 05 records are not sent)`):i("6. PC: ［送る］。Intel HEX を 1 行ずつ送ります（R は終わりの行 :00000001FF で終わります。種類 05 の行は送りません）","6. PC: [Send]. It sends the Intel HEX line by line (R ends at the end record :00000001FF; type 05 records are not sent)"),r?i(`7. 本体に ${r.infoText} と出れば入っています`,`7. It is in when the machine shows ${r.infoText}`):i("7. 本体に INFO:…… と出れば入っています","7. It is in when the machine shows INFO:……"),"",i("■ 動かす","■ Running it"),r?i(`8. モニタで ${r.runCommand} ↵（RET で * に戻ります）、または ${e.basicKey} キーで BASIC に戻って ${r.callCommand} ↵`,`8. In the monitor ${r.runCommand} ↵ (RET comes back to *), or back in BASIC with the ${e.basicKey} key, ${r.callCommand} ↵`):i("8. モニタで G（番地）↵、または BASIC で CALL &H（番地）↵","8. In the monitor G(address) ↵, or in BASIC CALL &H(address) ↵")),r&&h.push(r.start===void 0?i(`   実行の番地: END に番地がないので、いちばん前の ${b(r.low)}h としています`,`   Run address: END has none, so the lowest, ${b(r.low)}h`):i(`   実行の番地: ${b(r.run)}h（END の番地、または Intel HEX の開始番地の行）`,`   Run address: ${b(r.run)}h (the address of END, or the start record of the Intel HEX)`)),h.push(i("・止めるときは、* が出るまで BREAK を押し続けます","・To stop, hold BREAK until * shows")),r)for(let U of r.warnings())h.push("△ "+U);break}case"sendSource":{let d=e.family==="g850",E=s?s.numbered?i("yes（このファイルは行番号つき）","yes (this file has line numbers)"):i("no（このファイルは行番号なし。本体が 10、20 … と付けます）","no (this file has no line numbers; the machine numbers it 10, 20 …)"):i("yes（行番号つきのファイル）か no（行番号のないファイル）","yes (a file with line numbers) or no (a file without)");h.push("",i("■ ソースを送る（本体のアセンブラ・C のソースを TEXT の Sio で受ける）","■ Sending a source (for the machine's assembler or C, taken in TEXT's Sio)"),i("3. 上の「ファイル」で .asm・.c・.txt を選ぶ（UTF-8 か Shift JIS。行はそのまま送り、空の行と本体にない文字は省きます）",'3. Choose the .asm, .c or .txt in "File" above (UTF-8 or Shift JIS; lines go as they are, empty lines and characters the machine lacks are left out)'),i(`4. 本体: ${e.textKey} → S（Sio）→ F（Format）で line number を ${E} にする`,`4. Machine: ${e.textKey} → S (Sio) → F (Format): line number ${E}`)+Kr(),i("5. 本体: BREAK → L（Load）。--- RECEIVING --- が出て待ちます。TEXT に前の文があっても、受けたもので置き換わります","5. Machine: BREAK → L (Load). --- RECEIVING --- shows and it waits. What TEXT held is replaced by what comes"),i(`6. PC: ［送る］。最後にファイルの終わりのコード（${a}h）を送ると、本体は Sio のメニューに戻ります`,`6. PC: [Send]. Last it sends the end-of-file code (${a}h), and the machine goes back to the Sio menu`),"",s?.isC?i("■ C で動かす","■ Running it as C"):i("■ アセンブルして動かす","■ Assembling and running it")),s?.isC?h.push(...d?[i(`7. 本体: BREAK を 2 回で TEXT を出て、${e.basicKey} キーで BASIC に戻る`,`7. Machine: BREAK twice leaves TEXT; back to BASIC with the ${e.basicKey} key`),i("8. 本体: 2ndF → TEXT で C のメニュー。G（Go）でコンパイルして動かします（*EXIT (行番号) で終わり）","8. Machine: 2ndF → TEXT opens the C menu; G (Go) compiles and runs it (it ends with *EXIT (line))")]:[i("7. 本体: BASIC に戻り、C のメニュー（キーの上に C と印字された所）から Go でコンパイルして動かします（この機種のキーは試していません）","7. Machine: back in BASIC, Go in the C menu (the key with C printed over it) compiles and runs it (the keys of these models were not tried)")]):h.push(...d?[i(`7. 本体: BREAK を 2 回で TEXT を出て、${e.basicKey} キーで RUN モード。先に MON ↵ USER（終わりの番地）↵ で機械語の領域を取り、${e.basicKey} キーで戻る`,`7. Machine: BREAK twice leaves TEXT; the ${e.basicKey} key for RUN mode. First reserve the machine-code area with MON ↵ USER(end address) ↵, then back with the ${e.basicKey} key`),i("8. 本体: 2ndF → BASIC → A（Assembler）→ A（Asm）でアセンブル。complete ! が出れば組めています","8. Machine: 2ndF → BASIC → A (Assembler) → A (Asm) assembles it; complete ! shows when it is done"),i("9. 本体: CLS でモニタへ。G100 ↵ のように打って動かします","9. Machine: CLS to the monitor, then run it with G100 ↵ or such")]:[i("7. 本体: 先にモニタの USER で機械語の領域を取り、アセンブラ（キーの上に ASMBL と印字された所）でアセンブルします（この機種のキーは試していません）","7. Machine: reserve the area with the monitor's USER, then assemble with the assembler (the key with ASMBL printed over it; the keys of these models were not tried)")]),h.push(i("・BASIC のプログラムは「BASIC を送る」で送ります（行番号のない行を省きます）",'・Send BASIC programs with "Send BASIC" (it leaves out lines with no number)'));break}case"receiveBasic":h.push("",i("■ BASIC を受け取る（本体は BASIC を TEXT にして、Sio で送る）","■ Receiving BASIC (the machine turns BASIC into TEXT and sends it by Sio)"),i("3. PC: ［受け取る］を押して待つ","3. PC: press [Receive] and wait"),i(`4. 本体: ${e.textKey} → B（Basic）→ T（Text←basic）。TEXT に前の文章があると TEXT DELETE OK? と聞くので Y`,`4. Machine: ${e.textKey} → B (Basic) → T (Text←basic). When TEXT holds text it asks TEXT DELETE OK?; answer Y`),i("5. 本体: S（Sio）→ S（Save）。--- SENDING --- が出て送ります","5. Machine: S (Sio) → S (Save). --- SENDING --- shows and it sends"),i(`6. PC: ファイルの終わりのコード（${a}h）が届くと受け終わります。［保存...］で .bas（UTF-8）か、届いたままの .txt に`,`6. PC: it ends when the end-of-file code (${a}h) comes. [Save...] as .bas (UTF-8) or as the .txt as it came`),"",i("・T で作った文は、空白の入り方が打ち込んだときと違うことがあります（10 A=1 は 10A=1、ASC(A$) は ASC (A$) になります）","・Text made by T may differ in spaces from what was typed (10 A=1 becomes 10A=1, ASC(A$) becomes ASC (A$))"),i('・BASIC の SAVE "COM:" は使えません（ERROR 95）。TEXT の Sio を通します',`・BASIC's SAVE "COM:" does not work (ERROR 95); it goes through TEXT's Sio`));break;case"receiveMachineCode":{let d=o?`W${kt(o.start)},${kt(o.end)}`:i("W（先頭）,（終わり）","W(start),(end)");h.push("",i("■ 機械語を受け取る（モニタの W）","■ Receiving machine code (the monitor's W)"),i("3. PC: 上の「範囲」に先頭と終わりの番地を入れて、［受け取る］を押して待つ",'3. PC: put the start and end addresses in "Range" above, press [Receive] and wait'),i(`4. 本体: ${e.basicKey} キーで BASIC の RUN モードにし、MON ↵`,`4. Machine: the ${e.basicKey} key for BASIC's RUN mode, then MON ↵`),i(`5. 本体: ${d} ↵。Intel HEX が届きます`,`5. Machine: ${d} ↵. The Intel HEX comes`),i("6. PC: 1 行ごとのチェックサムと番地を確かめます。［保存...］で BIN と Intel HEX を保存（ファイル名に番地の範囲が入ります）","6. PC: it checks each line's checksum and the addresses. [Save...] saves a BIN and an Intel HEX (the names carry the range)"));break}}let l=Mn(e,n,t);return l.length!==0&&h.push("",i("■ 設定の注意","■ About the settings"),...l.map(d=>"△ "+d)),h.push("",i("■ うまくいかないとき","■ When it does not work"),i("・本体と PC の速さ、data bit、stop bit、parity、行の終わりを同じにする","・Set the same speed, data bit, stop bit, parity and line end on both"),i("・本体は送る前に CTS（PC の RTS）を待ちます。ケーブルが RTS/CTS をつないでいるか確かめる","・The machine waits for CTS (the PC's RTS) before it sends. Check that the cable connects RTS/CTS")),h}function Wr(e,t,n,r,o,s,a,h){if(r==="notConnected")return i(`［接続］を押してポートを選んでください。本体は ${e.textKey} → S → F で同じ設定にします（左の手順）`,`Press [Connect] and choose the port. Set the machine the same in ${e.textKey} → S → F (the steps on the left)`)+(e.family==="other"?i(`
PC-E200 は最初が 7 ビット・CR なので、Format で 8 ビット・CR LF にします`,`
The PC-E200 starts with 7 bits and CR: set 8 bits and CR LF in Format`):"");let l=i("送っています。本体はそのまま待ってください","Sending. Let the machine wait");switch(t){case"sendBasic":return r==="noFile"?i("送る .bas を「ファイル」で選んでください",'Choose the .bas to send in "File"'):r==="sending"?l:r==="sent"?i(`送りました。本体で  BREAK → B → B（Basic←text）→ ${e.basicKey} → RUN ↵`,`Sent. On the machine:  BREAK → B → B (Basic←text) → ${e.basicKey} → RUN ↵`):i(`本体で  ${e.textKey} → S → L（Load）と打ち、--- RECEIVING --- が出たら［送る］`,`On the machine  ${e.textKey} → S → L (Load); when --- RECEIVING --- shows, [Send]`);case"sendMachineCode":return!o||r==="noFile"?i("送る機械語（.asm、.hex、.bin）を「ファイル」で選んでください",'Choose the machine code to send (.asm, .hex, .bin) in "File"'):r==="sending"?l:r==="sent"?i(`本体に ${o.infoText} と出れば入っています。動かすには  ${o.runCommand} ↵（BASIC では ${o.callCommand}）`,`It is in when the machine shows ${o.infoText}. Run it with  ${o.runCommand} ↵ (in BASIC ${o.callCommand})`):i(`本体で  MON ↵  ${o.userCommand} ↵  R ↵  と打ってから［送る］（0100h〜${b(o.userEnd)}h を機械語の領域にします）
入ったら  ${o.runCommand} ↵ で動きます（BASIC では ${o.callCommand}）`,`On the machine  MON ↵  ${o.userCommand} ↵  R ↵, then [Send] (0100h-${b(o.userEnd)}h becomes the machine-code area)
Once in, it runs with  ${o.runCommand} ↵ (in BASIC ${o.callCommand})`);case"sendSource":{let d=h?h.numbered?"yes":"no":"yes / no",E=h?.isC?e.family==="g850"?i("BREAK → BREAK → BASIC → 2ndF → TEXT → G で動かします","BREAK → BREAK → BASIC → 2ndF → TEXT → G runs it"):i("C のメニューの Go で動かします","Go in the C menu runs it"):e.family==="g850"?i("BREAK → BREAK → BASIC（USER で領域を取ってから）→ 2ndF → BASIC → A → A でアセンブル","BREAK → BREAK → BASIC (reserve the area with USER first) → 2ndF → BASIC → A → A assembles it"):i("アセンブラ（ASMBL）でアセンブルします","assemble it with the assembler (ASMBL)");return r==="noFile"?i("送るソース（.asm、.c、.txt）を「ファイル」で選んでください",'Choose the source to send (.asm, .c, .txt) in "File"'):r==="sending"?l:r==="sent"?i(`送りました。本体で  ${E}`,`Sent. On the machine:  ${E}`):i(`本体で  ${e.textKey} → S → F で line number = ${d}、BREAK → L（Load）と打ち、--- RECEIVING --- が出たら［送る］`,`On the machine  ${e.textKey} → S → F: line number = ${d}, then BREAK → L (Load); when --- RECEIVING --- shows, [Send]`)}case"receiveBasic":return r==="waiting"?i(`待っています。本体で  ${e.textKey} → B → T（Text←basic）→ S → S（Save）`,`Waiting. On the machine  ${e.textKey} → B → T (Text←basic) → S → S (Save)`):r==="received"?a??i("受け取りました。［保存...］を押してください","Received. Press [Save...]"):i("［受け取る］を押してから、本体で TEXT の Sio の Save をします","Press [Receive], then Save in TEXT's Sio on the machine");default:{let d=s?`W${kt(s.start)},${kt(s.end)}`:i("W（先頭）,（終わり）","W(start),(end)");return r==="waiting"?i(`待っています。本体のモニタで  ${d} ↵（MON ↵ でモニタに入ります）`,`Waiting. In the machine's monitor  ${d} ↵ (MON ↵ enters the monitor)`):r==="received"?a??i("受け取りました。［保存...］を押してください","Received. Press [Save...]"):i(`範囲を入れて［受け取る］を押してから、本体のモニタで  ${d} ↵`,`Put in the range, press [Receive], then in the machine's monitor  ${d} ↵`)}}}var Xt=[300,600,1200,2400,4800,9600],st=class e{constructor(t=1200,n=8,r=1,o="none",s="CRLF",a=26,h="rtscts"){this.baud=t;this.dataBits=n;this.stopBits=r;this.parity=o;this.lineEnd=s;this.endOfFile=a;this.flow=h}with(t){let n={...this,...t};return new e(n.baud,n.dataBits,n.stopBits,n.parity,n.lineEnd,n.endOfFile,n.flow)}get lineEndBytes(){return this.lineEnd==="CR"?Uint8Array.of(13):this.lineEnd==="LF"?Uint8Array.of(10):Uint8Array.of(13,10)}get lineEndString(){return this.lineEnd==="CR"?"\r":this.lineEnd==="LF"?`
`:`\r
`}get lineEndName(){return this.lineEnd==="CRLF"?"CR LF":this.lineEnd}get flowName(){return this.flow==="none"?"none":"RS/CS"}get bitsPerChar(){return 1+this.dataBits+(this.parity==="none"?0:1)+this.stopBits}wireTime(t){return t*this.bitsPerChar*1e3/this.baud}get speedByte(){return 1<<Math.max(0,Xt.indexOf(this.baud))}get formByte(){return(this.dataBits===8?128:0)|(this.parity!=="none"?64:0)|(this.parity==="even"?32:0)|(this.stopBits===2?16:0)|(this.lineEnd==="CR"?4:this.lineEnd==="LF"?1:2)}static fromWork(t,n,r,o="rtscts"){let s=1200;for(let l=5;l>=0;l--)if((t>>l&1)!==0){s=Xt[l];break}let a=(n&64)===0?"none":(n&32)!==0?"even":"odd",h=(n&4)!==0?"CR":(n&1)!==0?"LF":"CRLF";return new e(s,(n&128)!==0?8:7,(n&16)!==0?2:1,a,h,r,o)}toString(){return i(`${this.baud} bps、${this.dataBits} ビット、ストップ ${this.stopBits}、パリティ ${this.parity}、行の終わり ${this.lineEndName}、ファイルの終わり ${Yr(this.endOfFile)}h、フロー制御 ${this.flowName}`,`${this.baud} bps, ${this.dataBits} bits, stop ${this.stopBits}, parity ${this.parity}, line end ${this.lineEndName}, end of file ${Yr(this.endOfFile)}h, flow control ${this.flowName}`)}},Yr=e=>e.toString(16).toUpperCase().padStart(2,"0"),it=class e{constructor(t){this.family=t}static G850=new e("g850");static OTHER=new e("other");static ALL=[e.G850,e.OTHER];get name(){return this.family==="g850"?i("PC-G850 系（G850・G850S・G850V・G850VS）","PC-G850 series (G850, G850S, G850V, G850VS)"):i("それ以外（PC-E200・E220・G815・G813・G802 など）","Others (PC-E200, E220, G815, G813, G802 ...)")}get hasFlowSetting(){return this.family==="g850"}get bauds(){return this.family==="g850"?Xt:Xt.slice(0,5)}get defaults(){return new st(1200,8,1,"none","CRLF")}get monitorReadTakesEndOfFile(){return this.family==="g850"}monitorReadTail(t){return this.monitorReadTakesEndOfFile?Uint8Array.of(t.endOfFile):new Uint8Array(0)}get textKey(){return this.family==="g850"?"TEXT":i("TEXT（PC-E220 は SHIFT ＋ CAL）","TEXT (SHIFT + CAL on the PC-E220)")}basicKey="BASIC";get shortName(){return this.family==="g850"?i("PC-G850 系","the PC-G850 series"):i("PC-E200・E220・G815 など","the PC-E200, E220, G815 and such")}},$i=150;function Ui(e,t){let n=[],r=0;for(let o=0;o+t.length<=e.length;o++)t.every((s,a)=>e[o+a]===s)&&(n.push(e.slice(r,o+t.length)),r=o+t.length,o+=t.length-1);return r<e.length&&n.push(e.slice(r)),n}async function zr(e,t,n,r,o,s=()=>!1){let a=Ui(t,r.lineEndBytes);n.length!==0&&a.push(n);for(let h=0;h<a.length;h++){if(s())throw new DOMException("cancelled","AbortError");await e.write(a[h]),o?.(h+1,a.length),e.paced&&await new Promise(l=>setTimeout(l,r.wireTime(a[h].length)+$i))}}var gt=class{constructor(t){this.endOfFile=t}bytes=[];ended=!1;onCompleted;get count(){return this.bytes.length}get data(){return Uint8Array.from(this.bytes)}feed(t){if(this.ended)return;let n=t.indexOf(this.endOfFile);this.bytes.push(...n>=0?t.subarray(0,n):t),n>=0&&(this.ended=!0,this.onCompleted?.())}};var Kt=()=>i("本体の文字コード","the machine's codes"),Hn=["auto","utf8","sjis","machine"],Vr=e=>({auto:i("自動","auto"),utf8:"UTF-8",sjis:"Shift JIS",machine:Kt()})[e],Zr=e=>{try{return new TextDecoder("utf-8",{fatal:!0,ignoreBOM:!0}).decode(e)}catch{return}},jr=e=>{try{return new TextDecoder("shift_jis",{fatal:!0}).decode(e)}catch{return}},qr=e=>e.length>=3&&e[0]===239&&e[1]===187&&e[2]===191,mi=e=>Array.from({length:e.length},(t,n)=>e.charCodeAt(n));function kn(e,t="auto"){if(t!=="auto")return Si(e,t);let n=qr(e),r=n?e.subarray(3):e,o=Zr(r);if(o!==void 0){let s=mi(o);return n||s.some(h=>h>=2048)||!s.some(h=>h>=128&&Xn(String.fromCharCode(h))===void 0)?{text:o,encoding:"UTF-8"}:r.every(h=>h<128||h>=161&&h<=223)?{text:vn(r),encoding:Kt()+i("（UTF-8 としても読めます。UTF-8 なら「読み方」で UTF-8 を選んでください）",' (it reads as UTF-8 too; if it is UTF-8, choose UTF-8 in "Reading")')}:{text:o,encoding:i("UTF-8（本体の文字コードとしても読めます。「読み方」で選び直せます）",`UTF-8 (it reads in the machine's codes too; "Reading" can change it)`)}}if(r.some(s=>s>=129&&s<=159||s>=224&&s<=252)){let s=jr(r);if(s!==void 0)return{text:s,encoding:/[\u3041-\u3096]/.test(s)?"Shift JIS":i("Shift JIS（本体から受けたままのテキストなら、本体の記号を漢字として読んでいます。そのときは「読み方」で本体の文字コードを選んでください）",`Shift JIS (if it is text as the machine sent it, its graphics are read as kanji; then choose the machine's codes in "Reading")`)}}return{text:vn(r),encoding:Kt()}}function Si(e,t){let n=i("（選んだ読み方）"," (as chosen)");if(t==="utf8"){let r=Zr(qr(e)?e.subarray(3):e);if(r===void 0)throw new Error(i("UTF-8 として読めないバイトがあります。「読み方」を変えてください",'Some bytes are not UTF-8. Change "Reading"'));return{text:r,encoding:"UTF-8"+n}}if(t==="sjis"){let r=jr(e);if(r===void 0)throw new Error(i("Shift JIS として読めないバイトがあります。「読み方」を変えてください",'Some bytes are not Shift JIS. Change "Reading"'));return{text:r,encoding:"Shift JIS"+n}}return{text:vn(e),encoding:Kt()+n}}var Gt=63232;function vn(e){let t="";for(let n of e)t+=String.fromCharCode(n<128?n:n>=161&&n<=223?65377+n-161:Gt+n);return t}var _n=e=>{let t=e.charCodeAt(0);return e.length===1&&t>=Gt+128&&t<=Gt+255};function Xn(e){let t=e.charCodeAt(0);if(t>=32&&t<=126)return t;if(e==="¥")return 92;if(t>=65377&&t<=65439)return 161+t-65377;if(_n(e))return t-Gt}var Jr=e=>e===0?void 0:i(`PC の文字にない本体のコード（トランプの記号など）${e} 個は、そのまま送ります`,`${e} machine codes that have no PC character (card suits and such) are sent as they are`),es=(e,t="")=>{let n=[...e].sort();return i(`本体の文字にない文字を省きました: ${n.slice(0,20).join("")}${n.length>20?"…":""}${t}`,`Left out characters the machine does not have: ${n.slice(0,20).join("")}${n.length>20?"…":""}`)},ts=e=>e.replace(/\r\n/g,`
`).replace(/\r/g,`
`).split(`
`);function ns(e,t){let n=[],r=[],o=new Set,s=0,a=0,h=0;e.startsWith("\uFEFF")&&(e=e.slice(1));for(let d of ts(e)){let E=d.replace(/\t/g," ").replace(/[ \x1a]+$/,"");if(E.trim().length!==0){if(!/^\s*\p{Nd}/u.test(E)){s++;continue}for(let U of E){let g=U.length===1?Xn(U):void 0;g!==void 0?(n.push(g),_n(U)&&h++):o.add(U)}n.push(...t),a++}}let l=Jr(h);return l&&r.push(l),o.size!==0&&r.push(es(o)),s!==0&&r.push(i(`行番号のない行を ${s} 行省きました`,`Left out ${s} lines with no line number`)),{bytes:Uint8Array.from(n),lines:a,notes:r}}function ot(e,t=26){let n=e.indexOf(t);n>=0&&(e=e.subarray(0,n));let r="",o=0;for(let s=0;s<e.length;s++){let a=e[s];a===13?(r+=`\r
`,e[s+1]===10&&s++):a===10?r+=`\r
`:a===9?r+="	":a>=32&&a<=126?r+=String.fromCharCode(a):a>=161&&a<=223?r+=String.fromCharCode(65377+a-161):a!==0&&(r+="?",o++)}return{text:r,unknown:o}}var Pn=254;function pi(e){let t=0;for(let n of e){let r=/^(\p{Nd}{1,5})(?=\P{Nd}|$)/u.exec(n),o=r&&/^[0-9]+$/.test(r[1])?parseInt(r[1],10):NaN;if(!(o>=1&&o<=65279&&o>t))return!1;t=o}return e.length!==0}var rs=e=>/\.c$/i.test(e);function ss(e,t,n){e.startsWith("\uFEFF")&&(e=e.slice(1));let r=e.indexOf("");r>=0&&(e=e.slice(0,r));let o=ts(e).filter(g=>g.length!==0),s=[],a=[],h=new Set,l=0,d=0;for(let g of o){let m=s.length;for(let S of g){let y=S==="	"?9:S.length===1?Xn(S):void 0;y!==void 0?(s.push(y),_n(S)&&d++):h.add(S)}s.length-m>Pn&&l++,s.push(...t)}let E=pi(o),U=Jr(d);return U&&a.push(U),h.size!==0&&a.push(es(h,"（コメントの漢字なども省きます）")),l!==0&&a.push(i(`${Pn} 文字を超える行が ${l} 行あります。本体はそこで切ります`,`${l} lines are longer than ${Pn} characters; the machine cuts them there`)),o.length*10>65279&&a.push(E?i("行が多すぎます","Too many lines"):i(`行番号のない行が ${o.length} 行あり、10 ずつでは 65279 を超えます`,`${o.length} lines without numbers go past 65279 when numbered by 10`)),{bytes:Uint8Array.from(s),lines:o.length,numbered:E,isC:n,notes:a}}var Kn=()=>typeof navigator<"u"&&"serial"in navigator,Wt=class e{constructor(t,n){this.port=t;this.name=n}closing=!1;reader;reading;static async open(t,n,r){let o;try{o=await navigator.serial.requestPort()}catch(l){if(l.name==="NotFoundError")return;throw l}await o.open({baudRate:t.baudRate,dataBits:t.dataBits??8,stopBits:t.stopBits??1,parity:t.parity??"none",flowControl:t.flow,bufferSize:65536});try{await o.setSignals(t.flow==="hardware"?{dataTerminalReady:!0}:{dataTerminalReady:!0,requestToSend:!0})}catch{}let s=o.getInfo(),a=s.usbVendorId!==void 0?`USB ${is(s.usbVendorId)}:${is(s.usbProductId??0)}`:"serial",h=new e(o,a);return h.reading=h.readLoop(n,r),h}async readLoop(t,n){for(;!this.closing&&this.port.readable;){this.reader=this.port.readable.getReader();try{for(;;){let{value:r,done:o}=await this.reader.read();if(o)break;r&&r.length!==0&&t(r)}}catch(r){if(!this.closing&&r.name==="NetworkError"){n(r.message);return}}finally{this.reader.releaseLock(),this.reader=void 0}}this.closing||n("closed")}async write(t,n=15e3){if(!this.port.writable)throw new Error("the port cannot be written");let r=this.port.writable.getWriter(),o;try{await Promise.race([r.write(t),new Promise((s,a)=>{o=setTimeout(()=>a(new DOMException("write timed out","TimeoutError")),n)})])}catch(s){throw await r.abort().catch(()=>{}),s}finally{clearTimeout(o),r.releaseLock()}}async close(){this.closing=!0,await this.reader?.cancel().catch(()=>{}),await this.reading,await this.port.close().catch(()=>{})}},is=e=>e.toString(16).toUpperCase().padStart(4,"0");function os(e){let t="";for(let n=0;n<e.length;n+=8192)t+=String.fromCharCode(...e.subarray(n,n+8192));return t}var P=e=>document.getElementById(e);function as(e){An(localStorage.getItem(e)??navigator.language),document.documentElement.lang=ft()?"en":"ja"}function Gn(e,t){t!==void 0&&(localStorage.setItem(e,t?"en":"ja"),An(t?"en":"ja")),document.documentElement.lang=ft()?"en":"ja";for(let n of document.querySelectorAll("[data-en]"))n.dataset.ja??=n.textContent??"",n.textContent=ft()?n.dataset.en:n.dataset.ja;for(let n of document.querySelectorAll("[data-title-en]"))n.dataset.titleJa??=n.title,n.title=ft()?n.dataset.titleEn:n.dataset.titleJa;document.title=i(document.body.dataset.titleJa,document.body.dataset.titleEn)}function Wn(e,t,n=!1){let r=document.createElement("dialog");r.className=n?"wide":"";let o=document.createElement(n?"pre":"p");o.textContent=e;let s=document.createElement("div");return s.className="buttons",r.append(o,s),document.body.append(r),new Promise(a=>{let h;for(let[l,d]of t){let E=document.createElement("button");E.textContent=l,E.onclick=()=>{h=d,r.close()},s.append(E)}r.onclose=()=>{r.remove(),a(h)},r.showModal(),s.firstElementChild?.focus()})}var zt=(e,t=!1)=>Wn(e,[["OK",!0]],t);var at;function ht(e){try{at??=new AudioContext;let t=e==="ok"?[[880,0,.15]]:e==="warn"?[[440,0,.12],[440,.18,.12]]:[[220,0,.5]];for(let[n,r,o]of t){let s=at.createOscillator(),a=at.createGain();s.frequency.value=n,a.gain.value=.15,s.connect(a).connect(at.destination),s.start(at.currentTime+r),s.stop(at.currentTime+r+o)}}catch{}}function $t(e,t,n="application/octet-stream"){let r=URL.createObjectURL(new Blob([t],{type:n})),o=document.createElement("a");o.href=r,o.download=e,document.body.append(o),o.click(),o.remove(),setTimeout(()=>URL.revokeObjectURL(r),1e4)}var Yt=e=>String(e).padStart(2,"0");function hs(e,t){let n=new Date;e.value+=`${Yt(n.getHours())}:${Yt(n.getMinutes())}:${Yt(n.getSeconds())} ${t}
`,e.scrollTop=e.scrollHeight}var Yn=e=>`${Math.floor(e/6e4)}:${Yt(Math.floor(e/1e3)%60)}`,Be=e=>e.toLocaleString("en-US");function ls(e){addEventListener("dragover",t=>{t.dataTransfer?.types.includes("Files")&&(t.preventDefault(),t.dataTransfer.dropEffect="copy")}),addEventListener("drop",t=>{t.dataTransfer?.files.length&&(t.preventDefault(),e([...t.dataTransfer.files]))})}function ds(e,t){let n=[];for(let r of t){if(r.trim().length===0)continue;let o,s;r.startsWith("■")?(o=document.createElement("h3"),o.textContent=r.slice(1).trim()):(s=/^(\d+)\.\s*(.*)$/.exec(r))?(o=document.createElement("p"),o.className="num",o.dataset.n=s[1],o.append(document.createElement("span")),o.lastChild.textContent=s[2]):r.startsWith("△")?(o=document.createElement("p"),o.className="note",o.textContent=r):r.startsWith("・")?(o=document.createElement("p"),o.className="dot",o.textContent=r.slice(1)):(o=document.createElement("p"),o.className="sub",o.textContent=r.trim()),n.push(o)}e.replaceChildren(...n)}function cs(e,t){P("status").classList.toggle("on",e),P("statusText").textContent=t}var Ut=8e3,As="g850-transfer-settings",qn="g850-transfer-language",tn=["CR","LF","CRLF"],nn=["none","even","odd"],rn=["rtscts","none"],Ve=P("model"),mt=P("baud"),sn=P("dataBits"),on=P("stopBits"),an=P("parity"),hn=P("lineEnd"),qe=P("flow"),Cs=P("defaults"),Zt=P("connect"),St=P("ops"),gs=P("pick"),jt=P("fileInput"),Ri=P("fileName"),ln=P("address"),dt=P("reading"),dn=P("rangeStart"),cn=P("rangeEnd"),lt=P("send"),qt=P("receive"),Jt=P("save"),zn=P("clear"),Vn=P("next"),Bi=P("guide"),xe=P("content"),bi=P("contentTitle"),pt=P("progress"),Oe=P("progressText"),$s=P("log"),Xe,Bt,be=!1,De=!1,Rt=!1,Le=!1,Zn=!1,Jn=0,jn=0,Vt=0,_e,Qe,Te,ke,Je=new Ft,te=new gt(26),et,Et=!1,ct,er=[],ne=e=>hs($s,e),we=()=>it.ALL[Ve.selectedIndex]??it.G850,ue=()=>_t[Math.max(0,[...St.querySelectorAll("input")].findIndex(e=>e.checked))],tr=()=>Xe!==void 0||Bt!==void 0,Ti=()=>Bt??(Xe?{paced:!0,write:e=>Xe.write(e)}:void 0),Es=()=>Hn[Math.max(0,dt.selectedIndex)];function Me(){return new st(+mt.value||1200,sn.selectedIndex===0?7:8,on.selectedIndex===1?2:1,nn[Math.max(0,an.selectedIndex)],tn[Math.max(0,hn.selectedIndex)],26,rn[Math.max(0,qe.selectedIndex)])}function nr(e){be=!0,Fi(e.baud),sn.selectedIndex=e.dataBits===7?0:1,on.selectedIndex=e.stopBits===2?1:0,an.selectedIndex=nn.indexOf(e.parity),hn.selectedIndex=tn.indexOf(e.lineEnd),qe.selectedIndex=we().hasFlowSetting?rn.indexOf(e.flow):0,be=!1,ms()}function Fi(e){let t=we().bauds;mt.replaceChildren(...t.map(n=>new Option(String(n)))),mt.value=String(Math.max(...t.filter(n=>n<=e),t[0]))}function Us(){let[e,t,n]=[Ve.selectedIndex,qe.selectedIndex,dt.selectedIndex];Ve.replaceChildren(...it.ALL.map(s=>new Option(s.name))),qe.replaceChildren(...[i("RS/CS（RTS/CTS）","RS/CS (RTS/CTS)"),i("なし","none")].map(s=>new Option(s))),dt.replaceChildren(...Hn.map(s=>new Option(Vr(s)))),Ve.selectedIndex=Math.max(0,e),qe.selectedIndex=Math.max(0,t),dt.selectedIndex=Math.max(0,n);let r=ue();St.replaceChildren();let o={sendBasic:i("BASIC を送る","Send BASIC"),sendMachineCode:i("機械語を送る（R）","Send machine code (R)"),sendSource:i("ソースを送る（アセンブラ・C）","Send a source (asm, C)"),receiveBasic:i("BASIC を受け取る","Receive BASIC"),receiveMachineCode:i("機械語を受け取る（W）","Receive machine code (W)")};for(let s of _t){let a=Object.assign(document.createElement("input"),{type:"radio",name:"op",id:"op-"+s,checked:s===r}),h=Object.assign(document.createElement("label"),{htmlFor:a.id});h.append(Object.assign(document.createElement("b"),{textContent:o[s]})),a.onchange=()=>{a.checked&&Ss()},St.append(a,h)}}function Ii(){let e;try{e=JSON.parse(localStorage.getItem(As)??"null")??void 0}catch{}be=!0,Ve.selectedIndex=e?.model===1?1:0;let t=_t.includes(e?.op)?e.op:"sendBasic";St.querySelector(`#op-${t}`).checked=!0,ln.value=e?.address??"0100",dn.value=e?.rangeStart??"0100",cn.value=e?.rangeEnd??"01FF",be=!1;let n=we().defaults;nr(e?new st(e.baud??n.baud,e.dataBits===7?7:8,e.stopBits===2?2:1,nn[e.parity??0]??"none",tn[e.lineEnd??2]??"CRLF",26,rn[e.flow??0]??"rtscts"):n),Ss()}function En(){if(be)return;let e=Me();localStorage.setItem(As,JSON.stringify({model:Ve.selectedIndex,baud:e.baud,dataBits:e.dataBits,stopBits:e.stopBits,parity:nn.indexOf(e.parity),lineEnd:tn.indexOf(e.lineEnd),flow:rn.indexOf(e.flow),op:ue(),address:ln.value.trim(),rangeStart:dn.value.trim(),rangeEnd:cn.value.trim()}))}function Di(){if(be)return;let e=Me();nr(e),we().bauds.includes(e.baud)||ne(i(`${we().shortName} の Format は ${we().bauds.at(-1)} bps までなので、速さを ${Me().baud} bps にしました`,`The Format of ${we().shortName} goes up to ${we().bauds.at(-1)} bps, so the speed is now ${Me().baud} bps`))}function ms(){be||(En(),ze(ue())?tt(!0):fe())}function Ss(){if(be)return;let e=ze(ue());P("fileRow").hidden=!e,P("rangeRow").hidden=ue()!=="receiveMachineCode",sr(),Rt=!1,Le=!1,En(),e?tt(!0):(xe.textContent="",fe())}var xi=e=>(/\.[^.]*$/.exec(e)?.[0]??"").toLowerCase();function Li(){let e=t=>{let n=xi(t.name);switch(ue()){case"sendBasic":return n===".bas"?0:n===".txt"?1:2;case"sendSource":return n===".asm"||n===".c"?0:n===".txt"?1:2;default:return vt(t.name)?0:n===".hex"||n===".ihx"?1:n===".inc"||n===".h"?3:2}};return[...er].sort((t,n)=>e(t)-e(n)||t.name.localeCompare(n.name))[0]}async function fs(e){let t=e.handle?await e.handle.getFile():e.file;return new Uint8Array(await t.arrayBuffer())}function rr(e){er=e,be=!0,dt.selectedIndex=0,be=!1,tt()}async function Qi(){let e=window.showOpenFilePicker;if(!e){jt.click();return}try{rr((await e({multiple:!0,id:"transfer"})).map(t=>({name:t.name,handle:t})))}catch(t){t.name!=="AbortError"&&ne("× "+t.message)}}async function tt(e=!1){if(be)return;let t=++Vt;_e=void 0,Te=void 0,Qe=void 0,ke=void 0,Rt=!1;let n=ue(),r=Li(),o=er.filter(s=>s!==r);if(Ri.textContent=r?r.name+(o.length?i(`（ほかに ${o.map(s=>s.name).join("、")}）`,` (with ${o.map(s=>s.name).join(", ")})`):""):"",P("readingField").hidden=!(n==="sendBasic"||n==="sendSource"),!ze(n)){fe();return}if(!r){xe.textContent="",P("addressField").hidden=n!=="sendMachineCode",fe();return}try{let s=await fs(r);if(t!==Vt)return;let a=Me(),h=n==="sendMachineCode"&&On(r.name,s);P("addressField").hidden=!h;let l=i(`最後にファイルの終わりのコード ${Ue(a.endOfFile)}h を付けて送ります`,`The end-of-file code ${Ue(a.endOfFile)}h goes last`);if(n==="sendSource"){let d=kn(s,Es()),E=Qe=ss(d.text,a.lineEndBytes,rs(r.name));xe.textContent=[i(`${r.name}（${d.encoding}）→ 本体の文字で ${E.lines} 行、${Be(E.bytes.length)} バイト（${E.isC?"C":"アセンブラ"}）`,`${r.name} (${d.encoding}) → ${E.lines} lines, ${Be(E.bytes.length)} bytes in the machine's codes (${E.isC?"C":"assembler"})`),E.numbered?i("行番号つき: 本体の Format は line number = yes で受けます","With line numbers: the machine's Format takes it with line number = yes"):i("行番号なし: 本体の Format を line number = no にして受けます（本体が 10、20 … と付けます）","No line numbers: set the machine's Format to line number = no (it numbers the lines 10, 20 …)"),l,...E.notes.map(U=>"△ "+U),"",ot(E.bytes,a.endOfFile).text].join(`
`),e||ne(i(`${r.name} を読みました（${E.lines} 行、${E.numbered?"行番号つき":"行番号なし"}）`,`Read ${r.name} (${E.lines} lines, ${E.numbered?"with line numbers":"no line numbers"})`)+E.notes.map(U=>i("。△ ",". △ ")+U).join("")),E.lines===0&&(ke=i("送る行がありません","There are no lines to send"))}else if(n==="sendBasic"){let d=kn(s,Es()),E=_e=ns(d.text,a.lineEndBytes);xe.textContent=[i(`${r.name}（${d.encoding}）→ 本体の文字で ${E.lines} 行、${Be(E.bytes.length)} バイト`,`${r.name} (${d.encoding}) → ${E.lines} lines, ${Be(E.bytes.length)} bytes in the machine's codes`),l,...E.notes.map(U=>"△ "+U),"",ot(E.bytes,a.endOfFile).text].join(`
`),e||ne(i(`${r.name} を読みました（${E.lines} 行）`,`Read ${r.name} (${E.lines} lines)`)+E.notes.map(U=>i("。△ ",". △ ")+U).join("")),E.lines===0&&(ke=i("行番号の付いた行がありません","There are no lines with a line number"))}else{let d=h?Ht(ln.value):256;if(d===void 0)throw new Error(i("置く番地は 16 進の 0000〜FFFF で書いてください","Write the address in hex, 0000 to FFFF"));let E=new Map;for(let g of o)E.set(g.name,await fs(g));if(t!==Vt)return;let U=Te=kr(r.name,s,d,E);xe.textContent=wi(U)+`

`+U.monitorHex(`
`),e||ne(i(`${U.origin} を読みました（${b(U.low)}h〜${b(U.high)}h、${U.size} バイト、実行 ${b(U.run)}h）`,`Read ${U.origin} (${b(U.low)}h-${b(U.high)}h, ${U.size} bytes, run ${b(U.run)}h)`))}}catch(s){if(t!==Vt)return;ke=s.message,xe.textContent=i("読めません: ","Cannot read it: ")+ke,e||ne(`× ${r.name}: ${ke}`)}fe()}function wi(e){return[e.origin,i(`番地 ${b(e.low)}h〜${b(e.high)}h、${e.size} バイト`,`Address ${b(e.low)}h-${b(e.high)}h, ${e.size} bytes`)+(e.blocks.length>1?i(`（${e.blocks.length} か所）`,` (${e.blocks.length} places)`):""),i(`機械語の領域: ${e.userCommand}（0100h〜${b(e.userEnd)}h）`,`Machine-code area: ${e.userCommand} (0100h-${b(e.userEnd)}h)`),i(`実行: ${e.runCommand}（BASIC では ${e.callCommand}）`,`Run: ${e.runCommand} (in BASIC ${e.callCommand})`)+(e.start===void 0?i("　※ 開始番地がないので先頭の番地","  * no start address, so the lowest"):""),...e.warnings().map(t=>"△ "+t)].join(`
`)}var en=()=>{let e=Ht(dn.value),t=Ht(cn.value);return e!==void 0&&t!==void 0&&e<=t?{start:e,end:t}:void 0},us=()=>{let e=en();return e?`W${e.start.toString(16).toUpperCase()},${e.end.toString(16).toUpperCase()}`:i("W（先頭）,（終わり）","W(start),(end)")};async function yi(){if(tr()){await Ni(),Bt=void 0,ne(i("切断しました","Disconnected")),fe();return}let e=Me();try{let t=await Wt.open({baudRate:e.baud,dataBits:e.dataBits,stopBits:e.stopBits,parity:e.parity,flow:e.flow==="rtscts"?"hardware":"none"},ps,n=>{ne(i(`ポートが使えなくなりました（${n}）。ケーブルを確かめて、もう一度［接続］してください`,`The port went away (${n}). Check the cable and connect again`)),Xe=void 0,fe()});if(!t)return;Xe=t,ne(i(`ポート ${t.name} を開きました（${e}）`,`Opened the port ${t.name} (${e})`))}catch(t){await zt(i(`ポートを開けません。
${t.message}`,`Cannot open the port.
${t.message}`))}fe()}async function Ni(){let e=Xe;Xe=void 0,await e?.close()}function ps(e){if(Jn=Date.now(),!Le){if(e.every(t=>t===13||t===10||t===26))return;jn+=e.length,jn===e.length&&ne(i("［受け取る］を押していないときにデータが来ました。受け取るには［受け取る］を押してから、本体でもう一度送ってください","Data came while not receiving. Press [Receive], then send again from the machine"));return}ue()==="receiveBasic"?(te.feed(e),te.ended||(Oe.textContent=i(`受信中 ${Be(te.count)} バイト`,`receiving ${Be(te.count)} bytes`),xe.textContent=ot(te.data,te.endOfFile).text)):Je.feed(os(e))}function Oi(){!Le||Date.now()-Jn<=Ut||(ue()==="receiveMachineCode"&&Je.active?(ne(i(`${Ut/1e3} 秒データが来ないので、受信を打ち切りました`,`No data for ${Ut/1e3} seconds: the transfer was ended`)),Je.flush()):ue()==="receiveBasic"&&te.count!==0&&!te.ended&&(ne(i(`${Ut/1e3} 秒データが来ません。ファイルの終わりのコード（${Ue(te.endOfFile)}h）が来ていないので、途中までかもしれません。［保存...］で、届いた分を保存できます`,`No data for ${Ut/1e3} seconds. The end-of-file code (${Ue(te.endOfFile)}h) has not come, so it may be cut off. [Save...] saves what came`)),Et=!0,Le=!1,ct=()=>i(`届いた ${Be(te.count)} バイトで止まりました（ファイルの終わりのコードが来ていません）。［保存...］で保存できます`,`Stopped at ${Be(te.count)} bytes (no end-of-file code came). [Save...] saves it`),ht("warn"),fe()))}function Mi(){sr(),Le=!0,Jn=Date.now(),xe.textContent="",ne(ue()==="receiveBasic"?i("待っています（本体で TEXT の Sio の Save）","Waiting (Save in TEXT's Sio on the machine)"):i(`待っています（本体のモニタで ${us()}）`,`Waiting (${us()} in the machine's monitor)`)),fe()}function sr(){Je.flush(),et=void 0,Et=!1,ct=void 0,te=new gt(Me().endOfFile),te.onCompleted=Pi,jn=0,pt.value=0,Oe.textContent="",ze(ue())||(xe.textContent="")}function Pi(){let{text:e,unknown:t}=ot(te.data,te.endOfFile),n=e.split(`\r
`).filter(r=>r.length!==0).length;xe.textContent=e,Et=!0,Le=!1,ct=()=>i(`受け取りました（${n} 行、${Be(te.count)} バイト）。［保存...］で .bas に`,`Received (${n} lines, ${Be(te.count)} bytes). [Save...] as .bas`),ne(i(`○ BASIC を受け取りました（${n} 行、${Be(te.count)} バイト）`,`○ Received BASIC (${n} lines, ${Be(te.count)} bytes)`)+(t!==0?i(`。△ PC の文字にないコードが ${t} 個あり、? にしました（届いたままの .txt にも保存できます）`,`. △ ${t} codes have no PC character and became ? (the .txt as it came keeps them)`):"")),pt.value=1e3,Oe.textContent=i("受け取りました","Received"),ht("ok"),fe()}Je.onProgress=e=>{Oe.textContent=i(`受信中 ${Be(e.byteCount)} バイト`,`receiving ${Be(e.byteCount)} bytes`)+(e.errors.length!==0?i(`　誤り ${e.errors.length} 行`,`  ${e.errors.length} bad lines`):""),xe.textContent=e.raw};Je.onIgnored=e=>ne(i(`（受信）${e}`,`(received) ${e}`));Je.onCompleted=e=>{et=e,Le=!1;let t=[],n=e.image();if("data"in n){let r=n.start+n.data.length-1,o=()=>i(`${b(n.start)}h〜${b(r)}h、${n.data.length} バイト`,`${b(n.start)}h-${b(r)}h, ${n.data.length} bytes`);t.push(i(`受け取ったもの: ${o()}`,`Received: ${o()}`));let s=en(),a=()=>s&&(s.start!==n.start||s.end!==r)?i(`。△ 範囲の欄（${b(s.start)}h〜${b(s.end)}h）と違います`,`. △ It differs from the range (${b(s.start)}h-${b(s.end)}h)`):"";ct=()=>i(`受け取りました（${o()}）${a()}。［保存...］で BIN と Intel HEX に`,`Received (${o()})${a()}. [Save...] as BIN and Intel HEX`),ne(i(`○ 機械語を受け取りました（${o()}、チェックサムはすべて正しい）${a()}`,`○ Received machine code (${o()}, every checksum right)${a()}`)),pt.value=1e3,Oe.textContent=i("受け取りました","Received"),ht("ok"),t.push("",vi(n.start,n.data))}else{ct=()=>i(`受け取れませんでした（${n.problem}）。本体でもう一度 W を打ってください`,`Not received (${n.problem}). Type W on the machine again`),ne(i(`× 機械語を受け取れませんでした: ${n.problem}`,`× Machine code not received: ${n.problem}`));for(let r of e.errors.slice(1,11))ne("  "+r);pt.value=0,Oe.textContent=i("受け取れませんでした","Not received"),t.push("× "+n.problem),ht("warn"),et=void 0,Le=!0}xe.textContent=[...t,"",e.raw].join(`
`),fe()};function vi(e,t){let n=[];for(let r=0;r<t.length;r+=16)n.push(`${b(e+r)}: ${[...t.subarray(r,r+16)].map(Ue).join(" ")}`);return n.join(`
`)}async function Hi(){let e=Ti();if(!e){await zt(i("先に［接続］してください。","Connect first."));return}await tt(!0);let t=Me(),n=we(),r=ue(),o,s,a;if(r==="sendBasic"&&_e&&_e.lines>0)o=_e.bytes,s=Uint8Array.of(t.endOfFile),a=i(`BASIC ${_e.lines} 行`,`BASIC, ${_e.lines} lines,`);else if(r==="sendSource"&&Qe&&Qe.lines>0)o=Qe.bytes,s=Uint8Array.of(t.endOfFile),a=i(`ソース ${Qe.lines} 行`,`the source, ${Qe.lines} lines,`);else if(r==="sendMachineCode"&&Te)o=Uint8Array.from(Te.monitorHex(t.lineEndString),l=>l.charCodeAt(0)),s=n.monitorReadTail(t),a=i(`機械語 ${b(Te.low)}h〜${b(Te.high)}h（${Te.size} バイト）`,`machine code ${b(Te.low)}h-${b(Te.high)}h (${Te.size} bytes)`);else{await zt(ke??i("送るファイルを選んでください。","Choose the file to send."));return}De=!0,Rt=!1,Zn=!1,fe();let h=Date.now();try{await zr(e,o,s,t,(l,d)=>{pt.value=Math.floor(l*1e3/Math.max(1,d)),Oe.textContent=i(`送っています ${l} / ${d} 行（${Yn(Date.now()-h)}）`,`Sending line ${l} of ${d} (${Yn(Date.now()-h)})`)},()=>Zn),Rt=!0,Oe.textContent=i("送りました","Sent"),ne(i(`○ ${a}を送りました`,`○ Sent ${a}`)+(s.length!==0?i(`（最後に ${Ue(s[0])}h）`,` (${Ue(s[0])}h last)`):""))}catch(l){l.name==="AbortError"?(ne(i("送るのを止めました。本体は BREAK で止めてください","Stopped sending. Stop the machine with BREAK")),Oe.textContent=i("止めました","Stopped")):(ne(i("× 送れませんでした: ","× Could not send: ")+l.message+(l.name==="TimeoutError"?i("（本体が受けていません。R や Load で待っているか、ケーブルとフロー制御を確かめてください）"," (the machine is not taking it; check that it waits in R or Load, and the cable and flow control)"):"")),Oe.textContent=i("送れませんでした","Could not send"),ht("warn"))}finally{De=!1,fe()}}async function ki(){if(ue()==="receiveBasic"&&Et){let e=await Wn(i("受け取った BASIC をどちらで保存しますか？","Save the BASIC that came as:"),[[i("BASIC（UTF-8）.bas","BASIC (UTF-8) .bas"),"bas"],[i("届いたまま（本体の文字コード）.txt","As it came (machine codes) .txt"),"txt"],[i("やめる","Cancel"),void 0]]);if(e==="txt")$t("received.txt",te.data);else if(e==="bas")$t("received.bas",ot(te.data,te.endOfFile).text,"text/plain;charset=utf-8");else return;ne(i(`received.${e} を保存しました（ダウンロードのフォルダ）`,`Saved received.${e} (in the downloads folder)`))}else if(ue()==="receiveMachineCode"&&et){let e=et.image();if(!("data"in e))return;let t=`W_${b(e.start)}-${b(e.start+e.data.length-1)}`;$t(t+".bin",e.data),$t(t+".ihx",It([[e.start,e.data]]),"text/plain"),ne(i(`${t}.bin（${e.data.length} バイト）と ${t}.ihx を保存しました（ダウンロードのフォルダ）`,`Saved ${t}.bin (${e.data.length} bytes) and ${t}.ihx (in the downloads folder)`))}}function _i(){if(!tr())return"notConnected";let e=ue();return ze(e)?De?"sending":(e==="sendBasic"?!(_e&&_e.lines>0):e==="sendSource"?!(Qe&&Qe.lines>0):!Te)?"noFile":Rt?"sent":"ready":(e==="receiveBasic"?Et:et)?"received":Le?"waiting":"ready"}function fe(){let e=tr(),t=ue(),n=ze(t),r=we(),o=Me();Zt.textContent=e?i("切断","Disconnect"):i("接続","Connect"),Zt.classList.toggle("primary",!e),Zt.disabled=De||!Kn()&&!Bt,cs(e,e?i("接続中","Connected")+` · ${Xe?.name??"test"}`:i("未接続","Not connected"));for(let l of[mt,sn,on,an,hn,Cs])l.disabled=e;qe.disabled=e||!r.hasFlowSetting;for(let l of St.querySelectorAll("input"))l.disabled=De;Ve.disabled=De||e,lt.hidden=!n,qt.hidden=Jt.hidden=zn.hidden=n,lt.textContent=De?i("止める","Stop"):i("送る","Send"),lt.classList.toggle("danger",De),lt.classList.toggle("primary",!De);let s=_i();lt.disabled=!e||!(De||s==="ready"||s==="sent"),qt.disabled=!e,qt.textContent=Le?i("受け取り直す","Receive again"):i("受け取る","Receive"),Jt.disabled=!(t==="receiveBasic"?Et:et),zn.disabled=Jt.disabled&&!Le,gs.disabled=De,bi.textContent=n?i("送るもの","What is sent"):i("受け取ったもの","What came");let a=Wr(r,t,o,s,Te,en(),ct?.(),Qe);n&&s==="noFile"&&ke&&(a=i("ファイルを読めません: ","Cannot read the file: ")+ke);let h=Mn(r,o,t);Vn.textContent=a+(h.length!==0?`
△ `+h[0]:""),Vn.classList.toggle("bad",h.length!==0&&!r.bauds.includes(o.baud)),ds(Bi,Gr(r,t,o,t==="sendMachineCode"?Te:void 0,en(),t==="sendSource"?Qe:void 0))}function ir(e){Gn(qn,e),P("ja").setAttribute("aria-pressed",String(document.documentElement.lang==="ja")),P("en").setAttribute("aria-pressed",String(document.documentElement.lang==="en")),be=!0,Us(),be=!1,ze(ue())?tt(!0):fe()}as(qn);Us();Gn(qn);Ii();ir();P("unsupported").hidden=Kn();P("ja").onclick=()=>ir(!1);P("en").onclick=()=>ir(!0);Ve.onchange=Di;for(let e of[mt,sn,on,an,hn,qe])e.onchange=ms;Cs.onclick=()=>nr(we().defaults.with({flow:Me().flow}));Zt.onclick=()=>void yi();gs.onclick=()=>void Qi();jt.onchange=()=>{rr([...jt.files??[]].map(e=>({name:e.name,file:e}))),jt.value=""};dt.onchange=()=>{be||tt()};ln.onchange=()=>{En(),tt()};dn.oninput=cn.oninput=()=>{En(),fe()};lt.onclick=()=>{De?Zn=!0:Hi()};qt.onclick=Mi;Jt.onclick=()=>void ki();zn.onclick=()=>{sr(),Le=!1,fe()};ls(e=>rr(e.map(t=>({name:t.name,file:t}))));addEventListener("beforeunload",()=>{Xe?.close()});setInterval(Oi,500);if(new URLSearchParams(location.search).has("test")){let e=[];Object.assign(window,{g850test:{written:e,connect:()=>{Bt={paced:!1,write:async t=>{e.push(...t)}},fe()},feed:t=>ps(Uint8Array.from(t,n=>n.charCodeAt(0))),next:()=>Vn.textContent,log:()=>$s.value}})}
