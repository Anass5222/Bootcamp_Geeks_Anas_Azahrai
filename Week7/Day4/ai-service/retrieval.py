
import re
import hashlib
import unicodedata

from pathlib import Path


# 1. CONFIGURATION

BASE_DIR = Path(__file__).resolve().parent
KNOWLEDGE_DIR = BASE_DIR / "knowledge"

STOP_WORDS = {
    "a", "an", "the", "is", "are", "was", "were",
    "be", "been", "being", "do", "does", "did",
    "to", "of", "in", "on", "at", "for", "from",
    "with", "by", "and", "or", "but",
    "i", "you", "he", "she", "we", "they",
    "my", "your", "our", "their",
    "what", "when", "where", "who", "why", "how",
    "can", "could", "would", "should",
    "have", "has", "had", "it", "this", "that",
    "after", "before", "about", "please"
}


# Dictionnaire de synonymes et d'alias.
# Il permet de retrouver un document même si le client
# n'utilise pas exactement les mêmes mots.

ALIASES = {
    "parcel": ["package", "shipment", "delivery", "order"],
    "package": ["parcel", "shipment"],
    "shipping": ["delivery", "shipment"],
    "shipped": ["shipping", "shipment"],
    "delivery": ["shipping", "shipment"],
    "delayed": ["delay", "late", "shipping"],
    "delay": ["delayed", "late"],
    "late": ["delayed", "delay"],
    "forever": ["delayed", "late", "delay"],
    "taking": ["delayed", "delay"],
    "return": ["refund", "send", "back"],
    "returns": ["return", "refund"],
    "refund": ["return", "money"],
    "refunded": ["refund", "return"],
    "damaged": ["broken", "damage"],
    "broken": ["damaged", "damage"],
    "photo": ["picture", "image"],
    "photos": ["picture", "image"],
    "picture": ["photo", "image"],
    "pictures": ["photo", "image"],
    "money": ["refund", "payment"],
    "tracking": ["shipment", "delivery", "status"]
}


# 2. NORMALISATION DU TEXTE

def normalize_text(text):
    """
    Convertit le texte en minuscules et supprime les accents.
    """

    text = str(text).lower()

    text = unicodedata.normalize("NFKD", text)

    text = "".join(
        character
        for character in text
        if not unicodedata.combining(character)
    )

    return text


def tokenize(text):
    """
    Transforme une phrase en liste de mots utiles.
    """

    text = normalize_text(text)

    words = re.findall(r"\b[a-z0-9]+\b", text)

    return [
        word
        for word in words
        if word not in STOP_WORDS and len(word) > 1
    ]


# 3. EXPANSION DES MOTS-CLÉS


def expand_query_tokens(query):
    """
    Ajoute des synonymes pour améliorer la recherche.
    """

    original_tokens = tokenize(query)

    expanded_tokens = set(original_tokens)

    for token in original_tokens:

        synonyms = ALIASES.get(token, [])

        for synonym in synonyms:
            expanded_tokens.update(tokenize(synonym))

    return expanded_tokens



# 4. LECTURE DES SECTIONS MARKDOWN


def read_sections(file_path):
    """
    Lit un fichier Markdown et le divise en sections.

    Les titres Markdown sont utilisés comme titres
    des sections.
    """

    file_path = Path(file_path)

    try:
        text = file_path.read_text(encoding="utf-8")
    except (OSError, UnicodeError):
        return []

    lines = text.splitlines()

    sections = []

    document_title = file_path.stem.replace("-", " ").title()

    current_title = document_title
    current_content = []

    first_heading = True

    for line in lines:

        heading_match = re.match(
            r"^(#{1,6})\s+(.+)$",
            line.strip()
        )

        if heading_match:

            # Enregistrer le contenu de la section précédente.
            content = "\n".join(current_content).strip()

            if content:
                sections.append({
                    "title": current_title,
                    "content": content
                })

            heading_level = len(heading_match.group(1))
            heading_title = heading_match.group(2).strip()

            # Le premier titre H1 représente le document.
            if heading_level == 1 and first_heading:
                document_title = heading_title
                current_title = document_title
                first_heading = False
                current_content = []
                continue

            current_title = heading_title
            current_content = []

        else:
            current_content.append(line)

    # Ajouter la dernière section.
    content = "\n".join(current_content).strip()

    if content:
        sections.append({
            "title": current_title,
            "content": content
        })

    return sections



# 5. DÉCOUPAGE DES PASSAGES


