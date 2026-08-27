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
 * Stream chat completions from LLM provider (OpenAI, Mistral, OpenRouter, DeepSeek, Ollama, etc.)
 */
export async function* streamChatCompletions(
  messages: ChatMessageParam[],
  config?: LLMConfig | null,
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  const provider = config?.provider || 'openai';
  const apiKey = (config?.apiKey?.trim()) || process.env.OPENAI_API_KEY || process.env.MISTRAL_API_KEY || '';
  const baseUrl = (config?.baseUrl?.trim()) || (
    provider === 'mistral'
      ? 'https://api.mistral.ai/v1'
      : provider === 'ollama'
      ? 'http://localhost:11434/v1'
      : 'https://api.openai.com/v1'
  );
  const model = (config?.model?.trim()) || (
    provider === 'mistral'
      ? 'mistral-small-latest'
      : provider === 'ollama'
      ? 'llama3'
      : 'gpt-4o-mini'
  );

  // Require API key for cloud providers
  if (!apiKey && provider !== 'ollama') {
    throw new Error(
      'LLM API Key is required. Please go to Settings (设置) → Custom AI Tutor Configuration to configure your OpenAI, Mistral, DeepSeek, or OpenRouter API key.'
    );
  }

  // Validate URL to prevent SSRF
  if (!validateUrlForSSRF(baseUrl, provider === 'ollama')) {
    throw new Error('SSRF Protection: The provided API base URL is not allowed.');
  }

  const endpoint = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'text/event-stream, application/json',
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
    let errorDetail = response.statusText;
    try {
      const errJson: any = await response.json();
      errorDetail = errJson?.error?.message || errJson?.message || JSON.stringify(errJson);
    } catch {
      try {
        errorDetail = await response.text();
      } catch {
        // ignore
      }
    }

    if (response.status === 401) {
      throw new Error(`Invalid API key (HTTP 401 Unauthorized): ${errorDetail}`);
    } else if (response.status === 404) {
      throw new Error(`Model "${model}" not found (HTTP 404): ${errorDetail}`);
    } else if (response.status === 429) {
      throw new Error(`Rate limit or quota exceeded (HTTP 429): ${errorDetail}`);
    } else {
      throw new Error(`LLM request failed (HTTP ${response.status}): ${errorDetail}`);
    }
  }

  if (!response.body) {
    throw new Error('No response stream received from LLM provider.');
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
            // Ignore parse errors on incomplete chunk splits
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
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
 * Test connectivity, authentication, and latency of an external LLM endpoint
 */
export async function testLLMConnectionService(
  config: LLMConfig
): Promise<{ success: boolean; latencyMs: number; message: string }> {
  const start = performance.now();
  const provider = config.provider || 'openai';
  const baseUrl = config.baseUrl?.trim() || (
    provider === 'mistral'
      ? 'https://api.mistral.ai/v1'
      : provider === 'ollama'
      ? 'http://localhost:11434/v1'
      : 'https://api.openai.com/v1'
  );
  const apiKey = config.apiKey?.trim() || '';
  const model = config.model?.trim() || (
    provider === 'mistral'
      ? 'mistral-small-latest'
      : provider === 'ollama'
      ? 'llama3'
      : 'gpt-4o-mini'
  );

  // Require API key for all cloud providers
  if (!apiKey && provider !== 'ollama') {
    return {
      success: false,
      latencyMs: 0,
      message: `API Key is required to test ${provider.toUpperCase()} connection. Please enter your API key.`,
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
    const endpoint = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    if (apiKey) {
      headers['Authorization'] = `Bearer ${apiKey}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);

    // Send a lightweight 1-token test prompt to verify credentials and model access
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: 'hi' }],
        max_tokens: 1,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const latencyMs = Math.round(performance.now() - start);

    if (res.ok) {
      return {
        success: true,
        latencyMs,
        message: `Authenticated successfully with ${model} via ${provider} (${latencyMs}ms)!`,
      };
    } else {
      let errorDetail = res.statusText || 'Error';
      try {
        const rawText = await res.text();
        try {
          const errJson = JSON.parse(rawText);
          errorDetail = errJson?.error?.message || errJson?.message || JSON.stringify(errJson);
        } catch {
          if (rawText.trim().startsWith('<')) {
            errorDetail = `${res.statusText || 'Endpoint Error'} (HTTP ${res.status})`;
          } else {
            errorDetail = rawText.slice(0, 150);
          }
        }
      } catch {
        // ignore
      }

      if (res.status === 401) {
        return {
          success: false,
          latencyMs,
          message: `Invalid API Key (HTTP 401 Unauthorized): ${errorDetail}`,
        };
      } else if (res.status === 404) {
        return {
          success: false,
          latencyMs,
          message: `Model "${model}" not found or endpoint invalid (HTTP 404): ${errorDetail}`,
        };
      } else if (res.status === 429) {
        return {
          success: false,
          latencyMs,
          message: `Rate limit or quota exceeded (HTTP 429): ${errorDetail}`,
        };
      } else {
        return {
          success: false,
          latencyMs,
          message: `HTTP ${res.status}: ${errorDetail}`,
        };
      }
    }
  } catch (err: any) {
    const latencyMs = Math.round(performance.now() - start);
    return {
      success: false,
      latencyMs,
      message:
        err.name === 'AbortError'
          ? 'Connection timed out after 9s. Please verify your Base URL.'
          : err.message || 'Connection failed',
    };
  }
}

/**
 * Query the provider's /models endpoint to dynamically list available models
 */
export async function fetchAvailableLLMModelsService(
  config: LLMConfig
): Promise<{ success: boolean; models: string[]; message?: string }> {
  const provider = config.provider || 'openai';
  const baseUrl = config.baseUrl?.trim() || (
    provider === 'mistral'
      ? 'https://api.mistral.ai/v1'
      : provider === 'ollama'
      ? 'http://localhost:11434/v1'
      : 'https://api.openai.com/v1'
  );
  const apiKey = config.apiKey?.trim() || '';

  // Curated fallback/preset model lists by provider
  const PRESET_MODELS: Record<string, string[]> = {
    openai: [
      'gpt-4o-mini',
      'gpt-4o',
      'o3-mini',
      'o1',
      'o1-mini',
      'gpt-4-turbo',
      'gpt-3.5-turbo',
    ],
    mistral: [
      'mistral-small-latest',
      'mistral-large-latest',
      'codestral-latest',
      'pixtral-large-latest',
      'open-mistral-nemo',
      'open-mixtral-8x22b',
    ],
    ollama: [
      'qwen2.5:7b',
      'qwen2.5:14b',
      'qwen2.5:32b',
      'llama3.3:70b',
      'llama3.2:3b',
      'llama3.1:8b',
      'deepseek-r1:7b',
      'deepseek-r1:14b',
      'gemma2:9b',
      'mistral:7b',
    ],
    custom: [
      'gpt-4o-mini',
      'deepseek-chat',
      'deepseek-reasoner',
      'claude-3-5-sonnet',
      'gemini-2.0-flash',
      'llama-3.3-70b-versatile',
      'qwen-2.5-72b-instruct',
    ],
  };

  if (!validateUrlForSSRF(baseUrl, provider === 'ollama')) {
    return {
      success: false,
      models: PRESET_MODELS[provider] || PRESET_MODELS.openai,
      message: 'Base URL blocked by SSRF policy.',
    };
  }

  // If no API key is provided and not Ollama, return default preset models
  if (!apiKey && provider !== 'ollama') {
    return {
      success: true,
      models: PRESET_MODELS[provider] || PRESET_MODELS.openai,
      message: 'Default provider presets loaded. Enter API key to query live models.',
    };
  }

  try {
    const cleanUrl = baseUrl.replace(/\/+$/, '');
    const endpoint = cleanUrl.endsWith('/models') ? cleanUrl : `${cleanUrl}/models`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    if (apiKey) {
      headers['Authorization'] = `Bearer ${apiKey}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    const res = await fetch(endpoint, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      let data: any = {};
      try {
        data = await res.json();
      } catch {
        // Fallback
      }
      let extracted: string[] = [];

      if (Array.isArray(data.data)) {
        extracted = data.data.map((m: any) => m.id || m.name).filter(Boolean);
      } else if (Array.isArray(data.models)) {
        extracted = data.models.map((m: any) => m.name || m.id || m.model).filter(Boolean);
      } else if (Array.isArray(data)) {
        extracted = data.map((m: any) => (typeof m === 'string' ? m : m.id || m.name)).filter(Boolean);
      }

      if (extracted.length > 0) {
        // Filter out non-chat models like embedding/whisper/tts if from OpenAI
        if (provider === 'openai') {
          const chatOnly = extracted.filter(
            (id) =>
              (id.startsWith('gpt-') || id.startsWith('o1') || id.startsWith('o3') || id.startsWith('chatgpt-')) &&
              !id.includes('realtime') &&
              !id.includes('audio') &&
              !id.includes('transcribe') &&
              !id.includes('tts') &&
              !id.includes('moderation') &&
              !id.includes('embedding')
          );
          if (chatOnly.length > 0) extracted = chatOnly;
        }

        // Sort models logically
        extracted = Array.from(new Set(extracted)).sort((a, b) => a.localeCompare(b));

        return {
          success: true,
          models: extracted,
          message: `Discovered ${extracted.length} available models from ${provider.toUpperCase()}.`,
        };
      }
    }
  } catch {
    // If live querying fails, return preset models
  }

  return {
    success: true,
    models: PRESET_MODELS[provider] || PRESET_MODELS.openai,
    message: 'Loaded default provider models.',
  };
}

