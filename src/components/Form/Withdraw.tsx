import { useCallback, useEffect, useMemo, useState, type FC } from "react";
import { BigNumber } from "bignumber.js";
import { AlertCircleIcon, CircleAlert } from "lucide-react";
import dayjs from "dayjs";
import duration from "dayjs/plugin/duration";
import utc from "dayjs/plugin/utc";

import { TokenInput } from "@/components/TokenInput";
import { FormattedNumber } from "@/components/FormattedNumber";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  normalizeValue,
  denormalizeValue,
  formatDuration,
  cn,
} from "@/lib/utils";
import { useWithdraw } from "@/hooks/useWithdraw";
import { useCreateWithdrawRequest } from "@/hooks/useCreateWithdrawRequest";
import type { IUsePoolData } from "@/hooks/usePoolData";
import { useInterval } from "@/hooks/useInterval";
import { PoolInfo } from "./PoolInfo";

dayjs.extend(duration);
dayjs.extend(utc);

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

const Section = {
  CreateWithdrawRequest: "createWithdrawRequest",
  Withdraw: "withdraw",
} as const;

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
    userWithdrawRequest,
    userPoolTokenBalance,
    assetToken,
    poolToken,
    assetTokenToPoolTokenRate,
    withdrawDelay,
    withdrawRequestExpiration,
    refetchAll,
  } = poolData;

  const hasWithdrawDelay = !!withdrawDelay && withdrawDelay > 0;
  const isRedeemMethodForWithdrawRequest =
    userWithdrawRequest && userWithdrawRequest.shares > 0;

  const {
    createWithdrawRequest,
    isInProgress: isCreateWithdrawRequestInProgress,
  } = useCreateWithdrawRequest();
  const { withdraw, isInProgress: isWithdrawInProgress } = useWithdraw();

  const handleCreateWithdrawRequest = useCallback(async () => {
    await createWithdrawRequest({
      method,
      chainId: poolChainId,
      poolAddress,
      amount: denormalizeValue(
        amount,
        method === "withdraw" ? assetToken?.decimals : poolToken?.decimals
      ).toFixed(),
    });

    setAmount("");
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

  const handleWithdraw = useCallback(async () => {
    if (hasWithdrawDelay && !userWithdrawRequest) {
      return;
    }

    if (userWithdrawRequest) {
      await withdraw({
        method: isRedeemMethodForWithdrawRequest ? "redeem" : "withdraw",
        chainId: poolChainId,
        poolAddress,
        amount: (isRedeemMethodForWithdrawRequest
          ? userWithdrawRequest.shares
          : userWithdrawRequest.assets
        ).toString(),
      });
    } else {
      await withdraw({
        method,
        chainId: poolChainId,
        poolAddress,
        amount: denormalizeValue(
          amount,
          method === "withdraw" ? assetToken?.decimals : poolToken?.decimals
        ).toFixed(),
      });

      setAmount("");
    }

    refetchAll();
  }, [
    refetchAll,
    poolChainId,
    poolAddress,
    amount,
    method,
    assetToken?.decimals,
    poolToken?.decimals,
    userWithdrawRequest,
    hasWithdrawDelay,
  ]);

  const isAmountEmpty = new BigNumber(amount || 0).isZero();

  const normalizedUserAssetTokenBalanceOnPool = normalizeValue(
    new BigNumber(userPoolTokenBalance || 0).div(assetTokenToPoolTokenRate),
    assetToken?.decimals
  ).decimalPlaces(assetToken?.decimals || 0, BigNumber.ROUND_DOWN);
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
        ).decimalPlaces(poolToken?.decimals || 0, BigNumber.ROUND_UP)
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

  const normalizedWithdrawRequestPoolTokenAmount =
    isRedeemMethodForWithdrawRequest
      ? normalizeValue(userWithdrawRequest.shares, poolToken?.decimals)
      : normalizeValue(
          new BigNumber(userWithdrawRequest?.assets || 0).times(
            assetTokenToPoolTokenRate
          ),
          poolToken?.decimals
        ).decimalPlaces(poolToken?.decimals || 0, BigNumber.ROUND_UP);

  const normalizedWithdrawRequestAssetTokenAmount =
    isRedeemMethodForWithdrawRequest
      ? normalizeValue(
          new BigNumber(userWithdrawRequest.shares).div(
            assetTokenToPoolTokenRate
          ),
          assetToken?.decimals
        ).decimalPlaces(assetToken?.decimals || 0, BigNumber.ROUND_DOWN)
      : normalizeValue(userWithdrawRequest?.assets, assetToken?.decimals);

  const now = dayjs().unix();
  const isWithdrawRequestInProgress =
    !!userWithdrawRequest && now < Number(userWithdrawRequest.delayedAt);
  const withdrawAvailableIn = dayjs.duration({
    seconds: Math.max(Number(userWithdrawRequest?.delayedAt || 0) - now, 0),
  });
  const withdrawDelayDuration = dayjs.duration({
    seconds: Number(withdrawDelay || 0),
  });

  const withdrawStartDate = useMemo(
    () => dayjs.unix(Number(userWithdrawRequest?.delayedAt || 0)),
    [userWithdrawRequest]
  );

  const withdrawEndDate = useMemo(
    () =>
      Number(withdrawRequestExpiration || 0) > 0
        ? withdrawStartDate.add(
            Number(withdrawRequestExpiration || 0),
            "seconds"
          )
        : undefined,
    [withdrawStartDate, withdrawRequestExpiration]
  );

  const withdrawRequestExpirationDuration = dayjs.duration({
    seconds: Number(withdrawRequestExpiration || 0),
  });

  const withdrawRequestExpiredIn = dayjs.duration({
    seconds: Math.max((withdrawEndDate?.unix() || 0) - now, 0),
  });

  const isWithdrawRequestExpired =
    userWithdrawRequest && withdrawEndDate && now > withdrawEndDate.unix();
  const isWithdrawAvailable =
    userWithdrawRequest &&
    !isWithdrawRequestInProgress &&
    !isWithdrawRequestExpired;

  const isIntervalActive =
    isWithdrawRequestInProgress ||
    (!!userWithdrawRequest &&
      !!withdrawEndDate &&
      now <= withdrawEndDate.unix());

  useInterval(300, isIntervalActive);

  const [openedSections, setOpenedSections] = useState<string[]>([
    isWithdrawAvailable || isWithdrawRequestInProgress
      ? Section.Withdraw
      : Section.CreateWithdrawRequest,
  ]);

  useEffect(() => {
    setOpenedSections([
      isWithdrawAvailable || isWithdrawRequestInProgress
        ? Section.Withdraw
        : Section.CreateWithdrawRequest,
    ]);
  }, [userWithdrawRequest]);

  const withdrawBlock = (
    <>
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
          labelRight={
            <>
              Balance:{" "}
              <FormattedNumber
                value={
                  method === "withdraw"
                    ? normalizedUserAssetTokenBalanceOnPool
                    : normalizedUserPoolTokenBalance
                }
                suffix={` ${(method === "withdraw" ? assetToken : poolToken)?.symbol}`}
                isCompact
              />
            </>
          }
          disabled={isWithdrawInProgress}
        />
      </div>
      <div className="flex gap-2">
        {method === "withdraw" ? (
          <>
            <Label>Send:</Label>
            <FormattedNumber
              value={normalizedWithdrawPoolTokenAmount}
              suffix={poolToken?.symbol && ` ${poolToken.symbol}`}
            />
          </>
        ) : (
          <>
            <Label>Receive:</Label>
            <FormattedNumber
              value={normalizedWithdrawAssetTokenAmount}
              suffix={assetToken?.symbol && ` ${assetToken.symbol}`}
            />
          </>
        )}
      </div>
    </>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="mb-2">
        <PoolInfo poolData={poolData} />
      </div>
      {hasWithdrawDelay ? (
        <Accordion
          type="multiple"
          className="w-full"
          value={openedSections}
          onValueChange={setOpenedSections}
        >
          <AccordionItem value={Section.CreateWithdrawRequest}>
            <AccordionTrigger>
              <div>
                Step 1. Request withdrawal
                <div className="font-normal text-xs text-muted-foreground">
                  Withdrawals have{" "}
                  <span className="font-medium">
                    {formatDuration(withdrawDelayDuration)}
                  </span>{" "}
                  delay before supplied capital can be released.
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="flex flex-col gap-4 text-balance mt-2">
              {withdrawBlock}
              <div className="flex gap-2 justify-end">
                <Button
                  disabled={isCreateWithdrawRequestInProgress || isAmountEmpty}
                  onClick={handleCreateWithdrawRequest}
                >
                  {isCreateWithdrawRequestInProgress && <Spinner />}
                  Create withdraw request
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value={Section.Withdraw}>
            <AccordionTrigger>
              <div>
                Step 2. Withdraw
                {isWithdrawRequestExpired && (
                  <div className="font-normal text-xs text-muted-foreground">
                    Your previous withdrawal request has expired.
                  </div>
                )}
                {!userWithdrawRequest && (
                  <div className="font-normal text-xs text-muted-foreground">
                    Please, create a new withdrawal request first.
                    {Number(withdrawRequestExpiration || 0) > 0 && (
                      <>
                        {" "}
                        The withdrawal period is{" "}
                        <span className="font-medium">
                          {formatDuration(withdrawRequestExpirationDuration)}
                        </span>
                        .
                      </>
                    )}
                  </div>
                )}
                {userWithdrawRequest && isWithdrawRequestInProgress && (
                  <div className="font-normal text-xs text-muted-foreground">
                    Withdrawal is available in{" "}
                    <span className="font-medium">
                      {formatDuration(withdrawAvailableIn)}
                    </span>{" "}
                    (from {withdrawStartDate.format("DD/MM/YYYY HH:mm:ss")}
                    {withdrawEndDate
                      ? ` till ${withdrawEndDate.format("DD/MM/YYYY HH:mm:ss")}`
                      : ""}
                    )
                  </div>
                )}
              </div>
            </AccordionTrigger>
            <AccordionContent className="flex flex-col gap-4 text-balance mt-2">
              {userWithdrawRequest ? (
                <Card className="py-4 relative">
                  <Badge
                    variant="outline"
                    className={cn(
                      "absolute top-2 right-2",
                      isWithdrawRequestExpired && "border-red-500 text-red-500",
                      isWithdrawAvailable && "border-green-500 text-green-500",
                      isWithdrawRequestInProgress &&
                        "border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-950/30 dark:text-yellow-200"
                    )}
                  >
                    {isWithdrawAvailable && "Active"}
                    {isWithdrawRequestExpired && "Expired"}
                    {isWithdrawRequestInProgress && (
                      <>
                        Available in:{" "}
                        <span className="font-medium">
                          {formatDuration(withdrawAvailableIn)}
                        </span>
                      </>
                    )}
                  </Badge>
                  <CardHeader className="px-4">
                    <CardTitle>Withdrawal request</CardTitle>
                    <CardDescription className="text-card-foreground">
                      <div className="flex flex-col">
                        <div className="flex gap-2">
                          <Label>Send:</Label>
                          <FormattedNumber
                            value={normalizedWithdrawRequestPoolTokenAmount}
                            suffix={poolToken?.symbol && ` ${poolToken.symbol}`}
                          />
                        </div>
                        <div className="flex gap-2">
                          <Label>Receive:</Label>
                          <FormattedNumber
                            value={normalizedWithdrawRequestAssetTokenAmount}
                            suffix={
                              assetToken?.symbol && ` ${assetToken.symbol}`
                            }
                          />
                        </div>
                      </div>
                    </CardDescription>
                  </CardHeader>
                </Card>
              ) : (
                <Card className="py-4">
                  <CardContent className="px-4 text-muted-foreground">
                    Withdrawal request has not been created.
                  </CardContent>
                </Card>
              )}
              {userWithdrawRequest &&
                withdrawEndDate &&
                !isWithdrawRequestExpired && (
                  <Alert variant="warning">
                    <AlertCircleIcon />
                    <AlertDescription className="text-wrap">
                      <p>
                        <span className="font-medium">IMPORTANT:</span> The
                        withdrawal period is{" "}
                        <span className="font-medium">
                          {formatDuration(withdrawRequestExpirationDuration)}
                        </span>
                        .
                        {isWithdrawAvailable && (
                          <>
                            {" "}
                            Make sure you finish the withdrawal within{" "}
                            <span className="font-medium">
                              {formatDuration(withdrawRequestExpiredIn)}
                            </span>
                            .
                          </>
                        )}{" "}
                        If you don't withdraw between{" "}
                        <span className="font-medium">
                          {withdrawStartDate.format("DD/MM/YYYY HH:mm:ss")}
                        </span>{" "}
                        and{" "}
                        <span className="font-medium">
                          {withdrawEndDate.format("DD/MM/YYYY HH:mm:ss")}
                        </span>
                        , your withdrawal request will expire and you will have
                        to create a new withdrawal request.
                      </p>
                    </AlertDescription>
                  </Alert>
                )}
              {userWithdrawRequest &&
                withdrawEndDate &&
                isWithdrawRequestExpired && (
                  <Alert variant="destructive">
                    <AlertCircleIcon />
                    <AlertTitle>
                      Your previous withdrawal request has expired.
                    </AlertTitle>
                    <AlertDescription className="text-wrap">
                      <p>
                        The withdrawal period is{" "}
                        <span className="font-medium">
                          {formatDuration(withdrawRequestExpirationDuration)}
                        </span>
                        . Your last request expired on{" "}
                        <span className="font-medium">
                          {withdrawEndDate.format("DD/MM/YYYY HH:mm:ss")}
                        </span>
                        . Please submit a new withdrawal request to proceed.
                      </p>
                    </AlertDescription>
                  </Alert>
                )}
              <div className="flex gap-2 justify-end">
                <Button
                  disabled={isWithdrawInProgress || !isWithdrawAvailable}
                  onClick={handleWithdraw}
                >
                  {isWithdrawInProgress && <Spinner />}
                  Withdraw
                </Button>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      ) : (
        <>
          {withdrawBlock}
          <div className="flex gap-2 justify-end">
            <Button
              disabled={isWithdrawInProgress || isAmountEmpty}
              onClick={handleWithdraw}
            >
              {isWithdrawInProgress && <Spinner />}
              Withdraw
            </Button>
          </div>
        </>
      )}
    </div>
  );
};
