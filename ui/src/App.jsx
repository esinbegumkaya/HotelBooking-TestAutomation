import React, { useState, useEffect } from 'react'
import Home from './pages/Home'
import Search from './pages/Search'
import Results from './pages/Results'
import Booking from './pages/Booking'
import Confirmation from './pages/Confirmation'
import Manage from './pages/Manage'
import { Logo } from './components/ui'

function routeOf(hash) {
  const path = (hash || '#/').split('?')[0]
  if (path.startsWith('#/search')) return 'search'
  if (path.startsWith('#/results')) return 'results'
  if (path.startsWith('#/booking')) return 'booking'
  if (path.startsWith('#/confirmation')) return 'confirmation'
  if (path.startsWith('#/manage')) return 'manage'
  return 'home'
}

const PAGES = { home: Home, search: Search, results: Results, booking: Booking, confirmation: Confirmation, manage: Manage }
const TITLES = { home: 'Stays across Türkiye', search: 'Find a stay', results: 'Available hotels', booking: 'Complete your booking', confirmation: 'Booking confirmed', manage: 'Manage booking' }

export default function App() {
  const [hash, setHash] = useState(window.location.hash || '#/')
  useEffect(() => {
    const onHash = () => setHash(window.location.hash || '#/')
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const route = routeOf(hash)
  useEffect(() => {
    document.title = `${TITLES[route]} · Roomly`
    window.scrollTo(0, 0)
  }, [route])

  const Page = PAGES[route]
  return (
    <div className={'app route-' + route}>
      <a className="skip-link" href="#content">Skip to content</a>
      <header className="site-header">
        <div className="wrap header-inner">
          <a className="brand" href="#/" aria-label="Roomly home">
            <Logo />
            <span>Roomly</span>
          </a>
          <nav aria-label="Main">
            <a href="#/" aria-current={route === 'home' ? 'page' : undefined}>Destinations</a>
            <a href="#/search" aria-current={route === 'search' || route === 'results' ? 'page' : undefined}>Find a stay</a>
            <a href="#/manage" aria-current={route === 'manage' ? 'page' : undefined} data-testid="nav-manage">Manage booking</a>
          </nav>
        </div>
      </header>
      <div id="content" tabIndex={-1}>
        <Page key={hash.split('?')[0]} />
      </div>
      <footer className="site-footer">
        <div className="wrap footer-inner">
          <div className="brand small"><Logo size={22} /><span>Roomly</span></div>
          <p>
            A portfolio demo built for test automation. Hotel names and locations are real; prices, ratings and
            availability are generated and are not real offers. Please do not enter real personal information.
          </p>
          <p className="credits">Photography from Unsplash, used under the Unsplash License.</p>
        </div>
      </footer>
    </div>
  )
}
