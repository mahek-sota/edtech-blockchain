import { Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { TrackPage } from './pages/TrackPage'
import { beginnerLessons } from './lessons/beginner'
import { intermediateLessons } from './lessons/intermediate'
import { advancedLessons } from './lessons/advanced'
import { useCasesLessons } from './lessons/use-cases'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route
          path="beginner"
          element={<TrackPage trackId="beginner" lessons={beginnerLessons} />}
        />
        <Route
          path="intermediate"
          element={<TrackPage trackId="intermediate" lessons={intermediateLessons} />}
        />
        <Route
          path="advanced"
          element={<TrackPage trackId="advanced" lessons={advancedLessons} />}
        />
        <Route
          path="use-cases"
          element={<TrackPage trackId="use-cases" lessons={useCasesLessons} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
