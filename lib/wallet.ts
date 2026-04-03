"use client";

import { BrowserProvider, ethers } from "ethers";
import type { ParsedPayment } from "@/lib/types";

declare global {
  interface Window {
    ethereum?: {
      isMetaMask?: boolean;
      request: (args: { method: string; params?: unknown[] | object }) => Promise<unknown>;
      on?: (event: string, listener: (...args: unknown[]) => void) => void;
      removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
    };
  }
}

const SEPOLIA_NETWORK = {
  chainId: "0xaa36a7",
  chainName: "Sepolia",
  nativeCurrency: {
    name: "Sepolia ETH",
    symbol: "ETH",
    decimals: 18,
  },
  rpcUrls: ["https://rpc.sepolia.org"],
  blockExplorerUrls: ["https://sepolia.etherscan.io"],
};

function getEthereumProvider() {
  if (typeof window === "undefined" || !window.ethereum) {
    throw new Error("Ethereum provider not found. Please install MetaMask.");
  }

  return window.ethereum;
}

export async function getWalletSnapshot() {
  if (typeof window === "undefined" || !window.ethereum) {
    return {
      isInstalled: false,
      address: null,
      chainId: null,
    };
  }

  const provider = getEthereumProvider();
  const [accounts, chainIdHex] = await Promise.all([
    provider.request({ method: "eth_accounts" }) as Promise<string[]>,
    provider.request({ method: "eth_chainId" }) as Promise<string>,
  ]);

  return {
    isInstalled: true,
    address: accounts[0] ?? null,
    chainId: chainIdHex ? parseInt(chainIdHex, 16) : null,
  };
}

export async function connectWallet() {
  const provider = getEthereumProvider();
  await provider.request({ method: "eth_requestAccounts" });
  return getWalletSnapshot();
}

export async function ensureSepoliaNetwork() {
  const provider = getEthereumProvider();

  try {
    await provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: SEPOLIA_NETWORK.chainId }],
    });
  } catch (error) {
    const shouldAddNetwork =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      Number(error.code) === 4902;

    if (!shouldAddNetwork) {
      throw error;
    }

    await provider.request({
      method: "wallet_addEthereumChain",
      params: [SEPOLIA_NETWORK],
    });
  }

  return getWalletSnapshot();
}

export async function sendEthTransaction(parsed: ParsedPayment) {
  if (!ethers.isAddress(parsed.address)) {
    throw new Error("Invalid address supplied.");
  }

  const provider = new BrowserProvider(getEthereumProvider());
  const signer = await provider.getSigner();

  return signer.sendTransaction({
    to: parsed.address,
    value: ethers.parseEther(parsed.amount),
  });
}

export async function getWalletBalance(address: string) {
  if (!ethers.isAddress(address)) {
    throw new Error("Invalid address supplied.");
  }

  const provider = new BrowserProvider(getEthereumProvider());
  const balance = await provider.getBalance(address);
  return ethers.formatEther(balance);
}

export async function estimateEthTransferFee() {
  const provider = new BrowserProvider(getEthereumProvider());
  const feeData = await provider.getFeeData();
  const gasPrice = feeData.maxFeePerGas ?? feeData.gasPrice;

  if (!gasPrice) {
    return null;
  }

  const transferGasLimit = BigInt(21_000);
  return ethers.formatEther(gasPrice * transferGasLimit);
}

export function listenToWalletEvents(callback: () => void | Promise<void>) {
  if (typeof window === "undefined" || !window.ethereum?.on || !window.ethereum.removeListener) {
    return () => undefined;
  }

  const handleAccountsChanged = () => {
    void callback();
  };

  const handleChainChanged = () => {
    void callback();
  };

  window.ethereum.on("accountsChanged", handleAccountsChanged);
  window.ethereum.on("chainChanged", handleChainChanged);

  return () => {
    window.ethereum?.removeListener?.("accountsChanged", handleAccountsChanged);
    window.ethereum?.removeListener?.("chainChanged", handleChainChanged);
  };
}