def split_passages(text, max_chars=900):
    """
    Découpe un texte en passages de taille raisonnable.

    Les paragraphes sont conservés autant que possible.
    """

    paragraphs = [
        paragraph.strip()
        for paragraph in re.split(r"\n\s*\n", text)
        if paragraph.strip()
    ]

    passages = []

    current_passage = ""

    for paragraph in paragraphs:

        if len(paragraph) > max_chars:

            if current_passage:
                passages.append(current_passage)
                current_passage = ""

            # Découpage des paragraphes trop longs.
            for start in range(0, len(paragraph), max_chars):
                passages.append(
                    paragraph[start:start + max_chars].strip()
                )

            continue

        if not current_passage:
            current_passage = paragraph

        elif len(current_passage) + len(paragraph) < max_chars:
            current_passage += "\n\n" + paragraph

        else:
            passages.append(current_passage)
            current_passage = paragraph

    if current_passage:
        passages.append(current_passage)

    return passages


# 6. CONSTRUCTION DE L'INDEX

def build_index():
    """
    Charge les documents Markdown du dossier knowledge
    et crée un index de passages.
    """

    chunks = []

    if not KNOWLEDGE_DIR.exists():
        print(
            f"Attention : dossier knowledge introuvable : "
            f"{KNOWLEDGE_DIR}"
        )
        return chunks

    markdown_files = sorted(KNOWLEDGE_DIR.glob("*.md"))

    for file_path in markdown_files:

        sections = read_sections(file_path)

        for section in sections:

            passages = split_passages(
                section["content"]
            )

            for passage in passages:

                # Création d'un identifiant stable pour la source.
                source_text = (
                    f"{file_path.name}|"
                    f"{section['title']}|"
                    f"{passage}"
                )

                source_id = hashlib.sha256(
                    source_text.encode("utf-8")
                ).hexdigest()[:8]

                chunks.append({
                    "source_id": source_id,
                    "source": file_path.name,
                    "filename": file_path.name,
                    "title": section["title"],
                    "content": passage,
                    "text": passage,
                    "chunk": passage,
                    "tokens": set(tokenize(passage))
                })

    return chunks


# Index initial.
CHUNKS = build_index()



# 7. CALCUL DU SCORE DE PERTINENCE


def score_chunk(query, chunk):
    """
    Calcule un score simple basé sur les mots-clés communs.

    Les mots présents dans le titre ont un poids supérieur.
    """

    query_tokens = expand_query_tokens(query)

    if not query_tokens:
        return 0

    content_tokens = chunk.get(
        "tokens",
        set(tokenize(chunk.get("content", "")))
    )

    title_tokens = set(
        tokenize(chunk.get("title", ""))
    )

    content_matches = query_tokens.intersection(
        content_tokens
    )

    title_matches = query_tokens.intersection(
        title_tokens
    )

    score = len(content_matches) + 2 * len(title_matches)

    return score


# 8. RECHERCHE DES PASSAGES PERTINENTS


def search_chunks(query, top_k=4):
    """
    Recherche les passages les plus pertinents.

    Arguments:
        query: question du client.
        top_k: nombre maximal de résultats.

    Retour:
        Liste de dictionnaires contenant les passages
        et leurs identifiants de source.
    """

    global CHUNKS

    if not isinstance(query, str) or not query.strip():
        return []

    if not isinstance(top_k, int) or top_k < 1:
        return []

    # Recharger les documents pour prendre en compte
    # les modifications de fichiers Markdown.
    CHUNKS = build_index()

    results = []

    for chunk in CHUNKS:

        score = score_chunk(query, chunk)

        if score > 0:

            result = {
                "source_id": chunk["source_id"],
                "source": chunk["source"],
                "filename": chunk["filename"],
                "title": chunk["title"],
                "content": chunk["content"],
                "text": chunk["text"],
                "chunk": chunk["chunk"],
                "score": score
            }

            results.append(result)

    # Trier par score décroissant.
    results.sort(
        key=lambda item: item["score"],
        reverse=True
    )

    return results[:top_k]



# 9. TEST DIRECT DU MODULE


if __name__ == "__main__":

    print("\n========== RAG RETRIEVAL TEST ==========\n")

    print("Nombre de passages indexés :", len(CHUNKS))

    questions = [
        "return window after delivery",
        "refund processing approved item",
        "damaged item photos",
        "delayed delivery support",
        "My parcel is taking forever. What now?"
    ]

    for question in questions:

        print("\nQuestion :", question)

        results = search_chunks(question, top_k=4)

        if not results:
            print("Aucun passage pertinent trouvé.")

        for result in results:

            print("----------------------------------")
            print("Source ID :", result["source_id"])
            print("Document  :", result["source"])
            print("Titre     :", result["title"])
            print("Score     :", result["score"])
            print("Contenu   :", result["content"])

    print("\n========== FIN DU TEST ==========\n")
