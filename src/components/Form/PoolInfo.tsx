import { type FC } from "react";
import { BigNumber } from "bignumber.js";
import { useAccount } from "wagmi";
import { CircleAlert } from "lucide-react";

import type { IUsePoolData } from "@/hooks/usePoolData";
import { cn, normalizeValue } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";

interface IPoolInfoProps {
  poolData: IUsePoolData;
}

export const PoolInfo: FC<IPoolInfoProps> = ({ poolData }) => {
  const {
    poolAddress,
    poolChainId,
    poolTotalAssets,
    userPoolTokenBalance,
    assetToken,
    assetTokenToPoolTokenRate,
  } = poolData;

  const normalizedUserAssetTokenBalanceOnPool = normalizeValue(
    new BigNumber(userPoolTokenBalance || 0).div(assetTokenToPoolTokenRate),
    assetToken?.decimals
  ).decimalPlaces(assetToken?.decimals || 0, BigNumber.ROUND_DOWN);

  const { chainId } = useAccount();

  return (
    <div>
      <div className="flex justify-end gap-2 mb-4">
        <Badge variant="outline">Pool chain id: {poolChainId}</Badge>
        <Badge
          variant="outline"
          className={cn(
            chainId && chainId != poolChainId && "border-red-500 text-red-500",
            chainId === poolChainId && "border-green-500 text-green-500"
          )}
        >
          Wallet chain id: {chainId ?? "-"}
          {chainId && chainId != poolChainId && <CircleAlert />}
        </Badge>
      </div>
      <div className="mb-2">
        <div>Pool Address: {poolAddress}</div>
        <div>
          Pool total assets:{" "}
          {normalizeValue(poolTotalAssets, assetToken?.decimals).toFormat()}{" "}
          {assetToken?.symbol}
        </div>
        <div>
          User balance: {normalizedUserAssetTokenBalanceOnPool.toFormat()}{" "}
          {assetToken?.symbol}
        </div>
      </div>
      <div className="flex justify-end mb-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <span>
              <Button variant="outline" disabled>
                Claim rewards
              </Button>
            </span>
          </TooltipTrigger>
          <TooltipContent>
            <p>Coming Soon!</p>
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
};
