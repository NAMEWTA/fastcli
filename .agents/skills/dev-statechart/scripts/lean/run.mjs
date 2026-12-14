import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { parseFacts } from "./frontends/facts.mjs";
import { SUPPORTED_LEAN } from "./ir.mjs";

const execute = promisify(execFile);
const EXTRACTOR_SHA256 = "61facbc8670af16694ce8ebdf46d1952f2cc17ccb21fcbdda7bb913f638a973e";
const lakefiles = ["lakefile.lean", "lakefile.toml"];

function findProject(file) {
  const start = path.dirname(file);
  let root, pin;
  for (let dir = start; ; dir = path.dirname(dir)) {
    const toolchain = path.join(dir, "lean-toolchain");
    if (!pin && fs.existsSync(toolchain)) pin = toolchain;
    if (!root && lakefiles.some(name => fs.existsSync(path.join(dir, name)))) root = dir;
    if ((root && pin) || path.dirname(dir) === dir) return { root: root || start, lake: Boolean(root), pin };
  }
}

async function run(program, args, cwd, env) {
  try {
    const { stdout } = await execute(program, args, { cwd, env, windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
    return stdout.trim();
  } catch (error) {
    const details = error.stderr?.trim() || error.stdout?.trim() || error.message;
    throw new Error(`无法执行 ${program} ${args[0]}（${error.code ?? error.signal}）\n${details}`, { cause: error });
  }
}

function copyExtractor(scratch) {
  const configured = process.env.STATECHART_LEAN_EXTRACTOR;
  if (!configured) throw new Error("请用 STATECHART_LEAN_EXTRACTOR 指定运行指南中固定版本的 Extract.lean。");
  const bytes = fs.readFileSync(path.resolve(configured));
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (digest !== EXTRACTOR_SHA256) throw new Error(`Lean 提取器 SHA-256 不符。预期 ${EXTRACTOR_SHA256}，实际 ${digest}。`);
  // 执行校验过的字节，避免本地工具文件在校验与使用之间发生变化。
  const copy = path.join(scratch, "Extract.lean");
  fs.writeFileSync(copy, bytes, { flag: "wx" });
  return copy;
}

async function resolveTools(project, cwd) {
  if (project.pin) {
    const entry = fs.readFileSync(project.pin, "utf8").split(/\r?\n/).map(l => l.trim()).find(l => l && !l.startsWith("#"));
    const tag = entry?.split(":").at(-1)?.replace(/^v/, "");
    if (`v${tag}` !== SUPPORTED_LEAN) throw new Error(`${project.pin} 指定 ${entry || "空版本"}。本工具需要 ${SUPPORTED_LEAN}。`);
  }
  const env = { ...process.env };
  const bin = env.LEAN_SYSROOT ? path.resolve(env.LEAN_SYSROOT, "bin") : undefined;
  const executable = name => bin ? path.join(bin, process.platform === "win32" ? name + ".exe" : name) : name;
  if (bin) {
    const key = Object.keys(env).find(k => process.platform === "win32" ? k.toUpperCase() === "PATH" : k === "PATH") || "PATH";
    env[key] = [bin, env[key]].filter(Boolean).join(path.delimiter);
  }
  const lean = executable("lean");
  const lake = executable("lake");
  const version = await run(lean, ["--version"], cwd, env);
  const actual = version.match(/\bversion\s+(\d+\.\d+\.\d+(?:-[\w.-]+)?)/i)?.[1];
  if (`v${actual}` !== SUPPORTED_LEAN) throw new Error(`需要 Lean ${SUPPORTED_LEAN}，实际为 ${version}。请核对 LEAN_SYSROOT 或 PATH。`);
  const lakeVersion = await run(lake, ["--version"], cwd, env);
  const paired = lakeVersion.match(/\bLean version\s+(\d+\.\d+\.\d+(?:-[\w.-]+)?)/i)?.[1];
  if (!paired || `v${paired}` !== SUPPORTED_LEAN) throw new Error(`Lake 与 Lean ${SUPPORTED_LEAN} 不匹配：${lakeVersion}`);
  return { lean, lake, lakeVersion, env };
}

function isWithin(parent, candidate) {
  const relative = path.relative(parent, candidate);
  return relative === "" || (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep));
}

function pathDependencies(root) {
  const dependencies = new Set();
  const manifest = path.join(root, "lake-manifest.json");
  if (fs.existsSync(manifest)) {
    const { packages } = JSON.parse(fs.readFileSync(manifest, "utf8"));
    for (const pkg of packages ?? []) {
      if (pkg.type === "path" && typeof pkg.dir === "string") dependencies.add(pkg.dir);
    }
  }
  // 未生成清单的新工程也支持 Lake 的字面量本地依赖。其他配置交由 Lake 自己解析。
  const toml = path.join(root, "lakefile.toml");
  if (fs.existsSync(toml)) {
    const config = fs.readFileSync(toml, "utf8");
    for (const block of config.split(/^\s*\[\[require\]\]\s*(?:#.*)?$/m).slice(1)) {
      const section = block.split(/^\s*\[/m, 1)[0];
      const local = section.match(/^\s*path\s*=\s*["']([^"'\r\n]+)["']/m);
      if (local) dependencies.add(local[1]);
    }
  }
  const lean = path.join(root, "lakefile.lean");
  if (fs.existsSync(lean)) {
    const config = fs.readFileSync(lean, "utf8");
    for (const match of config.matchAll(/^\s*require\s+[^\n]+?\s+from\s+"([^"\r\n]+)"/gm)) dependencies.add(match[1]);
  }
  return dependencies;
}

function copyLakeProject(root, scratch) {
  // 给每个源绝对路径对应一个副本，保留多包项目中 ../Dependency 的相对关系。
  const workspace = path.join(scratch, "workspace");
  const sourceVolume = path.parse(root).root;
  const mirror = source => path.join(workspace, path.relative(sourceVolume, source));
  const visited = new Set();
  const copied = [];
  function copyPackage(source) {
    if (visited.has(source)) return;
    visited.add(source);
    if (isWithin(source, scratch)) throw new Error(`临时工作目录落在 Lake 源目录中，请将系统临时目录设在 ${source} 之外。`);
    if (!fs.statSync(source, { throwIfNoEntry: false })?.isDirectory()) throw new Error(`找不到 Lake 本地依赖目录 ${source}。`);
    if (!lakefiles.some(name => fs.existsSync(path.join(source, name)))) throw new Error(`Lake 本地依赖目录缺少包配置：${source}`);
    if (!copied.some(parent => isWithin(parent, source))) {
      const destination = mirror(source);
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.cpSync(source, destination, {
        recursive: true, dereference: true, preserveTimestamps: true,
        filter(file) {
          const rel = path.relative(source, file).split(path.sep).join("/");
          return ![".git", "temp/skills-hub"].includes(rel);
        },
      });
      copied.push(source);
    }
    for (const dir of pathDependencies(source)) {
      if (path.isAbsolute(dir)) throw new Error(`Lake 本地依赖 ${dir} 使用绝对路径。请使用可在临时副本中解析的相对依赖路径。`);
      copyPackage(path.resolve(source, dir));
    }
  }
  copyPackage(root);
  return mirror(root);
}

export async function extractFacts(input, theorem) {
  const file = fs.realpathSync(input);
  const project = findProject(file);
  const relativeFile = path.relative(project.root, file);
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "lean-audit-"));
  try {
    const extractor = copyExtractor(scratch);
    const cwd = project.lake ? copyLakeProject(project.root, scratch) : path.join(scratch, "source");
    if (!project.lake) {
      fs.mkdirSync(cwd);
      fs.copyFileSync(file, path.join(cwd, relativeFile));
    }
    // 版本管理器会从工作目录向上查找 pin；临时副本也须继承原工程选定的版本。
    const localPin = path.join(cwd, "lean-toolchain");
    if (project.pin && !fs.existsSync(localPin)) fs.copyFileSync(project.pin, localPin);
    const tools = await resolveTools(project, cwd);
    const setup = project.lake
      ? await run(tools.lake, ["setup-file", relativeFile], cwd, tools.env)
      : JSON.stringify({ name: path.basename(file, ".lean"), isModule: false, importArts: {}, dynlibs: [], plugins: [], options: {} });
    const setupFile = path.join(scratch, "setup.json");
    const factsFile = path.join(scratch, "facts.ndjson");
    fs.writeFileSync(setupFile, setup);
    await run(tools.lean, ["--run", extractor, setupFile, factsFile, relativeFile, theorem], cwd, tools.env);
    const facts = parseFacts(fs.readFileSync(factsFile, "utf8"));
    if (facts.lean !== SUPPORTED_LEAN || path.normalize(facts.file) !== path.normalize(relativeFile))
      throw new Error(`事实与本轮编译器或文件不匹配：${facts.lean} / ${facts.file}`);
    if (facts.target !== theorem && !facts.target.endsWith("." + theorem)) throw new Error(`事实中的定理 ${facts.target} 与请求 ${theorem} 不符。`);
    return { facts, lakeVersion: tools.lakeVersion };
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}
