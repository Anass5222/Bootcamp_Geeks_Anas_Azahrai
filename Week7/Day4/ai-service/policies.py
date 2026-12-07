from retrieval import search_chunks


def search_policy(query, top_k=4):
    """
    Recherche les passages pertinents dans les documents Markdown.
    """

    if not isinstance(query, str) or not query.strip():
        return []

    try:
        results = search_chunks(query, top_k=top_k)
    except TypeError:
        # Compatibilité si ta fonction search_chunks ne prend pas top_k.
        results = search_chunks(query)

    policies = []

    for result in results:
        if not isinstance(result, dict):
            continue

        policies.append({
            "source_id": result.get("source_id", "unknown"),
            "source": result.get("source", result.get("filename", "unknown")),
            "title": result.get("title", "Policy information"),
            "content": result.get(
                "content",
                result.get("text", result.get("chunk", ""))
            ),
            "score": result.get("score", 0)
        })

    return policies