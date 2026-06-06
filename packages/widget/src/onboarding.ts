import type { IsotropicConfig } from './config';

interface OnboardingStage {
  id: string;
  order: number;
  type: 'goal' | 'checkin' | 'rating';
  question: string;
  options: string[];
  triggerDay: number;
}

interface OnboardingState {
  stages: OnboardingStage[];
  completed: string[];
  sessionId: string;
}

function getSessionId(key: string): string {
  const storageKey = `tc_onboard_${key}`;
  let id = localStorage.getItem(storageKey);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(storageKey, id);
  }
  return id;
}

function getFirstVisit(key: string): number {
  const storageKey = `tc_onboard_first_${key}`;
  let ts = localStorage.getItem(storageKey);
  if (!ts) {
    ts = String(Date.now());
    localStorage.setItem(storageKey, ts);
  }
  return Number(ts);
}

export async function fetchOnboardingState(config: IsotropicConfig): Promise<OnboardingState | null> {
  const sessionId = getSessionId(config.key);
  try {
    const res = await fetch(
      `${config.apiUrl}/api/v1/onboarding?key=${encodeURIComponent(config.key)}&session=${encodeURIComponent(sessionId)}`,
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.stages || data.stages.length === 0) return null;
    return { stages: data.stages, completed: data.completed, sessionId };
  } catch {
    return null;
  }
}

async function submitResponse(config: IsotropicConfig, sessionId: string, stageId: string, answer: any): Promise<void> {
  await fetch(`${config.apiUrl}/api/v1/onboarding`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key: config.key, sessionId, stageId, answer }),
  });
}

export function getNextStage(state: OnboardingState, key: string): OnboardingStage | null {
  const daysSinceFirst = (Date.now() - getFirstVisit(key)) / (1000 * 60 * 60 * 24);
  const completedSet = new Set(state.completed);

  for (const stage of state.stages) {
    if (completedSet.has(stage.id)) continue;
    if (stage.triggerDay <= daysSinceFirst) return stage;
  }
  return null;
}

export function renderOnboardingFlow(
  container: HTMLElement,
  config: IsotropicConfig,
  state: OnboardingState,
  stage: OnboardingStage,
  onComplete: () => void,
): void {
  container.innerHTML = '';

  // Progress indicator
  const totalStages = state.stages.length;
  const completedCount = state.completed.length;
  const progressWrap = document.createElement('div');
  progressWrap.style.cssText = 'display:flex;gap:4px;margin-bottom:16px;';
  for (let i = 0; i < totalStages; i++) {
    const dot = document.createElement('div');
    dot.style.cssText = `flex:1;height:3px;border-radius:2px;background:${i <= completedCount ? config.theme.accentColor : '#e0e0e0'};transition:background 0.2s;`;
    progressWrap.appendChild(dot);
  }
  container.appendChild(progressWrap);

  const stepLabel = document.createElement('div');
  stepLabel.style.cssText = `font-size:11px;color:${config.theme.accentColor};font-weight:600;margin-bottom:4px;text-transform:uppercase;letter-spacing:0.5px;`;
  stepLabel.textContent = `Step ${completedCount + 1} of ${totalStages}`;
  container.appendChild(stepLabel);

  const question = document.createElement('div');
  question.style.cssText = 'font-size:15px;font-weight:600;margin-bottom:16px;';
  question.textContent = stage.question;
  container.appendChild(question);

  if (stage.type === 'goal' || (stage.type === 'checkin' && (stage.options as string[]).length > 0)) {
    renderMultiChoice(container, config, state, stage, onComplete);
  } else if (stage.type === 'rating') {
    renderRating(container, config, state, stage, onComplete);
  } else {
    renderOpenText(container, config, state, stage, onComplete);
  }
}

