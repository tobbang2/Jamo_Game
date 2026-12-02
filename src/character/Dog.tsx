// 캐릭터(강아지 멍이·고양이 냥이): 단일 SVG 원본(부위별 그룹, 같은 dg-* 이름)을 불러와 표정·동작 클래스를 바꾼다.
import { tapProps } from '../ui/tap';
import { useEffect, useMemo, useState } from 'react';
import dogRaw from '../assets/art/dog.svg?raw';
import catRaw from '../assets/art/cat.svg?raw';
import { Voice } from '../audio/voice';
import './dog.css';

export type Mood = 'idle' | 'happy' | 'think' | 'surprise' | 'cheer' | 'wave';

let seq = 0;

export type Kind = 'dog' | 'cat';

export function Dog({ mood = 'idle', talkWithVoice = true, className = '', onTap, label = '강아지', kind = 'dog' }:
  { mood?: Mood; talkWithVoice?: boolean; className?: string; onTap?: () => void; label?: string; kind?: Kind }) {
  const raw = kind === 'cat' ? catRaw : dogRaw;
  // 한 화면에 강아지가 여럿이어도 clipPath id가 겹치지 않게
  const html = useMemo(() => { const p = `d${++seq}-`; return raw.replace(/id="/g, `id="${p}`).replace(/url\(#/g, `url(#${p}`); }, [raw]);
  const [talking, setTalking] = useState(false);
  // 입은 말하는 쪽만: 냥이 목소리면 냥이, 그 밖(안내·멍이 목소리)은 멍이
  useEffect(() => (talkWithVoice ? Voice.onSpeaking(on => setTalking(on && (kind === 'cat' ? Voice.speaker === 'cat' : Voice.speaker === 'main' || Voice.speaker === 'dog'))) : undefined), [talkWithVoice, kind]);

  const cls = `dog ${kind === 'cat' ? 'is-cat ' : ''}mood-${mood}${talking ? ' talking' : ''} ${className}`;
  return onTap
    ? <button type="button" className={cls} aria-label={label} {...(onTap ? tapProps(onTap) : {})} dangerouslySetInnerHTML={{ __html: html }} />
    : <div className={cls} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** 고양이 냥이: 강아지와 같은 몸짓. 입은 냥이 목소리(혼잣말)일 때만 움직인다 — 안내 목소리는 멍이 입. */
export function Cat(props: Omit<Parameters<typeof Dog>[0], 'kind'>) {
  return <Dog talkWithVoice {...props} kind="cat" label={props.label ?? '고양이 친구'} />;
}
