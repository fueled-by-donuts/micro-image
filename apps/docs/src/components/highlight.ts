/** What a piece of code is, for its colour. */
export type TokenKind = "plain" | "comment" | "string" | "keyword" | "tag" | "attribute";

export interface Token {
  text: string;
  kind: TokenKind;
}

export type Language = "tsx" | "sh" | "http";

/** Named groups are the kinds, tried in order at each position. */
const grammars: Record<Language, RegExp> = {
  tsx: new RegExp(
    [
      String.raw`(?<comment>\/\/[^\n]*|\/\*[\s\S]*?\*\/)`,
      // an attribute's value is the one that can span lines
      String.raw`(?<string>(?<==)"[^"]*"|"[^"\n]*"|'[^'\n]*'|\`[^\`]*\`)`,
      String.raw`(?<keyword>\b(?:import|from|export|default|function|return|const)\b)`,
      String.raw`(?<tag><\/?[A-Za-z][\w.]*|\/?>)`,
      String.raw`(?<attribute>\b[A-Za-z_][\w-]*(?==))`,
    ].join("|"),
    "g"
  ),
  sh: /(?<comment>#[^\n]*)|(?<string>"[^"\n]*")|(?<attribute>(?<=\s)--?[A-Za-z][\w-]*)|(?<keyword>^\w[\w-]*)/gm,
  http: /(?<keyword>^(?:GET|HTTP\/[\d.]+)\b)|(?<attribute>^[A-Z][\w-]*:)/gm,
};

/** Splits `code` into coloured pieces. Joined back together, they are `code`. */
export function highlight(code: string, language: Language): Token[] {
  const tokens: Token[] = [];
  let end = 0;
  for (const match of code.matchAll(grammars[language])) {
    if (match.index > end) tokens.push({ text: code.slice(end, match.index), kind: "plain" });
    const [kind] = Object.entries(match.groups!).find(([, text]) => text !== undefined)!;
    tokens.push({ text: match[0], kind: kind as TokenKind });
    end = match.index + match[0].length;
  }
  if (end < code.length) tokens.push({ text: code.slice(end), kind: "plain" });
  return tokens;
}
