import { CircleAlert, CircleCheck } from "lucide-react";

export default function StudentImportFeedback({ notice }) {
  const success = notice?.type === "success";
  const Icon = success ? CircleCheck : CircleAlert;

  return (
    <div className="student-import-feedback" role="status" aria-live="polite" aria-atomic="true">
      {notice && (
        <p className={success ? "import-success" : "import-error"}>
          <Icon size={17} aria-hidden="true" />
          {success
            ? notice.count === 1 ? "1 aluno importado com sucesso." : `${notice.count} alunos importados com sucesso.`
            : "Digite pelo menos um nome, um aluno por linha."}
        </p>
      )}
    </div>
  );
}
