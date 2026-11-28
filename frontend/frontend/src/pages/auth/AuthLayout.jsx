// pages/auth/AuthLayout.jsx
// Two-column frame for Login and Register: brand panel on the left, form on the right.

import { GraduationCap } from 'lucide-react'

export default function AuthLayout({ children }) {
  return (
    <div className="auth">
      <section className="auth-art" aria-hidden="true">
        <div className="brand">
          <span className="brand-mark">
            <GraduationCap size={20} />
          </span>
          Campusly
        </div>

        <div>
          <h2>Run your school from one calm, clear dashboard.</h2>
          <p>Students, teachers, assignments and grades — all in one place, with the right view for every role.</p>
          <div className="auth-preview">
            <div className="preview-card">
              <div className="label">Admins</div>
              <div className="value">Manage everyone</div>
            </div>
            <div className="preview-card">
              <div className="label">Teachers</div>
              <div className="value">Set &amp; grade work</div>
            </div>
            <div className="preview-card">
              <div className="label">Students</div>
              <div className="value">Submit &amp; track</div>
            </div>
            <div className="preview-card">
              <div className="label">Reports</div>
              <div className="value">Live insights</div>
            </div>
          </div>
        </div>

        <p className="small">Student Management System · practice project</p>
      </section>

      <section className="auth-form-side">{children}</section>
    </div>
  )
}
