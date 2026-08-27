import { describe, it, expect } from 'bun:test';
import {
  validateUrlForSSRF,
  generateQuizQuestions,
  streamChatCompletions,
  generateContextualSentence,
} from '../src/services/llm';

describe('LLM Gateway and Security Validation', () => {
  describe('SSRF Protection', () => {
    it('should block local and private IP addresses by default', () => {
      expect(validateUrlForSSRF('http://127.0.0.1:8000', false)).toBe(false);
      expect(validateUrlForSSRF('http://localhost:3000', false)).toBe(false);
      expect(validateUrlForSSRF('http://0.0.0.0:8080', false)).toBe(false);
      expect(validateUrlForSSRF('http://10.0.0.1/api')).toBe(false);
      expect(validateUrlForSSRF('http://192.168.1.1/api')).toBe(false);
      expect(validateUrlForSSRF('http://172.20.0.1/api')).toBe(false);
      expect(validateUrlForSSRF('http://169.254.169.254/latest/meta-data/')).toBe(false);
      expect(validateUrlForSSRF('http://metadata.google.internal/')).toBe(false);
      expect(validateUrlForSSRF('file:///etc/passwd')).toBe(false);
    });

    it('should allow valid public HTTPS URLs', () => {
      expect(validateUrlForSSRF('https://api.openai.com/v1')).toBe(true);
      expect(validateUrlForSSRF('https://api.mistral.ai/v1')).toBe(true);
      expect(validateUrlForSSRF('https://my-llm.example.com/v1')).toBe(true);
    });

    it('should permit local Ollama only when explicitly allowed on port 11434', () => {
      expect(validateUrlForSSRF('http://localhost:11434/v1', true)).toBe(true);
      expect(validateUrlForSSRF('http://127.0.0.1:11434/v1', true)).toBe(true);
    });
  });

  describe('Adaptive Quiz Generator', () => {
    it('should generate multiple question types from cards', async () => {
      const mockCards = [
        {
          id: 1,
          character: '你',
          pinyin: 'nǐ',
          meaning_en: 'you',
          meaning_id: 'kamu',
          hsk_level: 1,
        },
        {
          id: 2,
          character: '好',
          pinyin: 'hǎo',
          meaning_en: 'good',
          meaning_id: 'baik',
          hsk_level: 1,
        },
      ];

      const questions = await generateQuizQuestions(mockCards, 'en', 2);
      expect(questions.length).toBe(2);
      expect(questions[0].options).toBeDefined();
      expect(questions[0].correct_answer).toBeDefined();
      expect(questions[0].explanation).toBeDefined();
    });
  });

  describe('Contextual Sentence Generator', () => {
    it('should generate contextual example sentence', async () => {
      const sentence = await generateContextualSentence('猫', 'māo', 'cat', 1);
      expect(sentence.cn).toContain('猫');
      expect(sentence.pinyin).toBeDefined();
      expect(sentence.en).toBeDefined();
      expect(sentence.id).toBeDefined();
    });
  });

  describe('Simulated Tutor Streaming', () => {
    it('should stream chunks for mock/offline provider', async () => {
      const messages = [{ role: 'user' as const, content: '你好' }];
      const chunks: string[] = [];

      for await (const chunk of streamChatCompletions(messages, {
        provider: 'mock' as any,
        baseUrl: '',
        model: 'mock',
      })) {
        chunks.push(chunk);
      }

      const fullText = chunks.join('');
      expect(fullText.length).toBeGreaterThan(0);
      expect(fullText).toContain('你好');
    });
  });
});
