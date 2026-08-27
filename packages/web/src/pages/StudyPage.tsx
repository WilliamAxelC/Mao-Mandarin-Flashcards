import React, { useState } from 'react';
import { Card, CardDirection, HSKLevel } from '@mao/shared';
import { LevelSelector } from '../components/LevelSelector';
import { ReviewSession } from '../components/ReviewSession';

interface StudyPageProps {
  initialLevel?: HSKLevel;
  onNavigateToQuiz: () => void;
  onNavigateToChat: (card?: Card) => void;
}

export const StudyPage: React.FC<StudyPageProps> = ({
  initialLevel = 1,
  onNavigateToQuiz,
  onNavigateToChat,
}) => {
  const [selectedLevel, setSelectedLevel] = useState<HSKLevel>(initialLevel);
  const [direction, setDirection] = useState<CardDirection>('cn_to_target');

  return (
    <div className="max-w-4xl mx-auto space-y-6 py-2">
      {/* Deck & Direction Selector */}
      <LevelSelector
        selectedLevel={selectedLevel}
        onSelectLevel={setSelectedLevel}
        direction={direction}
        onSelectDirection={setDirection}
      />

      {/* SRS Flashcard Review Stream */}
      <ReviewSession
        key={`${selectedLevel}-${direction}`}
        hskLevel={selectedLevel}
        direction={direction}
        onNavigateToQuiz={onNavigateToQuiz}
        onNavigateToChat={onNavigateToChat}
      />
    </div>
  );
};
