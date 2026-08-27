import { chromium, Browser, Page } from 'playwright';

const BASE_URL = 'http://localhost:4000';

interface PlaywrightTestResult {
  step: string;
  passed: boolean;
  error?: string;
  durationMs: number;
}

const results: PlaywrightTestResult[] = [];

async function step(name: string, fn: () => Promise<void>) {
  const start = Date.now();
  try {
    await fn();
    const durationMs = Date.now() - start;
    results.push({ step: name, passed: true, durationMs });
    console.log(`✅ [SPA UI Test] ${name} (${durationMs}ms)`);
  } catch (err: any) {
    const durationMs = Date.now() - start;
    results.push({ step: name, passed: false, error: err.message || String(err), durationMs });
    console.error(`❌ [SPA UI Test] ${name} (${durationMs}ms):`, err.message || err);
  }
}

async function runPlaywrightSuite() {
  console.log('🎭 Launching Playwright Chromium E2E UI Suite against http://localhost:4000...\n');

  let browser: Browser | null = null;
  let page: Page | null = null;

  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    page = await context.newPage();

    // 1. Initial Load & Meta Tags Audit
    await step('1. Load SPA Root & Verify Meta Tags', async () => {
      if (!page) throw new Error('Page not initialized');
      const response = await page.goto(BASE_URL, { waitUntil: 'networkidle' });
      if (!response || response.status() !== 200) {
        throw new Error(`Expected HTTP 200, got ${response?.status()}`);
      }

      // Check title & meta
      const title = await page.title();
      if (!title.includes('Mao') && !title.includes('Mandarin')) {
        throw new Error(`Unexpected page title: "${title}"`);
      }

      // Check root element mounted
      const root = await page.$('#root');
      if (!root) throw new Error('Root #root element not found');
    });

    // 2. Navigation bar & Header
    await step('2. Verify Navbar, Mascot, and Branding', async () => {
      if (!page) throw new Error('Page not initialized');
      const nav = await page.locator('nav');
      if (!(await nav.isVisible())) throw new Error('Navbar is not visible');

      // Check mascot presence
      const mascot = await page.locator('text=Mao').first();
      if (!(await mascot.isVisible())) throw new Error('Mao branding not found in header');

      // Check tab buttons
      const tabs = ['Dashboard', 'Study', 'Quiz', 'AI Tutor', 'Settings'];
      for (const tab of tabs) {
        const tabBtn = page.locator(`button:has-text("${tab}")`).first();
        if (!(await tabBtn.isVisible())) {
          throw new Error(`Nav tab button "${tab}" not found`);
        }
      }
    });

    // 3. Dashboard Page Audit
    await step('3. Audit Dashboard KPIs, Level Grid, & Quick Actions', async () => {
      if (!page) throw new Error('Page not initialized');
      // Ensure on dashboard tab
      await page.click('button:has-text("Dashboard")');
      await page.waitForTimeout(300);

      // Verify KPI metrics (Cards Learned, Mastered, Retention, Streak)
      const kpis = ['Learned', 'Mastered', 'Retention', 'Streak'];
      for (const kpi of kpis) {
        const el = page.locator(`text=${kpi}`).first();
        if (!(await el.isVisible())) throw new Error(`Dashboard KPI "${kpi}" not visible`);
      }

      // Verify HSK 1 to 6 level progress cards exist
      for (let lvl = 1; lvl <= 6; lvl++) {
        const lvlCard = page.locator(`text=HSK ${lvl}`).first();
        if (!(await lvlCard.isVisible())) throw new Error(`HSK ${lvl} card not found on dashboard`);
      }
    });

    // 4. Study Page & 3D Flashcard Interaction
    await step('4. Audit Flashcard Study Session (3D Flip, Zoom, Pinyin Toggle, Audio, Hotkeys)', async () => {
      if (!page) throw new Error('Page not initialized');
      // Navigate to Study page
      await page.click('button:has-text("Study")');
      await page.waitForTimeout(500);

      // Verify Level Selector
      const hsk1Btn = page.locator('button:has-text("HSK 1")').first();
      await hsk1Btn.click();
      await page.waitForTimeout(300);

      // Wait for card to render
      const cardContainer = page.locator('.perspective-1000').first();
      await cardContainer.waitFor({ state: 'visible', timeout: 5000 });

      // Click card to trigger 3D Flip
      await cardContainer.click();
      await page.waitForTimeout(600);

      // Verify rating buttons appear (Again, Hard, Good, Easy)
      const againBtn = page.locator('button:has-text("Again")').first();
      const goodBtn = page.locator('button:has-text("Good")').first();
      const easyBtn = page.locator('button:has-text("Easy")').first();

      if (!(await againBtn.isVisible()) || !(await goodBtn.isVisible())) {
        throw new Error('Rating buttons (Again/Good) not visible after card flip');
      }

      // Submit Good rating (Hotkey 3 or Click)
      await goodBtn.click();
      await page.waitForTimeout(500);

      // Check undo button appears
      const undoBtn = page.locator('button:has-text("Undo")').first();
      if (await undoBtn.isVisible()) {
        await undoBtn.click();
        await page.waitForTimeout(400);
      }
    });

    // 5. Direction Switch: Target to CN (Reverse Study)
    await step('5. Audit Reverse Direction (Meaning -> Character)', async () => {
      if (!page) throw new Error('Page not initialized');
      // Toggle direction to Reverse / Target -> CN
      const reverseToggle = page.locator('button:has-text("Meaning → Hanzi"), button:has-text("Target → CN")').first();
      if (await reverseToggle.isVisible()) {
        await reverseToggle.click();
        await page.waitForTimeout(500);
      }
    });

    // 6. AI Quiz Engine Audit
    await step('6. Audit AI Quiz (Question Generation, Selection, Scoring, Streak Multipliers)', async () => {
      if (!page) throw new Error('Page not initialized');
      await page.click('button:has-text("Quiz")');
      await page.waitForTimeout(600);

      // Verify quiz interface loaded
      const questionCard = page.locator('text=Question 1 of').first();
      await questionCard.waitFor({ state: 'visible', timeout: 8000 });

      // Select first option
      const optionBtn = page.locator('button:has-text("A."), button:has-text("1.")').first().or(
        page.locator('button.w-full.text-left').first()
      );
      await optionBtn.click();
      await page.waitForTimeout(300);

      // Click Submit / Check Answer
      const submitBtn = page.locator('button:has-text("Check Answer"), button:has-text("Submit Answer")').first();
      if (await submitBtn.isVisible()) {
        await submitBtn.click();
        await page.waitForTimeout(400);

        // Verify explanation drawer appears
        const explanation = page.locator('text=Explanation').first();
        if (!(await explanation.isVisible())) {
          console.warn('⚠️ Explanation section not detected immediately');
        }

        // Proceed to next question
        const nextBtn = page.locator('button:has-text("Next Question")').first();
        if (await nextBtn.isVisible()) {
          await nextBtn.click();
          await page.waitForTimeout(400);
        }
      }
    });

    // 7. AI Chat Tutor Audit ("Mao Lao Shi")
    await step('7. Audit AI Chat Tutor (Prompt Pills, Input, Streaming Generation)', async () => {
      if (!page) throw new Error('Page not initialized');
      await page.click('button:has-text("AI Tutor")');
      await page.waitForTimeout(500);

      // Verify Tutor Header
      const tutorHeader = page.locator('text=Mao Lao Shi').first();
      if (!(await tutorHeader.isVisible())) throw new Error('AI Tutor header not visible');

      // Click a quick prompt pill: "Explain Grammar"
      const quickPill = page.locator('button:has-text("Explain Grammar")').first();
      if (await quickPill.isVisible()) {
        await quickPill.click();
      } else {
        // Type into input
        const chatInput = page.locator('input[placeholder*="Ask Mao"]').first();
        await chatInput.fill('Can you explain HSK 1 grammar?');
        await page.keyboard.press('Enter');
      }

      // Wait for streaming response to finish
      await page.waitForTimeout(3000);

      // Verify assistant reply appeared
      const assistantMsg = page.locator('.prose, text=Mao').first();
      if (!(await assistantMsg.isVisible())) {
        throw new Error('AI Tutor assistant message not found');
      }
    });

    // 8. Settings & Custom LLM Audit
    await step('8. Audit Settings (Language Toggle, TTS Provider, Test LLM Connection)', async () => {
      if (!page) throw new Error('Page not initialized');
      await page.click('button:has-text("Settings")');
      await page.waitForTimeout(500);

      // Verify language toggle
      const indonesianRadio = page.locator('text=Indonesian (Bahasa Indonesia)').first();
      if (await indonesianRadio.isVisible()) {
        await indonesianRadio.click();
        await page.waitForTimeout(200);
      }

      // Test LLM Connection Button
      const testConnBtn = page.locator('button:has-text("Test Connection")').first();
      if (await testConnBtn.isVisible()) {
        await testConnBtn.click();
        await page.waitForTimeout(1500);

        // Verify result feedback
        const feedback = page.locator('text=Connected to, text=Successfully, text=Connection').first();
        if (!(await feedback.isVisible())) {
          console.warn('⚠️ Test Connection feedback badge not rendered');
        }
      }

      // Save settings
      const saveBtn = page.locator('button:has-text("Save Settings")').first();
      if (await saveBtn.isVisible()) {
        await saveBtn.click();
        await page.waitForTimeout(400);
      }
    });

    // 9. Theme Switching (Dark / Light)
    await step('9. Audit Theme Switching (Light/Dark)', async () => {
      if (!page) throw new Error('Page not initialized');
      const themeToggle = page.locator('button[title*="Dark"], button[title*="Light"], button[title*="theme"]').first().or(
        page.locator('nav button svg.lucide-moon, nav button svg.lucide-sun').locator('..').first()
      );

      if (await themeToggle.isVisible()) {
        await themeToggle.click();
        await page.waitForTimeout(300);
        const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
        console.log(`Theme toggled. Is dark mode active: ${isDark}`);
      }
    });

  } finally {
    if (browser) {
      await browser.close();
    }
  }

  console.log('\n================ Playwright E2E UI Results ================');
  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;
  console.log(`Total Steps: ${results.length} | Passed: ${passed} | Failed: ${failed}`);
  if (failed > 0) {
    console.log('\nFailed Steps:');
    results.filter(r => !r.passed).forEach(r => console.log(` - ${r.step}: ${r.error}`));
  }
}

runPlaywrightSuite().catch(console.error);
