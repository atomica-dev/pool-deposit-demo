import { useCallback, useEffect, useMemo } from "react";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import { erc20Abi } from "viem";
import { BigNumber } from "bignumber.js";

import { PoolV2Abi } from "@/abi/PoolV2Abi";

// const poolChainId = 11155111;
// const poolAddress =
//   "0xdcccaf67a0da483a18b9db0a0411e5dbf4703fd3" as `0x${string}`;

const poolChainId = 137;
const poolAddress =
  "0x9223bcf9b21c46e1376db3bcec9284c584448ca5" as `0x${string}`;

export const usePoolData = () => {
  const { address: currentAccount } = useAccount();

  const { data: poolData, refetch: refetchPoolData } = useReadContracts({
    contracts: [
      {
        chainId: poolChainId,
        address: poolAddress,
        abi: PoolV2Abi,
        functionName: "asset",
      },
      {
        chainId: poolChainId,
        address: poolAddress,
        abi: PoolV2Abi,
        functionName: "totalSupply",
      },
      {
        chainId: poolChainId,
        address: poolAddress,
        abi: PoolV2Abi,
        functionName: "totalAssets",
      },
      {
        chainId: poolChainId,
        address: poolAddress,
        abi: PoolV2Abi,
        functionName: "decimals",
      },
    ],
    allowFailure: false,
    query: {
      enabled: !!poolAddress,
    },
  });

  const { data: userPoolTokenBalance, refetch: refetchUserPoolTokenBalance } =
    useReadContract({
      chainId: poolChainId,
      address: poolAddress,
      abi: PoolV2Abi,
      functionName: "balanceOf",
      args: currentAccount && [currentAccount],

      query: {
        enabled: !!currentAccount,
      },
    });

  const [
    assetTokenAddress,
    poolTotalSupply,
    poolTotalAssets,
    poolTokenDecimals = 0,
  ] = poolData || [];

  const { data: assetTokenData, refetch: refetchAssetTokenData } =
    useReadContracts({
      contracts: [
        {
          chainId: poolChainId,
          address: assetTokenAddress,
          abi: erc20Abi,
          functionName: "symbol",
        },
        {
          chainId: poolChainId,
          address: assetTokenAddress,
          abi: erc20Abi,
          functionName: "decimals",
        },
      ],
      allowFailure: false,
      query: {
        enabled: !!assetTokenAddress,
      },
    });

  const { data: userAssetTokenBalance, refetch: refetchUserAssetTokenBalance } =
    useReadContract({
      chainId: poolChainId,
      address: assetTokenAddress,
      abi: PoolV2Abi,
      functionName: "balanceOf",
      args: currentAccount && [currentAccount],

      query: {
        enabled: !!assetTokenAddress && !!currentAccount,
      },
    });

  const [assetTokenSymbol, assetTokenDecimals = 0] = assetTokenData || [];

  const poolToken = useMemo(
    () =>
      poolTokenDecimals
        ? { symbol: "LP tokens", decimals: poolTokenDecimals }
        : undefined,
    [poolTokenDecimals]
  );

  const assetToken = useMemo(
    () =>
      assetTokenAddress && assetTokenSymbol && assetTokenDecimals
        ? {
            address: assetTokenAddress,
            symbol: assetTokenSymbol,
            decimals: assetTokenDecimals,
          }
        : undefined,
    [assetTokenAddress, assetTokenSymbol, assetTokenDecimals]
  );

  const assetTokenToPoolTokenRate = new BigNumber(poolTotalSupply || 0)
    .plus(1)
    .div(new BigNumber(poolTotalAssets || 0).plus(1));

  const refetchAll = useCallback(() => {
    refetchPoolData();
    refetchAssetTokenData();
    refetchUserPoolTokenBalance();
    refetchUserAssetTokenBalance();
  }, [
    refetchPoolData,
    refetchAssetTokenData,
    refetchUserPoolTokenBalance,
    refetchUserAssetTokenBalance,
  ]);

  useEffect(() => {
    refetchAll();
  }, [currentAccount]);

  return {
    poolAddress,
    poolChainId,
    assetToken,
    poolToken,
    poolTotalAssets,
    poolTotalSupply,
    userPoolTokenBalance,
    userAssetTokenBalance,
    assetTokenToPoolTokenRate,
    refetchAll,
  };
};

export type IUsePoolData = ReturnType<typeof usePoolData>;
