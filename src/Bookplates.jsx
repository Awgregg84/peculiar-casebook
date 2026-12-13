import React, {useId} from 'react';

// Tiny opening scenes for the ten chapter cards. Important details stay in the
// middle 200 units so the same paintings can be cropped down to a square.
const palettes=[
 ['#131f48','#7065a1','#fba177','#354577','#1e3158'],
 ['#052d46','#188b88','#e2ca71','#1c6660','#103e43'],
 ['#21193f','#875586','#fe9280','#643a6d','#32294b'],
 ['#0c294d','#804871','#e78960','#7a375a','#432244'],
 ['#0e465a','#29a5ae','#ffcd83','#31777c','#185468'],
 ['#312052','#935486','#fca065','#693966','#372045'],
 ['#0b2449','#27688d','#8ed4c9','#254d75','#153657'],
 ['#261b4b','#6557a2','#fdada7','#55418b','#352862'],
 ['#192439','#874566','#f8a678','#712c49','#3f1e38'],
 ['#1e4259','#de7472','#ffdb84','#79405a','#362844']
];
const night='#0d2135', ink='#091827',cream='#fff0ba',honey='#ffbd57',red='#da5244';
function repeat(n,draw){return Array.from({length:n},(_,i)=><React.Fragment key={i}>{draw(i)}</React.Fragment>)}
function Pine({x,y,h,c}){
 return <path transform={'translate('+x+' '+y+') scale('+h/100+')'} d="M-3 0v-12h-26l15-27h-8l13-23h-6L0-100 15-62H9L22-39H14L29-12H3V0Z" fill={c}/>
}
function Woods({y=170,h=60,c,edge=0}){
 return repeat(37,i=>{
  const x=i*12-14,v=h*(.51+((i*17+9)%27)/36)+edge*Math.pow(Math.abs(x-200)/200,2);
  return <Pine x={x} y={y+i%5*4} h={v} c={c}/>
 })
}
function Village({y=160,shade,scale=1}){
 return <g transform={'translate(0 '+y+') scale(1 '+scale+')'}>
 {repeat(18,i=>{
    const x=i*24-6,h=13+(i*29%43),peak=i%6===3?39:14;
    return <g transform={'translate('+x+' '+(-h)+')'}>
      <path d={'M0 0L14 -'+peak+' 28 0V'+(h+20)+'H0Z'} fill={shade}/>
      <path d="M3 -2V-10H7V-5" fill={shade}/>
      {repeat(3,j=><rect x={4+7*j} y={4+(i%2)*2} width="3" height="5.5" rx=".7" fill={i%3===j?cream:honey} opacity={.38+.25*((i+j)%3)}/>)}
    </g>
 })}
 <rect x="0" y="8" width="400" height="130" fill={shade}/>
 </g>
}
function Window({x,y,w=12,h=19,color=cream}){
 return <g transform={'translate('+x+' '+y+')'}><rect x={-w/2-2} y={-h/2-2} width={w+4} height={h+4} rx={w*.32} fill={ink}/><rect x={-w/2} y={-h/2} width={w} height={h} rx={w*.32} fill={color}/>
 <path d={'M0 -'+h/2+'V'+h/2+'M-'+w/2+' -1H'+w/2} stroke={night} strokeWidth="2"/></g>
}
function Gear({x,y,r=31,c=honey}){
 return <g transform={'translate('+x+' '+y+') scale('+r/32+')'} fill={c}>
   <circle r="23" fill="none" stroke={c} strokeWidth="7"/>
   {repeat(12,i=><rect transform={'rotate('+30*i+')'} x="-4" y="-31" width="8" height="9" rx="1"/>)}
   {repeat(6,i=><rect transform={'rotate('+60*i+')'} x="-2" y="-22" width="4" height="22"/>)}
   <circle r="7"/><circle r="3" fill={night}/>
 </g>
}
function Dial({x,y,r,face,hands=night}){
 return <g transform={'translate('+x+' '+y+') scale('+r/60+')'}>
  <circle r="64" fill={night} stroke="#b17645" strokeWidth="3"/>
  <circle r="59" fill={face} stroke={honey} strokeWidth="5"/>
  <circle r="53" fill="none" stroke="#b87a40" strokeWidth="1.5"/>
  {repeat(60,i=><path d={i%5?'M0-51v3':'M0-51v10'} stroke={hands} strokeWidth={i%5?1:3.4} transform={'rotate('+6*i+')'}/>)}
  <path d="M-19 -23L0 0 41 -9" fill="none" stroke={hands} strokeWidth="5" strokeLinecap="round"/>
  <path d="M-7 15L14 -39" stroke={red} strokeWidth="2"/><circle r="5" fill={honey} stroke={night} strokeWidth="2"/>
 </g>
}
function scene(n,{far,near,glow,sun,metal,coal,water}){
 const glowAt=(x,y,r)=> <circle cx={x} cy={y} r={r} fill={glow}/>;
 const moon=(x,y,r)=> <>{glowAt(x,y,r*2.55)}<circle cx={x} cy={y} r={r} fill={sun}/><path d={'M'+(x-r*.92)+' '+(y+r*.34)+'q'+r+' 3 '+(r*1.77)+' 0'} stroke="#f7c089" strokeWidth={r*.15} opacity=".38"/></>;
 const waterline=(y=151)=><><rect y={y} width="400" height={205-y} fill={water}/>
 {repeat(54,i=><ellipse cx={(i*1049)%410} cy={y+(i*631)%(205-y)} rx={3+i*7%20} ry={.65+i%3*.34} fill={i%3?honey:'#d9fafd'} opacity={.08+i%6*.058}/>)}</>;
 switch(n){
 case 1:return <>
  {moon(287,50,27)}
  <Woods c={far} h={46} y={161}/><Village y={166} scale={.43} shade={near}/>{waterline(168)}
  <path d="M315 183L322 116H338L346 183H392V207H283Z" fill={night}/>
  <path d="M319 137H341L343 149H317Z" fill={red}/><rect x="321" y="103" width="18" height="12" fill={cream}/>
  <path d="M313 104L330 91 347 104ZM314 115H346V121H314Z" fill={ink}/>
  {glowAt(330,109,31)}<path d="M330 109L159 150 131 178Z" fill={cream} opacity=".22"/>
  <g transform="translate(196 84) rotate(-9)">
   <path fill={red} stroke={night} strokeWidth="3" d="M-60-15L-103-42H-125L-109 0-126 39H-102L-59 13Z"/>
   <path d="M-95 0C-84-50 58-59 102 0C68 53-71 50-95 0" fill={metal} stroke={night} strokeWidth="3"/>
   <path d="M-95 0C-63 12 65 20 102 0C68 53-71 50-95 0" fill="#b54838"/>
   <path d="M-95 0Q-6 27 102 0M-89 -7Q-10 -34 88-10" fill="none" stroke={cream} strokeWidth="3"/>
   <path d="M-64 1Q-59-28-45-30M-62 1Q-59 16-48 24M-28-38Q-41 -1 -27 34M11-39Q4-9 11 35M50-34Q67 0 50 29M-42 31L-28 53M-15 32L-12 53M36 34L31 54" stroke="#77373c" strokeWidth="2.5" fill="none"/>
   <rect x="-33" y="48" width="72" height="19" rx="7" fill={night} stroke="#db8b4b" strokeWidth="3"/>
   {repeat(6,i=><rect x={-27+11*i} y="53" height="8" width="7" rx="1" fill={cream}/>)}
   <circle cx="16" cy="-1" r="17" fill="#18475d" stroke={honey} strokeWidth="3"/>
   <path d="M16 -15L19 -4L30 -1L19 2L16 13L13 2L2 -1L13 -4Z" fill={cream}/>
   <path d="M-31 57H-48M-48 45V69" stroke={cream} strokeWidth="4" strokeLinecap="round"/>
  </g>
  <path d="M161 130Q66 139 126 160T174 177" fill="none" stroke={cream} strokeWidth="2" strokeDasharray="4 5"/>
  <rect x="160" y="173" width="28" height="12" transform="rotate(-17 174 179)" fill={cream}/><path d="M172 173L175 184" stroke={red} strokeWidth="3"/>
 </>;
 case 2:return <>
  {moon(180,66,34)}
  <Woods y={143} h={91} c={far} edge={129}/><path fill={far} d="M0 115Q135 153 215 128T400 113V202H0Z"/>
  <Woods y={155} h={45} c={near} edge={208}/>
  <path d="M0 110Q129 152 215 139T400 117V210H0Z" fill={near}/>
  <path d="M130 205Q172 168 212 170C303 174 285 138 196 137Q181 137 175 140C254 138 269 157 198 157Q156 158 32 200Z" fill="#bb9963"/>
  <path d="M111 203C178 159 223 173 255 160" fill="none" stroke="#efd38d" strokeWidth="3" strokeDasharray="11 8"/>
  <g stroke={ink} strokeWidth="5" strokeLinecap="round"><path d="M113 156V108M205 156V108M108 139H210"/></g>
  <g fill={red} stroke="#822f2e" strokeWidth="1.5">
   <path d="M105 110H212V120H105ZM105 122H212V131H105ZM102 132H214L222 140H94Z"/>
  </g>
  <path d="M105 110H212M102 132H214M94 139H222" stroke="#ff9968" strokeWidth="2.5"/>
  <path d="M236 150L233 59" stroke="#793e2b" strokeWidth="10"/><path d="M235 61L237 149" stroke="#e6a45c" strokeWidth="3"/>
  <g fill={metal} stroke="#633725" strokeWidth="2.5">
    <path d="M201 66L260 59 278 68 264 81 204 85Z"/><path d="M197 96L213 86 271 89 270 107 211 107Z"/>
  </g>
  <path d="M223 77L248 73L241 69M247 98L220 96L228 101" fill="none" stroke={night} strokeWidth="3" strokeLinecap="round"/>
  <path d="M231 113Q251 108 264 119L258 126 265 134Q249 119 230 122Z" fill="#ff584b"/>
  <path d="M133 109C127 92 146 93 140 83L145 72 151 80 159 75 159 83Q172 97 157 100L155 109Z" fill={ink}/>
  <path d="M140 106C109 106 106 68 127 76C145 82 121 96 122 84Q114 104 144 99" fill="#983e2d"/>
  <circle cx="156" cy="87" r="1.8" fill={cream}/>
  {repeat(12,i=>glowAt(99+(i*97)%201,66+i*89%104,11))}
 </>;
 case 3:return <>
  {moon(266,60,42)}
  <Village shade={far} y={165} scale={.86}/><Woods y={182} h={63} c={near} edge={84}/>
  <path d="M0 182Q190 136 400 180V210H0Z" fill={night}/>
  <path d="M121 172L117 92 161 66 190 82 223 40 273 81 278 170Z" fill="#a6564e" stroke={night} strokeWidth="4"/>
  <path d="M103 101L147 35 186 85 222 10 294 92 269 86 221 38 192 98 150 59 127 99Z" fill={night}/>
  <path d="M113 100L148 49 186 91 222 23 283 89" stroke="#cd7961" strokeWidth="3" fill="none"/>
  <path d="M251 50V22H264V64Z" fill={night}/>
  <path d="M181 172L176 98 221 52 255 101V172Z" fill={near}/>
  <path d="M111 109L274 102M113 141L278 136" stroke={night} strokeWidth="5"/>
  {repeat(5,i=><Window x={137+i*29} y={123-i} color={i===1?honey:'#e9af78'} h={15}/>)}
  {/* Five normal lights and the sixth in the gable match Mrs. Mallow’s parcel. */}
  <path d="M143 80H155M140 86H158M137 92H161" stroke={night} strokeWidth="3.5" strokeLinecap="round"/>
  <Window x={140} y={156} color="#55516d"/><Window x={258} y={151} color="#55516d"/>
  <path d="M192 170V153Q208 132 224 153V170" fill={ink}/>
  <path d="M217 80L289 194H116L211 80Z" opacity=".18" fill={cream}/>
  {glowAt(216,80,54)}<Window x={216} y={80} w={25} h={34} color="#fffbd4"/>
  <path d="M174 173H239L246 180H161L151 188H261L271 196H139" stroke="#d19a74" strokeWidth="4" fill="none"/>
 </>;
 case 4:return <>
  <Village y={157} shade={far}/><Village y={182} shade={near} scale={1.5}/>
  <path d="M0 164L400 145V210H0Z" fill={ink}/>
  <g transform="translate(200 119) rotate(-5)">
   <path d="M36 -23L90 -91" stroke={cream} strokeWidth="4"/><circle cx="90" cy="-91" r="5" fill={honey}/>
   <path d="M-45-42V-55Q-45-64-35-64H35Q45-64 45-54V-43" fill="none" stroke={night} strokeWidth="9"/>
   <rect x="-91" y="-47" width="182" height="96" rx="21" stroke={night} strokeWidth="5" fill="#a85037"/>
   <rect x="-84" y="-41" width="168" height="82" rx="15" stroke={honey} strokeWidth="3" fill="#1b4351"/>
   <circle cx="-42" r="33" fill={ink} stroke={honey} strokeWidth="4"/>
   {repeat(9,i=>{const y=6*i-24,l=Math.sqrt(28*28-y*y);return <path d={'M-'+(42+l)+' '+y+'h'+2*l} stroke="#ae7850" strokeWidth="3"/>})}
   <rect x="3" y="-31" width="68" height="23" rx="4" fill={sun}/>
   {repeat(11,i=><path d={'M'+(8+i*5.7)+' -28v'+(i%3?5:10)} stroke="#82523c" strokeWidth="1.7"/>)}
   <path d="M42-32V-8" stroke={red} strokeWidth="4"/>
   {repeat(2,i=><g transform={'translate('+(19+39*i)+' 16)'}><circle r="13" fill={metal} stroke={ink} strokeWidth="3"/><path d="M0 0L5 -10" stroke="#623a31" strokeWidth="3"/></g>)}
  </g>
  {glowAt(198,34,55)}
  {repeat(3,i=><path key={i} d={'M'+(169-i*15)+' 45Q'+(145-i*26)+' 33 '+(169-i*15)+' 21M'+(231+i*15)+' 45Q'+(255+i*26)+' 33 '+(231+i*15)+' 21'} fill="none" stroke={i===1?'#79ead0':cream} strokeLinecap="round" strokeWidth="4"/>)}
  <path d="M187 43q-15-5-5-11q7-4 10 1V18L214 13V34q-5 10-12 4t8-9V22L196 26V38Z" fill={cream}/>
 </>;
 case 5:return <>
  {moon(113,50,32)}<Village y={150} shade={near} scale={1.24}/>{waterline(152)}
  <g transform="rotate(-6 200 100)">
   <path d="M87 159L106 43 163 29 228 48 293 31 318 156 249 174 158 155Z" fill="#e0ae6b" stroke="#643e32" strokeWidth="4"/>
   <path d="M87 159L106 43 163 29 158 155ZM228 48L293 31 318 156 249 174Z" fill="#f4d794"/>
   <path d="M123 44L140 153M115 122L156 110 164 67 201 72 195 124 234 132M241 68L285 58 291 85 246 97M111 90L153 70M257 132L282 126" fill="none" stroke="#af8053" strokeWidth="3"/>
   <path d="M102 67C154 99 173 73 205 108S283 111 306 97" fill="none" stroke="#47a4b3" strokeWidth="14"/>
   <path d="M128 136Q129 104 178 123T241 79Q244 54 270 68" fill="none" stroke={red} strokeDasharray="5 8" strokeWidth="4" strokeLinecap="round"/>
   <path d="M259 57L277 75M277 57L259 75" fill="none" stroke={red} strokeWidth="7"/>
   <circle cx="184" cy="84" r="41" fill="#175367" stroke="#663622" strokeWidth="8"/>
   <path d="M160 103V77L171 66 182 77V54L194 41 206 57V73L214 69V100Z" fill={night}/>
   {repeat(3,i=><Window x={169+i*18} y={81} w={6} h={10}/>)}
   <path d="M216 114L259 162" stroke="#6c3828" strokeWidth="17" strokeLinecap="round"/>
   <circle cx="184" cy="84" r="41" fill="none" stroke={honey} strokeWidth="5"/>
   <path d="M155 72Q160 55 179 54" stroke="#fff7d8" strokeWidth="5" fill="none" strokeLinecap="round"/>
   {glowAt(187,80,41)}
  </g>
 </>;
 case 6:return <>
  {moon(288,54,31)}
  <Woods y={175} h={62} edge={105} c={near}/>
  <rect y="165" width="400" height="55" fill={night}/>
  <path d="M200 68V14" stroke={honey} strokeWidth="4"/><path d="M202 14L246 21 202 32Z" fill={red}/>
  <path d="M201 29Q165 59 91 69H309Q242 59 201 29Z" fill={cream}/>
  {repeat(4,i=><path d={'M201 29Q'+(150+i*26)+' 55 '+(91+i*55)+' 70h28Q'+(160+i*27)+' 54 201 29'} fill={red}/>)}
  <path d="M94 72H306M98 161H302" stroke="#80373d" strokeWidth="17"/>
  <path d="M95 66H305M93 83H307M98 153H302M102 169H298" stroke={honey} strokeWidth="4"/>
  {repeat(17,i=><circle cx={103+12*i} cy="75" r="3.6" fill={cream}/>)}
  {repeat(3,i=><g transform={'translate('+(135+i*65)+' '+(110+i%2*13)+')'}>
   <path d="M0-39V44" stroke={honey} strokeWidth="4"/>
   <path d="M-20 0Q-37-8-31 17L-18 6 -26 24 -19 24 -7 9 5 10 17 22H23L14 5 18-8 27-4 28-12 18-23 18-29 3-21 -1-3Z" fill={i===1?cream:'#ffb664'} stroke={night} strokeWidth="2"/>
   <path d="M-11-2Q-9 12 4 5L6 -3Z" fill={red}/><circle cx="18" cy="-16" r="2" fill={ink}/>
  </g>)}
  <Gear x={176} y={192} r={20}/><Gear x={225} y={195} r={31}/>
 </>;
 case 7:return <>
  {moon(216,73,55)}<Village y={160} shade={far} scale={1.63}/>
  <Village y={174} shade={near} scale={.76}/>
  {repeat(91,i=><path d={'M'+(103*i%407)+' '+(73*i%170)+'l-5 11'} stroke="#dbfaf8" opacity=".36" strokeWidth="1.7"/>)}
  <path d="M-8 175L138 147 306 166 422 121V210H0Z" fill={ink}/>
  <path d="M0 175L138 147 306 166 420 121" fill="none" stroke="#69989b" strokeWidth="6"/>
  <path d="M175 157L185 124 217 130 226 165" stroke={ink} strokeWidth="12" fill="none"/>
  <path d="M183 82Q151 116 149 137Q191 158 244 137L221 79Z" fill={metal} stroke={night} strokeWidth="4"/>
  <path d="M183 96Q174 129 161 138L191 146 205 102Z" fill="#e18027"/>
  <path d="M171 89Q136 72 175 41Q203 14 222 47L245 83Q214 108 171 89Z" fill={metal} stroke={night} strokeWidth="4"/>
  <path d="M198 87Q200 40 220 53L239 81Q219 93 198 87" fill={ink}/>
  <path d="M184 43Q193 32 206 40" stroke={cream} strokeWidth="6" fill="none" strokeLinecap="round"/>
  <path d="M174 83Q199 97 233 86L229 99 190 102 142 115 151 101 127 98Z" fill={red}/>
  <g transform="rotate(13 232 131)"><rect x="212" y="114" width="42" height="31" fill="#ce8051" stroke={night} strokeWidth="3"/><path d="M233 114V145M212 126H254" stroke={cream} strokeWidth="4"/><circle cx="233" cy="126" r="5" fill={red}/></g>
  {repeat(5,i=><ellipse cx={104+39*i} cy={180+i%2*8} rx="9" ry="3" fill={honey} opacity=".53"/>)}
 </>;
 case 8:return <>
  <Village y={167} shade={near} scale={1.6}/>
  <rect y="166" width="400" height="45" fill={ink}/>
  {repeat(6,i=><Gear x={57+i*58} y={166+i%2*24} r={30+i%2*14} c="#a57258"/>)}
  {glowAt(200,97,131)}
  <Dial x={200} y={98} r={73} face={sun}/>
  <path d="M132 39C-20 99 164 203 310 98Q368 52 284 39" stroke="#84f1e0" strokeWidth="4" fill="none" strokeDasharray="8 5"/>
  <path d="M132 39L105 37 119 59ZM275 36L294 54 301 32" fill="#84f1e0"/>
  <Dial x={276} y={129} r={31} face={metal}/>
  <Dial x={109} y={105} r={21} face={metal}/>
 </>;
 case 9:return <>
  <rect width="400" height="200" fill="#512339" opacity=".54"/>
  {repeat(20,i=><rect x={i*21} width="5" height="200" fill={ink} opacity=".14"/>)}
  <rect y="172" width="400" height="29" fill="#50283a"/>
  {repeat(3,i=><g transform={'translate('+(72+i*128)+' 96) rotate('+(i===1?-7:4)+') scale('+(i===1?1:.72)+')'}>
   <rect x="-62" y="-71" width="124" height="142" rx="6" fill={metal} stroke={night} strokeWidth="5"/>
   <rect x="-53" y="-62" width="106" height="124" rx="4" fill={near} stroke="#ac6734" strokeWidth="5"/>
   {moon(10,-19,25)}
   <path d="M-52 25L-20-11 3 14 30-8 52 27V61H-52Z" fill={far}/>
   <path d="M-52 45L-26 29 2 39 32 12 52 30V61H-52Z" fill={night}/>
   <path d="M-29 48V19L0-2 26 15V51Z" fill={ink}/>
   <Window x={-13} y={26} h={13}/><Window x={10} y={24} h={13}/>
   <path d="M-60 -56H-45V-69M45 68V57H62" stroke={cream} strokeWidth="4" fill="none"/>
   {i===1&&<><path d="M10-46L-5-18 9-3 -11 17 4 29 -8 62 16 34 1 16 26 -4 7 -20 13-36" fill={cream}/>{glowAt(8,-8,62)}</>}
  </g>)}
  {repeat(5,i=><path d={'M'+(55+i*72)+' 145v32h8V145'} fill={night}/>)}
  <path d="M0 148Q35 175 59 148Q95 175 131 148Q167 175 203 148Q239 175 275 148Q311 175 347 148Q383 175 409 148" fill="none" stroke="#e65254" strokeWidth="7"/>
 </>;
 default:return <>
  {moon(211,99,76)}
  <Woods y={152} h={57} edge={130} c={far}/><Woods y={174} h={45} edge={190} c={near}/>
  <path d="M0 164H400V202H0Z" fill={ink}/>
  {repeat(2,i=><path d={'M'+(174+52*i)+' 150L'+(94+i*212)+' 208'} stroke={honey} strokeWidth="8"/>)}
  {repeat(10,i=><circle cx={200+i*i*2} cy={40-11*Math.sin(i*.6)-3*i} r={11+i*2} fill="#ffe1ae" opacity=".7"/>)}
  <path d="M142 82H258V163H142Z" fill="#186263" stroke={night} strokeWidth="4"/>
  <path d="M131 83Q200 55 269 83" stroke={night} strokeWidth="13"/>
  <path d="M187 92L183 59 173 47H227L217 59 213 92Z" fill={night}/>
  <rect x="178" y="56" width="44" height="7" fill={honey}/>
  <Window x={157} y={105} w={19} h={30}/><Window x={243} y={105} w={19} h={30}/>
  <circle cx="200" cy="122" r="43" fill={night} stroke={ink} strokeWidth="5"/>
  <circle cx="200" cy="122" r="33" fill="#16515a" stroke={honey} strokeWidth="5"/>
  <path d="M125 152H275L264 166H136Z" fill={red} stroke={night} strokeWidth="3"/>
  {repeat(2,i=><circle cx={144+112*i} cy="158" r="10" fill={ink}/>)}
  <path d="M200 112L52 200H348Z" fill={cream} opacity=".37"/>
  <circle cx="200" cy="110" r="17" fill={cream} stroke={honey} strokeWidth="4"/>{glowAt(200,110,77)}
 </>;
 }
}
export default function Bookplate({id=1}){
 const n=Number(id),prefix='plate-'+n+'-'+useId().replace(/[^a-z0-9]/gi,'');
 const [top,mid,base,far,near]=palettes[n-1]||palettes[0];
 const paint=name=>'url(#'+prefix+name+')';
 return <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" style={{display:'block',width:'100%',height:'100%'}}>
  <defs>
   {Object.entries({sky:[top,mid,base],sun:['#fffde6','#fff0aa','#ffc96b'],water:[far,near,ink],metal:['#fff2a0','#ffbb3d','#da7930']}).map(([name,colors])=><linearGradient key={name} id={prefix+name} x2="0" y2="1">
   {colors.map((c,i)=><stop key={i} offset={i/2} stopColor={c}/>)}</linearGradient>)}
   <radialGradient id={prefix+'glow'}><stop stopColor={cream} stopOpacity=".82"/><stop offset="1" stopColor={honey} stopOpacity="0"/></radialGradient>
   <radialGradient id={prefix+'edge'} r=".67"><stop offset=".5" stopColor={ink} stopOpacity="0"/><stop offset="1" stopColor={ink} stopOpacity=".64"/></radialGradient>
  </defs>
  <rect width="400" height="200" fill={paint('sky')}/>
  {repeat(63,i=><circle cx={(i*819+5*n)%402} cy={(i*127+8*n)%102} r={i%4===0?1.5:.74} fill={cream} opacity={.43+i%6*.085}/>)}
  <path d="M0 123L57 82 99 107 165 63 263 115 340 74 400 117V200H0Z" fill={far} opacity=".65"/>
  {scene(n,{far,near,metal:paint('metal'),water:paint('water'),glow:paint('glow'),sun:paint('sun')})}
  <rect width="400" height="200" fill={paint('edge')}/>
 </svg>
}
