import { FaRocket, FaBolt, FaMobileAlt } from "react-icons/fa"
import Header from "./components/Header"
import Hero from "./components/Hero"
import Card from "./components/Card"
import Contact from "./components/Contact"

const features = [
  {
    icon: <FaRocket className="text-[#d9503a]" />,
    title: "Fast Performance",
    description:
      "Our landing page loads quickly and runs smoothly across all devices.",
  },
  {
    icon: <FaBolt className="text-amber-400" />,
    title: "Easy to Use",
    description: "Our landing page is simple and intuitive for users to navigate.",
  },
  {
    icon: <FaMobileAlt className="text-[#d9503a]" />,
    title: "Modern Design",
    description:
      "Our landing page features a clean, modern, and responsive design.",
  },
]

function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <Header />

      <main>
        <Hero />

        <section
          id="features"
          className="mx-auto max-w-5xl scroll-mt-20 px-6 pb-16"
        >
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title} {...feature} />
            ))}
          </div>
        </section>

        <Contact />
      </main>
    </div>
  )
}

export default App