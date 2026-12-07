import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test } from "@jest/globals";
import { glob, globSync } from "glob";

const require = createRequire(import.meta.url);
const requireFromIstanbul = createRequire(require.resolve("babel-plugin-istanbul"));
const TestExclude = requireFromIstanbul("test-exclude");

test.each(["root", "root{7,8}"])(
  "absolute ignore rules exclude files under %s",
  async (directory) => {
    const temporary = mkdtempSync(path.join(tmpdir(), "glob-ignore-"));
    const root = path.join(temporary, directory);
    try {
      mkdirSync(root);
      writeFileSync(path.join(root, "keep.txt"), "keep");
      writeFileSync(path.join(root, "skip.log"), "skip");
      const options = { cwd: root, root, ignore: ["/skip.log"] };

      expect(await glob("*", options)).toEqual(["keep.txt"]);
      expect(globSync("*", options)).toEqual(["keep.txt"]);
    } finally {
      rmSync(temporary, { recursive: true, force: true });
    }
  }
);

test("coverage tooling supports synchronous and asynchronous glob discovery", async () => {
  const cwd = mkdtempSync(path.join(tmpdir(), "glob-coverage-"));
  try {
    writeFileSync(path.join(cwd, "keep.js"), "export const keep = true;");
    writeFileSync(path.join(cwd, "skip.js"), "export const skip = true;");
    const exclude = new TestExclude({ cwd, exclude: ["skip.js"] });

    expect(exclude.globSync()).toEqual(["keep.js"]);
    expect(await exclude.glob()).toEqual(["keep.js"]);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
