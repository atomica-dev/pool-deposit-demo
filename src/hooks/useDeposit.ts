import { useCallback, useState } from "react";
import { useWriteContract, useAccount, useConfig } from "wagmi";
import { waitForTransactionReceipt } from "@wagmi/core";
import { PoolV2Abi } from "@/abi/PoolV2Abi";

interface DepositConfig {
  chainId: number;
  poolAddress: string;
  amount: string;
}

export const useDeposit = () => {
  const { address: currentAccount } = useAccount();
  const wagmiConfig = useConfig();
  const { writeContractAsync } = useWriteContract();
  const [isInProgress, setIsInProgress] = useState(false);

  const deposit = useCallback(
    async ({ chainId, poolAddress, amount }: DepositConfig) => {
      try {
        if (!currentAccount) {
          return;
        }

        setIsInProgress(true);

        const resultHash = await writeContractAsync({
          chainId,
          address: poolAddress as `0x${string}`,
          abi: PoolV2Abi,
          functionName: "deposit",
          args: [BigInt(amount), currentAccount],
        });

        await waitForTransactionReceipt(wagmiConfig, {
          chainId,
          hash: resultHash,
          confirmations: 1,
        });

        setIsInProgress(false);

        return;
      } catch (error) {
        setIsInProgress(false);
      }
    },
    [writeContractAsync, currentAccount, wagmiConfig]
  );

  return {
    deposit,
    isInProgress,
  };
};
