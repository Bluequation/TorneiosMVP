import { CircleAlert, CircleCheck } from "lucide-react";

export default function StudentImportButton({ notice, onImport }) {
  const success = notice?.type === "success";
  const error = notice?.type === "error";

  return (
    <button type="button" className="primary full student-import-button"
      data-sound-handled="true" data-import-state={notice?.type}
      aria-disabled={success || undefined} onClick={success ? undefined : onImport}>
      {success && <CircleCheck size={18} aria-hidden="true" />}
      {error && <CircleAlert size={18} aria-hidden="true" />}
      <span aria-live="polite" aria-atomic="true">
        {success
          ? notice.count === 1 ? "1 aluno importado" : `${notice.count} alunos importados`
          : error ? "Digite os nomes para importar" : "Importar alunos"}
      </span>
    </button>
  );
}
