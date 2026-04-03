"use client";

import { useEffect, useRef, useState } from "react";
import { ChatComposer } from "@/components/chat-composer";
import { ChatMessage } from "@/components/chat-message";
import { HistoryPanel } from "@/components/history-panel";
import { TransactionReview } from "@/components/transaction-review";
import { TryExamples } from "@/components/try-examples";
import {
  buildExplorerUrl,
  formatChainName,
  formatEthValue,
  loadStoredHistory,
  persistHistory,
  shortenAddress,
} from "@/lib/constants";
import type { Message, ParsedPayment, ParseResponse, TransactionHistoryItem } from "@/lib/types";
import {
  connectWallet,
  ensureSepoliaNetwork,
  estimateEthTransferFee,
  getWalletBalance,
  getWalletSnapshot,
  listenToWalletEvents,
  sendEthTransaction,
} from "@/lib/wallet";

type BrowserSpeechRecognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

declare global {
  interface Window {
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
  }
}

type WalletSnapshot = Awaited<ReturnType<typeof getWalletSnapshot>>;

type WalletCommand =
  | "connect-wallet"
  | "switch-to-sepolia"
  | "show-wallet"
  | "check-balance"
  | null;

type TransferDraft = {
  parsed: ParsedPayment;
  parser: "ai" | "fallback";
  warning?: string;
};

const initialMessage: Message = {
  id: "welcome",
  role: "assistant",
  label: "Neural Ledger",
  content:
    "Node online. Connect MetaMask, type a transfer request, and I will prepare a verified draft before the wallet popup appears.",
  timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
};

const commandChips = [
  "connect wallet",
  "switch to sepolia",
  "show wallet",
  "check balance",
];

