"""원본: 한글게임 scripts/import_audio.py(64e0d9f), 압축 이름만 jamo-audio*.zip로 바꿈.

녹음 도우미가 만든 압축 파일(jamo-audio*.zip)을 audio/ 원본 폴더로 들여온다.

    python3 scripts/import_audio.py ~/Downloads/jamo-audio.zip          (통째 교체)
    python3 scripts/import_audio.py --add ~/Downloads/jamo-audio-missing-….zip    (빠진 것만 녹음한 것을 기존 녹음에 더하기)
    --force : 더하기인데 목소리·속도가 기존 녹음과 달라도 들여온다(보통은 멈춘다)

- 압축 안의 경로는 audio/<해시>.mp3, audio/manifest.json, audio/voice.json 만 받는다.
- 목록(manifest)이 가리키는 파일이 압축 안에 모두 있는지 먼저 확인한 뒤에야 audio/를 건드린다.
- ffmpeg가 있으면 녹음마다 최대 음량을 재서, 거의 무음(-20dB 미만)이거나 열 수 없는 녹음은 빼고 알려 준다.
  도우미가 '잘림 의심'으로 표시한 녹음도 뺀다
  (빠진 문장은 앱에서 iPad 음성으로 읽고, 다음 '빠진 것만' 도우미에 다시 들어간다).
- ElevenLabs 녹음(voice.json engine=elevenlabs)은 들여올 때 소리를 다듬는다(앱에서 고르게 들리도록):
  앞뒤 빈 시간 자르기(앞 0.03초·뒤 0.12초 남김) → 소리 크기 맞추기(EBU R128, -18 LUFS, 최대 -1.5 dBTP, 두 번 재서 선형으로)
  → 44.1kHz 모노 96kbps mp3(2026-11 iPad 확인: 24kHz 40kbps는 '해상도가 낮게' 들려 올림). --raw 를 붙이면 다듬지 않는다.
- 멍이(Taemin)·냥이(Aria) 압축(voice.json slot=dog|cat)은 언제나 더하기: 기존 녹음에 넣고, voice.json의 slots.<slot>에
  목소리·문장 목록을 따로 적는다(안내 Sujin의 설정·elevenKeys는 건드리지 않음). 같은 칸의 목소리가 바뀌면 멈춘다(--force).
- 끝나면 아직 녹음이 없는 문장 수를 알려 준다. 그다음 npm run audio:pack(또는 build)으로 앱용 묶음을 만든다.
"""
import json, os, re, shutil, subprocess, sys, zipfile

args = [a for a in sys.argv[1:] if not a.startswith('--')]
add, force, raw = '--add' in sys.argv, '--force' in sys.argv, '--raw' in sys.argv
if len(args) != 1:
    sys.exit(__doc__)
src, dst = args[0], 'audio'

z = zipfile.ZipFile(src)
names = z.namelist()
for n in names:
    if not re.fullmatch(r'audio/[0-9a-f]{8,40}\.mp3|audio/(manifest|voice)\.json', n):
        sys.exit(f'예상하지 못한 파일이 들어 있습니다: {n}')
if 'audio/manifest.json' not in names or 'audio/voice.json' not in names:
    sys.exit('압축 안에 manifest.json 또는 voice.json이 없습니다. 녹음 도우미의 "압축 파일 내려받기"로 만든 파일인지 확인해 주세요.')
man = json.loads(z.read('audio/manifest.json'))
meta = json.loads(z.read('audio/voice.json'))
lost = sorted(t for t, f in man.items() if f'audio/{f}' not in names)
if lost:
    sys.exit(f'목록에는 있는데 압축 안에 없는 녹음이 {len(lost)}개 있습니다(파일이 덜 내려받아졌을 수 있음): {lost[:5]}')

slot = meta.get('slot') if meta.get('slot') in ('dog', 'cat', 'story') else None
if slot:
    add = True   # 캐릭터 목소리는 안내 녹음 위에 더한다
