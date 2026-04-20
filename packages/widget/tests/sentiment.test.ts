import { describe, it, expect, vi } from 'vitest';
import { renderSentimentPicker } from '../src/sentiment';

describe('renderSentimentPicker', () => {
  it('renders 5 sentiment buttons', () => {
    const container = document.createElement('div');
    renderSentimentPicker(container, vi.fn());
    const buttons = container.querySelectorAll('.tc-sentiment-btn');
    expect(buttons.length).toBe(5);
  });

  it('calls onSelect with value 1-5 on click', () => {
    const container = document.createElement('div');
    const onSelect = vi.fn();
    renderSentimentPicker(container, onSelect);
    const buttons = container.querySelectorAll('.tc-sentiment-btn');
    (buttons[2] as HTMLElement).click();
    expect(onSelect).toHaveBeenCalledWith(3);
  });

  it('adds selected class to clicked button', () => {
    const container = document.createElement('div');
    renderSentimentPicker(container, vi.fn());
    const buttons = container.querySelectorAll('.tc-sentiment-btn');
    (buttons[0] as HTMLElement).click();
    expect(buttons[0].classList.contains('selected')).toBe(true);
  });
});
