'use client'

import React from 'react'

interface Props {
  children: React.ReactNode
  fallback?: React.ReactNode
  label?: string
}

interface State {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message }
  }

  componentDidCatch(error: Error) {
    console.error('[ErrorBoundary]', error)
  }

  render() {
    if (!this.state.hasError) return this.props.children

    if (this.props.fallback) return this.props.fallback

    return (
      <div className="border border-sq-red-light bg-sq-red-light rounded-xl px-4 py-4 text-center">
        <p className="text-[13px] font-semibold text-sq-red-dark mb-1">
          ⚠️ {this.props.label ?? 'Something went wrong'}
        </p>
        {this.state.message && (
          <p className="text-[12px] text-sq-red-dark opacity-70 mb-3">{this.state.message}</p>
        )}
        <button
          onClick={() => this.setState({ hasError: false, message: '' })}
          className="text-[12px] font-medium text-sq-red-dark underline hover:no-underline"
        >
          Try again
        </button>
      </div>
    )
  }
}
