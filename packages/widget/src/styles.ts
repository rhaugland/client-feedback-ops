import type { ThemeConfig } from './config';

export function buildStyles(theme: ThemeConfig): string {
  return `
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .tc-trigger {
      position: fixed;
      background: ${theme.accentColor};
      color: #fff;
      font-family: ${theme.fontFamily};
      font-weight: 600;
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
      transition: opacity 0.3s ease, transform 0.2s ease;
      opacity: 0;
    }
    .tc-trigger.visible { opacity: 1; }
    .tc-trigger:hover { transform: scale(1.05); }
    .tc-trigger-pill {
      padding: 8px 16px;
      border-radius: 20px;
      font-size: 13px;
      letter-spacing: 0.2px;
    }
    .tc-trigger-coin {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      font-size: 14px;
      letter-spacing: -0.5px;
    }
    .tc-trigger-square {
      width: 48px;
      height: 48px;
      border-radius: 10px;
      font-size: 14px;
      letter-spacing: -0.5px;
    }
    .tc-panel {
      position: fixed;
      width: 320px;
      background: ${theme.backgroundColor};
      border-radius: ${theme.radius};
      box-shadow: 0 4px 24px rgba(0,0,0,0.12);
      font-family: ${theme.fontFamily};
      color: ${theme.textColor};
      padding: 20px;
      transform: translateY(8px);
      opacity: 0;
      transition: transform 0.2s ease, opacity 0.2s ease;
      pointer-events: none;
    }
    .tc-panel.open { transform: translateY(0); opacity: 1; pointer-events: auto; }
    .tc-heading {
      font-size: 15px; font-weight: 600; text-align: center;
      margin-bottom: 4px;
    }
    .tc-sentiment-label {
      text-align: center; font-size: 12px; font-weight: 500;
      color: ${theme.accentColor}; min-height: 18px;
      transition: opacity 0.15s;
    }
    .tc-sentiments { display: flex; gap: 8px; justify-content: center; margin: 16px 0 4px; }
    .tc-sentiment-btn {
      width: 40px; height: 40px; border-radius: 50%;
      border: 2px solid transparent; background: none;
      font-size: 24px; cursor: pointer; transition: border-color 0.15s;
    }
    .tc-sentiment-btn:hover, .tc-sentiment-btn.selected {
      border-color: ${theme.accentColor};
    }
    .tc-textarea {
      width: 100%; min-height: 80px; padding: 10px;
      border: 1px solid #ddd; border-radius: 6px;
      font-family: ${theme.fontFamily}; font-size: 14px;
      resize: vertical;
    }
    .tc-textarea:focus { outline: none; border-color: ${theme.accentColor}; }
    .tc-submit {
      width: 100%; padding: 10px; margin-top: 12px;
      background: ${theme.accentColor}; color: #fff;
      border: none; border-radius: 6px; font-size: 14px;
      cursor: pointer; font-weight: 500;
    }
    .tc-submit:hover { opacity: 0.9; }
    .tc-screenshot-link {
      display: inline-block; margin-top: 8px;
      font-size: 12px; color: ${theme.accentColor};
      cursor: pointer; border: none; background: none;
    }
    .tc-thank-you { text-align: center; padding: 20px 0; font-size: 14px; }
    .tc-mode-selector {
      display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px;
    }
    .tc-mode-card {
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      gap: 4px; padding: 14px 8px;
      border: 2px solid #e0e0e0; border-radius: 10px;
      background: none; cursor: pointer;
      font-family: ${theme.fontFamily}; font-size: 13px;
      color: ${theme.textColor}; transition: border-color 0.15s, background 0.15s;
    }
    .tc-mode-card:hover {
      border-color: ${theme.accentColor};
      background: rgba(0,0,0,0.02);
    }
    .tc-mode-icon { font-size: 24px; }
    .tc-mode-label { font-weight: 600; font-size: 14px; }
    .tc-mode-desc { font-size: 11px; opacity: 0.7; }
    .tc-categories {
      display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
      margin-top: 12px;
    }
    .tc-category-card {
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      gap: 4px; padding: 14px 8px;
      border: 2px solid #e0e0e0; border-radius: 10px;
      background: none; cursor: pointer;
      font-family: ${theme.fontFamily};
      color: ${theme.textColor}; transition: border-color 0.15s, background 0.15s;
    }
    .tc-category-card:hover {
      border-color: ${theme.accentColor};
      background: rgba(0,0,0,0.02);
    }
    .tc-category-emoji { font-size: 24px; }
    .tc-category-label { font-size: 13px; font-weight: 600; }
    .tc-category-hint {
      font-size: 10px; color: #999; font-weight: 400;
      max-height: 0; overflow: hidden; opacity: 0;
      transition: max-height 0.2s, opacity 0.15s;
    }
    .tc-category-card:hover .tc-category-hint {
      max-height: 30px; opacity: 1;
    }
    .tc-back-btn {
      background: none; border: none; cursor: pointer;
      font-size: 12px; color: ${theme.accentColor};
      font-family: ${theme.fontFamily}; padding: 0;
      margin-bottom: 8px;
    }
    .tc-back-btn:hover { text-decoration: underline; }
    .tc-support-label {
      font-size: 15px; font-weight: 600; text-align: center;
      margin-bottom: 10px;
    }
    .tc-tab-bar {
      display: flex; gap: 0; margin-top: 14px;
      border-bottom: 2px solid #eee;
    }
    .tc-tab-btn {
      flex: 1; padding: 8px 4px; font-size: 12px; font-weight: 600;
      background: none; border: none; cursor: pointer;
      font-family: ${theme.fontFamily}; color: #999;
      border-bottom: 2px solid transparent; margin-bottom: -2px;
      transition: color 0.15s, border-color 0.15s;
    }
    .tc-tab-btn:hover { color: ${theme.textColor}; }
    .tc-tab-btn.active {
      color: ${theme.accentColor};
      border-bottom-color: ${theme.accentColor};
    }
    .tc-tab-content { margin-top: 12px; }
    .tc-tab-question {
      font-size: 13px; font-weight: 500; color: ${theme.textColor};
      margin-bottom: 8px;
    }
    .tc-confirm-title {
      font-size: 16px; font-weight: 700; text-align: center;
      margin-bottom: 4px;
    }
    .tc-confirm-position {
      font-size: 13px; text-align: center; margin-bottom: 16px;
      color: ${theme.accentColor};
    }
    .tc-confirm-position strong { font-weight: 700; }
    .tc-confirm-label {
      font-size: 12px; font-weight: 600; color: #888;
      margin-bottom: 6px;
    }
    .tc-confirm-link-row {
      display: flex; gap: 6px; align-items: center;
    }
    .tc-confirm-link-input {
      flex: 1; font-size: 11px; padding: 8px;
      border: 1px solid #ddd; border-radius: 6px;
      background: #f9f9f9; color: ${theme.textColor};
      font-family: ${theme.fontFamily};
      overflow: hidden; text-overflow: ellipsis;
    }
    .tc-confirm-copy-btn {
      padding: 8px 12px; border-radius: 6px; border: none;
      background: ${theme.accentColor}; color: #fff;
      font-size: 12px; font-weight: 600; cursor: pointer;
      font-family: ${theme.fontFamily}; white-space: nowrap;
    }
    .tc-confirm-copy-btn:hover { opacity: 0.9; }
    .tc-confirm-name-input {
      width: 100%; padding: 8px; font-size: 13px;
      border: 1px solid #ddd; border-radius: 6px;
      font-family: ${theme.fontFamily}; color: ${theme.textColor};
    }
    .tc-confirm-name-input:focus {
      outline: none; border-color: ${theme.accentColor};
    }
    .tc-confirm-auto-name {
      font-size: 11px; color: #aaa; margin-top: 4px;
      margin-bottom: 16px; font-style: italic;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .tc-textarea-wrap {
      position: relative;
    }
    .tc-drop-overlay {
      position: absolute; inset: 0;
      background: rgba(155,126,216,0.08);
      border: 2px dashed ${theme.accentColor};
      border-radius: 6px;
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      gap: 4px; font-size: 12px; color: ${theme.accentColor};
      font-weight: 500; pointer-events: none;
      z-index: 2;
    }
    .tc-drop-icon { font-size: 20px; }
    .tc-image-preview-area {
      display: flex; align-items: center; gap: 8px;
      padding: 8px; margin-top: 8px;
      background: #f9f9f9; border: 1px solid #eee;
      border-radius: 6px;
    }
    .tc-image-thumb {
      width: 40px; height: 40px; border-radius: 4px;
      object-fit: cover; flex-shrink: 0;
    }
    .tc-image-info {
      flex: 1; min-width: 0;
      display: flex; flex-direction: column;
    }
    .tc-image-name {
      font-size: 11px; font-weight: 500; color: ${theme.textColor};
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .tc-image-size {
      font-size: 10px; color: #999;
    }
    .tc-image-remove {
      width: 20px; height: 20px; border-radius: 50%;
      border: none; background: #eee; color: #666;
      font-size: 11px; cursor: pointer; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
    }
    .tc-image-remove:hover { background: #ddd; }
    .tc-action-row {
      display: flex; align-items: center; gap: 8px; margin-top: 12px;
    }
    .tc-action-row .tc-submit { flex: 1; margin-top: 0; }
    .tc-attach-btn {
      width: 36px; height: 36px; border-radius: 6px;
      border: 1px solid #ddd; background: none;
      color: #888; cursor: pointer; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      transition: border-color 0.15s, color 0.15s;
    }
    .tc-attach-btn:hover {
      border-color: ${theme.accentColor};
      color: ${theme.accentColor};
    }
    .tc-analyzing {
      display: flex; align-items: center; gap: 6px;
      font-size: 11px; color: ${theme.accentColor};
      margin-top: 6px;
    }
    .tc-analyzing-dot {
      width: 6px; height: 6px; border-radius: 50%;
      background: ${theme.accentColor};
      animation: tc-pulse 1s ease-in-out infinite;
    }
    @keyframes tc-pulse {
      0%, 100% { opacity: 0.3; }
      50% { opacity: 1; }
    }
  `;
}
