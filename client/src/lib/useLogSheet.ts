import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type { Exercise } from "./catalogTypes";
import { withJosa } from "./josa";
import {
  latestDraft,
  readLogDrafts,
  saveLogDrafts,
  type LogDraft,
  type LogDrafts,
} from "./logDrafts";
import {
  buildLogFormValues,
  findLastEntryFor,
  formValuesToLog,
  getRecentLoggedExercises,
  isTimeBasedExercise,
  logToFormValues,
  startingValuesFor,
  type LogFormValues,
} from "./logFormDefaults";
import {
  hasLogFormErrors,
  validateLogForm,
  type LogFormErrors,
} from "./logFormValidation";
import type { TrainingLog } from "./trainingMetrics";
import type { useTrainingLogs } from "./useTrainingLogs";
import { getWorkoutBoard } from "./workoutBoard";

const firstExercise = "바벨 백 스쿼트";

type NewSheet = {
  mode: "new";
  exercise: string;
  picking: boolean;
  /** 어제 운동을 이어서 적을 때 다음 종목도 같은 날짜로 둔다. */
  date: string;
  /** 세션·주간 계획에서 넘어온 시작값 */
  seed: LogFormValues | null;
  planSessionId: string | null;
};
type EditSheet = {
  mode: "edit";
  picking: boolean;
  original: TrainingLog;
  values: LogFormValues;
};

/**
 * 기록 시트의 상태와 저장·고치기·지우기를 한곳에 모은다.
 * 숫자를 건드리는 순간부터 초안으로 남아, 시트를 닫거나 탭이 꺼져도 이어 적을 수 있다.
 */
