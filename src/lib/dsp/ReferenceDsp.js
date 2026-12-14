export const PCM16_MIN=-32768;
export const PCM16_MAX=32767;
export function clampPcm16(value){return Math.max(PCM16_MIN,Math.min(PCM16_MAX,Math.trunc(value)));}
export function roundShiftSigned(value,bits){
 const bias=2**(bits-1), divisor=2**bits;
 return value>=0?Math.floor((value+bias)/divisor):-Math.floor((-value+bias)/divisor);
}
export function midSide(left,right){
 if(left.length!==right.length) throw new Error('Stereo channel lengths differ');
 const mid=[],side=[];
 for(let i=0;i<left.length;i++){const l=Math.trunc(left[i]),r=Math.trunc(right[i]);mid.push((l+r)>>1);side.push((l-r)>>1);}
 return {mid,side};
}
export function gainQ12(samples,gain){return samples.map(s=>clampPcm16(roundShiftSigned(Math.trunc(s)*Math.trunc(gain),12)));}
