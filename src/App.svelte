<script>
  import { onMount } from 'svelte';
  import { createDemo } from './lib/audio/DemoComposer.js';
  import { AudioEngine } from './lib/audio/AudioEngine.js';
  import { vault } from './lib/services/VaultStorage.js';
  import { encodePcm16Wav, downloadBlob } from './lib/audio/WavExporter.js';
  import { createSharePack } from './lib/services/SharePack.js';
  let engine = new AudioEngine();
  let audio = null;
  let playing = false;
  let position = 0;
  let duration = 8;
  let volume = 0.8;
  let notice = 'Tap Play Demo to enable audio.';
  let mode = 'studio';
  let busy = false;
  const stems = [{name:'Vocals',color:'#d5a8ff',level:0.78},{name:'Drums',color:'#ffb36b',level:0.82},{name:'Bass',color:'#6bd9d0',level:0.74},{name:'Other',color:'#8ea8ff',level:0.68}];
  onMount(async () => { try { const demo = await createDemo(); audio = demo.audioBuffer; duration = audio.duration; await engine.load(audio); notice = 'Original local demo ready · 44.1 kHz · stereo'; } catch (e) { notice = 'Demo generation unavailable: ' + e.message; } });
  async function play() { try { if (playing) { engine.pause(); playing = false; notice = 'Paused'; } else { await engine.play(); playing = true; notice = 'Playing original synthesized demo'; } } catch (e) { notice = e.message; } }
  function stop() { engine.stop(); playing = false; position = 0; }
  function seek(e) { position = Number(e.currentTarget.value); engine.seek(position); }
  function setVolume(e) { volume = Number(e.currentTarget.value); engine.setVolume(volume); }
  async function importAudio(e) { const file = e.currentTarget.files?.[0]; if (!file) return; try { busy = true; const ctx = new AudioContext(); const decoded = await ctx.decodeAudioData(await file.arrayBuffer()); audio = decoded; duration = decoded.duration; await engine.load(decoded); position = 0; playing = false; notice = file.name + ' · ' + decoded.sampleRate + ' Hz · ' + decoded.numberOfChannels + ' channels'; await ctx.close(); } catch (err) { notice = 'Could not decode audio: ' + err.message; } finally { busy = false; } }
  async function saveProject() { try { const project={projectId:'sound-forge-session',name:'Forge Signal',assetId:'demo-original-synth-v1',durationSeconds:duration,sampleRate:audio?.sampleRate||44100,channels:audio?.numberOfChannels||2,updatedAt:new Date().toISOString(),mixer:{masterVolume:volume},tempo:100,pitch:0}; await vault.put('projects',project); notice='Project saved locally · five-store vault'; } catch(e) { notice='Project save failed: '+e.message; } }
  function exportMaster() { try { if(!audio) throw new Error('No audio loaded.'); downloadBlob(encodePcm16Wav(audio), 'sound-forge-master.wav'); notice='Master WAV exported as PCM16.'; } catch(e) { notice='WAV export failed: '+e.message; } }
  async function exportShare() { try { const uri=await createSharePack({projectId:'sound-forge-session',name:'Forge Signal',durationSeconds:duration,assetName:'current-audio',mixer:{masterVolume:volume},tempo:100,pitch:0},[]); await navigator.clipboard.writeText(uri); notice='Edit-decision share pack copied. Source audio is not embedded.'; } catch(e) { notice='Share pack unavailable: '+e.message; } }
  function separate() { notice = 'DSP spectral separator is being added next. No stems have been fabricated.'; }
</script>

