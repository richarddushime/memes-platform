"use client"

import {
  HomeIcon,
  InformationCircleIcon,
  ShoppingBagIcon,
  SparklesIcon,
  EnvelopeIcon,
  Bars3Icon,
  XMarkIcon,
} from "@heroicons/react/24/outline"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import clsx from "clsx"

// Navigation links for the Laugh-It-Out App
const links = [
  { name: "Home", href: "/", icon: HomeIcon },
  { name: "About", href: "/about", icon: InformationCircleIcon },
  { name: "Store", href: "/store", icon: ShoppingBagIcon },
  { name: "Generator", href: "/generator", icon: SparklesIcon },
  { name: "Contact", href: "/contact", icon: EnvelopeIcon },
]

export default function Navbar() {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <nav className="bg-card border-b border-border shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Brand/Logo */}
          <Link href="/" className="text-xl font-bold text-primary hover:text-primary/80 transition-colors">
            Laugh-It-Out App
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:block">
            <ul className="flex space-x-8">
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
            </ul>
          </div>
        )}
      </div>
    </nav>
  )
}
