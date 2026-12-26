import { useEffect } from 'react';
import { CityClockProvider } from './city/CityClock';
import { usePath } from './router/usePath';
import { Home } from './pages/Home';
import { Resume } from './pages/Resume';
import { TxnNovaCaseStudy } from './pages/TxnNovaCaseStudy';
import { NotFound } from './pages/NotFound';
import styles from './App.module.css';

export default function App() {
  const path = usePath();
  const isHome = path === '/';
  const isResume = path === '/resume';
  const isCaseStudy = path === '/projects/txnnova';
  const isNotFound = !isHome && !isResume && !isCaseStudy;

  useEffect(() => {
    if (isCaseStudy) {
      document.title = 'TxnNova · Akshendra';
      return;
    }
    if (isResume) {
      document.title = 'Resume · Akshendra';
      return;
    }
    if (isNotFound) {
      document.title = 'No building at this address · Akshendra';
      return;
    }
    document.title = 'Akshendra';
  }, [isCaseStudy, isNotFound, isResume]);

  return (
    <CityClockProvider>
      <div className={styles.app}>
        <a className="skip" href="#content">
          Skip to content
        </a>
        {isHome && <Home />}
        {isResume && <Resume />}
        {isCaseStudy && <TxnNovaCaseStudy />}
        {isNotFound && <NotFound />}
      </div>
    </CityClockProvider>
  );
}
