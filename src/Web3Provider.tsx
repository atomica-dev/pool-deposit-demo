import type { FC, ReactNode } from "react";
import { WagmiProvider, createConfig, http } from "wagmi";
import { polygon, sepolia } from "wagmi/chains";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConnectKitProvider, getDefaultConfig } from "connectkit";

const config = createConfig(
  getDefaultConfig({
    chains: [polygon, sepolia],
    transports: {
      [polygon.id]: http(polygon.rpcUrls.default.http[0]),
      [sepolia.id]: http(sepolia.rpcUrls.default.http[0]),
    },

    appName: "Atomica pool example",
    walletConnectProjectId: "",
  })
);

const queryClient = new QueryClient();

export const Web3Provider: FC<{ children: ReactNode }> = ({ children }) => {
  return (
    <WagmiProvider config={config} initialState={undefined}>
      <QueryClientProvider client={queryClient}>
        <ConnectKitProvider options={{ initialChainId: polygon.id }}>
          {children}
        </ConnectKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
};

declare module "wagmi" {
  interface Register {
    config: typeof config;
  }
}
