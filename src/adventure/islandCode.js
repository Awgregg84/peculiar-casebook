// Three picture keys. A checksum catches any single wrong key. No network,
// device IDs or saved state are involved, so two offline devices can play.
export const places=[
 {name:'mushroom',x:-4.1,z:-1.94,stand:[-2.7,-1.45],height:2.19},
 {name:'windmill',x:0,z:-3.35,stand:[-.68,-1.84],height:3.44},
 {name:'apple tree',x:4.16,z:-1.88,stand:[2.76,-1.4],height:2.58},
 {name:'lighthouse',x:4.32,z:2.02,stand:[2.88,2.18],height:2.84},
 {name:'tent',x:0,z:3.57,stand:[1.72,3.05],height:1.55},
 {name:'well',x:-4.32,z:2.09,stand:[-2.91,2.3],height:1.82},
];
export const gifts=['crown','donut','hat','sock'];
export const symbols=['moon','fish','star','heart','leaf'];
export function encode(place,gift){
 if(!Number.isInteger(place)||!Number.isInteger(gift)||!places[place]||!gifts[gift])throw RangeError('Unknown treasure or hiding place');
 const n=((place*4+gift)*13+8)%25,a=Math.floor(n/5),b=n%5;
 return [a,b,(a+2*b+3)%5];
}
export function decode(code){
 if(code.length!==3||!code.every(n=>Number.isInteger(n)&&n>=0&&n<5))return null;
 const [a,b,c]=code;
 if((a+2*b+3)%5!==c)return null;
 const n=((5*a+b+17)*2)%25;
 return n===24?null:{place:Math.floor(n/4),gift:n%4};
}
