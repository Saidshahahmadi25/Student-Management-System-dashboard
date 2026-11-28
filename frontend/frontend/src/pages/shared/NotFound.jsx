// pages/shared/NotFound.jsx — shown for any URL that doesn't exist

import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="state" style={{ minHeight: '100vh' }}>
      <span className="state-icon">
        <Compass size={24} />
      </span>
      <h2>Page not found</h2>
      <p>The page you&apos;re looking for doesn&apos;t exist or was moved.</p>
      <Link to="/" className="btn btn-primary">
        Back to my dashboard
      </Link>
    </div>
  )
}
