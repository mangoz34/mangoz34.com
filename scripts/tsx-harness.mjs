import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import React from "react";
import ts from "typescript";

export function transpileTsx(relativePath, overrides = {}) {
  const sourcePath = resolve(relativePath);
  const source = readFileSync(sourcePath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: sourcePath,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.React,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const localRequire = createRequire(sourcePath);
  const customRequire = (specifier) => {
    if (specifier === "react") return React;
    if (specifier in overrides) return overrides[specifier];
    return localRequire(specifier);
  };
  const mod = { exports: {} };
  const fn = new Function("require", "module", "exports", "React", outputText);
  fn(customRequire, mod, mod.exports, React);
  return mod.exports;
}
