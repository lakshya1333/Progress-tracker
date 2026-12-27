// Builds the PDF report on the server. The browser never sends LaTeX: compiling
// text supplied by a client would let it read files from this machine.
import { execFile } from "child_process";
import { existsSync } from "fs";
import { mkdtemp, readFile, rm, writeFile } from "fs/promises";
import os from "os";
import path from "path";
import { promisify } from "util";

const run = promisify(execFile);
const MIKTEX = "C:\\Program Files\\MiKTeX\\miktex\\bin\\x64\\pdflatex.exe";
const pdflatex = () => process.env.PDFLATEX_PATH || (existsSync(MIKTEX) ? MIKTEX : "pdflatex");

const SPECIAL = {
  "\\": "\\textbackslash{}", "{": "\\{", "}": "\\}", $: "\\$", "&": "\\&", "#": "\\#",
  "%": "\\%", _: "\\_", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}",
};

export const escapeLatex = (value = "") =>
  String(value)
    .replace(/\s+/g, " ")
    .replace(/[^\x20-\x7E\u00C0-\u00FF]/g, "") // pdflatex cannot typeset emoji and friends
    .replace(/[\\{}$&#%_~^]/g, (char) => SPECIAL[char]);

export function latexDocument({ user, totals, streak, score, languages, repos }) {
  const rows = (pairs) => pairs.map(([a, b]) => `${escapeLatex(a)} & ${escapeLatex(b)} \\\\`).join("\n");
  const table = (title, pairs) =>
    pairs.length
      ? `\\section*{${title}}\n\\begin{tabular}{@{}lr@{}}\n\\toprule\n${rows(pairs)}\n\\bottomrule\n\\end{tabular}\n`
      : "";
  const top = [...repos].sort((a, b) => b.stars - a.stars).slice(0, 6);

  return `\\documentclass[11pt]{article}
\\usepackage[utf8]{inputenc}
\\usepackage[T1]{fontenc}
\\usepackage[a4paper,margin=2cm]{geometry}
\\usepackage{xcolor,booktabs}
\\usepackage[hidelinks]{hyperref}
\\definecolor{accent}{HTML}{1F883D}
\\setlength{\\parindent}{0pt}
\\begin{document}
{\\Huge\\bfseries\\color{accent} ${escapeLatex(user.name)}}\\\\[4pt]
{\\large @${escapeLatex(user.username)} \\quad Developer score ${score.value}/100 (${score.level})}\\\\[6pt]
${escapeLatex(user.bio) || "GitHub progress report"}
${table("Highlights", [
    ["Contributions, last 12 months", totals.contributions],
    ["Current streak (days)", streak.current],
    ["Longest streak (days)", streak.longest],
    ["Pull requests", totals.pullRequests],
    ["Issues", totals.issues],
    ["Stars earned", totals.stars],
    ["Public repositories", totals.repos],
    ["Followers", user.followers],
  ])}
${table("Languages", languages.slice(0, 6).map((l) => [l.name, `${l.percentage}%`]))}
${top.length ? `\\section*{Top repositories}\n\\begin{itemize}\n${top
    .map((r) => `\\item \\textbf{${escapeLatex(r.name)}} (${r.stars} stars, ${escapeLatex(r.language || "n/a")}) ${escapeLatex(r.description)}`)
    .join("\n")}\n\\end{itemize}` : ""}
\\vfill
{\\small Generated on ${new Date().toISOString().slice(0, 10)}.}
\\end{document}
`;
}

export async function compilePdf(profile) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "progress-"));
  try {
    await writeFile(path.join(dir, "report.tex"), latexDocument(profile));
    await run(pdflatex(), ["-interaction=nonstopmode", "-halt-on-error", "-no-shell-escape", "report.tex"],
      { cwd: dir, timeout: 90000 });
    return await readFile(path.join(dir, "report.pdf"));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
