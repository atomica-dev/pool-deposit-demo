import { useEffect, useState } from "react";

const getCurrentSeconds = () => +new Date() / 1000;
const initTimestamp = getCurrentSeconds();

export const useInterval = (
  interval: number,
  enabled = true
): [number, number] => {
  const [currentTimestamp, setCurrentTimestamp] =
    useState<number>(getCurrentSeconds());

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const h = setInterval(() => {
      setCurrentTimestamp(getCurrentSeconds());
    }, interval);
    return () => clearInterval(h);
  }, [enabled, interval]);

  return [currentTimestamp, initTimestamp];
};
