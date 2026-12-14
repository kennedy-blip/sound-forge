export function encodePcm16Wav(buffer,{dither=false}={}){
  const channels=buffer.numberOfChannels,frames=buffer.length,rate=buffer.sampleRate;
  const dataBytes=frames*channels*2;
  if(dataBytes+36>0xffffffff)throw new Error('WAV exceeds the RIFF 32-bit size limit. Export a shorter selection.');
  const out=new ArrayBuffer(44+dataBytes),view=new DataView(out);
  const write=(offset,value)=>{for(let i=0;i<value.length;i++)view.setUint8(offset+i,value.charCodeAt(i));};
  write(0,'RIFF');view.setUint32(4,36+dataBytes,true);write(8,'WAVE');write(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,channels,true);view.setUint32(24,rate,true);view.setUint32(28,rate*channels*2,true);view.setUint16(32,channels*2,true);view.setUint16(34,16,true);write(36,'data');view.setUint32(40,dataBytes,true);
  const channelData=Array.from({length:channels},(_,i)=>buffer.getChannelData(i));
  let offset=44;
  for(let frame=0;frame<frames;frame++)for(let channel=0;channel<channels;channel++){
    let sample=Math.max(-1,Math.min(1,channelData[channel][frame]));
    if(dither)sample+=(Math.random()-Math.random())/65536;
    view.setInt16(offset,sample<0?Math.round(sample*32768):Math.round(sample*32767),true);offset+=2;
  }
  return new Blob([out],{type:'audio/wav'});
}
export function downloadBlob(blob,filename){
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