<svelte:head><title>SOUND-FORGE — Audio Studio</title></svelte:head>
<div class="app-shell">
  <header class="topbar"><a class="brand" href="#studio"><span class="brand-mark">S</span><span>SOUND<span class="accent">/</span>FORGE<small>OFFLINE AUDIO WORKSTATION</small></span></a><div class="top-meta"><span class="live-dot"></span> LOCAL SESSION <span class="version">BUILD 67</span></div></header>
  <main>
    <section class="hero"><div><p class="eyebrow">AUDIO LAB / 01</p><h1>Shape the <em>signal.</em></h1><p class="sub">A local-first workspace for audio separation, mixing and spectral exploration.</p></div><div class="hero-actions"><label class="button secondary">＋ Import audio<input type="file" accept="audio/*" onchange={importAudio} hidden></label><button class="button primary" onclick={play} disabled={!audio || busy}>{playing ? 'Ⅱ Pause' : '▶ Play demo'}</button></div></section>
    <nav class="modebar">{#each ['studio','separate','spectrum','export'] as item}<button class:active={mode===item} onclick={() => mode=item}>{item}</button>{/each}<span class="mode-spacer"></span><span class="local-tag">● LOCAL ONLY</span></nav>
    {#if mode === 'studio'}
      <section class="workspace">
        <div class="section-head"><div><p class="eyebrow">MULTITRACK / MIXER</p><h2>Session lanes</h2></div><div class="hero-actions"><button class="button secondary" onclick={saveProject}>Save project</button><span class="chip">4 TRACKS · STEREO</span></div></div>
        <div class="timeline"><div class="timeline-ruler"><span>00:00</span><span>00:02</span><span>00:04</span><span>00:06</span><span>00:08</span></div><div class="wave"><div class="wave-bars">{#each Array.from({length:112},(_,i)=>i) as i}<i style={'height:'+(18+Math.abs(Math.sin(i*0.31)*Math.cos(i*0.07))*76)+'%'}></i>{/each}</div><div class="playhead" style={'left:'+(position/duration*100)+'%'}></div></div><input class="seek" type="range" min="0" max={duration} step="0.01" value={position} oninput={seek} aria-label="Seek timeline"></div>
        <div class="track-list">{#each stems as stem,i}<div class="track"><div class="track-name"><span class="track-index">0{i+1}</span><span class="track-color" style={'--track:'+stem.color}></span><strong>{stem.name}</strong><small>{i===0?'LEAD / CENTER':i===1?'TRANSIENTS':i===2?'LOW END':'RESIDUAL'}</small></div><div class="track-wave" style={'--track:'+stem.color}><div class="mini-bars">{#each Array.from({length:70},(_,n)=>n) as n}<i style={'height:'+(12+Math.abs(Math.sin(n*.48+i)*Math.cos(n*.11))*70)+'%'}></i>{/each}</div></div><div class="track-controls"><label>GAIN <input type="range" min="0" max="1.5" step=".01" value={stem.level} /></label><button class="tiny" title="Mute track">M</button><button class="tiny" title="Solo track">S</button></div></div>{/each}</div>
        <div class="master"><span>MASTER OUTPUT</span><input type="range" min="0" max="1" step=".01" value={volume} oninput={setVolume}><strong>{Math.round(volume*100)}%</strong><span class="master-meter"><i></i><i></i><i></i><i></i><i></i><i></i></span></div>
      </section>
    {:else if mode === 'separate'}
      <section class="panel"><p class="eyebrow">SOURCE DECOMPOSITION / 02</p><h2>Separate the mix.</h2><p>DSP mode will produce spectral estimates for vocals, drums, bass and residual content. These are not neural stems.</p><div class="notice">DSP SEPARATION — spectral estimate, not neural</div><button class="button primary" onclick={separate}>Run DSP separation</button><p class="muted">Neural model status: <b>NEURAL MODEL NOT INSTALLED</b></p><p class="muted">Model import and local ONNX inference are not yet available in this scaffold.</p></section>
    {:else if mode === 'spectrum'}
      <section class="panel"><p class="eyebrow">FREQUENCY ANALYSIS / 03</p><h2>Spectrum workspace.</h2><div class="spectrum-placeholder"><span>FFT ANALYZER</span><div>{#each Array.from({length:64},(_,i)=>i) as i}<i style={'height:'+(8+Math.abs(Math.sin(i*.29)*Math.cos(i*.09))*82)+'%'}></i>{/each}</div></div><p class="muted">Live FFT and waterfall visualization are queued for the analysis-worker implementation.</p></section>
    {:else}
      <section class="panel"><p class="eyebrow">RENDER / DELIVERY / 04</p><h2>Export studio.</h2><p>Export tools are being connected to validated PCM and project serializers.</p><div class="export-grid"><div><b>MASTER WAV</b><small>PCM 16-bit · current source</small><button class="button primary" onclick={exportMaster}>Export master WAV</button></div><div><b>STEM ARCHIVE</b><small>Available after real DSP separation</small><button class="button secondary" disabled title="Separate stems first">Export stems · unavailable</button></div><div><b>PROJECT PACK</b><small>Edit decisions · metadata only</small><button class="button secondary" onclick={exportShare}>Copy share pack</button></div></div></section>
    {/if}
    <footer class="transport"><div class="transport-buttons"><button onclick={stop} aria-label="Stop">■</button><button class="transport-play" onclick={play} disabled={!audio}>{playing?'Ⅱ':'▶'}</button></div><div class="transport-time"><b>{new Date(position*1000).toISOString().slice(14,19)}</b><span> / {new Date(duration*1000).toISOString().slice(14,19)}</span></div><div class="transport-status">{notice}</div><span class="sample-rate">44.1 KHZ</span></footer>
  </main>
</div>