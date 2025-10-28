import { useCallback, useState, type FC } from "react";
import { BigNumber } from "bignumber.js";

import { TokenInput } from "@/components/TokenInput";
import { useAllowance } from "@/hooks/useAllowance";
import { useDeposit } from "@/hooks/useDeposit";
import { Button } from "@/components/ui/button";
import { FormattedNumber } from "@/components/FormattedNumber";
import { Spinner } from "@/components/ui/spinner";
import { normalizeValue, denormalizeValue } from "@/lib/utils";
import type { IUsePoolData } from "@/hooks/usePoolData";
import { PoolInfo } from "./PoolInfo";

interface IDepositProps {
  poolData: IUsePoolData;
}

export const Deposit: FC<IDepositProps> = ({ poolData }) => {
  const [amount, setAmount] = useState("");

  const {
    poolChainId,
    poolAddress,
    userAssetTokenBalance,
    assetToken,
    refetchAll,
  } = poolData;

  const balance = normalizeValue(userAssetTokenBalance, assetToken?.decimals);

  const { allowance, approve, isApproving } = useAllowance(
    poolChainId,
    assetToken?.address,
    poolAddress
  );
  const { deposit, isInProgress: isDepositInProgress } = useDeposit();

  const handleApprove = useCallback(() => {
    approve(denormalizeValue(amount, assetToken?.decimals).toFixed());
  }, [approve, amount, assetToken?.decimals]);

  const handleDeposit = useCallback(async () => {
    await deposit({
      chainId: poolChainId,
      poolAddress,
      amount: denormalizeValue(amount, assetToken?.decimals).toFixed(),
    });

    refetchAll();
  }, [poolChainId, poolAddress, deposit, amount, assetToken?.decimals]);

  const isAmountEmpty = new BigNumber(amount || 0).isZero();
  const isApproved =
    !isAmountEmpty &&
    normalizeValue(allowance, assetToken?.decimals).isGreaterThanOrEqualTo(
      amount
    );
  const isApproveButtonDisabled = isApproved || isApproving || isAmountEmpty;

  return (
    <div className="flex flex-col gap-4">
      <div className="mb-2">
        <PoolInfo poolData={poolData} />
      </div>
      <div>
        <TokenInput
          value={amount}
          onValueChange={setAmount}
          selectedToken={assetToken}
          max={balance}
          labelRight={
            <>
              Balance:{" "}
              <FormattedNumber
                value={balance}
                suffix={assetToken?.symbol && ` ${assetToken.symbol}`}
                isCompact
              />
            </>
          }
          disabled={isDepositInProgress}
        />
      </div>
      <div className="flex gap-2 justify-end">
        <Button
          variant="secondary"
          disabled={isApproveButtonDisabled}
          onClick={handleApprove}
        >
          {isApproving && <Spinner />}
          {isApproved ? "Approved" : "Approve"}
        </Button>
        <Button
          disabled={isDepositInProgress || isAmountEmpty}
          onClick={handleDeposit}
        >
          {isDepositInProgress && <Spinner />}
          Deposit
        </Button>
      </div>
    </div>
  );
};
