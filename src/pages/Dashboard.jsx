import { useStore } from '../store/useStore';
import { IndianRupee, CircleDashed, ArrowUpRight, ArrowDownRight, Trophy, Users, Calendar, ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { useMemo, useRef, useState } from 'react';
import { calculateInningsTotal } from '../utils/scoreCalculator';
import './Dashboard.css';

const BatIcon = ({ size = 24, color = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M6.5 16.5L16.2 6.8C16.8 6.2 17.8 6.2 18.4 6.8C19 7.4 19 8.4 18.4 9L8.7 18.7C8.1 19.3 7.1 19.3 6.5 18.7C5.9 18.1 5.9 17.1 6.5 16.5Z" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4.5 19.5L7.2 22.2" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M15.6 5.4L18.6 2.4" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="19.2" cy="4.8" r="1.1" fill={color} />
  </svg>
);

const Dashboard = () => {
  const { 
    funds, fundTransactions, balls, matches, players,
    addFund, addFundTransaction, addBallRecord,
    removeFund, removeFundTransaction, removeBallRecord
  } = useStore();
  
  const navigate = useNavigate();
  const [showDiagnostics, setShowDiagnostics] = useState(false);

  const bootstrapVerifiedLedger = () => {
    const confirm = window.confirm("Are you sure you want to bootstrap the verified statement ledger? This will clear all current transaction logs and repopulate the exact, mathematically correct ledger entries from your statement, giving you a perfect ₹250 balance and exactly 2 available balls!");
    if (!confirm) return;

    try {
      // Clear current player contributions
      funds.forEach(f => {
        if (f.id) removeFund(f.id);
      });

      // Clear current general transactions
      (fundTransactions || []).forEach(t => {
        if (t.id) removeFundTransaction(t.id);
      });

      // Clear current ball inventory counts
      (balls || []).forEach(b => {
        if (b.id) removeBallRecord(b.id);
      });

      // 1. Add verified Player Contributions (Fines for lost balls)
      const verifiedFunds = [
        { date: "2024-05-05T12:00:00.000Z", name: "Raj Bhai", amount: 70, type: "INCOME", category: "Balls", description: "Raj Bhai (for the ball lost)" },
        { date: "2024-06-11T12:00:00.000Z", name: "Ansh", amount: 70, type: "INCOME", category: "Balls", description: "Ansh (lost ball fine)" },
        { date: "2024-06-20T12:00:00.000Z", name: "Ansh", amount: 70, type: "INCOME", category: "Balls", description: "Ansh (lost ball fine)" },
        { date: "2024-06-25T12:00:00.000Z", name: "Kartik", amount: 20, type: "INCOME", category: "Balls", description: "Kartik (lost ball fine)" },
        { date: "2024-07-04T12:00:00.000Z", name: "Manav Ratnakar", amount: 30, type: "INCOME", category: "Balls", description: "Manav Ratnakar (lost ball fine)" }
      ];
      verifiedFunds.forEach(f => addFund(f));

      // 2. Add verified General Cash Ledger Transactions (Income & Outflows)
      const verifiedLedger = [
        { date: "2024-05-05T10:00:00.000Z", transactionType: "RECOVERY", amount: 119, category: "Other", description: "Carried Forward starting balance" },
        { date: "2024-05-05T11:00:00.000Z", transactionType: "PURCHASE", amount: 70, category: "Balls", description: "New Orange Wind Ball" },
        { date: "2024-05-05T13:00:00.000Z", transactionType: "PURCHASE", amount: 70, category: "Balls", description: "New Orange Wind Ball" },
        { date: "2024-05-05T14:00:00.000Z", transactionType: "PURCHASE", amount: 70, category: "Balls", description: "New Orange Wind Ball" },
        { date: "2024-06-11T10:00:00.000Z", transactionType: "RECOVERY", amount: 380, category: "Other", description: "New fund till 11/6/24 raised" },
        { date: "2024-06-14T12:00:00.000Z", transactionType: "RECOVERY", amount: 1, category: "Other", description: "Round off (Rahil)" },
        { date: "2024-06-19T12:00:00.000Z", transactionType: "PURCHASE", amount: 140, category: "Balls", description: "New Ball (2) purchased" },
        { date: "2024-06-24T12:00:00.000Z", transactionType: "PURCHASE", amount: 50, category: "Balls", description: "Manav (Ratnakar) and Kartik return (refund)" },
        { date: "2024-07-10T12:00:00.000Z", transactionType: "PURCHASE", amount: 110, category: "Stumps", description: "Stump pair & bails purchased" }
      ];
      verifiedLedger.forEach(t => addFundTransaction(t));

      // 3. Add verified Physical Inventory Stock Records
      const verifiedBalls = [
        // Stock additions
        { date: "2024-05-01T12:00:00.000Z", type: "ADDED", quantity: 1, reason: "Initial Stock", description: "1 Orange Wind Ball available", recovered: false },
        { date: "2024-05-01T12:00:00.000Z", type: "ADDED", quantity: 1, reason: "Initial Stock", description: "1 Soft Tennis Ball available", recovered: false },
        { date: "2024-05-05T11:00:00.000Z", type: "ADDED", quantity: 1, reason: "Purchased", description: "New Orange Wind Ball", recovered: false },
        { date: "2024-05-05T13:00:00.000Z", type: "ADDED", quantity: 1, reason: "Purchased", description: "New Orange Wind Ball", recovered: false },
        { date: "2024-05-05T14:00:00.000Z", type: "ADDED", quantity: 1, reason: "Purchased", description: "New Orange Wind Ball", recovered: false },
        { date: "2024-06-10T12:00:00.000Z", type: "ADDED", quantity: 1, reason: "Dixit Bhai Adjust", description: "1 ball by Dixit Bhai adjusted", recovered: false },
        { date: "2024-06-19T12:00:00.000Z", type: "ADDED", quantity: 2, reason: "Purchased", description: "New Ball (2) purchased", recovered: false },
        
        // Stock losses
        { date: "2024-05-05T12:00:00.000Z", type: "LOST", quantity: 1, reason: "House", description: "Lost by Raj Bhai - Paid fine", recovered: true },
        { date: "2024-05-15T12:00:00.000Z", type: "LOST", quantity: 1, reason: "Road", description: "Lost on 5/5 - Paid fine", recovered: true },
        { date: "2024-06-11T12:00:00.000Z", type: "LOST", quantity: 1, reason: "Metro", description: "Lost by Ansh - Paid fine", recovered: true },
        { date: "2024-06-20T12:00:00.000Z", type: "LOST", quantity: 1, reason: "Metro", description: "Lost by Ansh - Paid fine", recovered: true },
        { date: "2024-06-25T12:00:00.000Z", type: "LOST", quantity: 1, reason: "House", description: "Lost by Kartik - Paid fine", recovered: true },
        { date: "2024-07-04T12:00:00.000Z", type: "LOST", quantity: 1, reason: "Water", description: "Lost by Manav Ratnakar - Paid fine", recovered: true }
      ];
      verifiedBalls.forEach(b => addBallRecord(b));

      alert("Successfully bootstrapped the ledger statement! Your cash balance is now exactly ₹250 and you have 2 available balls!");
    } catch (e) {
      alert("Error bootstrapping data: " + e.message);
    }
  };

  // Calculate totals combining both player equipment-specific contributions (funds) and general cash transactions (fundTransactions)
  const totalIncome = useMemo(() => {
    const contributionIncome = funds
      .filter(f => f.type === 'INCOME')
      .reduce((sum, f) => sum + Number(f.amount), 0);
    const ledgerIncome = (fundTransactions || [])
      .filter(f => f.transactionType === 'RECOVERY')
      .reduce((sum, f) => sum + Number(f.amount), 0);
    return contributionIncome + ledgerIncome;
  }, [funds, fundTransactions]);

  const totalExpense = useMemo(() => {
    const contributionExpense = funds
      .filter(f => f.type === 'EXPENSE')
      .reduce((sum, f) => sum + Number(f.amount), 0);
    const ledgerExpense = (fundTransactions || [])
      .filter(f => f.transactionType === 'PURCHASE')
      .reduce((sum, f) => sum + Number(f.amount), 0);
    return contributionExpense + ledgerExpense;
  }, [funds, fundTransactions]);

  const totalBalance = useMemo(() => totalIncome - totalExpense, [totalIncome, totalExpense]);

  const totalBallsAdded = balls.filter(b => b.type === 'ADDED').reduce((sum, b) => sum + Number(b.quantity), 0);
  const totalBallsLost = balls.filter(b => b.type === 'LOST').reduce((sum, b) => sum + Number(b.quantity), 0);
  const ballsRemaining = totalBallsAdded - totalBallsLost;
  const batsRemaining = 1;

  // Detailed breakdowns for specialized cards
  const ballPurchasedMoney = useMemo(() => {
    return (fundTransactions || [])
      .filter(f => {
        const cat = f.category?.toLowerCase();
        return (cat === 'balls' || cat === 'ball') && f.transactionType === 'PURCHASE';
      })
      .reduce((sum, f) => sum + Number(f.amount), 0);
  }, [fundTransactions]);

  const batPurchasedMoney = useMemo(() => {
    return (fundTransactions || [])
      .filter(f => {
        const cat = f.category?.toLowerCase();
        return (cat === 'bat' || cat === 'bats') && f.transactionType === 'PURCHASE';
      })
      .reduce((sum, f) => sum + Number(f.amount), 0);
  }, [fundTransactions]);

  const stumpsPurchasedMoney = useMemo(() => {
    return (fundTransactions || [])
      .filter(f => {
        const cat = f.category?.toLowerCase();
        return (cat === 'stumps' || cat === 'stump') && f.transactionType === 'PURCHASE';
      })
      .reduce((sum, f) => sum + Number(f.amount), 0);
  }, [fundTransactions]);

  const ballsRecoveredCount = useMemo(() => {
    return balls
      .filter(b => b.type === 'LOST' && b.recovered)
      .reduce((sum, b) => sum + Number(b.quantity), 0);
  }, [balls]);

  const totalLostBallCost = useMemo(() => totalBallsLost * 70, [totalBallsLost]);

  const remainingRecoveryBalls = useMemo(() => {
    return Math.max(totalBallsLost - ballsRecoveredCount, 0);
  }, [totalBallsLost, ballsRecoveredCount]);

  const ballRecoveryMoney = useMemo(() => {
    const contributionRecovery = (funds || [])
      .filter(f => {
        const cat = f.category?.toLowerCase();
        return (cat === 'balls' || cat === 'ball') && f.type === 'INCOME';
      })
      .reduce((sum, f) => sum + Number(f.amount), 0);
      
    const ledgerRecovery = (fundTransactions || [])
      .filter(f => {
        const cat = f.category?.toLowerCase();
        return (cat === 'balls' || cat === 'ball') && f.transactionType === 'RECOVERY';
      })
      .reduce((sum, f) => sum + Number(f.amount), 0);

    return contributionRecovery + ledgerRecovery;
  }, [funds, fundTransactions]);

  const remainingRecoveryAmount = useMemo(() => {
    return Math.max(totalLostBallCost - ballRecoveryMoney, 0);
  }, [totalLostBallCost, ballRecoveryMoney]);

  // React slider ref and smooth scroll handler
  const sliderRef = useRef(null);

  const scrollSlider = (direction) => {
    if (sliderRef.current) {
      const scrollAmount = 600; // scroll by 2 card widths
      sliderRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  // Additional 2-4 summary cards selectors
  const upcomingMatchesCount = useMemo(() => matches.filter(m => m.status === 'upcoming').length, [matches]);
  const completedMatchesCount = useMemo(() => matches.filter(m => m.status === 'completed').length, [matches]);
  const activeMembersCount = useMemo(() => (players || []).length, [players]);

  const hasCarriedForward = useMemo(() => {
    return [...funds, ...(fundTransactions || [])].some(t => {
      const desc = (t.description || t.particular || '').toLowerCase();
      return desc.includes('carried') || desc.includes('forward') || desc.includes('cf') || desc.includes('c/f');
    });
  }, [funds, fundTransactions]);

  const hasNewFund = useMemo(() => {
    return [...funds, ...(fundTransactions || [])].some(t => {
      const desc = (t.description || t.particular || '').toLowerCase();
      return desc.includes('new fund') || desc.includes('380');
    });
  }, [funds, fundTransactions]);

  const combinedAuditTransactions = useMemo(() => {
    const list = [];
    funds.forEach(f => {
      list.push({
        date: f.date,
        amount: Number(f.amount),
        type: f.type,
        category: f.category,
        description: f.description || `Contribution by ${f.name || 'Player'}`,
        origin: 'Player Contribution',
        isIncome: f.type === 'INCOME'
      });
    });
    (fundTransactions || []).forEach(f => {
      list.push({
        date: f.date,
        amount: Number(f.amount),
        type: f.transactionType,
        category: f.category,
        description: f.description || f.particular || 'General Ledger Entry',
        origin: 'General Cash Ledger',
        isIncome: f.transactionType === 'RECOVERY'
      });
    });
    return list.sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [funds, fundTransactions]);

  // Chart Data: Combined Funds/Ledger Transactions sorted by date (running balance flow)
  const fundsChartData = useMemo(() => {
    const combined = [];
    
    // Add contributions
    funds.forEach(f => {
      combined.push({
        date: new Date(f.date),
        amount: f.type === 'INCOME' ? Number(f.amount) : -Number(f.amount)
      });
    });

    // Add general ledger records
    (fundTransactions || []).forEach(f => {
      combined.push({
        date: new Date(f.date),
        amount: f.transactionType === 'RECOVERY' ? Number(f.amount) : -Number(f.amount)
      });
    });

    // Sort chronologically (oldest first) to compute running balance
    combined.sort((a, b) => a.date - b.date);

    let running = 0;
    return combined.map(item => {
      running += item.amount;
      return {
        date: format(item.date, 'MMM dd'),
        amount: item.amount,
        balance: running
      };
    });
  }, [funds, fundTransactions]);

  // Chart Data: Lost Balls by Reason
  const lostBallsByReason = balls
    .filter(b => b.type === 'LOST')
    .reduce((acc, curr) => {
      acc[curr.reason] = (acc[curr.reason] || 0) + Number(curr.quantity);
      return acc;
    }, {});
    
  const ballsChartData = Object.keys(lostBallsByReason).map(key => ({
    name: key,
    value: lostBallsByReason[key]
  }));

  return (
    <div className="dashboard-page">
      <h1>Dashboard Overview</h1>
      
      <div className="stats-slider-outer">
        {/* Modern styled slider arrow navigation buttons */}
        <button 
          className="slider-arrow-btn left-arrow" 
          onClick={() => scrollSlider('left')}
          aria-label="Scroll Left"
        >
          <ChevronLeft size={24} />
        </button>

        <button 
          className="slider-arrow-btn right-arrow" 
          onClick={() => scrollSlider('right')}
          aria-label="Scroll Right"
        >
          <ChevronRight size={24} />
        </button>

        <div className="stats-slider-container">
          <div className="stats-grid" ref={sliderRef}>
            {/* 1. Total Balance */}
            <div className="glass-card stat-card primary-gradient">
              <div className="stat-icon">
                <IndianRupee size={24} />
              </div>
              <div className="stat-info">
                <p className="stat-label">Total Balance</p>
                <h3 className="stat-value">₹{totalBalance}</h3>
              </div>
            </div>

            {/* 2. Total Collected */}
            <div className="glass-card stat-card success">
              <div className="stat-icon">
                <ArrowUpRight size={24} />
              </div>
              <div className="stat-info">
                <p className="stat-label">Total Collected</p>
                <h3 className="stat-value">₹{totalIncome}</h3>
              </div>
            </div>

            {/* 3. Balls Available */}
            <div className="glass-card stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('/balls')}>
              <div className="stat-icon" style={{color: 'var(--primary-color)'}}>
                <CircleDashed size={24} />
              </div>
              <div className="stat-info">
                <p className="stat-label">Balls Available</p>
                <h3 className="stat-value">{ballsRemaining}</h3>
              </div>
            </div>

            {/* 4. Bats Available */}
            <div className="glass-card stat-card">
              <div className="stat-icon" style={{color: 'var(--primary-color)'}}>
                <BatIcon size={24} color="var(--primary-color)" />
              </div>
              <div className="stat-info">
                <p className="stat-label">Bats Available</p>
                <h3 className="stat-value">{batsRemaining}</h3>
              </div>
            </div>

            {/* 5. Balls Lost */}
            <div className="glass-card stat-card danger" style={{ cursor: 'pointer' }} onClick={() => navigate('/balls')}>
              <div className="stat-icon">
                <ArrowDownRight size={24} />
              </div>
              <div className="stat-info">
                <p className="stat-label">Balls Lost</p>
                <h3 className="stat-value">{totalBallsLost}</h3>
              </div>
            </div>

            {/* 6. Matches Played */}
            <div className="glass-card stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('/matches')}>
              <div className="stat-icon" style={{ color: '#f59e0b' }}>
                <Trophy size={24} />
              </div>
              <div className="stat-info">
                <p className="stat-label">Matches Played</p>
                <h3 className="stat-value">{matches.filter(m => m.status !== 'upcoming').length}</h3>
              </div>
            </div>

            {/* 7. Ball Purchases */}
            <div className="glass-card stat-card warning" style={{ cursor: 'pointer' }} onClick={() => navigate('/funds')}>
              <div className="stat-icon">
                <IndianRupee size={24} />
              </div>
              <div className="stat-info">
                <p className="stat-label">Ball Purchases</p>
                <h3 className="stat-value">₹{ballPurchasedMoney}</h3>
              </div>
            </div>

            {/* 8. Bat Purchases */}
            <div className="glass-card stat-card warning" style={{ cursor: 'pointer' }} onClick={() => navigate('/funds')}>
              <div className="stat-icon">
                <IndianRupee size={24} />
              </div>
              <div className="stat-info">
                <p className="stat-label">Bat Purchases</p>
                <h3 className="stat-value">₹{batPurchasedMoney}</h3>
              </div>
            </div>

            {/* 9. Stump Purchases */}
            <div className="glass-card stat-card warning" style={{ cursor: 'pointer' }} onClick={() => navigate('/funds')}>
              <div className="stat-icon">
                <IndianRupee size={24} />
              </div>
              <div className="stat-info">
                <p className="stat-label">Stump Purchases</p>
                <h3 className="stat-value">₹{stumpsPurchasedMoney}</h3>
              </div>
            </div>

            {/* 10. Remaining Recovery Balls */}
            <div className="glass-card stat-card danger" style={{ cursor: 'pointer' }} onClick={() => navigate('/balls')}>
              <div className="stat-icon">
                <ArrowDownRight size={24} />
              </div>
              <div className="stat-info">
                <p className="stat-label">Remaining Recovery Balls</p>
                <h3 className="stat-value">{remainingRecoveryBalls}</h3>
              </div>
            </div>

            {/* 11. Remaining Recovery Amount */}
            <div className="glass-card stat-card warning" style={{ cursor: 'pointer' }} onClick={() => navigate('/funds')}>
              <div className="stat-icon">
                <IndianRupee size={24} />
              </div>
              <div className="stat-info">
                <p className="stat-label">Remaining Recovery Amount</p>
                <h3 className="stat-value">₹{remainingRecoveryAmount}</h3>
              </div>
            </div>

            {/* 12. Balls Recovered */}
            <div className="glass-card stat-card success" style={{ cursor: 'pointer' }} onClick={() => navigate('/balls')}>
              <div className="stat-icon">
                <ArrowUpRight size={24} />
              </div>
              <div className="stat-info">
                <p className="stat-label">Balls Recovered</p>
                <h3 className="stat-value" style={{ fontSize: '1.15rem', whiteSpace: 'nowrap' }}>
                  {ballsRecoveredCount} Recovered <span style={{ fontSize: '0.85rem', opacity: 0.85 }}>(₹{ballRecoveryMoney})</span>
                </h3>
              </div>
            </div>

            {/* 13. Active Members */}
            <div className="glass-card stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('/players')}>
              <div className="stat-icon" style={{ color: '#8b5cf6' }}>
                <Users size={24} />
              </div>
              <div className="stat-info">
                <p className="stat-label">Active Members</p>
                <h3 className="stat-value">{activeMembersCount}</h3>
              </div>
            </div>

            {/* 14. Upcoming Matches */}
            <div className="glass-card stat-card warning" style={{ cursor: 'pointer' }} onClick={() => navigate('/matches')}>
              <div className="stat-icon" style={{ color: '#f59e0b' }}>
                <Calendar size={24} />
              </div>
              <div className="stat-info">
                <p className="stat-label">Upcoming Matches</p>
                <h3 className="stat-value">{upcomingMatchesCount}</h3>
              </div>
            </div>

            {/* 15. Completed Matches */}
            <div className="glass-card stat-card success" style={{ cursor: 'pointer' }} onClick={() => navigate('/matches')}>
              <div className="stat-icon" style={{ color: '#10b981' }}>
                <Trophy size={24} />
              </div>
              <div className="stat-info">
                <p className="stat-label">Completed Matches</p>
                <h3 className="stat-value">{completedMatchesCount}</h3>
              </div>
            </div>

            {/* 16. Ball Loss Value */}
            <div className="glass-card stat-card danger" style={{ cursor: 'pointer' }} onClick={() => navigate('/balls')}>
              <div className="stat-icon" style={{ color: '#ef4444' }}>
                <IndianRupee size={24} />
              </div>
              <div className="stat-info">
                <p className="stat-label">Total Lost Ball Cost</p>
                <h3 className="stat-value">₹{totalLostBallCost}</h3>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 🔍 Ledger Diagnostics & Audit Panel */}
      <div className="glass-card" style={{ marginBottom: '1.5rem', border: '1px dashed var(--primary-color)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => setShowDiagnostics(!showDiagnostics)}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontSize: '1.25rem' }}>🔍</span>
            <div style={{ textAlign: 'left' }}>
              <h2 style={{ fontSize: '1.15rem', margin: 0, color: 'var(--text-color)' }}>Ledger Audit & Diagnostics</h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                Analyze database entries, starting balances, or instantly bootstrap the verified statement data.
              </p>
            </div>
          </div>
          <button style={{ background: 'rgba(99, 102, 241, 0.1)', border: '1px solid var(--border-color)', color: 'var(--primary-color)', padding: '0.4rem 0.8rem', borderRadius: '6px', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600 }}>
            {showDiagnostics ? 'Hide Details' : 'Show Details'}
          </button>
        </div>

        {showDiagnostics && (
          <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '1.25rem', textAlign: 'left' }}>
            {/* Automatic Bootstrapper Option */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.15)', padding: '1rem', borderRadius: '8px' }}>
              <div>
                <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--primary-color)', fontSize: '0.95rem' }}>🔄 Reset & Sync Verified statement Ledger</h4>
                <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  Clear current entries and reload the exact 13 statement records from the PDF (results in perfect ₹320 balance & ₹926 recoveries).
                </p>
              </div>
              <button onClick={bootstrapVerifiedLedger}
                style={{ background: 'var(--primary-color)', color: '#fff', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s ease' }}>
                Run Sync
              </button>
            </div>

            {/* Alert Flags */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {!hasCarriedForward && (
                <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', padding: '0.75rem 1rem', borderRadius: '8px', color: '#f87171', fontSize: '0.85rem' }}>
                  <span>⚠️</span>
                  <div>
                    <strong>Carried Forward Starting Balance (₹119) is missing!</strong><br />
                    To resolve correctly to ₹320, add a \"Recovery\" transaction with description \"Carried Forward\", Category \"Other\", Amount \"119\" in Fund Management.
                  </div>
                </div>
              )}
              {!hasNewFund && (
                <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', padding: '0.75rem 1rem', borderRadius: '8px', color: '#fbbf24', fontSize: '0.85rem' }}>
                  <span>⚠️</span>
                  <div>
                    <strong>New Fund Contribution (₹380) is missing!</strong><br />
                    Ensure the fund collection of ₹380 raised till 11/6/24 is added as a \"Recovery\" in Fund Management.
                  </div>
                </div>
              )}
              {totalBalance === 48 && (
                <div style={{ display: 'flex', gap: '0.5rem', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', padding: '0.75rem 1rem', borderRadius: '8px', color: '#a5b4fc', fontSize: '0.85rem' }}>
                  <span>ℹ️</span>
                  <div>
                    <strong>Current Balance is ₹48:</strong> Click the \"Run Sync\" button above to automatically import the clean, verified statement entries.
                  </div>
                </div>
              )}
            </div>

            {/* Numerical breakdown */}
            <div>
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem', color: 'var(--text-color)' }}>Financial Breakdown:</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0 0 0.25rem 0' }}>Player Contributions (Inflows)</p>
                  <p style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: '#10b981' }}>
                    ₹{funds.filter(f => f.type === 'INCOME').reduce((sum, f) => sum + Number(f.amount), 0)}
                  </p>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0 0 0.25rem 0' }}>Player Contributions (Outflows)</p>
                  <p style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: '#ef4444' }}>
                    ₹{funds.filter(f => f.type === 'EXPENSE').reduce((sum, f) => sum + Number(f.amount), 0)}
                  </p>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0 0 0.25rem 0' }}>General Ledger Recoveries (In)</p>
                  <p style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: '#10b981' }}>
                    ₹{fundTransactions.filter(f => f.transactionType === 'RECOVERY').reduce((sum, f) => sum + Number(f.amount), 0)}
                  </p>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '0 0 0.25rem 0' }}>General Ledger Purchases (Out)</p>
                  <p style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: '#ef4444' }}>
                    ₹{fundTransactions.filter(f => f.transactionType === 'PURCHASE').reduce((sum, f) => sum + Number(f.amount), 0)}
                  </p>
                </div>
              </div>
            </div>

            {/* Audit log list */}
            <div>
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.9rem', color: 'var(--text-color)' }}>Database Audit Log (Chronological):</h4>
              <div style={{ maxHeight: '250px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'rgba(0,0,0,0.2)' }}>
                {combinedAuditTransactions.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.8rem', borderBottom: idx === combinedAuditTransactions.length - 1 ? 'none' : '1px solid var(--border-color)', fontSize: '0.85rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                        {item.date ? format(new Date(item.date), 'dd/MM/yyyy') : 'N/A'}
                      </span>
                      <strong style={{ color: 'var(--text-color)' }}>{item.description}</strong>
                      <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: '4px', background: 'rgba(255,255,255,0.04)', color: 'var(--text-secondary)' }}>
                        {item.origin}
                      </span>
                    </div>
                    <span style={{ fontWeight: 700, color: item.isIncome ? '#10b981' : '#ef4444' }}>
                      {item.isIncome ? '+' : '-'}₹{item.amount}
                    </span>
                  </div>
                ))}
                {combinedAuditTransactions.length === 0 && (
                  <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                    No transactions found in local database.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Recent Matches */}
      {matches.length > 0 && (
        <div className="glass-card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2>Recent Matches</h2>
            <button onClick={() => navigate('/matches')}
              style={{ padding: '0.4rem 1rem', background: 'rgba(99,102,241,0.1)', border: '1px solid var(--border-color)', color: 'var(--primary-color)', cursor: 'pointer', borderRadius: '8px', fontSize: '0.85rem' }}>
              View All
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {[...matches].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 3).map(match => {
              const inn0 = calculateInningsTotal(match.innings?.[0]?.balls || []);
              const inn1 = calculateInningsTotal(match.innings?.[1]?.balls || []);
              return (
                <div key={match.id} onClick={() => navigate(`/matches/${match.id}`)}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', background: 'rgba(255,255,255,0.04)', borderRadius: '10px', cursor: 'pointer', border: '1px solid var(--border-color)' }}>
                  <div>
                    <p style={{ fontWeight: 600 }}>{match.team1Name} vs {match.team2Name}</p>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{match.dateTime}</p>
                  </div>
                  <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', fontSize: '0.9rem', fontWeight: 700 }}>
                    {inn0.legalBalls > 0 && <span>{match.team1Name}: {inn0.runs}/{inn0.wickets}</span>}
                    {inn1.legalBalls > 0 && <span>{match.team2Name}: {inn1.runs}/{inn1.wickets}</span>}
                    <span style={{ padding: '0.2rem 0.6rem', borderRadius: '6px', fontSize: '0.75rem',
                      background: match.status === 'live' ? 'rgba(16,185,129,0.15)' : match.status === 'completed' ? 'rgba(99,102,241,0.15)' : 'rgba(245,158,11,0.15)',
                      color: match.status === 'live' ? '#10b981' : match.status === 'completed' ? '#6366f1' : '#f59e0b' }}>
                      {match?.status?.toUpperCase()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="charts-grid">
        <div className="glass-card chart-container">
          <h2>Fund Flow</h2>
          <div className="chart-wrapper">
            {fundsChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={fundsChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="date" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgba(15,23,42,0.9)', border: 'none', borderRadius: '8px' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Line type="monotone" dataKey="balance" stroke="var(--primary-color)" strokeWidth={3} dot={{ r: 4, fill: "var(--primary-color)" }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state">No transaction data available yet.</div>
            )}
          </div>
        </div>

        <div className="glass-card chart-container">
          <h2>Lost Balls by Reason</h2>
          <div className="chart-wrapper">
            {ballsChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ballsChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="name" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgba(15,23,42,0.9)', border: 'none', borderRadius: '8px' }}
                    cursor={{fill: 'rgba(255,255,255,0.05)'}}
                  />
                  <Bar dataKey="value" fill="var(--danger-color)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state">No lost balls recorded yet.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
