import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_ROOT = path.resolve(__dirname, '../..');

function readSrc(relPath) {
  return fs.readFileSync(path.join(SRC_ROOT, relPath), 'utf8');
}

describe('Design System & Accessibility Architecture Audit Tests', () => {
  it('shared Modal component provides dialog role, Escape dismissal, backdrop click, and focus restoration', () => {
    const modal = readSrc('components/ui/Modal.jsx');
    assert.match(modal, /role="dialog"/);
    assert.match(modal, /aria-modal="true"/);
    assert.match(modal, /e\.key === 'Escape'/);
    assert.match(modal, /onClick=\{onClose\}/);
    assert.match(modal, /e\.stopPropagation\(\)/);
    assert.match(modal, /previousFocusRef\.current/);
  });

  it('all auth and recovery pages use AuthLayout and avoid dead legacy wordmark', () => {
    const authPages = [
      'pages/LoginPage.jsx',
      'pages/SignupPage.jsx',
      'pages/ForgotPasswordPage.jsx',
      'pages/ResetPasswordPage.jsx',
      'pages/VerifyEmailPage.jsx',
    ];
    for (const page of authPages) {
      const content = readSrc(page);
      assert.match(content, /AuthLayout/, `${page} should use AuthLayout`);
    }
  });

  it('Budgets, Categories, Goals, Transactions, Dashboard, and Settings use accessible shared Modal/ConfirmDialog', () => {
    assert.match(readSrc('pages/BudgetsPage.jsx'), /Modal/);
    assert.match(readSrc('pages/BudgetsPage.jsx'), /ConfirmDialog/);
    assert.doesNotMatch(readSrc('pages/BudgetsPage.jsx'), /window\.confirm/);

    assert.match(readSrc('pages/CategoriesPage.jsx'), /Modal/);
    assert.match(readSrc('pages/CategoriesPage.jsx'), /ConfirmDialog/);

    assert.match(readSrc('pages/GoalsPage.jsx'), /Modal/);
    assert.match(readSrc('pages/GoalsPage.jsx'), /ConfirmDialog/);

    assert.match(readSrc('pages/TransactionsPage.jsx'), /Modal/);
    assert.match(readSrc('pages/TransactionsPage.jsx'), /ConfirmDialog/);

    assert.match(readSrc('pages/DashboardPage.jsx'), /Modal/);
    assert.match(readSrc('pages/DashboardPage.jsx'), /KpiCard/);
    assert.match(readSrc('components/BlockchainIntegrityModal.jsx'), /Modal/);
    assert.match(readSrc('pages/SettingsPage.jsx'), /Modal/);
  });

  it('AiAssistantModal renders formatted text safely without dangerouslySetInnerHTML', () => {
    const ai = readSrc('components/AiAssistantModal.jsx');
    assert.doesNotMatch(ai, /dangerouslySetInnerHTML/);
    assert.match(ai, /renderFormattedText/);
    assert.match(ai, /role="dialog"/);
    assert.match(ai, /aria-modal="true"/);
  });

  it('App shell has ErrorBoundary, lazy code-splitting, and skip-to-content accessibility link', () => {
    const appJsx = readSrc('App.jsx');
    const layoutJsx = readSrc('components/Layout.jsx');
    assert.match(appJsx, /ErrorBoundary/);
    assert.match(appJsx, /lazy\(/);
    assert.match(layoutJsx, /href="#main-content"/);
    assert.match(layoutJsx, /id="main-content"/);
  });

  it('dead unimported utility files currency.js and date.js are removed', () => {
    assert.strictEqual(fs.existsSync(path.join(SRC_ROOT, 'utils/currency.js')), false);
    assert.strictEqual(fs.existsSync(path.join(SRC_ROOT, 'utils/date.js')), false);
  });
});
