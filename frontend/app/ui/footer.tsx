import Link from "next/link"
import Image from "next/image"
import { HeartIcon } from "@heroicons/react/24/solid"

export default function Footer() {
  return (
    <footer className="bg-gray-50 border-t border-gray-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Section */}
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <Image 
                src="/weblogo.png" 
                alt="Memes Web App Logo" 
                width={64}
                height={64}
                className="h-16 w-auto"
              />
              <span className="text-2xl font-bold text-gray-900">Laugh-It-Out</span>
            </div>
            <p className="text-gray-600 mb-4 max-w-md">
              Bringing joy and laughter to your day with the best comedy content, jokes, and entertainment. Life&apos;s too
              short not to laugh!
            </p>
            <div className="flex items-center space-x-1 text-sm text-gray-600">
              <span>Made with</span>
              <HeartIcon className="h-4 w-4 text-red-500" />
              <span>for comedy lovers everywhere</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/" className="text-gray-600 hover:text-blue-600 transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/jokes" className="text-gray-600 hover:text-blue-600 transition-colors">
                  Jokes
                </Link>
              </li>
              <li>
                <Link href="/memes" className="text-gray-600 hover:text-blue-600 transition-colors">
                  Memes
                </Link>
              </li>
              <li>
                <Link href="/videos" className="text-gray-600 hover:text-blue-600 transition-colors">
                  Videos
                </Link>
              </li>
              <li>
                <Link href="/contribute" className="inline-flex items-center px-3 py-1 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700 transition-colors">
                  Contribute
                </Link>
              </li>
            </ul>
          </div>

          {/* Community */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Community</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/about" className="text-gray-600 hover:text-blue-600 transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-gray-600 hover:text-blue-600 transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/contribute" className="text-gray-600 hover:text-blue-600 transition-colors">
                  Submit Content
                </Link>
              </li>
              <li>
                <Link href="/users/signup" className="text-gray-600 hover:text-blue-600 transition-colors">
                  Join Us
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-gray-200 mt-8 pt-8 flex flex-col sm:flex-row justify-between items-center">
          <p className="text-sm text-gray-600">© {new Date().getFullYear()} Laugh-It-Out. All rights reserved.</p>
          <div className="flex items-center space-x-6 mt-4 sm:mt-0">
            <div className="flex space-x-6">
              <Link href="/about/privacy" className="text-sm text-gray-600 hover:text-blue-600 transition-colors">
                Privacy Policy
              </Link>
              <Link href="/about/terms" className="text-sm text-gray-600 hover:text-blue-600 transition-colors">
                Terms of Service
              </Link>
              <Link href="/about/cookie-policy" className="text-sm text-gray-600 hover:text-blue-600 transition-colors">
                Cookie Policy
              </Link>
            </div>
            <div className="flex items-center space-x-2">
              <Image 
                src="/weblogo.png" 
                alt="Memes Web App Logo" 
                width={40}
                height={40}
                className="h-10 w-auto"
              />
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
