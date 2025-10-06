import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { BigNumber } from "bignumber.js";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const normalizeValue = (value: BigNumber.Value = 0, decimals = 0) =>
  BigNumber(value || 0).shiftedBy(-decimals);

export const denormalizeValue = (value: BigNumber.Value = 0, decimals = 0) =>
  BigNumber(value || 0).shiftedBy(decimals);
