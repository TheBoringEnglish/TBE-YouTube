import { describe, it, expect, vi } from 'vitest';
import {
  CMD_OPEN_OPTIONS,
  CMD_TOGGLE_TRANSLATE,
  CMD_OPEN_TRANBOX,
  CMD_TOGGLE_STYLE,
  MSG_COMMAND_SHORTCUTS,
} from '../src/config/msg.js';

describe('Command and shortcut routing tests', () => {
  it('defines all required keyboard shortcut command constants', () => {
    expect(CMD_OPEN_OPTIONS).toBe('openOptions');
    expect(CMD_TOGGLE_TRANSLATE).toBe('toggleTranslate');
    expect(CMD_OPEN_TRANBOX).toBe('openTranbox');
    expect(CMD_TOGGLE_STYLE).toBe('toggleStyle');
    expect(MSG_COMMAND_SHORTCUTS).toBe('command_shortcuts');
  });

  it('correctly maps shortcut key strokes to expected commands', () => {
    const keyMap = {
      q: CMD_TOGGLE_TRANSLATE,
      s: CMD_OPEN_TRANBOX,
      c: CMD_TOGGLE_STYLE,
    };

    const resolveCommand = (key, altKey) => {
      if (!altKey) return null;
      return keyMap[key.toLowerCase()] || null;
    };

    expect(resolveCommand('q', true)).toBe(CMD_TOGGLE_TRANSLATE);
    expect(resolveCommand('Q', true)).toBe(CMD_TOGGLE_TRANSLATE);
    expect(resolveCommand('s', true)).toBe(CMD_OPEN_TRANBOX);
    expect(resolveCommand('S', true)).toBe(CMD_OPEN_TRANBOX);
    expect(resolveCommand('c', true)).toBe(CMD_TOGGLE_STYLE);
    expect(resolveCommand('C', true)).toBe(CMD_TOGGLE_STYLE);
    expect(resolveCommand('q', false)).toBeNull();
    expect(resolveCommand('x', true)).toBeNull();
  });

  it('suppresses shortcut actions when active element is an input or editable field', () => {
    const shouldIgnoreEvent = (target) => {
      const tag = target?.tagName?.toLowerCase();
      return tag === 'input' || tag === 'textarea' || !!target?.isContentEditable;
    };

    expect(shouldIgnoreEvent({ tagName: 'INPUT' })).toBe(true);
    expect(shouldIgnoreEvent({ tagName: 'TEXTAREA' })).toBe(true);
    expect(shouldIgnoreEvent({ tagName: 'DIV', isContentEditable: true })).toBe(true);
    expect(shouldIgnoreEvent({ tagName: 'DIV', isContentEditable: false })).toBe(false);
    expect(shouldIgnoreEvent({ tagName: 'VIDEO' })).toBe(false);
    expect(shouldIgnoreEvent(null)).toBe(false);
  });

  it('resolves subtitle indices using sequential fast-path and defensive boundary checks', () => {
    const subtitles = [
      { start: 1000, end: 3500, text: 'First sentence' },
      { start: 3500, end: 7000, text: 'Second sentence' },
      { start: 7200, end: 9500, text: 'Third sentence' },
    ];

    const findSubtitleIndex = (currentTimeMs, currentIndex = -1) => {
      // O(1) Fast-Path
      if (currentIndex >= 0 && currentIndex < subtitles.length) {
        const cur = subtitles[currentIndex];
        if (currentTimeMs >= cur.start && currentTimeMs <= cur.end) {
          return currentIndex;
        }
        const nextIdx = currentIndex + 1;
        if (
          nextIdx < subtitles.length &&
          currentTimeMs >= subtitles[nextIdx].start &&
          currentTimeMs <= subtitles[nextIdx].end
        ) {
          return nextIdx;
        }
      }

      // Binary search fallback
      let lo = 0;
      let hi = subtitles.length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >>> 1;
        const sub = subtitles[mid];
        if (currentTimeMs < sub.start) {
          hi = mid - 1;
        } else if (currentTimeMs > sub.end) {
          lo = mid + 1;
        } else {
          return mid;
        }
      }
      if (lo < subtitles.length && currentTimeMs >= subtitles[lo].start && currentTimeMs <= subtitles[lo].end) {
        return lo;
      }
      if (hi >= 0 && currentTimeMs >= subtitles[hi].start && currentTimeMs <= subtitles[hi].end) {
        return hi;
      }
      return -1;
    };

    // Fast-path: stay in current
    expect(findSubtitleIndex(2000, 0)).toBe(0);
    // Fast-path: advance to immediate next
    expect(findSubtitleIndex(4000, 0)).toBe(1);
    // Jump/Seek backwards
    expect(findSubtitleIndex(1500, 2)).toBe(0);
    // Silence/gap
    expect(findSubtitleIndex(7100, 1)).toBe(-1);
    // Boundary match (at 3500, index 1 begins, which is a valid hit)
    expect(findSubtitleIndex(3500, -1)).toBe(1);
    expect(findSubtitleIndex(7000, -1)).toBe(1);
  });

  it('correctly resolves notification mount point between fullscreen and normal video containers', () => {
    const resolveMountPoint = (fullscreenEl, videoContainer, bodyEl) => {
      return fullscreenEl || videoContainer || bodyEl;
    };

    const mockBody = { name: 'body' };
    const mockContainer = { name: 'movie_player' };
    const mockFullscreen = { name: 'fullscreen_player' };

    // Standard windowed playback
    expect(resolveMountPoint(null, mockContainer, mockBody)).toBe(mockContainer);
    // Fullscreen playback
    expect(resolveMountPoint(mockFullscreen, mockContainer, mockBody)).toBe(mockFullscreen);
    // Fallback when container not found
    expect(resolveMountPoint(null, null, mockBody)).toBe(mockBody);
  });
});
