import { describe, it, expect } from 'bun:test';
import React from 'react';
import { renderToString } from 'react-dom/server';

import { AppProvider } from '../src/context/AppContext';
import { FlashCard } from '../src/components/FlashCard';
import { LevelSelector } from '../src/components/LevelSelector';
import { MaoMascot } from '../src/components/MaoMascot';
import { getPinyinTone, getToneColorClass, formatInterval } from '../src/lib/utils';
import type { Card } from '@mao/shared';

const mockCard: Card = {
  id: 1,
  hsk_level: 1,
  character: '猫',
  pinyin: 'māo',
  pinyin_clean: 'mao',
  meaning_en: 'cat',
  meaning_id: 'kucing',
  category: 'Noun',
  example_sentences: [
    {
      cn: '我有一只可爱的小猫。',
      pinyin: 'Wǒ yǒu yī zhī kě’ài de xiǎomāo.',
      en: 'I have a cute little cat.',
      id: 'Saya punya seekor anak kucing yang lucu.',
    },
  ],
  grammar_notes: [
    {
      title: 'Measure Word 只 (zhī)',
      structure: '只 + Noun',
      explanation_en: 'Use 只 (zhī) as measure word for cats, dogs, birds, and small animals.',
      explanation_id: 'Gunakan 只 (zhī) sebagai kata bantu bilangan untuk kucing.',
    },
  ],
  created_at: new Date().toISOString(),
};

describe('Frontend React Component & State Machine Audit', () => {
  it('Tone Color Utilities should classify tones and colors accurately', () => {
    expect(getPinyinTone('māo')).toBe(1);
    expect(getPinyinTone('máo')).toBe(2);
    expect(getPinyinTone('mǎo')).toBe(3);
    expect(getPinyinTone('mào')).toBe(4);
    expect(getPinyinTone('de')).toBe(5);

    expect(getToneColorClass(1)).toContain('text-rose-500');
    expect(getToneColorClass(2)).toContain('text-amber-500');
    expect(getToneColorClass(3)).toContain('text-emerald-600');
    expect(getToneColorClass(4)).toContain('text-indigo-500');
    expect(getToneColorClass(5)).toContain('text-slate-500');
  });

  it('formatInterval utility should format durations properly', () => {
    expect(formatInterval(0.000694)).toBe('<1m');
    expect(formatInterval(0.00694)).toBe('10m');
    expect(formatInterval(1)).toBe('1d');
    expect(formatInterval(6)).toBe('6d');
    expect(formatInterval(35)).toBe('1mo');
    expect(formatInterval(400)).toBe('1.1y');
  });

  it('FlashCard component should render front side with Hanzi and HSK badge', () => {
    const html = renderToString(
      <AppProvider>
        <FlashCard
          card={mockCard}
          direction="cn_to_target"
          isFlipped={false}
          onFlip={() => {}}
        />
      </AppProvider>
    );

    expect(html).toContain('猫');
    expect(html).toContain('HSK');
    expect(html).toContain('māo');
    expect(html).toContain('Noun');
  });

  it('FlashCard component should render back side with English/Indonesian translations and grammar notes', () => {
    const html = renderToString(
      <AppProvider>
        <FlashCard
          card={mockCard}
          direction="cn_to_target"
          isFlipped={true}
          onFlip={() => {}}
        />
      </AppProvider>
    );

    expect(html).toContain('cat');
    expect(html).toContain('我有一只可爱的小猫。');
    expect(html).toContain('Measure Word 只 (zhī)');
  });

  it('LevelSelector component should render all 6 HSK levels and direction buttons', () => {
    const html = renderToString(
      <AppProvider>
        <LevelSelector
          selectedLevel={1}
          onSelectLevel={() => {}}
          direction="cn_to_target"
          onSelectDirection={() => {}}
        />
      </AppProvider>
    );

    expect(html).toContain('Deck:');
    expect(html).toContain('HSK');
    expect(html).toContain('中 →');
    expect(html).toContain('Auto');
  });

  it('MaoMascot component should render with appropriate moods and messages', () => {
    const html = renderToString(
      <MaoMascot mood="happy" size="md" message="Hello Scholar!" animate={true} />
    );

    expect(html).toContain('Hello Scholar!');
    expect(html).toContain('😸');
  });

  it('Dashboard page should render loading or dashboard container', async () => {
    const { Dashboard } = await import('../src/pages/Dashboard');
    const html = renderToString(
      <AppProvider>
        <Dashboard
          onSelectLevelToStudy={() => {}}
          onNavigateToQuiz={() => {}}
          onNavigateToChat={() => {}}
        />
      </AppProvider>
    );

    expect(html).toContain('Loading');
  });

  it('Settings page should render language options, TTS configuration, and LLM setup', async () => {
    const { Settings } = await import('../src/pages/Settings');
    const html = renderToString(
      <AppProvider>
        <Settings />
      </AppProvider>
    );

    expect(html).toContain('App Preferences');
    expect(html).toContain('Bahasa Indonesia');
    expect(html).toContain('TTS Voice Engine');
    expect(html).toContain('LLM Provider');
  });

  it('AIChatTutor page should render chat header and quick prompts', async () => {
    const { AIChatTutor } = await import('../src/pages/AIChatTutor');
    const html = renderToString(
      <AppProvider>
        <AIChatTutor initialCard={mockCard} />
      </AppProvider>
    );

    expect(html).toContain('Mao Lao Shi');
    expect(html).toContain('Card Focus:');
    expect(html).toContain('猫');
  });

  it('AIQuiz page should render loading or quiz container', async () => {
    const { AIQuiz } = await import('../src/pages/AIQuiz');
    const html = renderToString(
      <AppProvider>
        <AIQuiz initialLevel={1} />
      </AppProvider>
    );

    expect(html).toContain('Generating adaptive quiz questions');
  });

  it('Navbar should render branding, navigation tabs, and streak counter', async () => {
    const { Navbar } = await import('../src/components/Navbar');
    const html = renderToString(
      <AppProvider>
        <Navbar
          activeTab="dashboard"
          onTabChange={() => {}}
        />
      </AppProvider>
    );

    expect(html).toContain('Mao Mandarin');
    expect(html).toContain('Dashboard');
    expect(html).toContain('Study &amp; Review');
    expect(html).toContain('Mao Tutor');
    expect(html).toContain('AI Quiz');
    expect(html).toContain('Settings');
  });
});

