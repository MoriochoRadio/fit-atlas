import { Volume2, X } from "lucide-react";
import { ModalDialog } from "@/components/ModalDialog";
import type {
  AtlasMotionSpeed,
  AtlasTheme,
  SceneExperiencePreferences,
} from "@/lib/localStore";

type SceneExperienceDialogProps = {
  preferences: SceneExperiencePreferences;
  onChangeSound: (soundEnabled: boolean) => void;
  onClose: () => void;
  /** 운동과 무관한 외형 설정. 홈 첫 화면을 차지하고 있어 이곳으로 모았다. */
  theme: AtlasTheme;
  onChangeTheme: (theme: AtlasTheme) => void;
  motionSpeed: AtlasMotionSpeed;
  onChangeMotionSpeed: (speed: AtlasMotionSpeed) => void;
  axisVisible: boolean;
  onChangeAxisVisible: (visible: boolean) => void;
};

const THEMES: ReadonlyArray<readonly [AtlasTheme, string]> = [
  ["lime", "라임"],
  ["ocean", "오션"],
  ["coral", "코랄"],
  ["plum", "플럼"],
];

const SPEEDS: ReadonlyArray<readonly [AtlasMotionSpeed, string]> = [
  ["slow", "느림"],
  ["normal", "보통"],
  ["fast", "빠름"],
];

export function SceneExperienceDialog({
  preferences,
  onChangeSound,
  onClose,
  theme,
  onChangeTheme,
  motionSpeed,
  onChangeMotionSpeed,
  axisVisible,
  onChangeAxisVisible,
}: SceneExperienceDialogProps) {
  const sceneLabel = {
    home: "오늘",
    session: "루틴",
    explore: "운동 찾기",
    anatomy: "부위 지도",
    progress: "내 기록",
    wellness: "회복",
  }[preferences.lastScene];
  return (
    <ModalDialog
      className="log-modal scene-settings-modal"
      labelledBy="scene-settings-title"
      onClose={onClose}
    >
      <div className="modal-head">
        <div>
          <h2 id="scene-settings-title">화면 설정</h2>
        </div>
        <button onClick={onClose} className="icon-button" aria-label="닫기">
          <X size={19} />
        </button>
      </div>
      <p className="modal-description">
        여기서 바꾼 설정은 이 기기에만 저장됩니다.
      </p>
      <div className="scene-settings-content">
        <label className="scene-sound-toggle">
          <input
            type="checkbox"
            checked={preferences.soundEnabled}
            onChange={event => onChangeSound(event.target.checked)}
          />
          <span>
            <Volume2 size={18} />
            <b>화면 전환 효과음</b>
            <small>
              {preferences.soundEnabled
                ? "켜짐 · 화면을 옮길 때 짧은 소리가 납니다."
                : "꺼짐"}
            </small>
          </span>
        </label>
        <article className="last-scene-status">
          <span>마지막 화면</span>
          <b>{sceneLabel}</b>
          <p>다음에 열면 이 화면부터 보입니다.</p>
        </article>
      </div>
      <section className="scene-settings-group" aria-label="화면 외형">
        <h3>화면 외형</h3>
        <p className="scene-settings-note">
          운동 내용과는 상관없는 표시 설정입니다.
        </p>
        <div className="scene-settings-row">
          <span>테마</span>
          <div role="group" aria-label="테마 선택">
            {THEMES.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={theme === value}
                className={theme === value ? "is-selected" : ""}
                onClick={() => onChangeTheme(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="scene-settings-row">
          <span>모션 속도</span>
          <div role="group" aria-label="모션 속도 선택">
            {SPEEDS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={motionSpeed === value}
                className={motionSpeed === value ? "is-selected" : ""}
                onClick={() => onChangeMotionSpeed(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="scene-settings-row">
          <span>중심축 안내선</span>
          <button
            type="button"
            aria-pressed={axisVisible}
            className={axisVisible ? "is-selected" : ""}
            onClick={() => onChangeAxisVisible(!axisVisible)}
          >
            {axisVisible ? "표시" : "숨김"}
          </button>
        </div>
      </section>
    </ModalDialog>
  );
}