export function WalletAssistant() {
  const [messages, setMessages] = useState<Message[]>([initialMessage]);
  const [input, setInput] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [wallet, setWallet] = useState<WalletSnapshot>({
    isInstalled: false,
    address: null,
    chainId: null,
  });
  const [hasExplicitWalletConnection, setHasExplicitWalletConnection] = useState(false);
  const [history, setHistory] = useState<TransactionHistoryItem[]>([]);
  const [transferDraft, setTransferDraft] = useState<TransferDraft | null>(null);
  const [feeEstimate, setFeeEstimate] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setHistory(loadStoredHistory());

    void (async () => {
      const snapshot = await getWalletSnapshot();
      setWallet(snapshot);
    })();

    const cleanup = listenToWalletEvents(async () => {
      const snapshot = await getWalletSnapshot();
      setWallet(snapshot);
    });

    return cleanup;
  }, []);

  useEffect(() => {
    const SpeechRecognitionApi =
      typeof window !== "undefined"
        ? (window.SpeechRecognition ?? window.webkitSpeechRecognition)
        : undefined;

    setVoiceSupported(Boolean(SpeechRecognitionApi));

    if (!SpeechRecognitionApi) {
      return;
    }

    const recognition = new SpeechRecognitionApi();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setInput((current) => (current ? `${current} ${transcript}` : transcript));
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onerror = () => {
      setIsListening(false);
      appendMessage("system", "Voice input was interrupted. You can keep typing instead.");
    };

    recognitionRef.current = recognition;
  }, []);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!transferDraft || !wallet.isInstalled) {
      setFeeEstimate(null);
      return;
    }

    let isActive = true;

    void (async () => {
      try {
        const estimate = await estimateEthTransferFee();
        if (isActive) {
          setFeeEstimate(estimate);
        }
      } catch {
        if (isActive) {
          setFeeEstimate(null);
        }
      }
    })();

    return () => {
      isActive = false;
    };
  }, [transferDraft, wallet.isInstalled, wallet.chainId]);

  const appendMessage = (role: Message["role"], content: string, label?: string) => {
    setMessages((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        role,
        label,
        content,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
  };

  const addHistoryItem = (item: TransactionHistoryItem) => {
    setHistory((current) => {
      const next = [item, ...current].slice(0, 5);
      persistHistory(next);
      return next;
    });
  };

  const ensureConnectedWallet = async () => {
    let currentWallet = wallet;

    if (!currentWallet.address || !hasExplicitWalletConnection) {
      appendMessage("system", "Connecting wallet...");
      currentWallet = await connectWallet();
      setWallet(currentWallet);
      setHasExplicitWalletConnection(true);
    }

    return currentWallet;
  };

  const handleWalletConnect = async () => {
    try {
      setIsBusy(true);
      appendMessage("system", "Connecting wallet...");
      const snapshot = wallet.address ? wallet : await connectWallet();
      setWallet(snapshot);
      setHasExplicitWalletConnection(true);
      appendMessage(
        "assistant",
        `Wallet connected: ${shortenAddress(snapshot.address)} on ${formatChainName(snapshot.chainId)}.`,
        "Wallet",
      );
    } catch (error) {
      appendMessage("assistant", getFriendlyError(error), "Wallet error");
    } finally {
      setIsBusy(false);
    }
  };

  const handleSwitchToSepolia = async () => {
    try {
      setIsBusy(true);
      await ensureConnectedWallet();
      appendMessage("system", "Switching network to Sepolia...");
      const snapshot = await ensureSepoliaNetwork();
      setWallet(snapshot);
      appendMessage(
        "assistant",
        `Network ready: ${formatChainName(snapshot.chainId)} for ${shortenAddress(snapshot.address)}.`,
        "Network",
      );
    } catch (error) {
      appendMessage("assistant", getFriendlyError(error), "Network error");
    } finally {
      setIsBusy(false);
    }
  };

  const handleShowWallet = async () => {
    try {
      setIsBusy(true);
      const snapshot = await getWalletSnapshot();
      setWallet(snapshot);

      if (!snapshot.isInstalled) {
        appendMessage("assistant", "MetaMask is not installed in this browser.", "Wallet");
        return;
      }

      if (!snapshot.address || !hasExplicitWalletConnection) {
        appendMessage(
          "assistant",
          snapshot.address
            ? "MetaMask is authorized, but this app session is not connected yet. Type `connect wallet` or click the button."
            : "No wallet is connected yet. Type `connect wallet` or click the button.",
          "Wallet",
        );
        return;
      }

      appendMessage(
        "assistant",
        `Wallet: ${snapshot.address}\nNetwork: ${formatChainName(snapshot.chainId)}.`,
        "Wallet",
      );
    } catch (error) {
      appendMessage("assistant", getFriendlyError(error), "Wallet error");
    } finally {
      setIsBusy(false);
    }
  };

  const handleCheckBalance = async () => {
    try {
      setIsBusy(true);
      const currentWallet = await ensureConnectedWallet();
      const balance = await getWalletBalance(currentWallet.address!);
      appendMessage(
        "assistant",
        `Balance: ${formatEthValue(balance)} ETH on ${formatChainName(currentWallet.chainId)}.`,
        "Balance",
      );
    } catch (error) {
      appendMessage("assistant", getFriendlyError(error), "Balance error");
    } finally {
      setIsBusy(false);
    }
  };

  const handleToggleVoice = () => {
    if (!recognitionRef.current) {
      appendMessage("system", "Voice input is not supported in this browser.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    recognitionRef.current.start();
    setIsListening(true);
  };

  const getWalletCommand = (prompt: string): WalletCommand => {
    const normalized = prompt.trim().toLowerCase();

    if (
      [
        /^connect wallet$/,
        /^connect my wallet$/,
        /^connect metamask$/,
        /^connect my metamask$/,
        /^open wallet$/,
        /^open metamask$/,
        /^link wallet$/,
        /^link metamask$/,
      ].some((pattern) => pattern.test(normalized))
    ) {
      return "connect-wallet";
    }

    if (
      [
        /^switch to sepolia$/,
        /^switch network$/,
        /^switch to sepolia network$/,
        /^change network$/,
        /^change to sepolia$/,
      ].some((pattern) => pattern.test(normalized))
    ) {
      return "switch-to-sepolia";
    }

    if (
      [
        /^show wallet$/,
        /^wallet status$/,
        /^show wallet status$/,
        /^show account$/,
        /^show my wallet$/,
      ].some((pattern) => pattern.test(normalized))
    ) {
      return "show-wallet";
    }

    if (
      [
        /^check balance$/,
        /^show balance$/,
        /^wallet balance$/,
        /^check wallet balance$/,
        /^what is my balance$/,
      ].some((pattern) => pattern.test(normalized))
    ) {
      return "check-balance";
    }

    return null;
  };

  const handleWalletCommand = async (walletCommand: WalletCommand) => {
    if (walletCommand === "connect-wallet") {
      await handleWalletConnect();
      return true;
    }

    if (walletCommand === "switch-to-sepolia") {
      await handleSwitchToSepolia();
      return true;
    }

    if (walletCommand === "show-wallet") {
      await handleShowWallet();
      return true;
    }

    if (walletCommand === "check-balance") {
      await handleCheckBalance();
      return true;
    }

    return false;
  };

  const executeTransfer = async (parsed: ParsedPayment) => {
    try {
      setIsBusy(true);
      let currentWallet = await ensureConnectedWallet();

      if (currentWallet.chainId !== 11155111) {
        appendMessage("system", "Wrong network detected. Switching to Sepolia...");
        currentWallet = await ensureSepoliaNetwork();
        setWallet(currentWallet);
      }

      appendMessage("system", "Awaiting wallet confirmation...");
      const txResponse = await sendEthTransaction(parsed);
      const explorerUrl = buildExplorerUrl(txResponse.hash);

      addHistoryItem({
        id: txResponse.hash,
        amount: parsed.amount,
        currency: parsed.currency,
        address: parsed.address,
        status: "pending",
        hash: txResponse.hash,
        explorerUrl,
      });

      appendMessage(
        "assistant",
        `Transaction sent.\nHash: ${txResponse.hash}\nTrack it on Sepolia Etherscan: ${explorerUrl}`,
        "Pending",
      );

      appendMessage("system", "Transaction pending...");
      await txResponse.wait();
      appendMessage("system", "Transaction confirmed...");

      setHistory((current) => {
        const next = current.map((item) =>
          item.id === txResponse.hash ? { ...item, status: "confirmed" as const } : item,
        );
        persistHistory(next);
        return next;
      });

      appendMessage(
        "assistant",
        `Transaction successful. ${parsed.amount} ${parsed.currency} was sent to ${shortenAddress(parsed.address)}.`,
        "Success",
      );
      setTransferDraft(null);
    } catch (error) {
      const message = getFriendlyError(error);
      appendMessage("assistant", message, "Transaction error");
      addHistoryItem({
        id: crypto.randomUUID(),
        amount: parsed.amount,
        currency: parsed.currency,
        address: parsed.address,
        status: "failed",
        error: message,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmDraft = async () => {
    if (!transferDraft) {
      return;
    }

    await executeTransfer(transferDraft.parsed);
  };

  const handleSend = async () => {
    const prompt = input.trim();

    if (!prompt || isBusy) {
      return;
    }

    setInput("");
    setIsBusy(true);
    appendMessage("user", prompt);

    const walletCommand = getWalletCommand(prompt);
    if (await handleWalletCommand(walletCommand)) {
      return;
    }

    appendMessage("system", "Parsing request...");

    try {
      const response = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: prompt }),
      });

      const payload = (await response.json()) as ParseResponse;

      if (!response.ok || !payload.success) {
        throw new Error(
          "error" in payload ? payload.error : "I couldn't understand that payment request.",
        );
      }

      setTransferDraft({
        parsed: payload.data,
        parser: payload.parser,
        warning: payload.warning,
      });

      appendMessage(
        "assistant",
        `Draft ready: send ${payload.data.amount} ${payload.data.currency} to ${payload.data.address}.${payload.warning ? ` ${payload.warning}` : ""}`,
        payload.parser === "ai" ? "AI parse" : "Fallback parse",
      );
      appendMessage(
        "system",
        "Transfer draft locked. Review the confirm module and press Send Crypto when you are ready.",
        "Draft",
      );
    } catch (error) {
      appendMessage(
        "assistant",
        getFriendlyError(error) ||
          "I couldn't parse that request. Try: Send 0.001 ETH to 0x1234...",
        "Parsing error",
      );
    } finally {
      setIsBusy(false);
    }
  };

  const walletStatusText = !wallet.isInstalled
    ? "Install MetaMask"
    : hasExplicitWalletConnection && wallet.address
      ? shortenAddress(wallet.address)
      : "Connect Wallet";

  return (
    <main className="min-h-screen pb-20">
      <header className="sticky top-0 z-50 border-b border-[rgba(59,73,75,0.18)] bg-[rgba(17,19,24,0.78)] backdrop-blur-[24px]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[rgba(59,73,75,0.3)] bg-[rgba(40,42,46,0.75)] font-['Space_Grotesk'] text-[11px] font-bold uppercase tracking-[0.16em] text-[#00f0ff]">
              AI
            </div>
            <div>
              <div className="bg-[linear-gradient(90deg,#dbfcff,#00f0ff)] bg-clip-text font-['Space_Grotesk'] text-xl font-bold uppercase tracking-tight text-transparent">
                Neural Ledger
              </div>
              <div className="text-[10px] uppercase tracking-[0.24em] text-[#849495]">
                Sepolia payment terminal
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden rounded-full border border-[rgba(233,255,168,0.18)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e9ffa8] md:flex">
              {wallet.chainId === 11155111 ? "Sepolia Online" : formatChainName(wallet.chainId)}
            </div>
            <button
              type="button"
              onClick={handleWalletConnect}
              disabled={isBusy || !wallet.isInstalled}
              className="rounded-full border border-[rgba(0,240,255,0.22)] bg-[rgba(40,42,46,0.72)] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#dbfcff] transition hover:border-[rgba(0,240,255,0.4)] hover:text-[#00f0ff] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {walletStatusText}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_380px]">
          <div className="rounded-[32px] border border-[rgba(59,73,75,0.2)] bg-[rgba(17,19,24,0.8)] shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-[32px]">
            <div className="border-b border-[rgba(59,73,75,0.18)] px-5 py-6 sm:px-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(0,240,255,0.15)] bg-[rgba(30,32,36,0.8)] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#b9cacb]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#00f0ff]" />
                    Neural protocol v1
                  </div>
                  <h1 className="mt-4 font-['Space_Grotesk'] text-4xl font-bold tracking-tight text-[#dbfcff] sm:text-5xl">
                    AI-first crypto chat with a verified send review
                  </h1>
                  <p className="mt-3 max-w-xl text-sm leading-6 text-[#b9cacb]">
                    Type a payment request in natural language. The AI will parse the details,
                    and a review pane will appear on the right before you confirm in MetaMask.
                  </p>
                </div>

                <div className="rounded-[22px] border border-[rgba(59,73,75,0.18)] bg-[rgba(26,28,32,0.84)] p-4">
                  <div className="text-[10px] uppercase tracking-[0.22em] text-[#849495]">
                    Command palette
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {commandChips.map((command) => (
                      <button
                        key={command}
                        type="button"
                        onClick={() => setInput(command)}
                        className="rounded-full border border-[rgba(59,73,75,0.22)] bg-[rgba(40,42,46,0.72)] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#dbfcff] transition hover:border-[rgba(0,240,255,0.3)] hover:text-[#00f0ff]"
                      >
                        {command}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <TryExamples onPick={setInput} />
              </div>
            </div>

            <div className="px-4 py-5 sm:px-6">
              <div className="min-h-[52vh] space-y-6 pr-1">
                {messages.map((message) => (
                  <ChatMessage key={message.id} message={message} />
                ))}
                <div ref={chatBottomRef} />
              </div>
            </div>

            <div className="sticky bottom-0 border-t border-[rgba(59,73,75,0.18)] bg-[linear-gradient(180deg,rgba(17,19,24,0),rgba(17,19,24,0.95)_24%,rgba(17,19,24,0.98))] px-4 pb-5 pt-4 sm:px-6">
              <ChatComposer
                input={input}
                isBusy={isBusy}
                isListening={isListening}
                voiceSupported={voiceSupported}
                onChange={setInput}
                onSend={handleSend}
                onToggleVoice={handleToggleVoice}
              />
            </div>
          </div>

          <div className="space-y-6">
            <TransactionReview
              draft={transferDraft}
              chainId={wallet.chainId}
              feeEstimate={feeEstimate}
              isBusy={isBusy}
              onConfirm={handleConfirmDraft}
              onDismiss={() => setTransferDraft(null)}
            />
            <HistoryPanel items={history} />
          </div>
        </section>
      </div>
    </main>
  );
}

function getFriendlyError(error: unknown) {
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error && "shortMessage" in error
        ? String(error.shortMessage)
        : "Something went wrong.";

  const message = rawMessage.toLowerCase();

  if (message.includes("user rejected")) {
    return "The transaction was canceled in MetaMask.";
  }

  if (message.includes("insufficient funds")) {
    return "Your wallet does not have enough Sepolia ETH for this transaction and gas.";
  }

  if (message.includes("invalid address")) {
    return "That wallet address is not valid. Please check it and try again.";
  }

  if (message.includes("metamask") || message.includes("ethereum provider")) {
    return "MetaMask is required. Install it, unlock it, and try again.";
  }

  if (message.includes("couldn't parse") || message.includes("could not parse")) {
    return "I couldn't parse that payment request. Try a prompt like: Send 0.001 ETH to 0x1234...";
  }

  return rawMessage;
}
