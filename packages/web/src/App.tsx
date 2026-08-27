import React, { useState, useEffect } from 'react';
import { Card, HSKLevel } from '@mao/shared';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/Layout';
import { NavTab } from './components/Navbar';
import { Dashboard } from './pages/Dashboard';
import { StudyPage } from './pages/StudyPage';
import { VocabPage } from './pages/VocabPage';
import { AIQuiz } from './pages/AIQuiz';
import { AIChatTutor } from './pages/AIChatTutor';
import { Settings } from './pages/Settings';

export const AppContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab') || params.get('action');
      if (
        tabParam === 'dashboard' ||
        tabParam === 'study' ||
        tabParam === 'vocab' ||
        tabParam === 'quiz' ||
        tabParam === 'tutor' ||
        tabParam === 'settings'
      ) {
        return tabParam as NavTab;
      }
    }
    return 'dashboard';
  });

  const [targetLevel, setTargetLevel] = useState<HSKLevel>(1);
  const [chatCardContext, setChatCardContext] = useState<Card | null>(null);

  // Sync tab changes with URL query string for clean navigation and PWA deep linking
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (activeTab === 'dashboard') {
        url.searchParams.delete('tab');
        url.searchParams.delete('action');
      } else {
        url.searchParams.set('tab', activeTab);
      }
      window.history.replaceState({}, '', url.toString());
    }
  }, [activeTab]);

  const handleStudyLevel = (lvl: HSKLevel) => {
    setTargetLevel(lvl);
    setActiveTab('study');
  };

  const handleOpenChatWithCard = (card?: Card) => {
    if (card) {
      setChatCardContext(card);
    }
    setActiveTab('tutor');
  };

  const handleOpenQuiz = () => {
    setActiveTab('quiz');
  };

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab}>
      {activeTab === 'dashboard' && (
        <Dashboard
          onSelectLevelToStudy={handleStudyLevel}
          onNavigateToQuiz={handleOpenQuiz}
          onNavigateToChat={() => setActiveTab('tutor')}
          onNavigateToVocab={() => setActiveTab('vocab')}
        />
      )}

      {activeTab === 'study' && (
        <StudyPage
          initialLevel={targetLevel}
          onNavigateToQuiz={handleOpenQuiz}
          onNavigateToChat={handleOpenChatWithCard}
        />
      )}

      {activeTab === 'vocab' && (
        <VocabPage
          initialLevel={targetLevel}
          onNavigateToStudy={(card) => {
            if (card) setTargetLevel(card.hsk_level);
            setActiveTab('study');
          }}
          onNavigateToChat={handleOpenChatWithCard}
        />
      )}

      {activeTab === 'quiz' && (
        <AIQuiz
          initialLevel={targetLevel}
          onNavigateToStudy={() => setActiveTab('study')}
        />
      )}

      {activeTab === 'tutor' && (
        <AIChatTutor
          initialCard={chatCardContext}
          onClose={() => setChatCardContext(null)}
        />
      )}

      {activeTab === 'settings' && <Settings />}
    </Layout>
  );
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
};

export default App;