export function useLogSheet({
  store,
  today,
  exerciseByName,
  onCompletePlanSession,
}: {
  store: ReturnType<typeof useTrainingLogs>;
  today: string;
  exerciseByName: Map<string, Exercise>;
  /** 계획에서 연 기록을 저장했을 때. 되돌리는 함수를 돌려준다. */
  onCompletePlanSession: (sessionId: string) => () => void;
}) {
  const { logs, addLog, replaceLog, removeLog, restoreLog } = store;
  const [sheet, setSheet] = useState<NewSheet | EditSheet | null>(null);
  const [drafts, setDrafts] = useState<LogDrafts>(() => readLogDrafts());
  const [errors, setErrors] = useState<LogFormErrors>({});

  useEffect(() => saveLogDrafts(drafts), [drafts]);

  const board = useMemo(() => getWorkoutBoard(logs, today, 8), [logs, today]);

  const freshValues = useCallback(
    (exercise: string, date: string) =>
      buildLogFormValues(
        logs,
        exercise,
        date,
        startingValuesFor(exerciseByName.get(exercise))
      ),
    [exerciseByName, logs]
  );

  const draft: LogDraft | undefined =
    sheet?.mode === "new" ? drafts[sheet.exercise] : undefined;
  const values: LogFormValues | null = !sheet
    ? null
    : sheet.mode === "edit"
      ? sheet.values
      : (draft?.values ??
        sheet.seed ??
        freshValues(sheet.exercise, sheet.date));

  const close = useCallback(() => {
    setSheet(null);
    setErrors({});
  }, []);

  const openNew = (exercise?: string) => {
    setErrors({});
    const running = latestDraft(drafts);
    const [recent] = getRecentLoggedExercises(logs, 1);
    // 오늘 이미 적었다면 방금 한 종목이 아니라 아직 안 한 종목으로 시작한다.
    const suggested = board.done.length ? board.next[0]?.exercise : recent;
    const target =
      exercise ??
      running?.values.exercise ??
      suggested ??
      recent ??
      firstExercise;
    setSheet({
      mode: "new",
      exercise: target,
      picking: !exercise && !running && logs.length === 0,
      date: today,
      seed: null,
      planSessionId: null,
    });
  };

  const openPicker = () => {
    setErrors({});
    setSheet({
      mode: "new",
      exercise:
        board.next[0]?.exercise ?? board.done[0]?.exercise ?? firstExercise,
      picking: true,
      date: today,
      seed: null,
      planSessionId: null,
    });
  };

  const openSeeded = (seed: LogFormValues, planSessionId: string | null) => {
    setErrors({});
    setSheet({
      mode: "new",
      exercise: seed.exercise,
      picking: false,
      date: seed.date,
      seed,
      planSessionId,
    });
  };

  const openEdit = (log: TrainingLog) => {
    setErrors({});
    setSheet({
      mode: "edit",
      picking: false,
      original: log,
      values: logToFormValues(log),
    });
  };

  const setPicking = (picking: boolean) =>
    setSheet(current => (current ? { ...current, picking } : current));

  const writeDraft = (patch: Partial<LogDraft>) => {
    if (sheet?.mode !== "new" || !values) return;
    const { exercise } = sheet;
    setDrafts(current => ({
      ...current,
      [exercise]: {
        values: current[exercise]?.values ?? values,
        doneSets: current[exercise]?.doneSets ?? 0,
        restStartedAt: current[exercise]?.restStartedAt ?? null,
        ...patch,
        updatedAt: Date.now(),
      },
    }));
  };

  const change = (patch: Partial<LogFormValues>) => {
    if (!sheet || !values) return;
    setErrors(current => {
      const rest = { ...current };
      for (const key of Object.keys(patch))
        delete rest[key as keyof LogFormErrors];
      return rest;
    });
    const nextValues = { ...values, ...patch };
    if (sheet.mode === "edit") setSheet({ ...sheet, values: nextValues });
    else writeDraft({ values: nextValues });
  };

  const setDoneSets = (doneSets: number) =>
    writeDraft({
      doneSets,
      restStartedAt: doneSets > 0 ? Date.now() : null,
    });

  const pick = (exercise: string) => {
    setErrors({});
    if (!sheet) return;
    if (sheet.mode === "edit") {
      setSheet({
        ...sheet,
        picking: false,
        values: { ...sheet.values, exercise },
      });
      return;
    }
    setSheet({ ...sheet, exercise, picking: false, seed: null });
  };

  const discardDraft = (exercise: string) => {
    const removed = drafts[exercise];
    setDrafts(current => {
      const { [exercise]: _removed, ...rest } = current;
      return rest;
    });
    return removed;
  };

  const discardWithUndo = (exercise: string) => {
    const removed = discardDraft(exercise);
    if (!removed) return;
    toast.success(`${exercise} 적던 기록을 버렸습니다.`, {
      action: {
        label: "되돌리기",
        onClick: () =>
          setDrafts(current => ({ ...current, [exercise]: removed })),
      },
    });
  };

  /** 지난번 값을 오늘 기록으로 바로 저장한다. */
  const repeatLast = (exercise: string) => {
    const last = findLastEntryFor(logs, exercise);
    if (!last || drafts[exercise]) {
      openNew(exercise);
      return;
    }
    const entry = formValuesToLog(
      crypto.randomUUID(),
      buildLogFormValues(logs, exercise, today)
    );
    addLog(entry);
    toast.success(
      `${withJosa(exercise, "을")} 지난번과 같은 값으로 저장했습니다.`,
      {
        action: { label: "되돌리기", onClick: () => removeLog(entry.id) },
      }
    );
  };

  const save = (keepGoing: boolean) => {
    if (!sheet || !values) return;
    const found = validateLogForm(values, today);
    if (hasLogFormErrors(found)) {
      setErrors(found);
      toast.error("표시된 칸을 확인해 주세요.");
      return;
    }
    if (sheet.mode === "edit") {
      const { original } = sheet;
      replaceLog(formValuesToLog(original.id, values));
      close();
      toast.success("기록을 고쳤습니다.", {
        action: { label: "되돌리기", onClick: () => replaceLog(original) },
      });
      return;
    }

    const entry = formValuesToLog(crypto.randomUUID(), values);
    addLog(entry);
    const undoPlan = sheet.planSessionId
      ? onCompletePlanSession(sheet.planSessionId)
      : null;
    const removedDraft = discardDraft(sheet.exercise);
    toast.success(
      undoPlan
        ? `${entry.exercise} 기록을 저장하고 계획을 완료로 바꿨습니다.`
        : `${entry.exercise} 기록을 저장했습니다.`,
      {
        action: {
          label: "되돌리기",
          onClick: () => {
            removeLog(entry.id);
            undoPlan?.();
            // 되돌리면 적던 숫자도 함께 살아나야 고쳐서 다시 저장할 수 있다.
            if (removedDraft)
              setDrafts(current => ({
                ...current,
                [entry.exercise]: { ...removedDraft, updatedAt: Date.now() },
              }));
          },
        },
      }
    );
    if (!keepGoing) {
      close();
      return;
    }
    const upcoming = getWorkoutBoard([entry, ...logs], entry.date, 8).next;
    setErrors({});
    setSheet({
      mode: "new",
      exercise: upcoming[0]?.exercise ?? entry.exercise,
      picking: true,
      date: entry.date,
      seed: null,
      planSessionId: null,
    });
  };

  const removeWithUndo = (log: TrainingLog) => {
    const index = logs.findIndex(item => item.id === log.id);
    if (index < 0) return;
    removeLog(log.id);
    close();
    toast.success(`${log.exercise} 기록을 지웠습니다.`, {
      action: { label: "되돌리기", onClick: () => restoreLog(log, index) },
    });
  };

  const last =
    values && sheet?.mode === "new"
      ? (findLastEntryFor(logs, values.exercise) ?? null)
      : null;

  return {
    isOpen: sheet !== null,
    board,
    drafts,
    activeDraft: sheet ? null : latestDraft(drafts),
    openNew,
    openPicker,
    openSeeded,
    openEdit,
    close,
    repeatLast,
    discardWithUndo,
    removeWithUndo,
    sheetProps:
      sheet && values
        ? {
            mode: sheet.mode,
            picking: sheet.picking,
            values,
            timeBased: isTimeBasedExercise(
              exerciseByName.get(values.exercise),
              sheet.mode === "edit"
                ? sheet.original.exercise === values.exercise
                  ? sheet.original
                  : undefined
                : (last ?? undefined)
            ),
            errors,
            today,
            logs,
            last,
            recentExercises: getRecentLoggedExercises(logs),
            next: board.next,
            doneToday: Array.from(new Set(board.done.map(log => log.exercise))),
            draftExercises: Object.keys(drafts),
            doneSets: draft?.doneSets ?? 0,
            restStartedAt: draft?.restStartedAt ?? null,
            onChange: change,
            onDoneSets: setDoneSets,
            onPick: pick,
            onPicking: setPicking,
            onSave: save,
            onDelete: () => {
              if (sheet.mode === "edit") removeWithUndo(sheet.original);
            },
            onClose: close,
          }
        : null,
  };
}
