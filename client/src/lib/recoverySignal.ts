import { useEffect, useState } from "react";
import {
  readLocalWellnessPreferences,
  type RecoveryRoutineRecord,
} from "./wellnessPreferences";

/** 최근 회복 기록의 체감을 다음 세션에 쓸 한 줄로 읽는다. 체감이 없으면 말하지 않는다. */
export function describeRecoverySignal(
  history: Pick<RecoveryRoutineRecord, "reflection">[]
) {
  const reflections = history
    .slice(0, 4)
    .map(record => record.reflection)
    .filter(reflection => reflection !== null);
  if (reflections.length === 0) return null;
  if (reflections[0] === "pause")
    return "최근 회복 루틴에서 쉬어가기를 골랐습니다. 다음 세션은 가볍게 시작하세요.";
  if (reflections.slice(0, 2).every(reflection => reflection === "lighter"))
    return "최근 회복 루틴 뒤에 가벼워짐으로 남겼습니다. 지금 흐름을 유지하세요.";
  return "최근 회복 체감이 들쭉날쭉합니다. 다음 세션은 범위를 조금 좁게 잡으세요.";
}

/** 회복 화면에서 남긴 기록을 루틴 화면이 바로 따라 읽는다. */
export function useRecoveryHistory() {
  const [history, setHistory] = useState(
    () => readLocalWellnessPreferences().recoveryHistory
  );
  useEffect(() => {
    const refresh = () =>
      setHistory(readLocalWellnessPreferences().recoveryHistory);
    window.addEventListener("fit-atlas-recovery", refresh);
    return () => window.removeEventListener("fit-atlas-recovery", refresh);
  }, []);
  return history.slice(0, 4);
}
