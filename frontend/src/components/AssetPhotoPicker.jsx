import UiIcon from "./UiIcon.jsx";
import "./AssetPhotoPicker.css";

/**
 * Shared presentation-only control used by live asset registration and details.
 * Real image validation and storage remain in existing assetsApi/backend layers.
 */
export default function AssetPhotoPicker({
  value, onChange, disabled = false, existing = false, label = "Asset photo",
}) {
  return (
    <div className="uc-photo-picker">
      <div className="uc-photo-picker-heading">
        <span className="uc-photo-picker-title">{label}</span>
        <span className="uc-photo-picker-hint">
          JPEG, PNG or WebP · Max 3 MB
        </span>
      </div>
      <div className="uc-photo-picker-row">
        <label className={"uc-action uc-photo-picker-trigger" +
          (disabled ? " uc-action-disabled" : "")}>
          <UiIcon name="image" size={17} />
          <span>
            {value ? "Change selection" :
              existing ? "Choose replacement" : "Choose photo"}
          </span>
          <input
            className="uc-photo-native-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={disabled}
            aria-label={existing ? "Choose replacement asset photo" : "Choose asset photo"}
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              // Reset native selection so the same photo may be chosen again.
              event.target.value = "";
              onChange(file);
            }}
          />
        </label>
        <span className="uc-photo-picker-filename" aria-live="polite" title={value?.name || ""}>
          {value ? value.name : existing ? "Current photo retained" : "No photo selected"}
        </span>
        {value && (
          <button
            type="button"
            className="uc-action uc-photo-picker-clear"
            disabled={disabled}
            onClick={() => onChange(null)}
          >
            <UiIcon name="close" size={15} />
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
