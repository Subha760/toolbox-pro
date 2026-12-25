self.onmessage = ({ data: { pattern, flags, text } }) => {
  try {
    const regex = new RegExp(pattern, flags);
    const matches = [];
    const maxMatches = 1000;
    let truncated = false;
    const found = regex.global ? text.matchAll(regex) : [regex.exec(text)].filter(Boolean);
    let size = 0;
    for (const match of found) {
      const line = `${matches.length + 1}. ${JSON.stringify(match[0])} @ index ${match.index}`;
      if (matches.length >= maxMatches || size + line.length > 200000) { truncated = true; break; }
      matches.push(line);
      size += line.length;
    }
    self.postMessage({ result: matches.length ? matches.join("\n") + (truncated ? "\n… Output limited." : "") : "No match found." });
  } catch {
    self.postMessage({ error: "Invalid regex pattern or flags." });
  }
};
