// 브라우저 시험 도우미: 시작 → 그림 고르기 → 조각 끌기
import { expect, type Page } from '@playwright/test';

interface Pt { x: number; y: number }
interface Group { id: number; pieces: number[]; placed: boolean; inTray: boolean }
interface State { tray: number[]; groups: Group[]; wrong: number }
type Win = Window & { __jamo?: { state: () => State; at: (g: number) => Pt | null; home: (g: number) => Pt } };

/** 빌드의 저장 이름 접두어(dist/version.json) */
export async function prefixOf(page: Page): Promise<string> {
  const r = await page.request.get('/version.json');
  return (await r.json()).prefix as string;
}

/** 시작 화면에서 그림의 조각 고르기까지 가서 n조각으로 시작 */
export async function startPuzzle(page: Page, pieces: number) {
  await page.locator('.start-btn').click({ force: true });
  await openFirstTheme(page);
  await page.locator('.pic-card').first().click({ force: true });
  await page.locator(`.choice[aria-label="${pieces}조각"]`).click({ force: true });
  await page.waitForFunction(() => !!(window as Win).__jamo?.state());
  await expect(page.locator('.jg-loading')).toHaveCount(0);
}

export const state = (page: Page) => page.evaluate(() => (window as Win).__jamo!.state());

/** 조각 묶음을 화면 위 한 점으로 끌어다 놓기 */
export async function drag(page: Page, gid: number, to: Pt) {
  const a = await page.evaluate(g => (window as Win).__jamo!.at(g), gid);
  if (!a) throw new Error(`조각 없음 ${gid}`);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(320);
}

export const homeOf = (page: Page, gid: number) => page.evaluate(g => (window as Win).__jamo!.home(g), gid);

/** 쟁반의 모든 조각을 제자리에 */
export async function solve(page: Page) {
  for (;;) {
    const s = await state(page);
    const left = s.groups.filter(g => !g.placed);
    if (!left.length) return;
    const gid = s.tray.find(id => left.some(g => g.id === id && g.inTray))!;
    await drag(page, gid, await homeOf(page, gid));
  }
}

/** IndexedDB kv 값 읽기 */
export function readKv(page: Page, db: string, key: string) {
  return page.evaluate(([db, key]) => new Promise<unknown>((res, rej) => {
    const r = indexedDB.open(db);
    r.onsuccess = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('kv')) { d.close(); res(undefined); return; }
      const q = d.transaction('kv', 'readonly').objectStore('kv').get(key);
      q.onsuccess = () => { d.close(); res(q.result); };
      q.onerror = () => rej(q.error);
    };
    r.onerror = () => rej(r.error);
  }), [db, key] as const);
}

/** 홈에서 테마 열기: 큰 갈래(명화·창작) 카드가 보이면 먼저 누르고, 그 안에서 테마를 누른다 */
export async function openTheme(page: Page, theme: { name: string; group: string } | null = null) {
  await page.locator('.home-cards').first().waitFor();
  const groups = page.locator('.group-card');
  if (await groups.count()) {
    const g = theme ? page.locator(`.group-card.g-${theme.group}`) : groups.first();
    await g.click({ force: true });
  }
  const card = theme ? page.locator(`.theme-card[aria-label="${theme.name}"]`) : page.locator('.theme-card').first();
  await card.click({ force: true });
}
export const openFirstTheme = (page: Page) => openTheme(page, null);
