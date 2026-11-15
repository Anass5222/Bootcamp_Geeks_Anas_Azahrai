// Bonus : section Hero
function Hero() {
  return (
    <section id="home" className="scroll-mt-20 px-6 py-16 text-center md:py-24">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-bold text-slate-800 md:text-5xl">
          Build a Responsive Landing Page with React
        </h1>
        <p className="mt-4 text-slate-600 md:text-lg">
          A mini-project to practice building responsive landing pages using
          React components.
        </p>
        <a
          href="#contact"
          className="mt-8 inline-block rounded-md bg-[#d9503a] px-8 py-3 font-semibold text-white shadow transition hover:bg-[#c2402b]"
        >
          Get Started
        </a>
      </div>
    </section>
  )
}

export default Hero