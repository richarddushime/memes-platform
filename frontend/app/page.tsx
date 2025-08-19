import Navbar from "@/app/ui/navbar"
import Footer from "@/app/ui/footer"
import FeaturedMemes from "@/app/ui/home/featured-memes"
import HeroSection from "@/app/ui/home/hero-section"
import StatsSection from "@/app/ui/home/stats-section"
import ApiTest from "@/app/ui/api-test"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      {/* Hero Section */}
      <HeroSection />

      {/* Featured Memes */}
      <FeaturedMemes />

      {/* API Test Section */}
      {/* <div className="py-8">
        <ApiTest />
      </div> */}

      {/* Stats Section */}
      <StatsSection />

      <Footer />
    </div>
  )
}
