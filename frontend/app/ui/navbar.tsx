"use client"

import {
  HomeIcon,
  InformationCircleIcon,
  ShoppingBagIcon,
  SparklesIcon,
  EnvelopeIcon,
  Bars3Icon,
  XMarkIcon,
  UserIcon,
  ArrowRightOnRectangleIcon,
  PlusIcon,
  HeartIcon,
  PhotoIcon,
} from "@heroicons/react/24/outline"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import clsx from "clsx"
import { useAuth } from "@/app/lib/auth-provider"
import AuthModal from "./auth/auth-modal"

// Navigation links for the Laugh-It-Out App
const publicLinks = [
  { name: "Home", href: "/", icon: HomeIcon },
  { name: "Browse", href: "/memes", icon: PhotoIcon },
  { name: "Trending", href: "/trending", icon: SparklesIcon },
  { name: "About", href: "/about", icon: InformationCircleIcon },
  { name: "Contact", href: "/contact", icon: EnvelopeIcon },
]

const authenticatedLinks = [
  { name: "Home", href: "/", icon: HomeIcon },
  { name: "Browse", href: "/memes", icon: PhotoIcon },
  { name: "Trending", href: "/trending", icon: SparklesIcon },
  { name: "Create", href: "/create", icon: PlusIcon },
  { name: "My Memes", href: "/my-memes", icon: UserIcon },
  { name: "Liked", href: "/liked", icon: HeartIcon },
]

export default function Navbar() {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const { user, isAuthenticated, logout, isLoading } = useAuth()

  const links = isAuthenticated ? authenticatedLinks : publicLinks

  const handleAuthClick = (mode: 'login' | 'register') => {
    setAuthMode(mode)
    setShowAuthModal(true)
  }

  const handleLogout = async () => {
    try {
      await logout()
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  return (
    <nav className="bg-card border-b border-border shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Brand/Logo */}
          <Link href="/" className="text-xl font-bold text-primary hover:text-primary/80 transition-colors">
            Laugh-It-Out App
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <ul className="flex space-x-6">
              {links.map((link) => {
                const LinkIcon = link.icon
                return (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      className={clsx(
                        "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                        {
                          "bg-primary text-primary-foreground": pathname === link.href,
                          "text-muted-foreground": pathname !== link.href,
                        },
                      )}
                    >
                      <LinkIcon className="w-4 h-4" />
                      {link.name}
                    </Link>
                  </li>
                )
              })}
            </ul>

            {/* Auth section */}
            <div className="flex items-center space-x-4">
              {isAuthenticated ? (
                <div className="flex items-center space-x-3">
                  <Link
                    href="/profile"
                    className="flex items-center space-x-2 text-sm font-medium text-gray-700 hover:text-gray-900"
                  >
                    {user?.profile_image ? (
                      <img
                        src={user.profile_image}
                        alt={user.username}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                        <UserIcon className="w-5 h-5 text-gray-600" />
                      </div>
                    )}
                    <span className="hidden lg:block">{user?.username}</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex items-center space-x-1 text-sm font-medium text-gray-700 hover:text-gray-900"
                  >
                    <ArrowRightOnRectangleIcon className="w-4 h-4" />
                    <span className="hidden lg:block">Logout</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => handleAuthClick('login')}
                    className="text-sm font-medium text-gray-700 hover:text-gray-900"
                  >
                    Login
                  </button>
                  <button
                    onClick={() => handleAuthClick('register')}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-indigo-700 transition-colors"
                  >
                    Sign Up
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-muted-foreground hover:text-foreground focus:outline-none focus:text-foreground"
              aria-label="Toggle navigation"
            >
              {isOpen ? <XMarkIcon className="w-6 h-6" /> : <Bars3Icon className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isOpen && (
          <div className="md:hidden">
            <ul className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
              {links.map((link) => {
                const LinkIcon = link.icon
                return (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      onClick={() => setIsOpen(false)}
                      className={clsx(
                        "flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium transition-colors hover:bg-accent hover:text-accent-foreground",
                        {
                          "bg-primary text-primary-foreground": pathname === link.href,
                          "text-muted-foreground": pathname !== link.href,
                        },
                      )}
                    >
                      <LinkIcon className="w-5 h-5" />
                      {link.name}
                    </Link>
                  </li>
                )
              })}
              
              {/* Mobile Auth Section */}
              <div className="border-t border-gray-200 pt-4 mt-4">
                {isAuthenticated ? (
                  <div className="space-y-2">
                    <Link
                      href="/profile"
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    >
                      <UserIcon className="w-5 h-5" />
                      Profile
                    </Link>
                    <button
                      onClick={() => {
                        handleLogout()
                        setIsOpen(false)
                      }}
                      className="flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground w-full text-left"
                    >
                      <ArrowRightOnRectangleIcon className="w-5 h-5" />
                      Logout
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <button
                      onClick={() => {
                        handleAuthClick('login')
                        setIsOpen(false)
                      }}
                      className="flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground w-full text-left"
                    >
                      <ArrowRightOnRectangleIcon className="w-5 h-5" />
                      Login
                    </button>
                    <button
                      onClick={() => {
                        handleAuthClick('register')
                        setIsOpen(false)
                      }}
                      className="flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium bg-indigo-600 text-white hover:bg-indigo-700 w-full text-left"
                    >
                      <UserIcon className="w-5 h-5" />
                      Sign Up
                    </button>
                  </div>
                )}
              </div>
            </ul>
          </div>
        )}
      </div>

      {/* Auth Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        defaultMode={authMode}
      />
    </nav>
  )
}
