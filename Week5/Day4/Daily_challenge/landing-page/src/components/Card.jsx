// Carte réutilisable : on lui passe l’icône, le titre et la description en props
function Card({ icon, title, description }) {
  return (
    <article className="rounded-lg bg-white p-6 text-center shadow-md">
      <div className="mb-4 flex justify-center text-5xl" aria-hidden="true">
        {icon}
      </div>
      <h3 className="mb-2 text-xl font-semibold text-slate-800">{title}</h3>
      <p className="text-sm leading-relaxed text-slate-600">{description}</p>
    </article>
  )
}

export default Card