import { useEffect, useState } from "react";
import { toLocalDateKey } from "./localDate";

/**
 * 오늘 날짜. 폰 브라우저는 어제 연 탭을 그대로 되살리므로, 처음 읽은 날짜를 계속
 * 쓰면 오늘 한 운동이 어제로 적힌다. 화면이 다시 보일 때와 1분마다 확인한다.
 */
export function useToday() {
  const [today, setToday] = useState(() => toLocalDateKey());
  useEffect(() => {
    const refresh = () => setToday(toLocalDateKey());
    const timer = window.setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  return today;
}
