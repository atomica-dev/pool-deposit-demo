import { useCallback, type FC } from "react";
import { CircleAlert } from "lucide-react";

import { type IUsePoolData } from "@/hooks/usePoolData";
import { useClaimRewards } from "@/hooks/useClaimRewards";
import { cutAddress, normalizeValue } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FormattedNumber } from "@/components/FormattedNumber";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Spinner } from "@/components/ui/spinner";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface IRewardsModalProps {
  poolData: IUsePoolData;
  onOpenChange?: (open: boolean) => void;
  onSuccess?: () => void;
}

export const RewardsModa: FC<IRewardsModalProps> = ({
  poolData,
  onOpenChange,
  onSuccess,
}) => {
  const {
    poolAddress,
    poolChainId,
    hasClaimableInflowDrops,
    claimableRewardIds,
    isClaimRewardsAllowed,
    tokenMap,
    rewardEarningsMap,
    refetchAll,
  } = poolData;

  const { claimRewards, isInProgress: isClaimRewardsInProgress } =
    useClaimRewards();

  const handleClaimRewards = useCallback(async () => {
    const isSuccess = await claimRewards({
      chainId: poolChainId,
      poolAddress,
      rewardIds: claimableRewardIds,
      hasClaimableInflowDrops,
    });

    refetchAll();

    if (isSuccess && onSuccess) {
      onSuccess();
    }
  }, [
    refetchAll,
    poolChainId,
    poolAddress,
    claimableRewardIds,
    hasClaimableInflowDrops,
  ]);

  const isNothingToClaim =
    !hasClaimableInflowDrops && claimableRewardIds.length === 0;

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Rewards</DialogTitle>
        </DialogHeader>
        <Table>
          {rewardEarningsMap.size === 0 && (
            <TableCaption>No available rewards</TableCaption>
          )}
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Token</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {[...rewardEarningsMap.entries()].map(([tokenAddress, amount]) => {
              const token = tokenMap.get(tokenAddress);
              return (
                <TableRow key={tokenAddress}>
                  <TableCell className="font-medium">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span>{cutAddress(tokenAddress)}</span>
                      </TooltipTrigger>
                      <TooltipContent>{tokenAddress}</TooltipContent>
                    </Tooltip>{" "}
                    ({token?.symbol || "?"})
                  </TableCell>
                  <TableCell className="text-right">
                    <FormattedNumber
                      value={normalizeValue(amount, token?.decimals)}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Close</Button>
          </DialogClose>
          <Button
            onClick={handleClaimRewards}
            disabled={
              isNothingToClaim ||
              !isClaimRewardsAllowed ||
              isClaimRewardsInProgress
            }
          >
            {isClaimRewardsInProgress && <Spinner />}
            Claim
            {hasClaimableInflowDrops && claimableRewardIds.length > 0 && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span>
                    <CircleAlert />
                  </span>
                </TooltipTrigger>
                <TooltipContent
                  onClick={(e) => {
                    e.stopPropagation();
                  }}
                >
                  2 transactions
                </TooltipContent>
              </Tooltip>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
