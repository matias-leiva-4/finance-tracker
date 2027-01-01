import { useEffect, useState } from "react";

const PAUSE_MS = 300;

/** `text` once the typing has paused. Clearing it needs no pause: there is nothing more to type. */
export function useSettled(text: string): string {
  const [settled, setSettled] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text]);
  if (text === "" && settled !== "") {
    setSettled("");
  }
  return text === "" ? "" : settled;
}