old_man = json.load(open(f'{dst}/manifest.json')) if add and os.path.exists(f'{dst}/manifest.json') else {}
old_meta = json.load(open(f'{dst}/voice.json')) if add and os.path.exists(f'{dst}/voice.json') else {}
if slot:
    prev = old_meta.get('slots', {}).get(slot, {})
    diff = [(k, prev.get(k), meta.get(k)) for k in ('voice', 'voiceId', 'model', 'stability') if prev.get(k) and prev.get(k) != meta.get(k)]
    if prev.get('voiceId') and prev.get('voiceId') == meta.get('voiceId'):
        diff = [d for d in diff if d[0] != 'voice']   # 같은 목소리 ID면 이름 표기('Sunnie' / 'Sunnie - Warm…')만 다른 것
    if diff and not force:
        sys.exit(f'{slot} 칸의 기존 녹음과 설정이 다릅니다: ' + ', '.join(f'{k} 기존 {a} → 새 {b}' for k, a, b in diff)
                 + '\n그대로 섞으려면 --force 를 붙이세요.')
elif add and old_meta.get('voice'):
    diff = [(k, old_meta.get(k), meta.get(k)) for k in ('engine', 'voice', 'model', 'stability', 'rate', 'syllableRate') if old_meta.get(k) != meta.get(k)]
    if diff and not force:
        sys.exit('기존 녹음과 설정이 다릅니다: ' + ', '.join(f'{k} 기존 {a} → 새 {b}' for k, a, b in diff)
                 + '\n그대로 섞으려면 --force 를 붙이세요(앱 안에서 목소리나 빠르기가 섞입니다).')

print(f"압축: 녹음 {len(man)}개" + (f" (도우미 목록 {meta.get('ofLines')}개 중)" if meta.get('ofLines') else '')
      + f" · 목소리 {meta.get('voice')} · 도우미 빌드 {meta.get('helperBuild', '-')}")

os.makedirs(dst, exist_ok=True)
if not add:
    for n in os.listdir(dst):
        if n.endswith('.mp3'):
            os.remove(os.path.join(dst, n))
for n in names:
    if n.endswith('.mp3'):
        with z.open(n) as f, open(os.path.join(dst, os.path.basename(n)), 'wb') as o:
            shutil.copyfileobj(f, o)

from concurrent.futures import ThreadPoolExecutor

