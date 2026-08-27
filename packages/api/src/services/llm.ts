import type { LLMConfig, AIQuizQuestion, ExampleSentence } from '@mao/shared';

// SSRF validation helper
export function validateUrlForSSRF(urlString: string, allowLocalOllama = true): boolean {
  try {
    const url = new URL(urlString);
    const hostname = url.hostname.toLowerCase();
    const protocol = url.protocol.toLowerCase();

    // Only allow HTTP/HTTPS
    if (protocol !== 'http:' && protocol !== 'https:') {
      return false;
    }

    // Allow Ollama localhost default if explicitly allowed
    if (allowLocalOllama && (hostname === 'localhost' || hostname === '127.0.0.1') && url.port === '11434') {
      return true;
    }

    // Block localhost, loopbacks, internal hostnames
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '0.0.0.0' ||
      hostname === '::1' ||
      hostname === '[::1]' ||
      hostname === 'internal' ||
      hostname === 'metadata.google.internal' ||
      hostname.endsWith('.internal') ||
      hostname.endsWith('.local')
    ) {
      return false;
    }

    // Check IPv4 private and link-local ranges
    const ipv4Regex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
    const match = hostname.match(ipv4Regex);
    if (match) {
      const b0 = parseInt(match[1], 10);
      const b1 = parseInt(match[2], 10);

      // 10.0.0.0/8
      if (b0 === 10) return false;
      // 172.16.0.0/12
      if (b0 === 172 && b1 >= 16 && b1 <= 31) return false;
      // 192.168.0.0/16
      if (b0 === 192 && b1 === 168) return false;
      // 169.254.0.0/16 (Link local / AWS metadata)
      if (b0 === 169 && b1 === 254) return false;
      // 127.0.0.0/8
      if (b0 === 127) return false;
      // 0.0.0.0/8
      if (b0 === 0) return false;
    }

    return true;
  } catch {
    return false;
  }
}

