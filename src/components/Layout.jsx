import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import PublicAd from './PublicAd';

const PUBLIC_AD_ROUTES = ['/rules', '/gallery', '/matches'];

const Layout = () => {
  const location = useLocation();
  const showPublicAd = PUBLIC_AD_ROUTES.includes(location.pathname);

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <Outlet />
        {showPublicAd && <PublicAd />}
        <footer className="mint-public-footer">
          <span>
            &copy; {new Date().getFullYear()} Shree Chintamani Cricket Association
          </span>
          <nav aria-label="Legal">
            <a href="/privacy.html">Privacy</a>
            <a href="/terms.html">Terms</a>
            <a href="/contact.html">Contact</a>
          </nav>
        </footer>
      </main>
    </div>
  );
};

export default Layout;
