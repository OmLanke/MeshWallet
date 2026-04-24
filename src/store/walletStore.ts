import { create, StateCreator } from 'zustand';

interface WalletState {
  address: string | null;
  publicKey: string | null;
  balance: string; // wei as string
  pendingOutgoing: string; // wei as string
  isInitialized: boolean;
  setWallet: (address: string, publicKey: string) => void;
  setBalance: (balance: string) => void;
  setPendingOutgoing: (amount: string) => void;
  reset: () => void;
}

const walletSlice: StateCreator<WalletState> = (set) => ({
  address: null,
  publicKey: null,
  balance: '0',
  pendingOutgoing: '0',
  isInitialized: false,
  setWallet: (address: string, publicKey: string) => set({ address, publicKey, isInitialized: true }),
  setBalance: (balance: string) => set({ balance }),
  setPendingOutgoing: (pendingOutgoing: string) => set({ pendingOutgoing }),
  reset: () =>
    set({ address: null, publicKey: null, balance: '0', pendingOutgoing: '0', isInitialized: false }),
});

export const useWalletStore = create<WalletState>(walletSlice);
