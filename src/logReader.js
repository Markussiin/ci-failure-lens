import fs from "node:fs";
import path from "node:path";

export async function readInput(cwd, files, stdin) {
  if (files.length > 0) {
    return files.map((file) => {
      const absolutePath = path.resolve(cwd, file);
      return {
        source: file,
        text: fs.readFileSync(absolutePath, "utf8")
      };
    });
  }

  const text = await readStdin(stdin);
  if (!text.trim()) {
    throw new Error("Provide at least one log file or pipe log text into stdin");
  }

  return [{ source: "stdin", text }];
}

function readStdin(stdin) {
  return new Promise((resolve, reject) => {
    let text = "";
    stdin.setEncoding("utf8");
    stdin.on("data", (chunk) => {
      text += chunk;
    });
    stdin.on("end", () => resolve(text));
    stdin.on("error", reject);
  });
}

