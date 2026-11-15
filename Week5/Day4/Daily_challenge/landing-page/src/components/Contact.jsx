import { useState } from "react"

const fieldClasses =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#d9503a] focus:ring-2 focus:ring-[#d9503a]/25"

function Contact() {
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")
  const [sent, setSent] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    console.log({ email, message }) // ici, on enverrait les données à une API
    setSent(true)
    setEmail("")
    setMessage("")
  }

  return (
    <section id="contact" className="scroll-mt-20 bg-white px-6 py-16">
      <div className="mx-auto max-w-3xl text-center">
        <h2 className="text-3xl font-bold text-slate-800">Contact Us</h2>
        <p className="mt-3 text-slate-600">
          Have any questions? Send us a message and we’ll get back to you as
          soon as possible.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mx-auto mt-10 grid max-w-xl gap-4 rounded-lg bg-slate-50 p-6 shadow-md"
      >
        <input
          type="email"
          required
          aria-label="Email Address"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={fieldClasses}
        />
        <textarea
          required
          rows={5}
          aria-label="Your Message"
          placeholder="Your Message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className={fieldClasses}
        />
        <button
          type="submit"
          className="rounded-md bg-[#d9503a] py-3 font-semibold text-white shadow transition hover:bg-[#c2402b]"
        >
          Send Message
        </button>

        {sent && (
          <p role="status" className="text-center text-sm text-green-700">
            Thank you! Your message has been sent.
          </p>
        )}
      </form>
    </section>
  )
}

export default Contact