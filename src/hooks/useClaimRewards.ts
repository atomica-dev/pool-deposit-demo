import { useCallback, useState } from "react";
import { useWriteContract, useAccount, useConfig } from "wagmi";
import { waitForTransactionReceipt } from "@wagmi/core";
import { PoolV2Abi } from "@/abi/PoolV2Abi";

interface ClaimRewardsConfig {
  chainId: number;
  poolAddress: string;
  rewardIds: string[];
  hasClaimableInflowDrops: boolean;
}

export const useClaimRewards = () => {
  const { address: currentAccount } = useAccount();
  const wagmiConfig = useConfig();
  const { writeContractAsync } = useWriteContract();
  const [isInProgress, setIsInProgress] = useState(false);

  const claimRewards = useCallback(
    async ({
      chainId,
      poolAddress,
      rewardIds,
      hasClaimableInflowDrops,
    }: ClaimRewardsConfig) => {
      try {
        if (
          !currentAccount ||
          (!hasClaimableInflowDrops && rewardIds.length === 0)
        ) {
          return false;
        }

        setIsInProgress(true);

        let resultHash: `0x${string}` | undefined;

        if (hasClaimableInflowDrops) {
          resultHash = await writeContractAsync({
            chainId,
            address: poolAddress as `0x${string}`,
            abi: PoolV2Abi,
            functionName: "claimAllInflowDrops",
            args: [currentAccount, currentAccount],
          });
        }

        if (rewardIds.length > 0) {
          resultHash = await writeContractAsync({
            chainId,
            address: poolAddress as `0x${string}`,
            abi: PoolV2Abi,
            functionName: "claimSelectedInflowStreams",
            args: [
              rewardIds.map((id) => BigInt(id)),
              currentAccount,
              currentAccount,
            ],
          });
        }

        if (resultHash) {
          await waitForTransactionReceipt(wagmiConfig, {
            chainId,
            hash: resultHash,
            confirmations: 1,
          });
        }

        setIsInProgress(false);

        return true;
      } catch (error) {
        setIsInProgress(false);
        return false;
      }
    },
    [writeContractAsync, currentAccount, wagmiConfig]
  );

  return {
    claimRewards,
    isInProgress,
  };
};
