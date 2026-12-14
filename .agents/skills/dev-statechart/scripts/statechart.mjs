#!/usr/bin/env node
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { killGroup } from "./process-lifecycle.mjs";
import { messageOf } from "./run.mjs";

const USAGE = `用法：statechart SPEC.tla [--config FILE] [--view FILE] --out DIR
      statechart FILE.lean THEOREM [--view FILE] [--tactics] --out DIR

使用 TLC 检查 SPEC.tla，并把状态图绘制为 Mermaid。超过 500 个状态时，只绘制
通向违规规则的路径；没有违规规则时，不生成 chart.mmd。
  --config FILE  TLC 配置。默认为规格旁的 SPEC.cfg。
  --view FILE    导出 state(vars) 的模块，还可导出 step(action, from, to)、
                 group(vars)、colors 和 title。state() 返回字符串时生成平面图，
                 数组生成父状态，对象生成并行区域。默认显示各状态的值。
                 colors 为每个分组指定 blue、orange、purple、yellow、teal、tan 或 pink。
                 Lean 视图可导出 title、lemma、group、branch、caseLabel。
  --tactics      在 Lean 证明树中显示原始 tactic。定理名支持完整名或唯一点分后缀。
  --out DIR      写入 report.md、chart.mmd、tlc.out，以及每个违规时序属性和
                 图中未显示的违规规则的 tlc-RULE.out。指定目标项目 temp/skills-hub/dev/ 下的新目录或空目录。
退出码对应原样配置的 TLC 结果：全部规则成立为 0，规则被违反为 1，TLC 错误、
信号终止检查或命令无法运行为 2。SIGINT 和 SIGTERM 分别返回 130 和 143。
Lean 实跑写出 facts.json、report.md、lemmas.mmd，有 tactic 轨迹时还会写出 proof.mmd。
闭合且只依赖标准公理为 0，证明有发现为 1，输入或工具错误为 2。只有 0 和 1 发布结果。
TLC 需要本地 TLA2TOOLS 和 Java；Lean 需要 v4.34.1 与 STATECHART_LEAN_EXTRACTOR。
--help 显示帮助，启动器不联网安装工具。`;

let stop;
const stopped = new Promise((resolve) => {
  for (const name of ["SIGINT", "SIGTERM"])
    process.on(name, () => {
      stop ??= name;
      resolve();
    });
});

let flags;
let inputFile, mode, workerArgs;
try {
  const args = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: "boolean" }, config: { type: "string" }, view: { type: "string" },
      tactics: { type: "boolean" }, out: { type: "string" },
    },
  });
  flags = args.values;
  if (flags.help) { console.log(USAGE); process.exit(0); }
  [inputFile] = args.positionals;
  const extension = path.extname(inputFile ?? "");
  if (extension === ".lean") {
    mode = "lean";
    if (args.positionals.length !== 2 || !args.positionals[1].trim()) throw new Error("请提供 FILE.lean 和一个目标定理名。");
    if (flags.config !== undefined) throw new Error("--config 只适用于 .tla 模型。");
    workerArgs = [args.positionals[1], flags.tactics ? "1" : "0"];
  } else if (extension === ".tla") {
    mode = "tlc";
    if (args.positionals.length !== 1) throw new Error("请提供一个 SPEC.tla。");
    if (flags.tactics) throw new Error("--tactics 只适用于 .lean 定理。");
    workerArgs = [flags.config ?? inputFile.replace(/\.tla$/, ".cfg")];
  } else {
    throw new Error("主输入应为 .tla 模型或 .lean 定理文件。JavaScript 模型请使用自身的检查器。");
  }
  if (!flags.out) throw new Error("请用 --out DIR 指定本轮输出目录。");
  if (!fs.statSync(inputFile, { throwIfNoEntry: false })?.isFile()) throw new Error(`找不到输入文件 ${inputFile}。`);
  if (flags.view !== undefined && !fs.statSync(flags.view, { throwIfNoEntry: false })?.isFile()) throw new Error(`找不到视图文件 ${flags.view}。`);
} catch (error) {
  console.error(`${messageOf(error)}\n\n${USAGE}`);
  process.exit(2);
}

const codeOf = (error) =>
  error instanceof Error && "code" in error ? error.code : undefined;

