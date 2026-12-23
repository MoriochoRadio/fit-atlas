import { X } from "lucide-react";
import type { ExploreFilterPreset } from "@/lib/explorePreferences";

type ExplorePresetPanelProps = {
  presetName: string;
  presets: ExploreFilterPreset[];
  onPresetName: (value: string) => void;
  onSave: () => void;
  onApply: (preset: ExploreFilterPreset) => void;
  onDelete: (preset: ExploreFilterPreset) => void;
};

export function ExplorePresetPanel({
  presetName,
  presets,
  onPresetName,
  onSave,
  onApply,
  onDelete,
}: ExplorePresetPanelProps) {
  return (
    <section className="explore-preset-panel" aria-label="저장한 탐색 필터">
      {presets.length > 0 && (
        <ul className="explore-preset-list">
          {presets.map(preset => (
            <li key={preset.id}>
              <button type="button" onClick={() => onApply(preset)}>
                {preset.name}
              </button>
              <button
                type="button"
                className="preset-delete-button"
                aria-label={`${preset.name} 프리셋 삭제`}
                onClick={() => onDelete(preset)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="explore-preset-save"
        onSubmit={event => {
          event.preventDefault();
          onSave();
        }}
      >
        <input
          value={presetName}
          maxLength={28}
          onChange={event => onPresetName(event.target.value)}
          placeholder="지금 조건에 이름 붙이기"
          aria-label="필터 프리셋 이름"
        />
        <button type="submit" className="outline-button">
          현재 조건 저장
        </button>
      </form>
    </section>
  );
}
