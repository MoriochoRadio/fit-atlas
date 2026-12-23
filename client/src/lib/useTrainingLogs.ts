import { useCallback, useEffect, useState } from "react";
import {
  isTrainingLogsKey,
  readTrainingLogs,
  saveTrainingLogs,
} from "./localStore";
import type { TrainingLog } from "./trainingMetrics";

/**
 * 기록의 읽기·쓰기를 한곳에 둔다. 탭을 두 개 열어 두면 나중에 저장한 탭이 다른 탭의
 * 기록을 지웠으므로, 다른 탭이 저장하면 곧바로 따라 읽는다.
 */
export function useTrainingLogs(onSaveFailed: () => void) {
  const [logs, setLogs] = useState<TrainingLog[]>(() => readTrainingLogs());

  useEffect(() => {
    if (!saveTrainingLogs(logs)) onSaveFailed();
    // onSaveFailed 는 상태 설정 함수를 부를 뿐이라 의존에 넣지 않는다.
  }, [logs]);

  useEffect(() => {
    const follow = (event: StorageEvent) => {
      if (isTrainingLogsKey(event.key)) setLogs(readTrainingLogs());
    };
    window.addEventListener("storage", follow);
    return () => window.removeEventListener("storage", follow);
  }, []);

  const addLog = useCallback(
    (entry: TrainingLog) => setLogs(current => [entry, ...current]),
    []
  );
  const replaceLog = useCallback(
    (entry: TrainingLog) =>
      setLogs(current =>
        current.map(log => (log.id === entry.id ? entry : log))
      ),
    []
  );
  const removeLog = useCallback(
    (id: string) => setLogs(current => current.filter(log => log.id !== id)),
    []
  );
  /** 지운 기록을 원래 자리에 되돌린다. 자리가 곧 그날 적은 순서다. */
  const restoreLog = useCallback(
    (entry: TrainingLog, index: number) =>
      setLogs(current =>
        current.some(log => log.id === entry.id)
          ? current
          : [...current.slice(0, index), entry, ...current.slice(index)]
      ),
    []
  );

  return { logs, setLogs, addLog, replaceLog, removeLog, restoreLog };
}
