import { useCallback, useState, type FC } from "react";
import { BigNumber } from "bignumber.js";

import { TokenInput } from "@/components/TokenInput";
import { useWithdraw } from "@/hooks/useWithdraw";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { normalizeValue, denormalizeValue } from "@/lib/utils";
import type { IUsePoolData } from "@/hooks/usePoolData";
import { PoolInfo } from "./PoolInfo";

const withdrawMethods = [
  {
    id: "withdraw",
    name: "Withdraw",
  },
  {
    id: "redeem",
    name: "Redeem",
  },
] as const;

interface IWithdrawProps {
  poolData: IUsePoolData;
}

export const Withdraw: FC<IWithdrawProps> = ({ poolData }) => {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"withdraw" | "redeem">(
    withdrawMethods[0].id
  );

  const {
    poolChainId,
    poolAddress,
    poolTotalAssets,
    poolTotalSupply,
    userPoolTokenBalance,
    assetToken,
    poolToken,
    assetTokenToPoolTokenRate,
    refetchAll,
  } = poolData;

  const { withdraw, isInProgress: isWithdrawInProgress } = useWithdraw();

  const userTokensShare =
    poolTotalSupply && userPoolTokenBalance
      ? new BigNumber(userPoolTokenBalance).div(poolTotalSupply)
      : new BigNumber(0);

  const handleWithdraw = useCallback(async () => {
    await withdraw({
      method,
      chainId: poolChainId,
      poolAddress,
      amount: denormalizeValue(
        amount,
        method === "withdraw" ? assetToken?.decimals : poolToken?.decimals
      ).toFixed(),
    });

    refetchAll();
  }, [
    refetchAll,
    poolChainId,
    poolAddress,
    amount,
    method,
    assetToken?.decimals,
    poolToken?.decimals,
  ]);

  const isAmountEmpty = new BigNumber(amount || 0).isZero();

  const normalizedUserAssetTokenBalanceOnPool = normalizeValue(
    new BigNumber(userPoolTokenBalance || 0).div(assetTokenToPoolTokenRate),
    assetToken?.decimals
  );
  const normalizedUserPoolTokenBalance = normalizeValue(
    userPoolTokenBalance,
    poolToken?.decimals
  );

  const normalizedWithdrawPoolTokenAmount =
    method === "withdraw"
      ? normalizeValue(
          denormalizeValue(amount, assetToken?.decimals).times(
            assetTokenToPoolTokenRate
          ),
          poolToken?.decimals
        ).decimalPlaces(poolToken?.decimals || 0, BigNumber.ROUND_DOWN)
      : new BigNumber(amount);

  const normalizedWithdrawAssetTokenAmount =
    method === "redeem"
      ? normalizeValue(
          denormalizeValue(amount, poolToken?.decimals).div(
            assetTokenToPoolTokenRate
          ),
          assetToken?.decimals
        ).decimalPlaces(assetToken?.decimals || 0, BigNumber.ROUND_DOWN)
      : new BigNumber(amount);

  return (
    <div className="flex flex-col gap-4">
      <div className="mb-2">
        <PoolInfo poolData={poolData} />
      </div>
      <div className="flex gap-2">
        <Label>Method:</Label>
        <RadioGroup
          className="flex"
          value={method}
          onValueChange={setMethod as any}
        >
          {withdrawMethods.map((method) => (
            <div key={method.id} className="flex items-center space-x-2">
              <RadioGroupItem value={method.id} id={method.id} />
              <Label htmlFor={method.id}>{method.name}</Label>
            </div>
          ))}
        </RadioGroup>
      </div>
      <div>
        <TokenInput
          value={amount}
          onValueChange={setAmount}
          selectedToken={method === "withdraw" ? assetToken : poolToken}
          max={
            method === "withdraw"
              ? normalizedUserAssetTokenBalanceOnPool
              : normalizedUserPoolTokenBalance
          }
          labelRight={`Balance: ${(method === "withdraw"
            ? normalizedUserAssetTokenBalanceOnPool
            : normalizedUserPoolTokenBalance
          ).toFormat()} ${(method === "withdraw" ? assetToken : poolToken)?.symbol}`}
          disabled={isWithdrawInProgress}
        />
      </div>
      <div className="flex gap-2">
        {method === "withdraw" ? (
          <>
            <Label>Send:</Label>
            <span>
              {normalizedWithdrawPoolTokenAmount.toFormat()} {poolToken?.symbol}
            </span>
          </>
        ) : (
          <>
            <Label>Receive:</Label>
            <span>
              {normalizedWithdrawAssetTokenAmount.toFormat()}{" "}
              {assetToken?.symbol}
            </span>
          </>
        )}
      </div>
      <div className="flex gap-2 justify-end">
        <Button
          disabled={isWithdrawInProgress || isAmountEmpty}
          onClick={handleWithdraw}
        >
          {isWithdrawInProgress && <Spinner />}
          Withdraw
        </Button>
      </div>
    </div>
  );
};
