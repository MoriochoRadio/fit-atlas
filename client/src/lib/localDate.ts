/**
 * 사용자가 있는 시간대의 달력 날짜를 "YYYY-MM-DD"로 준다.
 *
 * `toISOString().slice(0, 10)`은 UTC 날짜라서, 한국 시간 00:00~08:59에는
 * "오늘"이 어제로 계산됐다(기록 날짜·주간 달력·날짜 입력 상한·체크인 판정이 모두 하루 밀림).
 * 날짜 키가 필요한 곳은 전부 이 함수를 쓴다.
 */
export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
