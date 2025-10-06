import { useCallback, useState } from "react";
import { useWriteContract, useAccount, useConfig } from "wagmi";
import { waitForTransactionReceipt } from "@wagmi/core";
import { PoolV2Abi } from "@/abi/PoolV2Abi";

interface WithdrawConfig {
  method: "withdraw" | "redeem";
  chainId: number;
  poolAddress: string;
  amount: string;
}

export const useWithdraw = () => {
  const { address: currentAccount } = useAccount();
  const wagmiConfig = useConfig();
  const { writeContractAsync } = useWriteContract();
  const [isInProgress, setIsInProgress] = useState(false);

  const withdraw = useCallback(
    async ({ method, chainId, poolAddress, amount }: WithdrawConfig) => {
      try {
        if (!currentAccount) {
          return;
        }

        setIsInProgress(true);

        const resultHash =
          method === "withdraw"
            ? await writeContractAsync({
                chainId,
                address: poolAddress as `0x${string}`,
                abi: PoolV2Abi,
                functionName: "withdraw",
                args: [BigInt(amount), currentAccount, currentAccount],
              })
            : await writeContractAsync({
                chainId,
                address: poolAddress as `0x${string}`,
                abi: PoolV2Abi,
                functionName: "redeem",
                args: [BigInt(amount), currentAccount, currentAccount],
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
    withdraw,
    isInProgress,
  };
};
