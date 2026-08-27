import { chromium } from 'playwright';

async function runBrowserE2E() {
  console.log('Launching headless Chromium browser...');
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
  });

  const page = await context.newPage();
  const logs: string[] = [];
  const errors: string[] = [];

  page.on('console', (msg) => logs.push(`[${msg.type()}] ${msg.text()}`));
  page.on('pageerror', (err) => errors.push(err.message));

  console.log('Navigating to http://localhost:4000 ...');
  await page.goto('http://localhost:4000', { waitUntil: 'networkidle' });

  console.log('Page title:', await page.title());

  // 1. Check Dashboard rendering
  const heading = await page.textContent('h1');
  console.log('Dashboard main header text:', heading);

  // Check mascot rendered
  const mascot = await page.$('text=Mao');
  console.log('Mascot element found:', !!mascot);

  // 2. Test Navigation to Study page
  console.log('Navigating to Study page...');
  await page.click('text=Study');
  await page.waitForTimeout(1000);

  // Check if FlashCard or Review Session is present
  const cardElement = await page.$('.preserve-3d') || await page.$('[role="region"]') || await page.$('button:has-text("Show Answer")');
  console.log('FlashCard/Review container present:', !!cardElement);

  // Click HSK Level 2
  console.log('Selecting HSK Level 2...');
  const hsk2Btn = await page.$('button:has-text("HSK 2")');
  if (hsk2Btn) {
    await hsk2Btn.click();
    await page.waitForTimeout(1000);
    console.log('Clicked HSK 2');
  }

  // Flip the card
  console.log('Flipping flashcard...');
  const flipTrigger = await page.$('button:has-text("Show Answer")') || await page.$('.cursor-pointer');
  if (flipTrigger) {
    await flipTrigger.click();
    await page.waitForTimeout(500);
    console.log('Card flipped successfully');
  }

  // Check Rating buttons (Again, Hard, Good, Easy)
  const goodBtn = await page.$('button:has-text("Good")');
  if (goodBtn) {
    console.log('Clicking "Good" rating button...');
    await goodBtn.click();
    await page.waitForTimeout(1000);
    console.log('Submitted "Good" review');
  }

  // Check Undo button
  const undoBtn = await page.$('button:has-text("Undo")');
  if (undoBtn) {
    console.log('Clicking Undo button...');
    await undoBtn.click();
    await page.waitForTimeout(1000);
    console.log('Undo clicked successfully');
  }

  // 3. Test Navigation to AI Tutor Chat
  console.log('Navigating to AI Tutor page...');
  await page.click('text=AI Tutor');
  await page.waitForTimeout(1000);

  const chatInput = await page.$('textarea') || await page.$('input[type="text"]');
  if (chatInput) {
    console.log('Typing message in AI Tutor chat...');
    await chatInput.fill('你好！Teach me some greetings.');
    const sendBtn = await page.$('button[type="submit"]') || await page.$('button:has-text("Send")') || await page.$('button svg');
    if (sendBtn) {
      await sendBtn.click();
      console.log('Sent chat message, waiting for stream response...');
      await page.waitForTimeout(3000);
      const chatMessages = await page.textContent('body');
      console.log('Chat response received contains Mao/Chinese:', chatMessages?.includes('Mao') || chatMessages?.includes('Nǐ hǎo') || chatMessages?.includes('你好'));
    }
  }

  // 4. Test Navigation to AI Quiz
  console.log('Navigating to AI Quiz page...');
  await page.click('text=AI Quiz');
  await page.waitForTimeout(1000);

  const startQuizBtn = await page.$('button:has-text("Start Quiz")') || await page.$('button:has-text("Generate Quiz")') || await page.$('button:has-text("Start Practice")');
  if (startQuizBtn) {
    console.log('Clicking Start Quiz button...');
    await startQuizBtn.click();
    await page.waitForTimeout(2000);
    console.log('Quiz loaded, checking question...');
  }

  // 5. Test Navigation to Settings
  console.log('Navigating to Settings page...');
  await page.click('text=Settings');
  await page.waitForTimeout(1000);

  // Check Indonesian language toggle
  const indoRadio = await page.$('text=Bahasa Indonesia') || await page.$('input[value="id"]');
  if (indoRadio) {
    console.log('Switching preferred language to Bahasa Indonesia...');
    await indoRadio.click();
    await page.waitForTimeout(1000);
  }

  // Check Dark mode toggle
  const themeBtn = await page.$('button[aria-label="Toggle theme"]') || await page.$('button:has-text("Dark")') || await page.$('button:has-text("Light")');
  if (themeBtn) {
    console.log('Toggling theme...');
    await themeBtn.click();
    await page.waitForTimeout(500);
  }

  // 6. Test LLM Connection in Settings
  const testLlmBtn = await page.$('button:has-text("Test Connection")');
  if (testLlmBtn) {
    console.log('Clicking "Test Connection" for LLM in Settings...');
    await testLlmBtn.click();
    await page.waitForTimeout(2000);
  }

  console.log('\n--- Console Logs ---');
  console.log(logs.slice(-10).join('\n'));

  console.log('\n--- Page Errors ---');
  console.log(errors.length === 0 ? 'No console errors detected! ✨' : errors.join('\n'));

  await browser.close();
  console.log('\nBrowser E2E Audit Complete!');
}

runBrowserE2E().catch((err) => {
  console.error('Browser E2E Error:', err);
  process.exit(1);
});
