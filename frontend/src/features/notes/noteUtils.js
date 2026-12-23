/**
 * Parses pasted lines (e.g. "- Internet vs World Wide Web") into clean subtopic titles.
 */
export const parseBulletLines = (rawText = "") =>
  rawText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) =>
      line
        .trim()
        .replace(/^([-*•]|\d+[.)])\s+/, "")
        .trim(),
    )
    .filter(Boolean);
