import { Elysia, t } from 'elysia';
import { getOrSynthesizeAudio } from '../services/tts';

export const ttsRoutes = new Elysia({ prefix: '/api/tts' }).get(
  '/',
  async ({ query, set }) => {
    const text = query.text?.trim();
    if (!text) {
      set.status = 400;
      return { message: 'Missing required query parameter "text"' };
    }

    const pinyin = query.pinyin;
    const voice = query.voice || 'zh-CN-XiaoxiaoNeural';
    const rate = query.rate || '+0%';

    try {
      const { buffer, cached } = await getOrSynthesizeAudio({
        text,
        pinyin,
        voice,
        rate,
      });

      set.headers['Content-Type'] = 'audio/mpeg';
      set.headers['Content-Length'] = buffer.length.toString();
      set.headers['Cache-Control'] = 'public, max-age=31536000, immutable';
      set.headers['X-TTS-Cached'] = cached ? 'true' : 'false';

      return new Response(buffer, {
        headers: {
          'Content-Type': 'audio/mpeg',
          'Content-Length': buffer.length.toString(),
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-TTS-Cached': cached ? 'true' : 'false',
        },
      });
    } catch (err: any) {
      set.status = 500;
      return { message: err.message || 'TTS synthesis failed' };
    }
  },
  {
    query: t.Object({
      text: t.String(),
      pinyin: t.Optional(t.String()),
      voice: t.Optional(t.String()),
      rate: t.Optional(t.String()),
    }),
  }
);
