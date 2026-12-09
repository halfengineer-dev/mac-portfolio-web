import { errorLine, linesToPlainText, textLines } from "./OutputFormatter.js";

/**
 * Executes parsed command chains (`;`, `&&`, `||`) and pipelines (`|`)
 * with input/output redirection (`<`, `>`, `>>`).
 */
export class PipelineExecutor {
  constructor(registry) {
    this.registry = registry;
  }

  async execute(chains, context) {
    let lastExitCode = 0;
    const allOutputLines = [];

    for (const segment of chains) {
      if (context.signal?.aborted) {
        lastExitCode = 130;
        break;
      }

      if (segment.operator === "&&" && lastExitCode !== 0) continue;
      if (segment.operator === "||" && lastExitCode === 0) continue;

      const pipeResult = await this.executePipeline(segment.pipeline, context);
      lastExitCode = pipeResult.exitCode;
      context.env.set("?", String(lastExitCode));

      if (pipeResult.lines?.length) {
        allOutputLines.push(...pipeResult.lines);
      }

      if (pipeResult.clearScreen) {
        return {
          exitCode: lastExitCode,
          lines: allOutputLines,
          clearScreen: true,
          interactiveApp: pipeResult.interactiveApp || null,
          exitSession: Boolean(pipeResult.exitSession),
        };
      }

      if (pipeResult.interactiveApp || pipeResult.exitSession) {
        return {
          exitCode: lastExitCode,
          lines: allOutputLines,
          interactiveApp: pipeResult.interactiveApp || null,
          exitSession: Boolean(pipeResult.exitSession),
        };
      }
    }

    return {
      exitCode: lastExitCode,
      lines: allOutputLines,
      clearScreen: false,
      interactiveApp: null,
      exitSession: false,
    };
  }

  async executePipeline(pipeline, context) {
    let stdin = null;
    let lastLines = [];
    let exitCode = 0;
    let clearScreen = false;
    let interactiveApp = null;
    let exitSession = false;

    for (let i = 0; i < pipeline.length; i += 1) {
      if (context.signal?.aborted) {
        return { exitCode: 130, lines: [errorLine("^C")] };
      }

      const cmdSpec = pipeline[i];
      const isLast = i === pipeline.length - 1;
      const [cmdName, ...args] = cmdSpec.argv;

      // Handle input redirection `< file`
      let currentStdin = stdin;
      const inRedirect = cmdSpec.redirects.find((r) => r.type === "<");
      if (inRedirect) {
        const readRes = context.vfs.readFile(inRedirect.target, context.getCwd());
        if (readRes.error) {
          return {
            exitCode: 1,
            lines: [errorLine(`zsh: ${readRes.error.toLowerCase()}: ${inRedirect.target}`)],
          };
        }
        currentStdin = readRes.content;
      }

      if (!cmdName) continue;

      const def = this.registry.get(cmdName);
      if (!def) {
        const suggestions = this.registry.suggest(cmdName);
        const errLines = [errorLine(`zsh: command not found: ${cmdName}`)];
        if (suggestions.length > 0) {
          errLines.push(...textLines(`\nDid you mean:\n  ${suggestions.join("\n  ")}`, "muted"));
        }
        return { exitCode: 127, lines: errLines };
      }

      let result;
      try {
        result = await def.handler({
          args,
          rawArgs: args,
          stdin: currentStdin,
          isPipedOut: !isLast || cmdSpec.redirects.some((r) => r.type === ">" || r.type === ">>"),
          ...context,
        });
      } catch (err) {
        result = {
          exitCode: 1,
          lines: [errorLine(`${cmdName}: ${err?.message || "unexpected error"}`)],
        };
      }

      exitCode = result?.exitCode ?? 0;
      const producedLines = Array.isArray(result?.lines)
        ? result.lines
        : result?.text
        ? textLines(result.text)
        : [];

      if (result?.clearScreen) clearScreen = true;
      if (result?.interactiveApp) interactiveApp = result.interactiveApp;
      if (result?.exitSession) exitSession = true;

      // Output redirection (`>` / `>>`)
      const outRedirect = [...cmdSpec.redirects]
        .reverse()
        .find((r) => r.type === ">" || r.type === ">>");

      if (outRedirect && exitCode === 0) {
        const plain = linesToPlainText(producedLines);
        const contentToWrite = plain ? `${plain}\n` : "";
        const writeRes = context.vfs.writeFile(outRedirect.target, contentToWrite, context.getCwd(), {
          append: outRedirect.type === ">>",
        });
        if (writeRes.error) {
          return {
            exitCode: 1,
            lines: [errorLine(`zsh: ${writeRes.error}: ${outRedirect.target}`)],
          };
        }
        lastLines = [];
        stdin = "";
      } else if (!isLast) {
        stdin = linesToPlainText(producedLines);
        lastLines = [];
      } else {
        lastLines = producedLines;
      }
    }

    return {
      exitCode,
      lines: lastLines,
      clearScreen,
      interactiveApp,
      exitSession,
    };
  }
}
