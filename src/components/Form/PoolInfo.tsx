import { useState, type FC } from "react";
import { BigNumber } from "bignumber.js";
import { useAccount } from "wagmi";
import { CircleAlert } from "lucide-react";

import { type IUsePoolData } from "@/hooks/usePoolData";
import { cn, normalizeValue } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FormattedNumber } from "@/components/FormattedNumber";
import { RewardsModa } from "./RewardsModal";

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
    hasClaimableInflowDrops,
    claimableRewardIds,
  } = poolData;

  const { chainId } = useAccount();

  const normalizedUserAssetTokenBalanceOnPool = normalizeValue(
    new BigNumber(userPoolTokenBalance || 0).div(assetTokenToPoolTokenRate),
    assetToken?.decimals
  ).decimalPlaces(assetToken?.decimals || 0, BigNumber.ROUND_DOWN);

  const isNothingToClaim =
    !hasClaimableInflowDrops && claimableRewardIds.length === 0;

  const [isRewardModalOpened, setIsRewardModalOpened] = useState(false);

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
          <FormattedNumber
            value={normalizeValue(poolTotalAssets, assetToken?.decimals)}
            suffix={assetToken?.symbol && ` ${assetToken.symbol}`}
          />
        </div>
        <div>
          User balance:{" "}
          <FormattedNumber
            value={normalizedUserAssetTokenBalanceOnPool}
            suffix={assetToken?.symbol && ` ${assetToken.symbol}`}
          />
        </div>
      </div>
      <div className="flex justify-end mb-2">
        <Button
          variant={isNothingToClaim ? "outline" : "default"}
          onClick={() => setIsRewardModalOpened(true)}
          disabled={isNothingToClaim}
        >
          {isNothingToClaim ? "No rewards" : "Rewards"}
        </Button>
      </div>
      {isRewardModalOpened && (
        <RewardsModa
          poolData={poolData}
          onOpenChange={setIsRewardModalOpened}
          onSuccess={() => setIsRewardModalOpened(false)}
        />
      )}
    </div>
  );
};
