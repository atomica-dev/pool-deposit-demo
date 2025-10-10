import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { BigNumber } from "bignumber.js";
import { type Duration } from "dayjs/plugin/duration";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const normalizeValue = (value: BigNumber.Value = 0, decimals = 0) =>
  BigNumber(value || 0).shiftedBy(-decimals);

export const denormalizeValue = (value: BigNumber.Value = 0, decimals = 0) =>
  BigNumber(value || 0).shiftedBy(decimals);

const formatDurationToHMS = (duration: Duration) =>
  [Math.floor(duration.asHours()), duration.minutes(), duration.seconds()]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");

export const formatDuration = (duration: Duration): string => {
  const days = Math.floor(duration.asDays());
  const remaining = duration.subtract({ days });

  const parts: string[] = [];

  if (days > 0) {
    parts.push(`${days}d`);
  }

  if (remaining.asSeconds() > 0) {
    parts.push(formatDurationToHMS(remaining));
  }

  return parts.join(" ");
};
