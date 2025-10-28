import { useCallback, useEffect, useMemo } from "react";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import { erc20Abi } from "viem";
import { BigNumber } from "bignumber.js";

import { uniq } from "@/lib/utils";
import { PoolV2Abi } from "@/abi/PoolV2Abi";

// const poolChainId = 11155111;
// Sepolia pool without delay
// const poolAddress =
//   "0xdcccaf67a0da483a18b9db0a0411e5dbf4703fd3" as `0x${string}`;

// Sepolia pool with delay
// const poolAddress =
//   "0xb1dcdb5323c53ebfa6fb2c4471386f5fdef6b293" as `0x${string}`;

// Sepolia pool with delay and withdrawRequestExpiration
// const poolAddress =
//   "0x787d57e4a28eaa7a7795d34005345289635cfdef" as `0x${string}`;

const poolChainId = 137;
// Polygon pool without delay
// const poolAddress =
//   "0x9223bcf9b21c46e1376db3bcec9284c584448ca5" as `0x${string}`;

// Polygon pool with delay
const poolAddress =
  "0x4ce774d636103b3100b2997fc79a28f6754b9d1f" as `0x${string}`;

type TokenInfo = {
  address: `0x${string}`;
  symbol: string;
  name: string;
  decimals: number;
};

function useTokenInfoMap(chainId: number, tokenAddresses: string[]) {
  const contracts = useMemo(() => {
    return tokenAddresses.flatMap((address) => [
      {
        address: address as `0x${string}`,
        abi: erc20Abi,
        functionName: "symbol",
        chainId,
      },
      {
        address: address as `0x${string}`,
        abi: erc20Abi,
        functionName: "name",
        chainId,
      },
      {
        address: address as `0x${string}`,
        abi: erc20Abi,
        functionName: "decimals",
        chainId,
      },
    ]);
  }, [chainId, tokenAddresses]);

  const { data, isLoading, isError } = useReadContracts({
    contracts,
    allowFailure: true,
    query: {
      enabled: tokenAddresses.length > 0,
    },
  });

  const tokenMap = useMemo(() => {
    const map = new Map<string, TokenInfo>();
    if (!data) return map;

    for (let i = 0; i < tokenAddresses.length; i++) {
      const baseIndex = i * 3;
      const symbol = data[baseIndex]?.result as string | undefined;
      const name = data[baseIndex + 1]?.result as string | undefined;
      const decimals = data[baseIndex + 2]?.result as number | undefined;
      const address = tokenAddresses[i].toLowerCase() as `0x${string}`;

      if (symbol && name && decimals !== undefined) {
        map.set(address, { address, symbol, name, decimals });
      }
    }

    return map;
  }, [data, tokenAddresses]);

  return { tokenMap, isLoading, isError };
}

