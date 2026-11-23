import { useEffect, useRef, useState } from "react";
import {
  loadContent,
  loadContentSync,
  saveContent,
} from "../data/contentStore";

export default function useSharedContent(key, fallback) {
  const [value, setValue] = useState(() => loadContentSync(key, fallback));
  const fallbackRef = useRef(fallback);

  useEffect(() => {
    fallbackRef.current = fallback;
  });

  useEffect(() => {
    let cancelled = false;

    loadContent(key, fallbackRef.current).then((next) => {
      if (!cancelled) setValue(next);
    });

    return () => {
      cancelled = true;
    };
  }, [key]);

  const updateValue = (nextValue) => {
    setValue((currentValue) => {
      const resolvedValue =
        typeof nextValue === "function" ? nextValue(currentValue) : nextValue;

      saveContent(key, resolvedValue);
      return resolvedValue;
    });
  };

  return [value, updateValue];
}
