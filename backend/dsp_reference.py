"""Deterministic integer DSP reference; standard library only."""
PCM16_MIN=-32768
PCM16_MAX=32767
def clamp_pcm16(value):
    return max(PCM16_MIN,min(PCM16_MAX,int(value)))
def round_shift_signed(value,bits):
    bias=1<<(bits-1)
    divisor=1<<bits
    if value>=0:
        return (value+bias)//divisor
    return -((-value+bias)//divisor)
def mid_side(left,right):
    if len(left)!=len(right):
        raise ValueError("Stereo channel lengths differ")
    mid=[]
    side=[]
    for l_sample,r_sample in zip(left,right):
        l_sample=int(l_sample)
        r_sample=int(r_sample)
        mid.append((l_sample+r_sample)>>1)
        side.append((l_sample-r_sample)>>1)
    return {"mid":mid,"side":side}
def gain_q12(samples,gain):
    return [clamp_pcm16(round_shift_signed(int(sample)*int(gain),12)) for sample in samples]
