import { useEffect, useState } from "react";

const DEBOUNCE_MS = 300;

export function useSearchText(
  committed: string,
  commit: (text: string) => void,
) {
  const [text, setText] = useState(committed);
  const [seen, setSeen] = useState(committed);

  if (seen !== committed) {
    setSeen(committed);
    setText(committed);
  }

  useEffect(() => {
    if (text.trim() === committed) return;
    const timer = setTimeout(() => commit(text), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, committed, commit]);

  return { text, setText };
}
