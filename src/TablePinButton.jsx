import { Pin, PinOff } from "lucide-react";

export default function TablePinButton({ locked, onToggle }) {
  const Icon = locked ? Pin : PinOff;

  return (
    <button
      type="button"
      className="ghost table-lock"
      aria-label="Fixar mesa"
      aria-pressed={locked}
      title={locked ? "Mesa fixada — clique para desfixar" : "Fixar mesa"}
      onClick={onToggle}
    >
      <Icon size={16} aria-hidden="true" />
    </button>
  );
}
