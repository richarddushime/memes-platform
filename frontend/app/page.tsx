import Navbar from "@/app/ui/navbar"
import Footer from "@/app/ui/footer"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      {/* Hero Section */}
      <section className="relative bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white py-24">
        <div className="container mx-auto px-4 text-center relative z-10">
          <h1 className="text-5xl md:text-6xl font-extrabold mb-4">
            Memes App Spread The Laughter
          </h1>
          <p className="text-lg md:text-xl mb-8">
            A modern and classy web experience.
          </p>
          <a
            href="#"
            className="inline-block bg-white text-indigo-600 font-semibold px-8 py-3 rounded-full shadow-lg hover:bg-gray-100 transition"
          >
            Get Started
          </a>
        </div>
        {/* Optional overlay */}
        <div className="absolute inset-0 bg-black/30"></div>
      </section>

      <main className="container mx-auto px-4 py-8 flex-1">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-foreground mb-4">
            Welcome to Laugh-It-Out App
          </h1>
          <p className="text-lg text-muted-foreground mb-8">
            Your one-stop destination for humor and entertainment!
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
            <div className="bg-card p-6 rounded-lg shadow-md border border-border hover:shadow-lg transition-shadow">
              <h3 className="text-xl font-semibold mb-2 text-card-foreground">About</h3>
              <p className="text-muted-foreground">Learn more about our mission to spread laughter.</p>
            </div>
            <div className="bg-card p-6 rounded-lg shadow-md border border-border hover:shadow-lg transition-shadow">
              <h3 className="text-xl font-semibold mb-2 text-card-foreground">Store</h3>
              <p className="text-muted-foreground">Browse our collection of funny merchandise.</p>
            </div>
            <div className="bg-card p-6 rounded-lg shadow-md border border-border hover:shadow-lg transition-shadow">
              <h3 className="text-xl font-semibold mb-2 text-card-foreground">Generator</h3>
              <p className="text-muted-foreground">Create your own jokes and funny content.</p>
            </div>
            <div className="bg-card p-6 rounded-lg shadow-md border border-border hover:shadow-lg transition-shadow">
              <h3 className="text-xl font-semibold mb-2 text-card-foreground">Contact</h3>
              <p className="text-muted-foreground">Get in touch with our team.</p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