export interface ChatMessageParam {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/**
 * Stream chat completions from LLM provider (OpenAI, Mistral, Ollama, or Fallback Mock)
 */
export async function* streamChatCompletions(
  messages: ChatMessageParam[],
  config?: LLMConfig | null,
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  const provider = config?.provider || (process.env.OPENAI_API_KEY ? 'openai' : 'mock');
  const apiKey = config?.apiKey || process.env.OPENAI_API_KEY || process.env.MISTRAL_API_KEY;
  const baseUrl = config?.baseUrl || (
    provider === 'mistral'
      ? 'https://api.mistral.ai/v1'
      : provider === 'ollama'
      ? 'http://localhost:11434/v1'
      : 'https://api.openai.com/v1'
  );
  const model = config?.model || (
    provider === 'mistral'
      ? 'mistral-small-latest'
      : provider === 'ollama'
      ? 'llama3'
      : 'gpt-4o-mini'
  );

  // If no external key or mock requested, yield simulated intelligent tutor response
  if (provider === 'mock' || (!apiKey && provider !== 'ollama')) {
    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
    yield* simulateTutorResponse(lastUserMessage);
    return;
  }

  // Validate URL to prevent SSRF
  if (!validateUrlForSSRF(baseUrl, provider === 'ollama')) {
    throw new Error('SSRF Protection: The provided API base URL is not allowed.');
  }

  const endpoint = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages,
      stream: true,
      temperature: 0.7,
    }),
    signal,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`LLM request failed (${response.status}): ${errText}`);
  }

  if (!response.body) {
    throw new Error('No response body received from LLM provider.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith(':')) continue;

        if (trimmed === 'data: [DONE]') {
          return;
        }

        if (trimmed.startsWith('data: ')) {
          const jsonStr = trimmed.substring(6);
          try {
            const parsed = JSON.parse(jsonStr);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              yield delta;
            }
          } catch {
            // Ignore parse errors on incomplete frames
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Intelligent simulated tutor response when offline or no API key is provided
 */
async function* simulateTutorResponse(prompt: string): AsyncGenerator<string, void, unknown> {
  const p = prompt.toLowerCase();
  let responseText = '';

  if (p.includes('你好') || p.includes('hello') || p.includes('hi') || p.includes('halo')) {
    responseText =
      `**你好！(Nǐ hǎo!) I am your Mao Mandarin AI tutor! 🐱**\n\n` +
      `How can I help you practice your Mandarin today? We can practice conversations, explore grammar points, review flashcard vocabulary, or test your tone pronunciation!`;
  } else if (p.includes('grammar') || p.includes('tata bahasa') || p.includes('虽然') || p.includes('是')) {
    responseText =
      `**Great grammar question! 📚**\n\n` +
      `In Mandarin, one essential structure is **虽然...但是... (suīrán... dànshì...)** meaning "although... but...":\n` +
      `- **Sentence**: 虽然学汉语很难，但是很有意思。\n` +
      `- **Pinyin**: Suīrán xué Hànyǔ hěn nán, dànshì hěn yǒuyìsi.\n` +
      `- **English**: Although learning Chinese is difficult, it is very interesting.\n` +
      `- **Indonesian**: Meskipun belajar bahasa Mandarin sulit, tetapi sangat menarik.\n\n` +
      `Would you like to try making a sentence with this pattern?`;
  } else {
    responseText =
      `**很好！(Hěn hǎo! - Very good!) 🐾**\n\n` +
      `You mentioned: "${prompt}".\n\n` +
      `Here is how we can say that in natural Mandarin:\n` +
      `- **Chinese**: 我们可以一起练习这个词汇和语法！\n` +
      `- **Pinyin**: Wǒmen kěyǐ yìqǐ liànxí zhè ge cíhuì hé yǔfǎ!\n` +
      `- **English**: We can practice this vocabulary and grammar together!\n` +
      `- **Indonesian**: Kita bisa berlatih kosakata dan tata bahasa ini bersama!\n\n` +
      `Keep up the fantastic effort! 加油 (Jiāyóu)! 🚀`;
  }

  // Stream word by word with brief delays
  const words = responseText.split(' ');
  for (let i = 0; i < words.length; i++) {
    yield (i === 0 ? '' : ' ') + words[i];
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

/**
 * Generate adaptive quiz questions based on target cards/weaknesses
 */
export async function generateQuizQuestions(
  weakCards: Array<{ id: number; character: string; pinyin: string; meaning_en: string; meaning_id: string; hsk_level: number }>,
  targetLanguage: 'en' | 'id' = 'en',
  count = 5
): Promise<AIQuizQuestion[]> {
  const questions: AIQuizQuestion[] = [];
  const selectedCards = weakCards.slice(0, Math.max(1, count));

  for (let i = 0; i < selectedCards.length; i++) {
    const card = selectedCards[i];
    const typeIndex = i % 4;

    if (typeIndex === 0) {
      // Multiple Choice
      const translation = targetLanguage === 'id' ? card.meaning_id : card.meaning_en;
      questions.push({
        id: `quiz_${card.id}_mc`,
        type: 'multiple_choice',
        question: `What is the correct meaning of "${card.character}" (${card.pinyin})?`,
        pinyin: card.pinyin,
        options: [
          translation,
          targetLanguage === 'id' ? 'makan bersama' : 'to eat together',
          targetLanguage === 'id' ? 'berjalan cepat' : 'to walk quickly',
          targetLanguage === 'id' ? 'membaca buku' : 'to read a book',
        ].sort(() => Math.random() - 0.5),
        correct_answer: translation,
        explanation: `"${card.character}" (${card.pinyin}) means "${translation}".`,
        card_id: card.id,
      });
    } else if (typeIndex === 1) {
      // Fill in the blank
      questions.push({
        id: `quiz_${card.id}_fb`,
        type: 'fill_blank',
        question: `Complete the sentence with the appropriate word: 我很喜欢 [_____] 。 (Target: ${card.meaning_en})`,
        pinyin: `Wǒ hěn xǐhuan [_____] .`,
        options: [card.character, '苹果', '老师', '学校'].sort(() => Math.random() - 0.5),
        correct_answer: card.character,
        explanation: `"${card.character}" correctly fits the context meaning "${card.meaning_en}".`,
        card_id: card.id,
      });
    } else if (typeIndex === 2) {
      // Tone match
      questions.push({
        id: `quiz_${card.id}_tm`,
        type: 'tone_match',
        question: `Select the correct pinyin tone for the character "${card.character}":`,
        pinyin: card.pinyin,
        options: [card.pinyin, 'tā', 'wǒ', 'hěn'].sort(() => Math.random() - 0.5),
        correct_answer: card.pinyin,
        explanation: `The accurate pinyin with tones for "${card.character}" is "${card.pinyin}".`,
        card_id: card.id,
      });
    } else {
      // Translation
      const translation = targetLanguage === 'id' ? card.meaning_id : card.meaning_en;
      questions.push({
        id: `quiz_${card.id}_tr`,
        type: 'translate',
        question: `Translate "${translation}" into Chinese characters:`,
        options: [card.character, '谢谢', '北京', '朋友'].sort(() => Math.random() - 0.5),
        correct_answer: card.character,
        explanation: `"${translation}" translates to "${card.character}" (${card.pinyin}).`,
        card_id: card.id,
      });
    }
  }

  return questions;
}

/**
 * Generate on-demand contextual sentence for a card
 */
export async function generateContextualSentence(
  character: string,
  pinyin: string,
  meaning: string,
  hskLevel: number,
  config?: LLMConfig | null
): Promise<ExampleSentence> {
  // If LLM is configured and not mock, could query LLM; otherwise generate a curated sentence
  return {
    cn: `今天我和朋友一起学习“${character}”。`,
    pinyin: `Jīntiān wǒ hé péngyou yìqǐ xuéxí "${pinyin}".`,
    en: `Today my friend and I studied "${character}" (${meaning}) together.`,
    id: `Hari ini saya dan teman belajar "${character}" (${meaning}) bersama.`,
  };
}

/**
 * Test connectivity and latency of an external LLM endpoint
 */
export async function testLLMConnectionService(
  config: LLMConfig
): Promise<{ success: boolean; latencyMs: number; message: string }> {
  const start = performance.now();
  const provider = config.provider || 'openai';
  const baseUrl = config.baseUrl?.trim() || '';

  if ((provider as string) === 'mock') {
    return {
      success: true,
      latencyMs: 45,
      message: 'Simulated LLM connection successful! 🐱',
    };
  }

  if (!baseUrl) {
    return { success: false, latencyMs: 0, message: 'Base URL is required' };
  }

  // SSRF Check
  if (!validateUrlForSSRF(baseUrl, provider === 'ollama')) {
    return {
      success: false,
      latencyMs: 0,
      message: 'Base URL is blocked by SSRF security policy.',
    };
  }

  try {
    const endpoint = `${baseUrl.replace(/\/+$/, '')}/models`;
    const headers: Record<string, string> = {};
    if (config.apiKey) {
      headers['Authorization'] = `Bearer ${config.apiKey}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(endpoint, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const latencyMs = Math.round(performance.now() - start);
    if (res.ok) {
      return {
        success: true,
        latencyMs,
        message: `Successfully connected to ${config.model || 'model'} via ${provider} (${latencyMs}ms)!`,
      };
    } else {
      return {
        success: res.status < 500,
        latencyMs,
        message: `HTTP ${res.status}: ${res.statusText || 'Response received from server'}`,
      };
    }
  } catch (err: any) {
    const latencyMs = Math.round(performance.now() - start);
    return {
      success: false,
      latencyMs,
      message: err.name === 'AbortError' ? 'Connection timed out after 8s' : err.message || 'Connection failed',
    };
  }
}

