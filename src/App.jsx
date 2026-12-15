import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { useEffect } from 'react';
import './mint-ui/mint.css';
import { useStore } from './store/useStore';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import FundManagement from './pages/FundManagement';
import BallManagement from './pages/BallManagement';
import PlayerManagement from './pages/PlayerManagement';
import Login from './pages/Login';
import Matches from './pages/Matches';
import MatchSetup from './pages/MatchSetup';
import MatchDetail from './pages/MatchDetail';
import LiveScoring from './pages/LiveScoring';
import StumpsContribution from './pages/StumpsContribution';
import BallsContribution from './pages/BallsContribution';
import BatsContribution from './pages/BatsContribution';
import Rules from './pages/Rules';
import Gallery from './pages/Gallery';
import Apps from './pages/Apps';
import BoardsHub from './pages/BoardsHub';
import CustomDialog from './components/CustomDialog';
import NotFound from './pages/NotFound';

function App() {
  const { theme, initFirebaseSync } = useStore();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-mint-theme', theme === 'dark' ? 'dark' : 'light');
  }, [theme]);

  useEffect(() => {
    initFirebaseSync();
  }, [initFirebaseSync]);

  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="funds" element={<FundManagement />} />
            <Route path="stumps-contribution" element={<StumpsContribution />} />
            <Route path="balls-contribution" element={<BallsContribution />} />
            <Route path="bats-contribution" element={<BatsContribution />} />
            <Route path="balls" element={<BallManagement />} />
            <Route path="players" element={<PlayerManagement />} />
            <Route path="matches" element={<Matches />} />
            <Route path="matches/new" element={<MatchSetup />} />
            <Route path="matches/:id" element={<MatchDetail />} />
            <Route path="matches/:id/score" element={<LiveScoring />} />
            <Route path="login" element={<Login />} />
            <Route path="rules" element={<Rules />} />
            <Route path="gallery" element={<Gallery />} />
            <Route path="boards" element={<BoardsHub />} />
            <Route path="apps" element={<Apps />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <CustomDialog />
    </>
  );
}

export default App;
