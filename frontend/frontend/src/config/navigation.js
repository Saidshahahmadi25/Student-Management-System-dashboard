// config/navigation.js
// The sidebar menu for each role, kept in one place.
// To add a page: add an item here AND a <Route> in App.jsx.
// Note: hiding a menu item is only for convenience — the backend still checks the role.

import {
  BookOpen,
  ChartColumn,
  ClipboardList,
  DoorOpen,
  FileCheck,
  GraduationCap,
  LayoutDashboard,
  Settings,
  Trophy,
  UserCog,
  UserRound,
  Users,
} from 'lucide-react'

export const navigation = {
  admin: [
    {
      title: 'Main Menu',
      items: [
        { label: 'Dashboard', path: '/admin', icon: LayoutDashboard, end: true },
        { label: 'Students', path: '/admin/students', icon: GraduationCap },
        { label: 'Teachers', path: '/admin/teachers', icon: Users },
        { label: 'Users', path: '/admin/users', icon: UserCog },
        { label: 'Assignments', path: '/admin/assignments', icon: ClipboardList },
        { label: 'Submissions', path: '/admin/submissions', icon: FileCheck, badge: 'pendingSubmissions' },
        { label: 'Visitors', path: '/admin/visitors', icon: DoorOpen },
      ],
    },
    {
      title: 'Insights',
      items: [{ label: 'Reports', path: '/admin/reports', icon: ChartColumn }],
    },
    {
      title: 'Account',
      items: [
        { label: 'Profile', path: '/admin/profile', icon: UserRound },
        { label: 'Settings', path: '/admin/settings', icon: Settings },
      ],
    },
  ],

  teacher: [
    {
      title: 'Main Menu',
      items: [
        { label: 'Dashboard', path: '/teacher', icon: LayoutDashboard, end: true },
        { label: 'My Students', path: '/teacher/students', icon: GraduationCap },
        { label: 'My Assignments', path: '/teacher/assignments', icon: ClipboardList },
        { label: 'Submissions', path: '/teacher/submissions', icon: FileCheck, badge: 'pendingSubmissions' },
      ],
    },
    {
      title: 'Insights',
      items: [{ label: 'Reports', path: '/teacher/reports', icon: ChartColumn }],
    },
    {
      title: 'Account',
      items: [{ label: 'Profile', path: '/teacher/profile', icon: UserRound }],
    },
  ],

  student: [
    {
      title: 'Main Menu',
      items: [
        { label: 'Dashboard', path: '/student', icon: LayoutDashboard, end: true },
        { label: 'Assignments', path: '/student/assignments', icon: BookOpen, badge: 'pendingAssignments' },
        { label: 'My Submissions', path: '/student/submissions', icon: FileCheck },
        { label: 'My Results', path: '/student/results', icon: Trophy },
      ],
    },
    {
      title: 'Account',
      items: [{ label: 'Profile', path: '/student/profile', icon: UserRound }],
    },
  ],
}

// Finds the menu item for the current URL (used for the top bar title)
export const findNavItem = (role, pathname) => {
  const items = (navigation[role] || []).flatMap((section) => section.items)
  return (
    items.find((item) => item.path === pathname) ||
    items
      .filter((item) => !item.end && pathname.startsWith(item.path))
      .sort((a, b) => b.path.length - a.path.length)[0]
  )
}
