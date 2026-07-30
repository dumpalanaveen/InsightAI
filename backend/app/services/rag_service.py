"""
Retrieval-Augmented Generation service.

Uses LangChain for text splitting + the Gemini embeddings model, and
ChromaDB (persisted to disk) as the vector store. Each uploaded document
gets its own Chroma collection so retrieval can be scoped per document set
or merged across a user's whole library.
"""
import os
from typing import List

from langchain_community.document_loaders import PyPDFLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_community.vectorstores import Chroma
from langchain.schema import Document as LCDocument

from app.core.config import settings

os.makedirs(settings.CHROMA_PERSIST_DIR, exist_ok=True)

_embeddings = GoogleGenerativeAIEmbeddings(
    model=settings.GEMINI_EMBEDDING_MODEL,
    google_api_key=settings.GOOGLE_API_KEY,
)


def _collection_name(document_id: str) -> str:
    return f"doc_{document_id}".replace("-", "")


def ingest_pdf(filepath: str, document_id: str) -> int:
    """
    Load a PDF, split into chunks, embed, and persist into a Chroma
    collection dedicated to this document. Returns the number of chunks.
    """
    loader = PyPDFLoader(filepath)
    pages = loader.load()

    splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=150)
    chunks: List[LCDocument] = splitter.split_documents(pages)

    if not chunks:
        return 0

    collection_name = _collection_name(document_id)
    Chroma.from_documents(
        documents=chunks,
        embedding=_embeddings,
        collection_name=collection_name,
        persist_directory=settings.CHROMA_PERSIST_DIR,
    )
    return len(chunks)


def retrieve(document_ids: List[str], query: str, k: int = 4) -> List[dict]:
    """
    Retrieve top-k relevant chunks across one or more document collections
    for the given query. Returns list of {content, source, page, score}.
    """
    results = []
    for doc_id in document_ids:
        collection_name = _collection_name(doc_id)
        try:
            store = Chroma(
                collection_name=collection_name,
                embedding_function=_embeddings,
                persist_directory=settings.CHROMA_PERSIST_DIR,
            )
            hits = store.similarity_search_with_relevance_scores(query, k=k)
            for doc, score in hits:
                results.append({
                    "content": doc.page_content,
                    "source": doc.metadata.get("source", ""),
                    "page": doc.metadata.get("page", None),
                    "score": round(float(score), 3),
                })
        except Exception:
            # Collection may not exist yet / empty index — skip gracefully
            continue

    results.sort(key=lambda r: -r["score"])
    return results[: k * max(1, len(document_ids))]


def build_context_string(chunks: List[dict], max_chars: int = 6000) -> str:
    """Concatenate retrieved chunks into a single context block for the LLM prompt."""
    out, total = [], 0
    for c in chunks:
        block = f"[source: {os.path.basename(c['source'])}, page {c['page']}]\n{c['content']}\n"
        if total + len(block) > max_chars:
            break
        out.append(block)
        total += len(block)
    return "\n---\n".join(out)
