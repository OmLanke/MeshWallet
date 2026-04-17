import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { useWalletConnectModal } from '@walletconnect/modal-react-native';
import { Alert } from 'react-native';
import { ethers } from 'ethers';
import { getBalance, shortAddress, SEPOLIA_CHAIN_ID } from '../lib/ethereum';

interface WalletContextValue {
  address: string | undefined;
  displayAddress: string;
  balance: string;           // formatted ETH e.g. "0.042300"
  isConnected: boolean;
  isWrongNetwork: boolean;
  connect: () => void;
  disconnect: () => Promise<void>;
  sendTransaction: (params: { to: string; amountEth: string }) => Promise<string>;
  refreshBalance: () => Promise<void>;
}

const WalletContext = createContext<WalletContextValue | null>(null);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const { open, isConnected, address, provider } = useWalletConnectModal();
  const [balance, setBalance] = useState('0.000000');
  const [isWrongNetwork, setIsWrongNetwork] = useState(false);

  const refreshBalance = useCallback(async () => {
    if (!address) return;
    try {
      const raw = await getBalance(address);
      setBalance(parseFloat(raw).toFixed(6));
    } catch {
      // keep last known value
    }
  }, [address]);

  // Check network whenever provider is available
  useEffect(() => {
    if (!isConnected || !provider) return;
    (async () => {
      try {
        const chainIdHex = await (provider as any).request({ method: 'eth_chainId' });
        const chainId = parseInt(chainIdHex, 16);
        setIsWrongNetwork(chainId !== SEPOLIA_CHAIN_ID);
      } catch {
        setIsWrongNetwork(false);
      }
    })();
  }, [isConnected, provider]);

  // Poll balance every 30 s while connected
  useEffect(() => {
    if (!isConnected || !address) return;
    refreshBalance();
    const id = setInterval(refreshBalance, 30_000);
    return () => clearInterval(id);
  }, [isConnected, address, refreshBalance]);

  const connect = useCallback(() => open(), [open]);

  const disconnect = useCallback(async () => {
    try {
      if (provider && typeof (provider as any).disconnect === 'function') {
        await (provider as any).disconnect();
      }
    } catch {
      // session may already be gone
    }
  }, [provider]);

  const sendTransaction = useCallback(
    async ({ to, amountEth }: { to: string; amountEth: string }): Promise<string> => {
      if (!isConnected || !provider) throw new Error('Wallet not connected');

      // Verify network before sending
      const chainIdHex = await (provider as any).request({ method: 'eth_chainId' });
      const chainId = parseInt(chainIdHex, 16);
      if (chainId !== SEPOLIA_CHAIN_ID) {
        Alert.alert('Wrong Network', 'Please switch to Sepolia in your wallet app.');
        throw new Error('Wrong network');
      }

      const ethProvider = new ethers.BrowserProvider(provider as any);
      const signer = await ethProvider.getSigner();
      const tx = await signer.sendTransaction({
        to,
        value: ethers.parseEther(amountEth),
      });
      return tx.hash;
    },
    [isConnected, provider],
  );

  return (
    <WalletContext.Provider
      value={{
        address,
        displayAddress: address ? shortAddress(address) : '',
        balance,
        isConnected,
        isWrongNetwork,
        connect,
        disconnect,
        sendTransaction,
        refreshBalance,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used inside <WalletProvider>');
  return ctx;
}
