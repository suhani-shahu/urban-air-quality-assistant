import { Component } from 'react'

// Catches rendering errors so a bad response never leaves a blank page.
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return (
        <div role="alert" className="notice notice-error">
          <p>
            <strong>Something went wrong showing this page.</strong>
          </p>
          <p>Reload the page and try again.</p>
        </div>
      )
    }
    return this.props.children
  }
}