TARGET = {'I': -18.0, 'TP': -1.5, 'LRA': 11.0}
TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse'
def polish(path):
    """앞뒤 빈 시간 자르기 + 소리 크기 맞추기 + 44.1kHz 모노 96kbps. 실패하면 원본 그대로 두고 False."""
    try:
        o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', f"{TRIM},loudnorm=I={TARGET['I']}:TP={TARGET['TP']}:LRA={TARGET['LRA']}:print_format=json", '-f', 'null', '-'], capture_output=True, text=True).stderr
        m = json.loads(o[o.rindex('{'):o.rindex('}') + 1])
        if float(m['input_i']) < -60:   # 거의 무음이거나 너무 짧아 잴 수 없음: 크기는 그대로, 자르기·변환만
            af = TRIM
        else:
            af = (f"{TRIM},loudnorm=I={TARGET['I']}:TP={TARGET['TP']}:LRA={TARGET['LRA']}:measured_I={m['input_i']}:measured_TP={m['input_tp']}"
                  f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
        tmp = path + '.tmp.mp3'
        r = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', path, '-af', af, '-ar', '44100', '-ac', '1', '-b:a', '96k', tmp], capture_output=True, text=True)
        if r.returncode != 0 or not os.path.exists(tmp) or os.path.getsize(tmp) < 200:
            return False
        os.replace(tmp, path)
        return True
    except Exception:  # noqa: BLE001
        return False

def peak(path):
    """최대 음량(dB). ffmpeg가 없으면 None(검사 생략), 열 수 없으면 -99."""
    try:
        o = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    except FileNotFoundError:
        return None
    m = re.search(r'max_volume: ([-\d.]+)', o)
    return float(m.group(1)) if m else -99.0

eleven = meta.get('engine') == 'elevenlabs'
if eleven and not raw and shutil.which('ffmpeg'):
    files = sorted(set(man.values()))
    with ThreadPoolExecutor(max_workers=os.cpu_count() or 4) as ex:
        ok = sum(ex.map(lambda f: polish(f'{dst}/{f}'), files))
    print(f'소리 다듬기(빈 시간 자르기·크기 맞추기·44.1kHz 96kbps): {ok}/{len(files)}개')
    meta['polished'] = {'loudness': TARGET, 'trim': '앞 0.03초·뒤 0.12초', 'mp3': '44.1kHz mono 96kbps', 'ok': ok, 'of': len(files)}

checked = {t: peak(f'{dst}/{f}') for t, f in man.items()}
if any(v is None for v in checked.values()):
    print('주의: ffmpeg가 없어 무음 검사를 건너뜁니다.')
bad = sorted(t for t, v in checked.items() if v is not None and v < -20)
# 도우미가 '너무 짧음(잘림 의심)'으로 표시한 것도 뺀다: 잘린 소리보다 iPad 음성이 낫고, 다음 '빠진 것만' 도우미에 다시 들어간다
cut = sorted(set(meta.get('short', [])) & set(man) - set(bad))
bad = sorted(set(bad) | set(cut))
keep = {t: f for t, f in man.items() if t not in bad}
for f in set(man.values()) - set(keep.values()):
    p = f'{dst}/{f}'
    if os.path.exists(p) and f not in old_man.values():
        os.remove(p)

new_meta_engine = meta.get('engine')
if slot:
    new_count = len(keep)
    replaced = sorted(set(keep) & set(old_man))
    prev = old_meta.get('slots', {}).get(slot, {})
    slot_meta = {k: meta.get(k) for k in ('who', 'voice', 'voiceId', 'voiceLabel', 'model', 'stability', 'similarity', 'helperBuild', 'createdAt', 'overrides', 'polished', 'outliers', 'long', 'failed') if k in meta}
    slot_meta['keys'] = sorted(set(prev.get('keys', [])) | set(keep))
    slot_meta['excludedSilent'] = bad
    keep = {**old_man, **keep}
    meta = {**old_meta, 'slots': {**old_meta.get('slots', {}), slot: slot_meta}}
    print(f"더한 {slot} 녹음: {new_count}개" + (f' (기존 것을 새로 바꾼 것 {len(replaced)}개)' if replaced else ''))
elif add:
    new_count = len(keep)
    replaced = sorted(set(keep) & set(old_man))
    keep = {**old_man, **keep}
    meta = {**old_meta,
            'fixes': {**old_meta.get('fixes', {}), **meta.get('fixes', {})},
            'flagged': old_meta.get('flagged', []) + meta.get('flagged', []),
            'lines': len(keep), 'addedAt': meta.get('createdAt'),
            'lastAdd': {k: meta.get(k) for k in ('engine', 'voice', 'model', 'helperBuild', 'lines', 'ofLines', 'scope', 'quiet', 'short', 'long', 'outliers', 'failed', 'overrides', 'polished') if k in meta}}
    # 엔진이 다른 녹음을 섞었으면(예: Chirp 위에 ElevenLabs 시험 녹음) 어느 문장이 ElevenLabs인지 적어 둔다
    if new_meta_engine == 'elevenlabs' and old_meta.get('engine') != 'elevenlabs':
        meta['mixed'] = True
        meta['elevenKeys'] = sorted(set(old_meta.get('elevenKeys', [])) | set(t for t in man if t not in bad))
    print(f'더한 녹음: {new_count}개' + (f' (기존 것을 새로 바꾼 것 {len(replaced)}개)' if replaced else ''))
if not slot:
    meta['excludedSilent'] = bad
json.dump(keep, open(f'{dst}/manifest.json', 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(meta, open(f'{dst}/voice.json', 'w'), ensure_ascii=False, indent=2)

print(f"들여옴: 전체 {len(keep)}개 (목소리 {meta.get('voice')})")
print(f"무음·열 수 없음·잘림 의심이라 뺀 것: {len(bad)}개 {bad[:20]}")
src_meta = meta.get('lastAdd', meta)
for k, label in (('long', '너무 김(들어 보고 이상하면 알려 주세요)'), ('outliers', '튀는 후보(크기·빠르기가 유난히 다름)'), ('failed', '도우미에서 녹음 실패')):
    if src_meta.get(k):
        print(f"{label}: {len(src_meta[k])}개 {src_meta[k][:20]}")
if meta.get('flagged'):
    print(f"보호자가 어색하다고 표시: {meta['flagged']}")

# 아직 녹음이 없는 문장 수(앱 목록 기준)
try:
    r = subprocess.run(['npx', 'tsx', 'scripts/build-voice-helper.ts', '--check'], capture_output=True, text=True, timeout=120)
    print(r.stdout.strip() if r.returncode == 0 else '(빠진 녹음 수 확인을 건너뜀: 저장소 폴더에서 실행해 주세요)')
except Exception as e:  # noqa: BLE001
    print(f'(빠진 녹음 수 확인을 건너뜀: {e})')
print('다음: npm run audio:pack (또는 npm run build)')
