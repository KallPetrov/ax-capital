export type QAPair = { q: string; a: string };

const Q_RE = /^(?:q\s*[:\-–.]|q\.\s|въпрос\s*[:\-–.]|въпрос\s*\.|в\s*[:\-–.])/i;
const A_RE = /^(?:a\s*[:\-–.]|a\.\s|отговор\s*[:\-–.]|отговор\s*\.|о\s*[:\-–.])/i;

function stripPrefix(line: string, re: RegExp): string {
  return line.replace(re, '').trim();
}

// Extracts question/answer pairs from article content. Recognises both
// English (Q:/A:) and Bulgarian (Въпрос:/Отговор:, В:/О:) markers.
export function extractQA(content: string): QAPair[] {
  const pairs: QAPair[] = [];
  let q: string | null = null;
  let a: string[] = [];

  const flush = () => {
    if (q != null) pairs.push({ q, a: a.join(' ').trim() });
    q = null;
    a = [];
  };

  for (const raw of content.split('\n')) {
    const line = raw.trim();
    // A blank line ends the current pair — following prose must not leak
    // into the last answer when scanning a whole article.
    if (!line) {
      flush();
      continue;
    }
    if (Q_RE.test(line)) {
      flush();
      q = stripPrefix(line, Q_RE);
    } else if (A_RE.test(line)) {
      if (q == null) continue;
      a.push(stripPrefix(line, A_RE));
    } else if (q != null) {
      // continuation of the current question or answer
      if (a.length > 0) a.push(line);
      else q += ` ${line}`;
    }
  }
  flush();
  return pairs.filter((p) => p.q.length > 0 && p.a.length > 0);
}

export function hasQA(content: string): boolean {
  return extractQA(content).length >= 2;
}
