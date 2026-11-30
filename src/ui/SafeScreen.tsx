// 놀이 화면에서 예상 못 한 오류가 나도 앱 전체가 하얗게 멈추지 않게: 소리를 멈추고 집으로 돌아간다.
// 원본: 한글게임 src/ui/SafeScreen.tsx(6d2184d). 바뀐 점: 기록 함수를 errorLog.ts로 나눔(저장 이름 접두어).
import { Component, type ReactNode } from 'react';
import { Voice } from '../audio/voice';
import { logError } from './errorLog';

export class SafeScreen extends Component<{ where: string; onHome: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err: unknown) {
    logError(this.props.where, String((err as Error)?.message ?? err));
    Voice.stop();
    setTimeout(() => this.props.onHome(), 0);
  }
  render() { return this.state.failed ? null : this.props.children; }
}
