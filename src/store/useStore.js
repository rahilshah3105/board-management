import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { saveItemToDB, deleteItemFromDB, subscribeToCollection } from '../services/db';
import { DEFAULT_BOARD, DEFAULT_BOARD_ID, createBoardFromConfig } from '../data/boardTemplates';

const OWNER_NAME = import.meta.env.VITE_OWNER_NAME || 'Rahil';
const OWNER_PASSWORD = import.meta.env.VITE_OWNER_PASSWORD || '';

// simple SHA-256 helper to hash passwords before storing/comparing
const hashString = async (text) => {
  try {
    const enc = new TextEncoder();
    const data = enc.encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    console.warn('Hash not available, falling back to plaintext');
    return text;
  }
};

const initialPlayers = [
  { id: '1', name: 'Rahil' },
  { id: '2', name: 'Devam' },
  { id: '3', name: 'Hardik' },
  { id: '4', name: 'Malav' },
  { id: '5', name: 'Kunal' },
  { id: '6', name: 'Jainam' },
];

export const useStore = create(
  persist(
    (set, get) => ({
      players: initialPlayers,
      admins: [], // { id: playerId, name, passwordHash }
      boards: [DEFAULT_BOARD],
      activeBoardId: DEFAULT_BOARD_ID,
      boardMembers: [],
      boardTransactions: [],
      boardItems: [],
      adminName: null,
      adminId: null,
      rules: [],
      funds: [],
      fundTransactions: [],
      balls: [],
      matches: [],
      isAdmin: false,
      theme: 'dark',
      isFirebaseSynced: false,
      dialog: null, // { type: 'alert'|'confirm'|'prompt', message, onConfirm, onCancel, defaultValue }
      
      setDialog: (config) => set({ dialog: config }),
      closeDialog: () => set({ dialog: null }),
      
      // Actions
      login: async (name, password) => {
        const state = get();
        const admins = state.admins || [];
        const hashed = await hashString(password);
        const now = new Date();
        const match = admins.find(a => a.name === name && a.passwordHash === hashed && (!a.validFrom || new Date(a.validFrom) <= now) && (!a.validTo || new Date(a.validTo) >= now));
        if (match) {
          set({ isAdmin: true, adminName: match.name, adminId: match.id });
          return true;
        }
        return false;
      },

      logout: () => set({ isAdmin: false, adminName: null, adminId: null }),

      toggleTheme: () => set((state) => ({
        theme: state.theme === 'light' ? 'dark' : 'light'
      })),

      // PostgreSQL Sync Initialization
      initFirebaseSync: () => {
        if (get().isFirebaseSynced) return;

        const safe = (fn) => { try { fn(); } catch { /* ignore sync setup error */ } };

        safe(() => {
          const state = get();
          if (!OWNER_PASSWORD || state.admins?.some(a => a.name === OWNER_NAME)) return;

          hashString(OWNER_PASSWORD).then((passwordHash) => {
            const ownerPlayer = state.players.find(p => p.name === OWNER_NAME);
            const ownerAdmin = {
              id: ownerPlayer?.id || `owner-${OWNER_NAME.toLowerCase()}`,
              name: OWNER_NAME,
              passwordHash,
              validFrom: null,
              validTo: null,
            };

            set((current) => ({
              admins: [...current.admins.filter(a => a.name !== OWNER_NAME), ownerAdmin],
            }));
            saveItemToDB('admins', ownerAdmin);
          }).catch(() => {
            /* ignore bootstrap hash error */
          });
        });

        // Only hydrate from DB when server returns non-empty data (or local store is empty)
        // so offline/unreachable DB NEVER wipes user's locally persisted data.
        const hydrate = (key) => {
          safe(() => subscribeToCollection(key, (data) => {
            if (!Array.isArray(data)) return;
            const current = get()[key];
            if (data.length > 0 || !Array.isArray(current) || current.length === 0) {
              set({ [key]: data });
            }
          }));
        };

        hydrate('players');
        hydrate('admins');
        hydrate('rules');
        hydrate('funds');
        hydrate('fundTransactions');
        hydrate('balls');
        hydrate('matches');
        hydrate('boards');
        hydrate('boardMembers');
        hydrate('boardTransactions');
        hydrate('boardItems');

        set({ isFirebaseSynced: true });
      },

      // Fund Actions
      addFund: (fund) => {
        const fundDate = fund.date ? new Date(fund.date).toISOString() : new Date().toISOString();
        const newFund = { ...fund, id: crypto.randomUUID(), date: fundDate };
        set((state) => ({ funds: [newFund, ...state.funds] }));
        saveItemToDB('funds', newFund);
      },

      addFundTransaction: (transaction) => {
        const transactionDate = transaction.date ? new Date(transaction.date).toISOString() : new Date().toISOString();
        const newTransaction = { ...transaction, id: crypto.randomUUID(), date: transactionDate };
        set((state) => ({ fundTransactions: [newTransaction, ...state.fundTransactions] }));
        saveItemToDB('fundTransactions', newTransaction);
      },
      
      updateFund: (id, updatedData) => {
        set((state) => ({
          funds: state.funds.map(f => f.id === id ? { ...f, ...updatedData } : f)
        }));
        const updatedFund = get().funds.find(f => f.id === id);
        if (updatedFund) saveItemToDB('funds', updatedFund);
      },

      updateFundTransaction: (id, updatedData) => {
        set((state) => ({
          fundTransactions: state.fundTransactions.map(f => f.id === id ? { ...f, ...updatedData } : f)
        }));
        const updatedTransaction = get().fundTransactions.find(f => f.id === id);
        if (updatedTransaction) saveItemToDB('fundTransactions', updatedTransaction);
      },

      removeFund: (id) => {
        set((state) => ({ funds: state.funds.filter((f) => f.id !== id) }));
        deleteItemFromDB('funds', id);
      },

      removeFundTransaction: (id) => {
        set((state) => ({ fundTransactions: state.fundTransactions.filter((f) => f.id !== id) }));
        deleteItemFromDB('fundTransactions', id);
      },
      
      // Ball Actions
      addBallRecord: (record) => {
        const newRecord = {
          ...record,
          id: crypto.randomUUID(),
          date: record.date ? new Date(record.date).toISOString() : new Date().toISOString(),
        };
        set((state) => ({ balls: [newRecord, ...state.balls] }));
        saveItemToDB('balls', newRecord);
      },

      updateBallRecord: (id, updatedData) => {
        set((state) => ({
          balls: state.balls.map(b => b.id === id ? { ...b, ...updatedData } : b)
        }));
        const updatedBall = get().balls.find(b => b.id === id);
        if (updatedBall) saveItemToDB('balls', updatedBall);
      },
      
      removeBallRecord: (id) => {
        set((state) => ({ balls: state.balls.filter((b) => b.id !== id) }));
        deleteItemFromDB('balls', id);
      },

      // Player Actions
      addPlayer: (player) => {
        const newPlayer = { ...player, id: crypto.randomUUID() };
        set((state) => ({ players: [...state.players, newPlayer] }));
        saveItemToDB('players', newPlayer);
        return newPlayer.id;
      },

      updatePlayer: (id, updatedData) => {
        set((state) => ({
          players: state.players.map(p => p.id === id ? { ...p, ...updatedData } : p)
        }));
        const updatedPlayer = get().players.find(p => p.id === id);
        if (updatedPlayer) saveItemToDB('players', updatedPlayer);
      },

      removePlayer: (id) => {
        set((state) => ({ players: state.players.filter(p => p.id !== id) }));
        deleteItemFromDB('players', id);
      },

      // Admin helpers
      isOwner: () => {
        const s = get();
        return s.adminName === OWNER_NAME;
      },

      addAdmin: async (playerId, password, validFrom = null, validTo = null) => {
        const s = get();
        if (!s.adminName || s.adminName !== OWNER_NAME) return false; // only owner can add
        const player = s.players.find(p => p.id === playerId);
        if (!player) return false;
        const passwordHash = await hashString(password);
        const adminObj = { id: playerId, name: player.name, passwordHash, validFrom: validFrom ? new Date(validFrom).toISOString() : null, validTo: validTo ? new Date(validTo).toISOString() : null };
        // Remove existing admin for this player if exists
        set((state) => ({ admins: state.admins.filter(a => a.id !== playerId) }));
        const existing = get().admins.find(a => a.id === playerId);
        if (existing) deleteItemFromDB('admins', playerId);
        // Add new admin
        set((state) => ({ admins: [...state.admins, adminObj] }));
        saveItemToDB('admins', adminObj);
        return true;
      },


      removeAdmin: (adminId) => {
        const s = get();
        if (!s.adminName || s.adminName !== OWNER_NAME) return false; // only owner
        set((state) => ({ admins: state.admins.filter(a => a.id !== adminId) }));
        deleteItemFromDB('admins', adminId);
        return true;
      },

      importData: (importedState) => {
        set({
          funds: importedState.funds || [],
          balls: importedState.balls || [],
          players: importedState.players || initialPlayers
        });
      },

      // Rules CRUD
      addRule: (rule) => {
        const newRule = { ...rule, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
        set((state) => ({ rules: [newRule, ...state.rules] }));
        saveItemToDB('rules', newRule);
      },

      updateRule: (id, updatedData) => {
        set((state) => ({ rules: state.rules.map(r => r.id === id ? { ...r, ...updatedData } : r) }));
        const updated = get().rules.find(r => r.id === id);
        if (updated) saveItemToDB('rules', updated);
      },

      removeRule: (id) => {
        set((state) => ({ rules: state.rules.filter(r => r.id !== id) }));
        deleteItemFromDB('rules', id);
      },

      // Match Actions
      addMatch: (match) => {
        const newMatch = { ...match, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
        set((state) => ({ matches: [newMatch, ...state.matches] }));
        saveItemToDB('matches', newMatch);
        return newMatch.id;
      },

      updateMatch: (id, updatedData) => {
        set((state) => ({
          matches: state.matches.map(m => m.id === id ? { ...m, ...updatedData } : m)
        }));
        const updated = get().matches.find(m => m.id === id);
        if (updated) saveItemToDB('matches', updated);
      },

      addBallToMatch: (matchId, inningsIndex, ball) => {
        set((state) => ({
          matches: state.matches.map(m => {
            if (m.id !== matchId) return m;
            const innings = m.innings.map((inn, i) => {
              if (i !== inningsIndex) return inn;
              return { ...inn, balls: [...inn.balls, ball] };
            });
            return { ...m, innings };
          })
        }));
        const updated = get().matches.find(m => m.id === matchId);
        if (updated) saveItemToDB('matches', updated);
      },

      removeLastBall: (matchId, inningsIndex) => {
        set((state) => ({
          matches: state.matches.map(m => {
            if (m.id !== matchId) return m;
            const innings = m.innings.map((inn, i) => {
              if (i !== inningsIndex) return inn;
              const balls = [...inn.balls];
              balls.pop();
              return { ...inn, balls };
            });
            return { ...m, innings };
          })
        }));
        const updated = get().matches.find(m => m.id === matchId);
        if (updated) saveItemToDB('matches', updated);
      },

      deleteMatch: (id) => {
        set((state) => ({ matches: state.matches.filter(m => m.id !== id) }));
        deleteItemFromDB('matches', id);
      },

      // --- Dynamic Multi-Board Actions ---
      createBoard: (config) => {
        const board = createBoardFromConfig(config);
        set((state) => ({
          boards: [...(state.boards?.length ? state.boards : [DEFAULT_BOARD]), board],
          activeBoardId: board.id,
        }));
        saveItemToDB('boards', board);
        return board;
      },

      switchBoard: (boardId) => {
        set((state) => {
          const exists = (state.boards || []).some((b) => b.id === boardId);
          return exists ? { activeBoardId: boardId } : {};
        });
      },

      updateBoard: (boardId, updates) => {
        set((state) => ({
          boards: (state.boards || [DEFAULT_BOARD]).map((b) =>
            b.id === boardId ? { ...b, ...updates } : b
          ),
        }));
        const updated = (get().boards || []).find((b) => b.id === boardId);
        if (updated) saveItemToDB('boards', updated);
      },

      deleteBoard: (boardId) => {
        if (boardId === DEFAULT_BOARD_ID) return false;
        set((state) => {
          const remaining = (state.boards || [DEFAULT_BOARD]).filter((b) => b.id !== boardId);
          const nextBoards = remaining.length ? remaining : [DEFAULT_BOARD];
          return {
            boards: nextBoards,
            activeBoardId: state.activeBoardId === boardId ? nextBoards[0].id : state.activeBoardId,
            boardMembers: (state.boardMembers || []).filter((m) => m.boardId !== boardId),
            boardTransactions: (state.boardTransactions || []).filter((t) => t.boardId !== boardId),
            boardItems: (state.boardItems || []).filter((i) => i.boardId !== boardId),
          };
        });
        deleteItemFromDB('boards', boardId);
        return true;
      },

      addBoardMember: (member) => {
        const newMember = {
          id: crypto.randomUUID(),
          boardId: member.boardId || get().activeBoardId || DEFAULT_BOARD_ID,
          name: String(member.name || '').trim(),
          email: String(member.email || '').trim(),
          role: String(member.role || '').trim(),
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ boardMembers: [...(state.boardMembers || []), newMember] }));
        saveItemToDB('boardMembers', newMember);
        return newMember;
      },

      updateBoardMember: (id, updates) => {
        set((state) => ({
          boardMembers: (state.boardMembers || []).map((m) => (m.id === id ? { ...m, ...updates } : m)),
        }));
        const updated = (get().boardMembers || []).find((m) => m.id === id);
        if (updated) saveItemToDB('boardMembers', updated);
      },

      removeBoardMember: (id) => {
        set((state) => ({
          boardMembers: (state.boardMembers || []).filter((m) => m.id !== id),
        }));
        deleteItemFromDB('boardMembers', id);
      },

      addBoardTransaction: (tx) => {
        const newTx = {
          ...tx,
          id: crypto.randomUUID(),
          boardId: tx.boardId || get().activeBoardId || DEFAULT_BOARD_ID,
          amount: Number(tx.amount) || 0,
          date: tx.date ? new Date(tx.date).toISOString() : new Date().toISOString(),
        };
        set((state) => ({ boardTransactions: [newTx, ...(state.boardTransactions || [])] }));
        saveItemToDB('boardTransactions', newTx);
        return newTx;
      },

      removeBoardTransaction: (id) => {
        set((state) => ({
          boardTransactions: (state.boardTransactions || []).filter((t) => t.id !== id),
        }));
        deleteItemFromDB('boardTransactions', id);
      },

      addBoardItem: (item) => {
        const newItem = {
          ...item,
          id: crypto.randomUUID(),
          boardId: item.boardId || get().activeBoardId || DEFAULT_BOARD_ID,
          quantity: Number(item.quantity) || 1,
          price: item.price !== '' && item.price !== null && item.price !== undefined ? Number(item.price) : null,
          date: item.date ? new Date(item.date).toISOString() : new Date().toISOString(),
        };
        set((state) => ({ boardItems: [newItem, ...(state.boardItems || [])] }));
        saveItemToDB('boardItems', newItem);
        return newItem;
      },

      updateBoardItem: (id, updates) => {
        set((state) => ({
          boardItems: (state.boardItems || []).map((i) => (i.id === id ? { ...i, ...updates } : i)),
        }));
        const updated = (get().boardItems || []).find((i) => i.id === id);
        if (updated) saveItemToDB('boardItems', updated);
      },

      removeBoardItem: (id) => {
        set((state) => ({
          boardItems: (state.boardItems || []).filter((i) => i.id !== id),
        }));
        deleteItemFromDB('boardItems', id);
      },
      
    }),
    {
      name: 'cca-storage',
      merge: (persistedState, currentState) => {
        const persisted = persistedState || {};
        return {
          ...currentState,
          ...persisted,
          players: Array.isArray(persisted.players) && persisted.players.length > 0 ? persisted.players : currentState.players,
          rules: Array.isArray(persisted.rules) ? persisted.rules : currentState.rules,
          funds: Array.isArray(persisted.funds) ? persisted.funds : currentState.funds,
          fundTransactions: Array.isArray(persisted.fundTransactions) ? persisted.fundTransactions : currentState.fundTransactions,
          balls: Array.isArray(persisted.balls) ? persisted.balls : currentState.balls,
          matches: Array.isArray(persisted.matches) ? persisted.matches : currentState.matches,
          boards: Array.isArray(persisted.boards) && persisted.boards.length > 0 ? persisted.boards : currentState.boards,
          activeBoardId: persisted.activeBoardId || currentState.activeBoardId,
          boardMembers: Array.isArray(persisted.boardMembers) ? persisted.boardMembers : currentState.boardMembers,
          boardTransactions: Array.isArray(persisted.boardTransactions) ? persisted.boardTransactions : currentState.boardTransactions,
          boardItems: Array.isArray(persisted.boardItems) ? persisted.boardItems : currentState.boardItems,
        };
      },
      partialize: (state) => ({
        players: state.players,
        rules: state.rules,
        funds: state.funds,
        fundTransactions: state.fundTransactions,
        balls: state.balls,
        matches: state.matches,
        boards: state.boards,
        activeBoardId: state.activeBoardId,
        boardMembers: state.boardMembers,
        boardTransactions: state.boardTransactions,
        boardItems: state.boardItems,
        theme: state.theme,
        isAdmin: state.isAdmin,
        adminName: state.adminName,
        adminId: state.adminId,
      }),
    }
  )
);

// --- Custom Dialog Helpers ---
export const showAlert = (message) => {
  return new Promise((resolve) => {
    useStore.getState().setDialog({
      type: 'alert',
      message,
      onConfirm: () => {
        useStore.getState().closeDialog();
        resolve();
      }
    });
  });
};

export const showConfirm = (message) => {
  return new Promise((resolve) => {
    useStore.getState().setDialog({
      type: 'confirm',
      message,
      onConfirm: () => {
        useStore.getState().closeDialog();
        resolve(true);
      },
      onCancel: () => {
        useStore.getState().closeDialog();
        resolve(false);
      }
    });
  });
};

export const showPrompt = (message, defaultValue = '') => {
  return new Promise((resolve) => {
    useStore.getState().setDialog({
      type: 'prompt',
      message,
      defaultValue,
      onConfirm: (val) => {
        useStore.getState().closeDialog();
        resolve(val);
      },
      onCancel: () => {
        useStore.getState().closeDialog();
        resolve(null);
      }
    });
  });
};
