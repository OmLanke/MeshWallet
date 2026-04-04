import { create } from 'zustand';

interface WalletState {
  address: string | null;
  publicKey: string | null;
  balance: string;           // in smallest unit as string
  pendingOutgoing: string;   // sum of queued outgoing
  isInitialized: boolean;
  setWallet: (address: string, publicKey: string) => void;
  setBalance: (balance: string) => void;
  setPendingOutgoing: (amount: string) => void;
}

export const useWalletStore = create<WalletState>((set) => ({
  address: null,
  publicKey: null,
  balance: '0',
  pendingOutgoing: '0',
  isInitialized: false,
  setWallet: (address, publicKey) => set({ address, publicKey, isInitialized: true }),
  setBalance: (balance) => set({ balance }),
  setPendingOutgoing: (pendingOutgoing) => set({ pendingOutgoing }),
}));
