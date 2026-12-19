import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { constants, existsSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { routeParameters } from "./assets.mjs";
import { normalizeExportPages } from "../legacy-routes.mjs";

export function pageRoute(file) {
  return "/" + path.dirname(file).split(path.sep).slice(1)
    .filter(part => !part.startsWith("(")).join("/");
}

export function replaceStaticParameters(source, parameters, file) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const removals = [];
  for (const statement of tree.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name?.text === "generateStaticParams") {
      removals.push(statement);
      continue;
    }
    if (ts.isVariableStatement(statement)) {
      const names = statement.declarationList.declarations
        .map(declaration => ts.isIdentifier(declaration.name) ? declaration.name.text : null);
      if (names.includes("generateStaticParams")) {
        throw new Error(`Review the static parameter declaration in ${file}`);
      }
      if (names.includes("dynamicParams")) {
        const exported = statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword);
        if (!exported || statement.declarationList.declarations.length !== 1) {
          throw new Error(`Review the dynamicParams declaration in ${file}`);
        }
        removals.push(statement);
      }
    }
  }
  for (const statement of removals.sort((a, b) => b.getFullStart() - a.getFullStart())) {
    source = source.slice(0, statement.getFullStart()) + source.slice(statement.end);
  }
  return `${source}\nexport const dynamicParams = false;\nexport function generateStaticParams() { return ${JSON.stringify(parameters)}; }\n`;
}

export async function prepareFrontend(source, target, pages, allRegistryPages = pages) {
  const exportPages = normalizeExportPages(pages, allRegistryPages);
  // Copy only explicit build inputs. No credentials, git state, or server output.
  await mkdir(target, { recursive: true });
  for (const file of ["app", "lib", "public", "next.config.ts", "mdx-components.tsx", "next-env.d.ts", "tsconfig.json", "package.json", "package-lock.json"]) {
    await cp(path.join(source, file), path.join(target, file), { recursive: true });
  }
  for (const optional of ["components", "art", "postcss.config.mjs"]) {
    if (existsSync(path.join(source, optional))) {
      await cp(path.join(source, optional), path.join(target, optional), { recursive: true });
    }
  }
  // Turbopack requires dependencies inside its root. Reflink where supported;
  // otherwise copy files. Dereference links so they cannot escape the export.
  await cp(path.join(source, "node_modules"), path.join(target, "node_modules"), {
    recursive: true, dereference: true, mode: constants.COPYFILE_FICLONE,
  });
  for (const route of ["app/api", "app/vitals", "app/publication-not-found"]) {
    await rm(path.join(target, route), { recursive: true, force: true });
  }
  const published = new Set(exportPages.map(page => page.slug ? `/${page.slug}` : "/"));
  const rendered = new Set();
  const staticRoutes = new Set();
  const appRoot = path.join(target, "app");
  async function collect(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) await collect(file);
      else if (entry.name === "page.tsx") {
        const route = pageRoute(path.relative(target, file));
        if (!route.includes("[")) staticRoutes.add(route);
      }
    }
  }
  await collect(appRoot);
  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) await walk(file);
      else if (entry.name === "page.tsx") {
        const relative = path.relative(target, file);
        const route = pageRoute(relative);
        if (route.includes("[")) {
          const parameters = routeParameters(route, exportPages, staticRoutes);
          if (!parameters.length) {
            await rm(file);
            await rm(path.join(directory, "layout.tsx"), { force: true });
            continue;
          }
          await writeFile(file, replaceStaticParameters(await readFile(file, "utf8"), parameters, relative));
          // Generated route layouts normally contain an empty fallback list.
          const layout = path.join(directory, "layout.tsx");
          const sourceText = await readFile(layout, "utf8").catch(error => { if (error.code === "ENOENT") return null; throw error; });
          if (sourceText !== null) {
            await writeFile(layout, sourceText.replace(/export function generateStaticParams\(\) \{ return \[\]; \}\n/, ""));
          }
          for (const values of parameters) rendered.add(route.replace(/\[([^\]]+)\]/g, (_, key) => values[key]));
        } else if (!published.has(route)) {
          await rm(file);
          // Keep route group layouts, but a removed page's registry guard must go.
          const layout = path.join(directory, "layout.tsx");
          const text = await readFile(layout, "utf8").catch(error => { if (error.code === "ENOENT") return ""; throw error; });
          if (text.includes("registryLayout(")) await rm(layout);
        } else rendered.add(route);
      }
    }
  }
  await walk(appRoot);
  for (const route of published) if (!rendered.has(route)) throw new Error(`Published page has no exportable source: ${route}`);
  return { pages: rendered.size };
}