try {
  if (mode === "tlc" && !fs.statSync(workerArgs[0], { throwIfNoEntry: false })?.isFile())
    throw new Error(`找不到 TLC 配置 ${workerArgs[0]}。请传入 --config FILE。`);
  const out = flags.out;
  let entries = [];
  let dest;
  try {
    entries = fs.readdirSync(out);
    dest = fs.realpathSync(out);
  } catch (error) {
    if (codeOf(error) !== "ENOENT")
      throw new Error(
        `${out} 不能用作输出目录。${messageOf(error)}。请通过 --out 指定新目录。`,
        { cause: error },
      );
    if (fs.lstatSync(out, { throwIfNoEntry: false }))
      throw new Error(
        `${out} 不能用作输出目录，因为它是失效链接。请通过 --out 指定新目录。`,
        { cause: error },
      );
    dest = path.resolve(out);
  }
  if (entries.length)
    throw new Error(
      `${out} 非空，包含 ${entries.sort()[0]}。命令只写入新目录或空目录。请通过 --out 指定新目录。`,
    );

  const base = path.dirname(dest);
  fs.mkdirSync(base, { recursive: true });
  const stage = fs.mkdtempSync(path.join(base, `.${path.basename(dest)}.statechart-`));
  const done = path.join(stage, "done");
  let tmp, janitor, exitCode;
  try {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), "statechart-"));
    const runtime = process.execArgv;
    const worker = spawn(
      process.execPath,
      [
        ...runtime,
        path.join(import.meta.dirname, "worker.mjs"),
        mode, stage, path.resolve(out), inputFile, ...workerArgs,
        ...(flags.view ? [flags.view] : []),
      ],
      {
        detached: true,
        windowsHide: true,
        stdio: ["ignore", "inherit", "inherit"],
        env: { ...process.env, TMPDIR: tmp, TEMP: tmp, TMP: tmp },
      },
    );
    janitor = spawn(
      process.execPath,
      [path.join(import.meta.dirname, "cleanup.mjs"), String(worker.pid), stage, tmp],
      { detached: true, windowsHide: true, stdio: ["pipe", "ignore", "ignore"] },
    );
    janitor.on("error", () => {});
    const cleanupPipe = janitor.stdin;
    cleanupPipe?.on("error", () => {});
    const exited = new Promise((resolve) =>
      worker.once("error", () => resolve(2)).once("exit", (code) => {
        cleanupPipe?.write("exited\n");
        resolve(code ?? 2);
      }),
    );
    await Promise.race([stopped, exited]);
    const running = worker.exitCode === null && worker.signalCode === null;
    // POSIX 进程组可在组长退出后继续存在；Windows 仅针对仍在运行的本轮 PID 清理。
    if (running || process.platform !== "win32") await killGroup(worker.pid);
    const verdict = await exited;
    if (stop) {
      console.error(`${stop} 停止了检查，命令未写出结果。`);
      exitCode = 128 + os.constants.signals[stop];
    } else if (worker.signalCode) {
      console.error(`${worker.signalCode} 终止了检查，命令未写出结果。`);
      exitCode = 2;
    } else if ((verdict === 0 || verdict === 1) && fs.existsSync(done)) {
      try {
        try {
          fs.renameSync(done, dest);
        } catch (error) {
          if (process.platform !== "win32" || !["EEXIST", "EPERM", "ENOTEMPTY"].includes(codeOf(error))) throw error;
          // Windows 不一定允许 rename 替换空目录。rmdir 只移除空目录；
          // 检查期间出现文件时会失败，绝不递归删除已有目标。
          fs.rmdirSync(dest);
          try { fs.renameSync(done, dest); }
          catch (publishError) {
            try { fs.mkdirSync(dest); } catch { /* 已出现的目标保持原样。 */ }
            throw publishError;
          }
        }
      } catch (error) {
        if (codeOf(error) !== "ENOTEMPTY" && codeOf(error) !== "EEXIST") throw error;
        throw new Error(
          `检查期间出现了 ${path.join(out, fs.readdirSync(dest).sort()[0])}，命令未写出结果。请通过 --out 指定新目录。`,
          { cause: error },
        );
      }
      process.stdout.write(fs.readFileSync(path.join(dest, "report.md")));
      console.log(`\n已写入 ${out}`);
      exitCode = verdict;
    } else exitCode = 2;
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
    janitor?.kill("SIGKILL");
  }
  process.exit(exitCode);
} catch (error) {
  console.error(messageOf(error));
  process.exit(2);
}