function renderMultiChoice(
  container: HTMLElement,
  config: IsotropicConfig,
  state: OnboardingState,
  stage: OnboardingStage,
  onComplete: () => void,
): void {
  const options = stage.options as string[];
  const grid = document.createElement('div');
  grid.style.cssText = 'display:flex;flex-direction:column;gap:8px;';

  for (const opt of options) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = opt;
    btn.style.cssText = `padding:10px 14px;border:2px solid #e0e0e0;border-radius:8px;background:none;cursor:pointer;font-size:13px;font-weight:500;text-align:left;font-family:${config.theme.fontFamily};color:${config.theme.textColor};transition:border-color 0.15s,background 0.15s;`;
    btn.addEventListener('mouseenter', () => {
      btn.style.borderColor = config.theme.accentColor;
      btn.style.background = 'rgba(0,0,0,0.02)';
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.borderColor = '#e0e0e0';
      btn.style.background = 'none';
    });
    btn.addEventListener('click', async () => {
      btn.style.borderColor = config.theme.accentColor;
      btn.style.background = config.theme.accentColor + '15';
      await submitResponse(config, state.sessionId, stage.id, { selected: opt });
      state.completed.push(stage.id);
      onComplete();
    });
    grid.appendChild(btn);
  }

  // "Other" text option
  const otherWrap = document.createElement('div');
  otherWrap.style.cssText = 'display:flex;gap:8px;margin-top:4px;';
  const otherInput = document.createElement('input');
  otherInput.type = 'text';
  otherInput.placeholder = 'Other...';
  otherInput.style.cssText = `flex:1;padding:10px 14px;border:2px solid #e0e0e0;border-radius:8px;font-size:13px;font-family:${config.theme.fontFamily};color:${config.theme.textColor};outline:none;`;
  otherInput.addEventListener('focus', () => { otherInput.style.borderColor = config.theme.accentColor; });
  otherInput.addEventListener('blur', () => { otherInput.style.borderColor = '#e0e0e0'; });
  const otherBtn = document.createElement('button');
  otherBtn.type = 'button';
  otherBtn.textContent = '\u2192';
  otherBtn.style.cssText = `padding:10px 14px;border:none;border-radius:8px;background:${config.theme.accentColor};color:#fff;cursor:pointer;font-size:14px;`;
  otherBtn.addEventListener('click', async () => {
    if (!otherInput.value.trim()) return;
    await submitResponse(config, state.sessionId, stage.id, { selected: otherInput.value.trim() });
    state.completed.push(stage.id);
    onComplete();
  });
  otherWrap.appendChild(otherInput);
  otherWrap.appendChild(otherBtn);
  grid.appendChild(otherWrap);

  container.appendChild(grid);
}

function renderRating(
  container: HTMLElement,
  config: IsotropicConfig,
  state: OnboardingState,
  stage: OnboardingStage,
  onComplete: () => void,
): void {
  const emojis = ['\u{1F624}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F60D}'];
  const labels = ['Awful', 'Poor', 'Okay', 'Good', 'Great'];

  const ratingWrap = document.createElement('div');
  ratingWrap.style.cssText = 'display:flex;justify-content:center;gap:8px;margin-bottom:12px;';

  let selectedRating = 0;
  const ratingLabel = document.createElement('div');
  ratingLabel.style.cssText = `text-align:center;font-size:12px;font-weight:500;color:${config.theme.accentColor};min-height:18px;margin-bottom:12px;`;

  for (let i = 0; i < 5; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = emojis[i];
    btn.style.cssText = 'width:40px;height:40px;border-radius:50%;border:2px solid transparent;background:none;font-size:24px;cursor:pointer;transition:border-color 0.15s;';
    btn.addEventListener('click', () => {
      selectedRating = i + 1;
      ratingLabel.textContent = labels[i];
      ratingWrap.querySelectorAll('button').forEach((b, idx) => {
        (b as HTMLButtonElement).style.borderColor = idx === i ? config.theme.accentColor : 'transparent';
      });
      submitArea.style.display = 'block';
    });
    ratingWrap.appendChild(btn);
  }

  container.appendChild(ratingWrap);
  container.appendChild(ratingLabel);

  // Optional comment
  const textarea = document.createElement('textarea');
  textarea.className = 'tc-textarea';
  textarea.placeholder = 'Any thoughts on the onboarding? (optional)';
  textarea.style.cssText += `font-family:${config.theme.fontFamily};`;

  const submitArea = document.createElement('div');
  submitArea.style.display = 'none';
  submitArea.appendChild(textarea);

  const submitBtn = document.createElement('button');
  submitBtn.type = 'button';
  submitBtn.textContent = 'Submit';
  submitBtn.style.cssText = `width:100%;padding:10px;margin-top:12px;background:${config.theme.accentColor};color:#fff;border:none;border-radius:6px;font-size:14px;cursor:pointer;font-weight:500;`;
  submitBtn.addEventListener('click', async () => {
    await submitResponse(config, state.sessionId, stage.id, {
      rating: selectedRating,
      comment: textarea.value || undefined,
    });
    state.completed.push(stage.id);
    onComplete();
  });
  submitArea.appendChild(submitBtn);

  container.appendChild(submitArea);
}

function renderOpenText(
  container: HTMLElement,
  config: IsotropicConfig,
  state: OnboardingState,
  stage: OnboardingStage,
  onComplete: () => void,
): void {
  const textarea = document.createElement('textarea');
  textarea.className = 'tc-textarea';
  textarea.placeholder = 'Type your answer...';
  textarea.style.cssText += `font-family:${config.theme.fontFamily};`;
  container.appendChild(textarea);

  const submitBtn = document.createElement('button');
  submitBtn.type = 'button';
  submitBtn.textContent = 'Continue';
  submitBtn.style.cssText = `width:100%;padding:10px;margin-top:12px;background:${config.theme.accentColor};color:#fff;border:none;border-radius:6px;font-size:14px;cursor:pointer;font-weight:500;`;
  submitBtn.addEventListener('click', async () => {
    if (!textarea.value.trim()) return;
    await submitResponse(config, state.sessionId, stage.id, { text: textarea.value.trim() });
    state.completed.push(stage.id);
    onComplete();
  });
  container.appendChild(submitBtn);
}
