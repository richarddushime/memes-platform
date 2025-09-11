"use client"

import {
  HomeIcon,
  InformationCircleIcon,
  SparklesIcon,
  EnvelopeIcon,
  Bars3Icon,
  XMarkIcon,
  UserIcon,
  ArrowRightOnRectangleIcon,
  PlusIcon,
  HeartIcon,
  PhotoIcon,
  UserGroupIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline"
import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { useState } from "react"
import clsx from "clsx"
import { useAuth } from "@/app/lib/auth-provider"

// Navigation links for the Memes Web App
const publicLinks = [
  { name: "Home", href: "/", icon: HomeIcon },
  { name: "Browse Memes", href: "/memes", icon: PhotoIcon },
  { name: "Trending", href: "/memes/trending", icon: SparklesIcon },
  { name: "About", href: "/about", icon: InformationCircleIcon },
  { name: "Contact", href: "/contact", icon: EnvelopeIcon },
]

const authenticatedLinks = [
  { name: "Home", href: "/", icon: HomeIcon },
  { name: "Browse Memes", href: "/memes", icon: PhotoIcon },
  { name: "Trending", href: "/memes/trending", icon: SparklesIcon },
  { name: "Create Meme", href: "/generator/create", icon: PlusIcon },
  { name: "My Memes", href: "/memes/my-memes", icon: UserIcon },
  { name: "Liked Memes", href: "/memes/liked", icon: HeartIcon },
  { name: "Users", href: "/users", icon: UserGroupIcon },
]

export default function Navbar() {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const { user, isAuthenticated, isAdmin, logout } = useAuth()

  const links = isAuthenticated ? authenticatedLinks : publicLinks

  const handleLogout = async () => {
    try {
      await logout()
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  return (
    <nav className="bg-white border-b border-gray-200 shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Brand/Logo */}
          <Link href="/" className="flex items-center hover:opacity-80 transition-opacity">
            <Image 
              src="/weblogo.png" 
              alt="Logo" 
              width={96}
              height={96}
              className="h-24 w-auto"
            />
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
                        "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors hover:bg-gray-100 hover:text-gray-900",
                        {
                          "bg-blue-600 text-white": pathname === link.href,
                          "text-gray-600": pathname !== link.href,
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
                  {isAdmin && (
                    <Link
                      href="/admin"
                      className="flex items-center space-x-2 text-sm font-medium text-indigo-600 hover:text-indigo-900"
                    >
                      <ShieldCheckIcon className="w-4 h-4" />
                      <span className="hidden lg:block">Admin</span>
                    </Link>
                  )}
                  <Link
                    href="/users/profile"
                    className="flex items-center space-x-2 text-sm font-medium text-gray-700 hover:text-gray-900"
                  >
                    {user?.profile_image_url ? (
                      <Image
                        src={user.profile_image_url}
                        alt={user.username}
                        width={32}
                        height={32}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white text-sm font-bold">
                        {user?.username?.charAt(0).toUpperCase() || 'U'}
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
                  <Link
                    href="/users/login"
                    className="text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
                  >
                    Login
                  </Link>
                  <Link
                    href="/users/signup"
                    className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-gray-600 hover:text-gray-900 focus:outline-none"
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
                        "flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium transition-colors hover:bg-gray-100 hover:text-gray-900",
                        {
                          "bg-blue-600 text-white": pathname === link.href,
                          "text-gray-600": pathname !== link.href,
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
                    {isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setIsOpen(false)}
                        className="flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium text-indigo-600 hover:bg-indigo-50"
                      >
                        <ShieldCheckIcon className="w-5 h-5" />
                        Admin Dashboard
                      </Link>
                    )}
                    <Link
                      href="/users/profile"
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    >
                      <UserIcon className="w-5 h-5" />
                      Profile
                    </Link>
                    <button
                      onClick={() => {
                        handleLogout()
                        setIsOpen(false)
                      }}
                      className="flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 w-full text-left"
                    >
                      <ArrowRightOnRectangleIcon className="w-5 h-5" />
                      Logout
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Link
                      href="/users/login"
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 w-full text-left"
                    >
                      <ArrowRightOnRectangleIcon className="w-5 h-5" />
                      Login
                    </Link>
                    <Link
                      href="/users/signup"
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 px-3 py-2 rounded-md text-base font-medium bg-blue-600 text-white hover:bg-blue-700 w-full text-left"
                    >
                      <UserIcon className="w-5 h-5" />
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </ul>
          </div>
        )}
      </div>
    </nav>
  )
}
