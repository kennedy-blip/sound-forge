import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { encodePcm16Wav } from '../audio/WavExporter.js';

export async function createProjectArchive(project, audioBuffer) {
  if (!audioBuffer) throw new Error('There is no audio to include in this archive.');
  const wav = new Uint8Array(await encodePcm16Wav(audioBuffer).arrayBuffer());
  const manifest = {
    format: 'sound-forge-project-v1',
    exportedAt: new Date().toISOString(),
    project: {
      name: project.name || 'Sound Forge Session',
      durationSeconds: audioBuffer.duration,
      sampleRate: audioBuffer.sampleRate,
      channels: audioBuffer.numberOfChannels,
      mixer: project.mixer || { masterVolume: 0.8 },
      tempo: project.tempo || 100,
      pitch: project.pitch || 0
    },
    audioPath: 'audio/master.wav'
  };
  const archive = zipSync({
    'project.json': strToU8(JSON.stringify(manifest, null, 2)),
    'audio/master.wav': wav
  }, { level: 6 });
  return new Blob([archive], { type: 'application/zip' });
}

export async function readProjectArchive(file, audioContext = new AudioContext()) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.byteLength > 500 * 1024 * 1024) throw new Error('Project archive exceeds the 500 MB safety limit.');
  const files = unzipSync(bytes);
  if (!files['project.json'] || !files['audio/master.wav']) {
    throw new Error('Archive must contain project.json and audio/master.wav.');
  }
  const manifest = JSON.parse(strFromU8(files['project.json']));
  if (manifest.format !== 'sound-forge-project-v1') throw new Error('Unsupported Sound Forge project archive version.');
  const audio = await audioContext.decodeAudioData(files['audio/master.wav'].buffer.slice(
    files['audio/master.wav'].byteOffset,
    files['audio/master.wav'].byteOffset + files['audio/master.wav'].byteLength
  ));
  return { manifest, audio };
}
