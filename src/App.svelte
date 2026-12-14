<script>
  import { onMount } from 'svelte';
  import { createDemo } from './lib/audio/DemoComposer.js';
  import { AudioEngine } from './lib/audio/AudioEngine.js';
  import { vault } from './lib/services/VaultStorage.js';
  import { encodePcm16Wav, downloadBlob } from './lib/audio/WavExporter.js';
  import { createSharePack } from './lib/services/SharePack.js';
  import { createProjectArchive, readProjectArchive } from './lib/services/ProjectArchive.js';
  let engine = new AudioEngine();
  let audio = null;
  let playing = false;
  let position = 0;
  let duration = 8;
  let volume = 0.8;
  let notice = 'Tap Play Demo to enable audio.';
  let mode = 'studio';
  let busy = false;
  let spectrum = Array(64).fill(0);
  let savedProjects = [];
  let sourceName = 'Forge Signal';
  const stems = [{name:'Vocals',color:'#d5a8ff',level:0.78},{name:'Drums',color:'#ffb36b',level:0.82},{name:'Bass',color:'#6bd9d0',level:0.74},{name:'Other',color:'#8ea8ff',level:0.68}];
  onMount(() => {
    let active = true;
    const refresh = async () => { try { savedProjects = await vault.all('projects'); } catch (e) { notice = 'Local vault unavailable: ' + e.message; } };
    createDemo().then(async demo => {
      if (!active) return;
      audio = demo.audioBuffer; duration = audio.duration; sourceName = demo.name;
      await engine.load(audio);
      if (active) notice = 'Original local demo ready · 44.1 kHz · stereo';
    }).catch(e => { if (active) notice = 'Demo generation unavailable: ' + e.message; });
    refresh();
    const timer = setInterval(() => {
      if (active) {
        position = engine.position;
        spectrum = Array.from(engine.getSpectrum(64), value => value / 255);
        if (!engine.source && playing) playing = false;
      }
    }, 80);
    return () => { active = false; clearInterval(timer); };
  });
  async function play() { try { if (playing) { engine.pause(); playing = false; notice = 'Paused'; } else { await engine.play(); playing = true; notice = 'Playing original synthesized demo'; } } catch (e) { notice = e.message; } }
  function stop() { engine.stop(); playing = false; position = 0; }
  function seek(e) { position = Number(e.currentTarget.value); engine.seek(position); }
  function setVolume(e) { volume = Number(e.currentTarget.value); engine.setVolume(volume); }
  async function importAudio(e) {
    const file = e.currentTarget.files?.[0]; if (!file) return;
    try {
      busy = true;
      const ctx = new AudioContext();
      const decoded = await ctx.decodeAudioData(await file.arrayBuffer());
      audio = decoded; duration = decoded.duration; sourceName = file.name;
      await engine.load(decoded); position = 0; playing = false;
      notice = file.name + ' · ' + decoded.sampleRate + ' Hz · ' + decoded.numberOfChannels + ' channels';
      await ctx.close();
    } catch (err) { notice = 'Could not decode audio: ' + err.message; }
    finally { busy = false; e.currentTarget.value = ''; }
  }
  async function saveProject() {
    try {
      if (!audio) throw new Error('Import or generate audio before saving.');
      const projectId = 'project-' + Date.now();
      const assetId = 'asset-' + projectId;
      await vault.saveAudioBuffer(assetId, audio, { name: sourceName });
      const project = { projectId, name: sourceName, assetId, durationSeconds: duration,
        sampleRate: audio.sampleRate, channels: audio.numberOfChannels,
        updatedAt: new Date().toISOString(), mixer: { masterVolume: volume }, tempo: 100, pitch: 0 };
      await vault.put('projects', project);
      savedProjects = await vault.all('projects');
      notice = 'Project and source audio saved on this device.';
    } catch (e) { notice = 'Project save failed: ' + e.message; }
  }
  async function loadProject(project) {
    try {
      busy = true;
      const restored = await vault.restoreAudioBuffer(project.assetId, engine.context || new AudioContext());
      audio = restored; duration = restored.duration; sourceName = project.name;
      await engine.load(restored); engine.setVolume(project.mixer?.masterVolume ?? 0.8);
      volume = project.mixer?.masterVolume ?? 0.8; position = 0; playing = false; mode = 'studio';
      notice = 'Restored ' + project.name + ' from this device.';
    } catch (e) { notice = 'Project restore failed: ' + e.message; }
    finally { busy = false; }
  }
  function exportMaster() { try { if(!audio) throw new Error('No audio loaded.'); downloadBlob(encodePcm16Wav(audio), 'sound-forge-master.wav'); notice='Master WAV exported as PCM16.'; } catch(e) { notice='WAV export failed: '+e.message; } }
  async function exportShare() { try { const uri=await createSharePack({projectId:'sound-forge-session',name:'Forge Signal',durationSeconds:duration,assetName:'current-audio',mixer:{masterVolume:volume},tempo:100,pitch:0},[]); await navigator.clipboard.writeText(uri); notice='Edit-decision share pack copied. Source audio is not embedded.'; } catch(e) { notice='Share pack unavailable: '+e.message; } }
  async function exportProject() {
    try {
      if (!audio) throw new Error('Load audio before exporting a project.');
      const blob = await createProjectArchive({ name: sourceName, mixer: { masterVolume: volume }, tempo: 100, pitch: 0 }, audio);
      downloadBlob(blob, 'sound-forge-project.zip');
      notice = 'Portable project archive exported with source audio.';
    } catch (e) { notice = 'Project archive failed: ' + e.message; }
  }
  async function importProject(e) {
    const file = e.currentTarget.files?.[0]; if (!file) return;
    try {
      busy = true;
      const result = await readProjectArchive(file, engine.context || new AudioContext());
      audio = result.audio; duration = audio.duration; sourceName = result.manifest.project.name || file.name;
      await engine.load(audio);
      volume = result.manifest.project.mixer?.masterVolume ?? 0.8;
      engine.setVolume(volume); position = 0; playing = false; mode = 'studio';
      notice = 'Imported project archive · audio restored and ready.';
    } catch (e) { notice = 'Project import failed: ' + e.message; }
    finally { busy = false; e.currentTarget.value = ''; }
  }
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
        <div class="section-head"><div><p class="eyebrow">MULTITRACK / MIXER</p><h2>Session lanes</h2></div><div class="hero-actions"><button class="button secondary" onclick={saveProject} disabled={!audio || busy}>Save project + audio</button><span class="chip">SOURCE · STEREO</span></div></div>
        <div class="timeline"><div class="timeline-ruler"><span>00:00</span><span>00:02</span><span>00:04</span><span>00:06</span><span>00:08</span></div><div class="wave"><div class="wave-bars">{#each Array.from({length:112},(_,i)=>i) as i}<i style={'height:'+(18+Math.abs(Math.sin(i*0.31)*Math.cos(i*0.07))*76)+'%'}></i>{/each}</div><div class="playhead" style={'left:'+(position/duration*100)+'%'}></div></div><input class="seek" type="range" min="0" max={duration} step="0.01" value={position} oninput={seek} aria-label="Seek timeline"></div>
        <div class="track-list"><div class="notice">SOURCE TRACK · {sourceName} · {audio?.numberOfChannels || 0} CHANNELS</div><p class="muted">Independent vocal, drum, bass and accompaniment lanes appear only after a real separation pass. No placeholder tracks or fabricated stems are shown.</p></div><div class="master"><span>MASTER OUTPUT</span><input type="range" min="0" max="1" step=".01" value={volume} oninput={setVolume}><strong>{Math.round(volume*100)}%</strong><span class="master-meter"><i></i><i></i><i></i><i></i><i></i><i></i></span></div>
      </section>
    {:else if mode === 'separate'}
      <section class="panel"><p class="eyebrow">SOURCE DECOMPOSITION / 02</p><h2>Separate the mix.</h2><p>DSP mode will produce spectral estimates for vocals, drums, bass and residual content. These are not neural stems.</p><div class="notice">DSP SEPARATION — spectral estimate, not neural</div><button class="button primary" onclick={separate}>Run DSP separation</button><p class="muted">Neural model status: <b>NEURAL MODEL NOT INSTALLED</b></p><p class="muted">Model import and local ONNX inference are not yet available in this scaffold.</p></section>
    {:else if mode === 'spectrum'}
      <section class="panel"><p class="eyebrow">FREQUENCY ANALYSIS / 03</p><h2>Spectrum workspace.</h2><div class="spectrum-placeholder"><span>LIVE FFT · 2048 SAMPLE WINDOW</span><div>{#each spectrum as level,i}<i style={"height:" + Math.max(2,level*100) + "%"}></i>{/each}</div></div><p class="muted">Live frequency magnitudes are read from the Web Audio analyser while audio plays.</p></section>
    {:else}
      <section class="panel"><p class="eyebrow">RENDER / DELIVERY / 04</p><h2>Export studio.</h2><p>Render the loaded source to a standard PCM WAV. Stem export stays unavailable until a genuine separation result exists.</p><div class="export-grid"><div><b>MASTER WAV</b><small>PCM 16-bit · current source</small><button class="button primary" onclick={exportMaster}>Export master WAV</button></div><div><b>STEM ARCHIVE</b><small>Available after real DSP separation</small><button class="button secondary" disabled title="Separate stems first">Export stems · unavailable</button></div><div><b>PROJECT PACK</b><small>Edit decisions · metadata only</small><button class="button secondary" onclick={exportShare}>Copy share pack</button></div><div><b>PORTABLE PROJECT</b><small>ZIP · manifest + full master audio</small><button class="button primary" onclick={exportProject} disabled={!audio}>Export project ZIP</button><label class="button secondary">Import project ZIP<input type="file" accept=".zip,application/zip" onchange={importProject} hidden></label></div></div></section>
    {/if}
    {#if savedProjects.length}<section class="saved-projects"><p class="eyebrow">LOCAL VAULT / SAVED SESSIONS</p>{#each savedProjects as project}<button class="button secondary" onclick={() => loadProject(project)} disabled={busy}>{project.name} · {new Date(project.updatedAt).toLocaleString()}</button>{/each}</section>{/if}<footer class="transport"><div class="transport-buttons"><button onclick={stop} aria-label="Stop">■</button><button class="transport-play" onclick={play} disabled={!audio}>{playing?'Ⅱ':'▶'}</button></div><div class="transport-time"><b>{new Date(position*1000).toISOString().slice(14,19)}</b><span> / {new Date(duration*1000).toISOString().slice(14,19)}</span></div><div class="transport-status">{notice}</div><span class="sample-rate">44.1 KHZ</span></footer>
  </main>
</div>