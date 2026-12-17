import { AnimatePresence, motion } from 'framer-motion'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Atmosphere from './components/Atmosphere'
import Fullscreen from './components/Fullscreen'
import SoundToggle from './components/SoundToggle'
import AudioDirector from './components/AudioDirector'
import GameLayout from './components/GameLayout'
import { lazy, Suspense } from 'react'
import ErrorBoundary from './components/ErrorBoundary'
import Loading from './components/Loading'
import Title from './screens/Title'
import Briefing from './screens/Briefing'
import FloorPlan from './screens/FloorPlan'
import Suspects from './screens/Suspects'
import Interrogation from './screens/Interrogation'
import CaseFile from './screens/CaseFile'
import Corkboard from './screens/Corkboard'
import Timeline from './screens/Timeline'
import Board from './screens/Board'
import Accuse from './screens/Accuse'
import { useGame } from './store/game'

const Room = lazy(() => import('./screens/Room'))
const Escape = lazy(() => import('./screens/Escape'))
const Chase = lazy(() => import('./screens/Chase'))
const Lab = lazy(() => import('./screens/Lab'))

function Guard({ children }: { children: React.ReactNode }) {
  const game = useGame((s) => s.game)
  return game ? <>{children}</> : <Navigate to="/" replace />
}

function Screens() {
  const location = useLocation()
  const inGame = !['/', '/briefing', '/lab'].includes(location.pathname)
  const page = (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        className="h-full"
        initial={{ opacity: 0, filter: 'blur(6px)' }}
        animate={{ opacity: 1, filter: 'blur(0px)' }}
        exit={{ opacity: 0, filter: 'blur(6px)' }}
        transition={{ duration: 0.35 }}
      >
        <ErrorBoundary key={location.pathname} label={location.pathname}>
        <Suspense fallback={<Loading />}>
        <Routes location={location}>
          <Route path="/" element={<Title />} />
          <Route path="/briefing" element={<Guard><Briefing /></Guard>} />
          <Route path="/map" element={<Guard><FloorPlan /></Guard>} />
          <Route path="/room/:id" element={<Guard><Room /></Guard>} />
          <Route path="/suspects" element={<Guard><Suspects /></Guard>} />
          <Route path="/suspects/:name" element={<Guard><Interrogation /></Guard>} />
          <Route path="/evidence" element={<Guard><CaseFile /></Guard>} />
          <Route path="/corkboard" element={<Guard><Corkboard /></Guard>} />
          <Route path="/timeline" element={<Guard><Timeline /></Guard>} />
          <Route path="/board" element={<Guard><Board /></Guard>} />
          <Route path="/accuse" element={<Guard><Accuse /></Guard>} />
          <Route path="/escape" element={<Guard><Escape /></Guard>} />
          <Route path="/chase" element={<Guard><Chase /></Guard>} />
          <Route path="/lab" element={<Lab />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
        </ErrorBoundary>
      </motion.div>
    </AnimatePresence>
  )
  return inGame ? <GameLayout>{page}</GameLayout> : page
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="relative h-full overflow-hidden bg-ink">
        <Atmosphere />
        <AudioDirector />
        <div className="relative z-10 h-full">
          <Screens />
        </div>
        <Fullscreen />
        <SoundToggle />
      </div>
    </BrowserRouter>
  )
}
