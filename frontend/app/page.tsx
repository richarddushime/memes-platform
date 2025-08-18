import Navbar from "@/app/ui/navbar"
import Footer from "@/app/ui/footer"
import FeaturedMemes from "@/app/ui/home/featured-memes"
import HeroSection from "@/app/ui/home/hero-section"
import StatsSection from "@/app/ui/home/stats-section"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      {/* Hero Section */}
      <HeroSection />

      {/* Featured Memes */}
      <FeaturedMemes />

      {/* Stats Section */}
      <StatsSection />

      <Footer />
    </div>
  )
}
