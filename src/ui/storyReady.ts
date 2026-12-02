// 명화 이야기 단추를 보일지(2026-12-02 보호자 결정): 해설은 길어서 iPad 내장 음성으로 들으면 어색하다 →
// 녹음이 들어온 해설만 단추를 보인다. 녹음 전에 미리 들어 보려면(그리고 브라우저 시험은) localStorage `jamo-*story-all` = '1'.
import { Voice } from '../audio/voice';
import { key } from '../platform/channel';

export function storyReady(story: string | undefined): story is string {
  if (!story) return false;
  try { if (localStorage.getItem(key('story-all')) === '1') return true; } catch { /* 저장소를 못 쓰면 녹음 여부로만 */ }
  return Voice.recorded(story);
}