function usePoolRewardsMap({
  chainId,
  poolAddress,
  currentAccount,
  inflowStreamsCount,
  maxInflowDropTokens,
}: {
  chainId: number;
  poolAddress: string;
  currentAccount: string | undefined;
  inflowStreamsCount: bigint | undefined;
  maxInflowDropTokens: bigint | undefined;
}) {
  const { data: inflowStreams } = useReadContracts<
    any,
    false,
    any,
    [unknown, string][]
  >({
    contracts: useMemo(
      () =>
        Array.from({ length: Number(inflowStreamsCount || 0) }).map(
          (_, index) => ({
            chainId,
            address: poolAddress,
            abi: PoolV2Abi,
            functionName: "inflowStreams",
            args: [BigInt(index + 1)],
          })
        ),
      [chainId, poolAddress, inflowStreamsCount]
    ),
    allowFailure: false,
    query: {
      enabled: !!poolAddress && !!inflowStreamsCount && inflowStreamsCount > 0,
    },
  });

  const {
    data: inflowStreamEarnings,
    refetch: refetchInflowStreamEarningsData,
  } = useReadContracts<any, false, any, bigint[]>({
    contracts: useMemo(
      () =>
        Array.from({ length: Number(inflowStreamsCount || 0) }).map(
          (_, index) => ({
            chainId,
            address: poolAddress,
            abi: PoolV2Abi,
            functionName: "earned",
            args: currentAccount && [BigInt(index + 1), currentAccount],
          })
        ),
      [chainId, poolAddress, currentAccount, inflowStreamsCount]
    ),
    allowFailure: false,
    query: {
      enabled:
        !!poolAddress &&
        !!currentAccount &&
        !!inflowStreamsCount &&
        inflowStreamsCount > 0,
    },
  });

  const inflowStreamTokenAddresses = useMemo(
    () => uniq((inflowStreams || []).map(([, address]) => address)),
    [inflowStreams]
  );

  const inflowStreamEarningsMap = useMemo(
    () =>
      (inflowStreamEarnings || []).reduce((acc, inflowStreamEarning, index) => {
        const [, inflowStreamTokenAddress] = inflowStreams?.[index] || [];
        if (inflowStreamEarning > 0 && inflowStreamTokenAddress) {
          acc.set(
            inflowStreamTokenAddress.toLowerCase(),
            (acc.get(inflowStreamTokenAddress.toLowerCase()) || 0n) +
              inflowStreamEarning
          );
        }
        return acc;
      }, new Map<string, bigint>()),
    [inflowStreams, inflowStreamEarnings]
  );

  const { data: inflowDrops } = useReadContracts<
    any,
    true,
    any,
    (
      | {
          result: string;
          status: "success";
        }
      | {
          result?: undefined;
          status: "failure";
        }
    )[]
  >({
    contracts: Array.from({ length: Number(maxInflowDropTokens || 0) }).map(
      (_, index) => ({
        chainId,
        address: poolAddress,
        abi: PoolV2Abi,
        functionName: "inflowDropTokens",
        args: [BigInt(index)],
      })
    ),
    query: {
      enabled:
        !!poolAddress && !!maxInflowDropTokens && maxInflowDropTokens > 0,
    },
  });

  const inflowDropTokenAddresses = useMemo(
    () =>
      (inflowDrops || [])
        .map(({ status, result }) => (status === "success" ? result : ""))
        .filter(Boolean),
    [inflowDrops]
  );

  const { data: inflowDropEarnings, refetch: refetchInflowDropEarningsData } =
    useReadContracts<any, false, any, bigint[]>({
      contracts: useMemo(
        () =>
          inflowDropTokenAddresses.map((inflowDropTokenAddress) => ({
            chainId,
            address: poolAddress,
            abi: PoolV2Abi,
            functionName: "accumulatedInflowDrop",
            args: currentAccount && [currentAccount, inflowDropTokenAddress],
          })),
        [chainId, poolAddress, currentAccount, inflowDropTokenAddresses]
      ),
      allowFailure: false,
      query: {
        enabled:
          !!poolAddress &&
          !!currentAccount &&
          inflowDropTokenAddresses.length > 0,
      },
    });

  const inflowDropEarningsMap = useMemo(
    () =>
      (inflowDropEarnings || []).reduce((acc, inflowDropEarning, index) => {
        const inflowDropTokenAddress = inflowDropTokenAddresses[index];
        if (inflowDropEarning > 0 && inflowDropTokenAddress) {
          acc.set(
            inflowDropTokenAddress.toLowerCase(),
            (acc.get(inflowDropTokenAddress.toLowerCase()) || 0n) +
              inflowDropEarning
          );
        }
        return acc;
      }, new Map<string, bigint>()),
    [inflowDrops, inflowDropEarnings]
  );

  const hasClaimableInflowDrops = inflowDropEarningsMap.size > 0;

  const claimableRewardIds = (inflowStreamEarnings || [])
    .map((earned, index) => (earned > 0 ? `${index + 1}` : ""))
    .filter(Boolean);

  const uniqRewardTokenAddresses = useMemo(
    () => uniq([...inflowStreamTokenAddresses, ...inflowDropTokenAddresses]),
    [inflowStreamTokenAddresses, inflowDropTokenAddresses]
  );

  const rewardEarningsMap = useMemo(() => {
    const earningsMap = new Map(inflowStreamEarningsMap);

    inflowDropEarningsMap.forEach((earning, token) => {
      earningsMap.set(token, (earningsMap.get(token) || 0n) + earning);
    });

    return earningsMap;
  }, [inflowStreamEarningsMap, inflowDropEarningsMap]);

  const refetch = useCallback(() => {
    refetchInflowStreamEarningsData();
    refetchInflowDropEarningsData();
  }, [refetchInflowStreamEarningsData, refetchInflowDropEarningsData]);

  return {
    rewardEarningsMap,
    uniqRewardTokenAddresses,
    hasClaimableInflowDrops,
    claimableRewardIds,
    refetch,
  };
}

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
      {
        chainId: poolChainId,
        address: poolAddress,
        abi: PoolV2Abi,
        functionName: "activePhase",
      },
      {
        chainId: poolChainId,
        address: poolAddress,
        abi: PoolV2Abi,
        functionName: "withdrawRequestExpiration",
      },
      {
        chainId: poolChainId,
        address: poolAddress,
        abi: PoolV2Abi,
        functionName: "inflowStreamIdInc",
      },
      {
        chainId: poolChainId,
        address: poolAddress,
        abi: PoolV2Abi,
        functionName: "maxInflowDropTokens",
      },
    ],
    allowFailure: false,
    query: {
      enabled: !!poolAddress,
    },
  });

  const { data: poolUserData, refetch: refetchPoolUserData } = useReadContracts(
    {
      contracts: [
        {
          chainId: poolChainId,
          address: poolAddress,
          abi: PoolV2Abi,
          functionName: "balanceOf",
          args: currentAccount && [currentAccount],
        },
        {
          chainId: poolChainId,
          address: poolAddress,
          abi: PoolV2Abi,
          functionName: "withdrawRequests",
          args: currentAccount && [currentAccount],
        },
      ],
      allowFailure: false,
      query: {
        enabled: !!poolAddress && !!currentAccount,
      },
    }
  );

  const [
    assetTokenAddress,
    poolTotalSupply,
    poolTotalAssets,
    poolTokenDecimals = 0,
    activePhaseIndex,
    withdrawRequestExpiration,
    inflowStreamsCount,
    maxInflowDropTokens,
  ] = poolData || [];

  const { data: activePhase } = useReadContract({
    chainId: poolChainId,
    address: poolAddress,
    abi: PoolV2Abi,
    functionName: "phases",
    args: typeof activePhaseIndex === "bigint" ? [activePhaseIndex] : undefined,
    query: {
      enabled: typeof activePhaseIndex === "bigint",
    },
  });

  const [, , , , withdrawDelay, , , isClaimRewardsAllowed] = activePhase || [];

  const {
    rewardEarningsMap,
    uniqRewardTokenAddresses,
    hasClaimableInflowDrops,
    claimableRewardIds,
    refetch: refetchPoolRewardsData,
  } = usePoolRewardsMap({
    chainId: poolChainId,
    poolAddress,
    currentAccount,
    inflowStreamsCount,
    maxInflowDropTokens,
  });

  const uniqTokenAddresses = useMemo(
    () =>
      uniq(
        [assetTokenAddress || "", ...uniqRewardTokenAddresses].filter(Boolean)
      ),
    [assetTokenAddress, uniqRewardTokenAddresses]
  );

  const { tokenMap } = useTokenInfoMap(poolChainId, uniqTokenAddresses);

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

  const poolToken = useMemo(
    () =>
      poolTokenDecimals
        ? { symbol: "LP tokens", decimals: poolTokenDecimals }
        : undefined,
    [poolTokenDecimals]
  );

  const assetToken =
    assetTokenAddress && tokenMap.get(assetTokenAddress.toLowerCase());

  const [userPoolTokenBalance, withdrawRequest] = poolUserData || [];

  const userWithdrawRequest = useMemo(
    () =>
      withdrawRequest && (withdrawRequest[0] > 0 || withdrawRequest[1] > 0)
        ? {
            assets: withdrawRequest[0],
            shares: withdrawRequest[1],
            delayedAt: withdrawRequest[2],
          }
        : undefined,
    [withdrawRequest]
  );

  const assetTokenToPoolTokenRate = new BigNumber(poolTotalSupply || 0)
    .plus(1)
    .div(new BigNumber(poolTotalAssets || 0).plus(1));

  const refetchAll = useCallback(() => {
    refetchPoolData();
    refetchPoolUserData();
    refetchUserAssetTokenBalance();
    refetchPoolRewardsData();
  }, [
    refetchPoolData,
    refetchPoolUserData,
    refetchUserAssetTokenBalance,
    refetchPoolRewardsData,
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
    withdrawDelay,
    withdrawRequestExpiration,
    userPoolTokenBalance,
    userAssetTokenBalance,
    userWithdrawRequest,
    assetTokenToPoolTokenRate,
    tokenMap,
    rewardEarningsMap,
    hasClaimableInflowDrops,
    claimableRewardIds,
    isClaimRewardsAllowed,
    refetchAll,
  };
};

export type IUsePoolData = ReturnType<typeof usePoolData>;
