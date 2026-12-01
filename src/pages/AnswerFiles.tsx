import { useState } from "react";
import { brl } from "../format";
import type { ChatFile } from "../types";
import { COLUMNS, fileName, fileTotal, sheetData, toTxt } from "./chatFiles";

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** One card per list the answer consulted, to download as a spreadsheet or plain text. */
export default function AnswerFiles({ files }: { files: ChatFile[] }) {
  const [error, setError] = useState<string | null>(null);

  const excel = async (file: ChatFile) => {
    setError(null);
    try {
      // loaded on the first download, so opening the app stays light
      const { default: writeExcelFile } = await import("write-excel-file/browser");
      save(await writeExcelFile(sheetData(file), { columns: COLUMNS }).toBlob(), fileName(file.title, "xlsx"));
    } catch {
      setError("Não consegui gerar a planilha. Confira a conexão e tente de novo.");
    }
  };

  const text = (file: ChatFile) => save(new Blob([toTxt(file)], { type: "text/plain;charset=utf-8" }), fileName(file.title, "txt"));

  return (
    <>
      {files.map((file) => (
        <div key={file.title} className="answer-file">
          <span className="answer-file-name">
            <b>{file.title}</b>
            <span className="small muted">
              {file.rows.length} {file.rows.length === 1 ? "lançamento" : "lançamentos"} · {brl(fileTotal(file))}
            </span>
          </span>
          <span className="answer-file-actions">
            <button type="button" className="btn secondary small" onClick={() => void excel(file)}>
              Excel
            </button>
            <button type="button" className="btn secondary small" onClick={() => text(file)}>
              TXT
            </button>
          </span>
        </div>
      ))}
      {error && <div className="alert error">{error}</div>}
    </>
  );
}
