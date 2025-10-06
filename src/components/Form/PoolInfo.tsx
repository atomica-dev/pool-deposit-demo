import { type FC } from "react";
import { BigNumber } from "bignumber.js";

import type { IUsePoolData } from "@/hooks/usePoolData";
import { normalizeValue } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAccount } from "wagmi";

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
  );

  const { chainId } = useAccount();

  return (
    <div>
      <div className="mb-2">
      <div className={ chainId && chainId != poolChainId && "font-bold text-red-400" || ""}>
        Wallet Chain Id: {chainId ?? "-"}
      </div>
      <div>
        Pool Chain Id: {poolChainId}
      </div>
      <div>
        Pool Address: {poolAddress}
      </div>
      </div>
      <div className="flex justify-end mb-2">
        <Tooltip>
          <TooltipTrigger>
            <Button variant="outline" disabled>
              Claim rewards
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Coming Soon!</p>
          </TooltipContent>
        </Tooltip>
      </div>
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
  );
};
