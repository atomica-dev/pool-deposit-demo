import React, { type FC, type ReactNode } from "react";
import BigNumber from "bignumber.js";

import { formatBigNumber } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface IFormattedNumberProps {
  value: string | number | BigNumber;
  decimals?: number;
  maxDecimals?: number;
  normalizePow?: number;
  currencySign?: string;
  hasApproximatelySign?: boolean;
  isCompact?: boolean;
  prefix?: ReactNode;
  suffix?: ReactNode;
  tooltipPrefix?: ReactNode;
  tooltipSuffix?: ReactNode;
  className?: string;
  disableTooltip?: boolean;
}

export const FormattedNumber: FC<IFormattedNumberProps> = (props) => {
  const {
    value,
    decimals = 2,
    maxDecimals,
    normalizePow,
    currencySign,
    hasApproximatelySign,
    isCompact,
    prefix,
    suffix,
    tooltipPrefix,
    tooltipSuffix,
    className,
    disableTooltip,
  } = props;

  let val = new BigNumber(value);

  if (maxDecimals) {
    val = val.decimalPlaces(maxDecimals);
  }

  const actualDecimals = val.decimalPlaces();

  const mainValue = formatBigNumber(val, {
    decimals,
    maxDecimals,
    normalizePow,
    currencySign,
    hasApproximatelySign,
    isCompact,
  });
  const fullValue = formatBigNumber(val, {
    decimals: Math.max(
      decimals,
      Math.min(actualDecimals ?? Infinity, maxDecimals ?? Infinity)
    ),
    normalizePow,
    currencySign,
    hasApproximatelySign,
  });

  const showTooltip = !disableTooltip && mainValue !== fullValue;

  const mainContent = (
    <>
      {prefix}
      <span className={className}>{mainValue}</span>
      {suffix}
    </>
  );

  if (showTooltip) {
    const tooltipContent = (
      <>
        {tooltipPrefix !== undefined ? tooltipPrefix : prefix}
        {fullValue}
        {tooltipSuffix !== undefined ? tooltipSuffix : suffix}
      </>
    );

    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="underline decoration-dashed underline-offset-2">
            {mainContent}
          </span>
        </TooltipTrigger>
        <TooltipContent>{tooltipContent}</TooltipContent>
      </Tooltip>
    );
  }

  return <span>{mainContent}</span>;
};
