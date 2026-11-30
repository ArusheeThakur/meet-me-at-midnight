import { Starfield } from './components/Starfield/Starfield'

export default function App() {
  return (
    <main className="landing">
      <Starfield />
      <div className="landing__content">
        <h1>Meet me at midnight.</h1>
        <p>Time reveals everything.</p>
      </div>
    </main>
  )
}
