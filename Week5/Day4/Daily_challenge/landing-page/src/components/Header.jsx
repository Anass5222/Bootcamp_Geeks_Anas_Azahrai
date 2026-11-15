import { FaRocket } from "react-icons/fa"

const links = [
  { label: "Home", href: "#home" },
  { label: "Features", href: "#features" },
  { label: "Contact", href: "#contact" },
]

function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur">
      <nav className="mx-auto flex max-w-5xl flex-col items-center gap-3 px-6 py-4 sm:flex-row sm:justify-between">
        <a
          href="#home"
          className="flex items-center gap-2 text-xl font-semibold text-slate-800"
        >
          <FaRocket className="text-[#d9503a]" aria-hidden="true" />
          Company
        </a>

        <ul className="flex gap-6 text-sm text-slate-700">
          {links.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                className="transition-colors hover:text-[#d9503a] focus-visible:text-[#d9503a]"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}

export default Header