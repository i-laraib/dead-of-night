import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

type Props = { children: ReactNode; label?: string; compact?: boolean }
type State = { error: Error | null }

/** Catches render errors (including WebGL failures) so one broken screen never blanks the game. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[${this.props.label ?? 'screen'}]`, error, info.componentStack)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const webgl = /webgl|context|three/i.test(error.message)
    return (
      <div className={`flex ${this.props.compact ? 'h-full' : 'min-h-[60vh]'} items-center justify-center p-8`}>
        <div className="glass max-w-lg p-8 text-center">
          <div className="eyebrow !text-crimson">Something went wrong</div>
          <h2 className="mt-2 font-display text-3xl text-paper">{webgl ? 'The 3D view could not start' : 'This screen hit a snag'}</h2>
          <p className="mt-3 text-sm text-fog">
            {webgl
              ? 'Your browser refused a 3D (WebGL) context. Try Settings → Quality: Low, update your graphics driver, or use Chrome or Edge.'
              : 'Your case is saved. Try again, or go back to the menu.'}
          </p>
          <p className="mt-3 font-type text-[11px] text-fog/50">{error.message}</p>
          <div className="mt-6 flex justify-center gap-3">
            <button className="btn" onClick={() => this.setState({ error: null })}>Try again</button>
            <button className="btn" onClick={() => (window.location.href = '/')}>Main menu</button>
          </div>
        </div>
      </div>
    )
  }
}
