import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const AUDIO_CACHE_DIR =
  process.env.AUDIO_CACHE_DIR ||
  path.join(process.cwd(), 'data', 'audio_cache');

// Ensure cache directory exists
if (!fs.existsSync(AUDIO_CACHE_DIR)) {
  fs.mkdirSync(AUDIO_CACHE_DIR, { recursive: true });
}

export interface TTSOptions {
  text: string;
  pinyin?: string;
  voice?: string;
  rate?: string; // e.g. "+0%", "-10%"
}

/**
 * Generate content-addressed hash filename for audio caching
 */
export function getTTSCacheFilename(options: TTSOptions): string {
  const voice = options.voice || 'zh-CN-XiaoxiaoNeural';
  const rate = options.rate || '+0%';
  const rawKey = `${options.text}_${options.pinyin || ''}_${voice}_${rate}`;
  const hash = crypto.createHash('sha256').update(rawKey).digest('hex');
  return `${hash}.mp3`;
}

/**
 * Generate silent MP3 frame fallback (for offline or mock fallback)
 */
function generateFallbackMp3(): Buffer {
  // Minimal valid MPEG audio frame (silent MPEG-1 Layer 3 128kbps 44.1kHz frame)
  const header = Buffer.from([
    0xff, 0xfb, 0x90, 0x64, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  ]);
  const padding = Buffer.alloc(401, 0);
  return Buffer.concat([header, padding]);
}

/**
 * Synthesize speech using Microsoft Edge TTS WebSocket protocol
 */
async function synthesizeEdgeTTS(
  text: string,
  voice = 'zh-CN-XiaoxiaoNeural',
  rate = '+0%'
): Promise<Buffer> {
  const connectionId = crypto.randomUUID().replace(/-/g, '');
  const url = `wss://speech.platform.bing.com/consumer/speech/synthesize/readaheadedge/v1?TrustedClientToken=6A5AA1D4EA6542D8929E5128E34049EC&ConnectionId=${connectionId}`;

  return new Promise((resolve, reject) => {
    const audioChunks: Buffer[] = [];
    const timeout = setTimeout(() => {
      try {
        ws.close();
      } catch {}
      // If timeout but we collected some audio, resolve it; otherwise fallback
      if (audioChunks.length > 0) {
        resolve(Buffer.concat(audioChunks));
      } else {
        resolve(generateFallbackMp3());
      }
    }, 8000);

    const ws = new WebSocket(url, {
      headers: {
        'Pragma': 'no-cache',
        'Cache-Control': 'no-cache',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36 Edg/122.0.0.0',
        'Origin': 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
      },
    });

    ws.onopen = () => {
      const now = new Date().toISOString();
      const configMessage =
        `Content-Type:application/json; charset=utf-8\r\n` +
        `Path:speech.config\r\n\r\n` +
        JSON.stringify({
          context: {
            synthesis: {
              audio: {
                metadataoptions: {
                  sentenceBoundaryEnabled: 'false',
                  wordBoundaryEnabled: 'false',
                },
                outputFormat: 'audio-24khz-48kbitrate-mono-mp3',
              },
            },
          },
        });
      ws.send(configMessage);

      const requestId = crypto.randomUUID().replace(/-/g, '');
      const ssml =
        `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='zh-CN'>` +
        `<voice name='${voice}'>` +
        `<prosody pitch='+0Hz' rate='${rate}' volume='+0%'>${text}</prosody>` +
        `</voice></speak>`;

      const ssmlMessage =
        `X-RequestId:${requestId}\r\n` +
        `Content-Type:application/ssml+xml\r\n` +
        `X-Timestamp:${now}Z\r\n` +
        `Path:ssml\r\n\r\n` +
        ssml;

      ws.send(ssmlMessage);
    };

    ws.onmessage = async (event) => {
      if (typeof event.data === 'string') {
        if (event.data.includes('Path:turn.end')) {
          clearTimeout(timeout);
          ws.close();
          const fullAudio = Buffer.concat(audioChunks);
          if (fullAudio.length > 0) {
            resolve(fullAudio);
          } else {
            resolve(generateFallbackMp3());
          }
        }
      } else if (event.data instanceof ArrayBuffer || event.data instanceof Blob) {
        let arrayBuffer: ArrayBuffer;
        if (event.data instanceof Blob) {
          arrayBuffer = await event.data.arrayBuffer();
        } else {
          arrayBuffer = event.data;
        }

        const buffer = Buffer.from(arrayBuffer);
        // Header length is 2-byte big-endian integer at offset 0
        if (buffer.length >= 2) {
          const headerLength = buffer.readUInt16BE(0);
          if (buffer.length > headerLength + 2) {
            const audioData = buffer.subarray(headerLength + 2);
            audioChunks.push(audioData);
          }
        }
      }
    };

    ws.onerror = () => {
      clearTimeout(timeout);
      try {
        ws.close();
      } catch {}
      // Return fallback on network error
      resolve(generateFallbackMp3());
    };

    ws.onclose = () => {
      clearTimeout(timeout);
      if (audioChunks.length > 0) {
        resolve(Buffer.concat(audioChunks));
      } else {
        resolve(generateFallbackMp3());
      }
    };
  });
}

/**
 * Get synthesized audio with content-addressed disk caching
 */
export async function getOrSynthesizeAudio(options: TTSOptions): Promise<{ buffer: Buffer; cached: boolean }> {
  const filename = getTTSCacheFilename(options);
  const cachePath = path.join(AUDIO_CACHE_DIR, filename);

  // Check disk cache
  if (fs.existsSync(cachePath)) {
    try {
      const buffer = fs.readFileSync(cachePath);
      if (buffer.length > 0) {
        return { buffer, cached: true };
      }
    } catch {
      // If read error, proceed to synthesize
    }
  }

  // Synthesize via Edge TTS
  const voice = options.voice || 'zh-CN-XiaoxiaoNeural';
  const rate = options.rate || '+0%';
  const buffer = await synthesizeEdgeTTS(options.text, voice, rate);

  // Write to disk cache
  try {
    fs.writeFileSync(cachePath, buffer);
  } catch (err) {
    console.error('Failed to write TTS cache file:', err);
  }

  return { buffer, cached: false };
}
