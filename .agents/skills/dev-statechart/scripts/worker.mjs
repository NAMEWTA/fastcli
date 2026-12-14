import { Buffer } from "node:buffer";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { inspect } from "node:util";
import { checkView } from "./frontends/view.mjs";
import { compile } from "./pipeline.mjs";
import { check, messageOf } from "./run.mjs";

const [mode, stage, output, input, ...args] = process.argv.slice(2);

async function loadView(filename) {
  return filename ? import(pathToFileURL(path.resolve(filename)).href) : {};
}

async function compileInput() {
  if (mode === "tlc") {
    const [config, viewFile] = args;
    const view = checkView(await loadView(viewFile), inspect);
    return compile(await check(input, config), view);
  }
  if (mode !== "lean") throw new Error(`未知检查模式 ${mode}`);
  const [theorem, tactics, viewFile] = args;
  const { checkLeanView } = await import("./lean/frontends/view.mjs");
  const { compileLean } = await import("./lean/pipeline.mjs");
  const { extractFacts } = await import("./lean/run.mjs");
  const view = checkLeanView(await loadView(viewFile), inspect);
  const { facts, lakeVersion } = await extractFacts(input, theorem);
  const result = compileLean(facts, { view, tactics: tactics === "1" });
  const command = ["node", path.join(import.meta.dirname, "statechart.mjs"), path.resolve(input), theorem];
  if (viewFile) command.push("--view", path.resolve(viewFile));
  if (tactics === "1") command.push("--tactics");
  command.push("--out", output);
  const receipt = [
    "", "## 本次实跑", "", `源文件：${path.resolve(input)}`, `Lake：${lakeVersion}`, `退出码：${result.exit}`,
    "", "执行参数如下。复跑时为 --out 指定新目录。", "", "```json", JSON.stringify(command), "```",
  ];
  result.files.set("report.md", [result.report, ...receipt].join("\n"));
  return result;
}

try {
  const { files, exit } = await compileInput();
  const draft = path.join(stage, "draft");
  fs.mkdirSync(draft);
  for (const [name, parts] of files) {
    const fd = fs.openSync(path.join(draft, name), "wx");
    try {
      for (const part of typeof parts === "string" ? [parts] : parts)
        fs.writeSync(fd, typeof part === "string" ? Buffer.from(part) : part);
      fs.writeSync(fd, "\n");
    } finally {
      fs.closeSync(fd);
    }
  }
  fs.renameSync(draft, path.join(stage, "done"));
  process.exit(exit);
} catch (error) {
  console.error(messageOf(error));
  process.exit(2);
}
