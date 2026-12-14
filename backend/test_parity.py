import json
from pathlib import Path
from dsp_reference import mid_side,gain_q12
vectors=json.loads((Path(__file__).parent/'golden_vectors.json').read_text())
v=vectors['mid_side']
assert mid_side(v['left'],v['right'])==v['expected']
for key in ('gain_half','gain_double_saturated'):
    item=vectors[key]
    assert gain_q12(item['input'],item['gain_q12'])==item['expected']
print('Python golden vectors: PASS')
