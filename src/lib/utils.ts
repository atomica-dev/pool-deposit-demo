import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { BigNumber } from "bignumber.js";
import { type Duration } from "dayjs/plugin/duration";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const uniq = <T extends string | number>(arr: T[]): T[] => {
  return Array.from(new Set(arr));
};

export const cutAddress = (
  address: string,
  left: number = 4,
  right: number = 4
) => {
  if (!address || address.length < 8) {
    return address;
  }

  return `${address.substring(0, left)}...${address.substring(address.length - right)}`;
};

export const normalizeValue = (value: BigNumber.Value = 0, decimals = 0) =>
  BigNumber(value || 0).shiftedBy(-decimals);

export const denormalizeValue = (value: BigNumber.Value = 0, decimals = 0) =>
  BigNumber(value || 0).shiftedBy(decimals);

export const formatNumberCompact = (
  value: number,
  digits = 2,
  locale = "en-US"
): string => {
  return new Intl.NumberFormat(locale, {
    notation: "compact",
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
};

interface FormatBigNumberConfig {
  decimals?: number;
  hasApproximatelySign?: boolean;
  currencySign?: string;
  defaultValue?: number | BigNumber;
  maxValue?: number | BigNumber;
  roundingMode?: BigNumber.RoundingMode;
  normalizePow?: number;
  maxDecimals?: number;
  isCompact?: boolean;
}

export const formatBigNumber = (
  value: BigNumber.Value,
  config: FormatBigNumberConfig = {}
) => {
  const {
    decimals = 2,
    normalizePow = 0,
    hasApproximatelySign = false,
    currencySign = "",
    defaultValue = 0,
    maxValue,
    roundingMode,
    maxDecimals,
    isCompact = false,
  } = config;
  let inputValue = normalizeValue(value, normalizePow);

  if (inputValue.isNaN()) {
    inputValue = new BigNumber(defaultValue);
  }

  if (maxDecimals) {
    inputValue = inputValue.decimalPlaces(maxDecimals);
  }

  if (inputValue.isZero()) {
    return `${currencySign}0.00`;
  }

  if (maxValue && inputValue.isFinite() && inputValue.isGreaterThan(maxValue)) {
    const max = new BigNumber(maxValue);
    return `> ${currencySign}${isCompact ? formatNumberCompact(max.toNumber(), decimals) : max.toFormat(decimals)}`;
  }

  const minVisibleValue = normalizeValue(1, decimals);

  return inputValue.isGreaterThan(0) && inputValue.isLessThan(minVisibleValue)
    ? `< ${currencySign}${minVisibleValue.toString()}`
    : `${hasApproximatelySign ? "~" : ""}${currencySign}${
        isCompact
          ? formatNumberCompact(inputValue.toNumber(), decimals)
          : inputValue.toFormat(decimals, roundingMode)
      }`;
};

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

  if (remaining.asSeconds() > 0 || days === 0) {
    parts.push(formatDurationToHMS(remaining));
  }

  return parts.join(" ");
};
