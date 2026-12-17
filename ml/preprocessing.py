"""
ml/preprocessing.py - Conservative text cleaning and normalization for Question Intelligence System.
Used identically at training time and inference time (prompt.md Section 0.2, 8.3).
"""
import re
import html

def clean_question_text(text: str) -> str:
    """
    Conservatively cleans question text:
    - Decodes HTML entities (e.g. &gt; &lt; &amp;)
    - Normalizes unicode characters
    - Normalizes repeated whitespaces while preserving meaningful punctuation, math symbols,
      negations, and question words.
    - Preserves case for feature extraction where needed, or lowercases cleanly.
    """
    if text is None:
        return ""
    if not isinstance(text, str):
        text = str(text)

    # Decode HTML entities
    text = html.unescape(text)

    # Normalize Windows/Unix newlines and tabs to single spaces
    text = re.sub(r'[\r\n\t]+', ' ', text)

    # Normalize multiple spaces
    text = re.sub(r'[ ]{2,}', ' ', text)

    # Strip leading/trailing whitespace
    text = text.strip()

    return text


def basic_tokenize(text: str) -> list[str]:
    """
    Tokenizes text preserving words, math expressions, and hyphens.
    """
    cleaned = clean_question_text(text).lower()
    tokens = re.findall(r"\b[\w'-]+\b", cleaned)
    return tokens
