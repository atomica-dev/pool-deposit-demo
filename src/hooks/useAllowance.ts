import { useCallback, useEffect, useState } from "react";
import { erc20Abi } from "viem";
import {
  useReadContract,
  useWriteContract,
  useAccount,
  useConfig,
} from "wagmi";
import { waitForTransactionReceipt } from "@wagmi/core";

export const useAllowance = (
  chainId: number,
  tokenAddress: string | undefined,
  spenderAddress: string | undefined,
  ownerAddress?: string
) => {
  const { address: currentAccount } = useAccount();
  const wagmiConfig = useConfig();
  const address = ownerAddress || currentAccount;

  const [allowance, setAllowance] = useState<string>();
  const [isApproving, setIsApproving] = useState(false);

  const { data: currentAllowance, refetch } = useReadContract({
    chainId,
    address: tokenAddress as `0x${string}`,
    abi: erc20Abi,
    functionName: "allowance",
    args: [address as `0x${string}`, spenderAddress as `0x${string}`],
    query: {
      enabled: !!address && !!spenderAddress,
    },
  });
  const { writeContractAsync } = useWriteContract();

  useEffect(() => {
    if (currentAllowance) {
      setAllowance(currentAllowance.toString());
    }
  }, [currentAllowance]);

  const approve = useCallback(
    async (approveAmount: string) => {
      try {
        setIsApproving(true);

        const resultHash = await writeContractAsync({
          address: tokenAddress as `0x${string}`,
          abi: erc20Abi,
          functionName: "approve",
          args: [spenderAddress as `0x${string}`, BigInt(approveAmount)],
        });

        await waitForTransactionReceipt(wagmiConfig, {
          chainId,
          hash: resultHash,
          confirmations: 1,
        });

        setIsApproving(false);
      } catch (error) {
        setIsApproving(false);
      }

      refetch();
    },
    [writeContractAsync, tokenAddress, spenderAddress, refetch, wagmiConfig]
  );

  return {
    allowance,
    approve,
    isApproving,
  };
};
