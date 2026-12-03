"""
Root-level import entry point for Explainer Module (Role 2).
Re-exports `build_explanation`, `extract_evidence`, `generate_plain_explanation`, and `get_recommended_action`.
"""

from module_a_nlp.explainer import (
    build_explanation,
    extract_evidence,
    generate_plain_explanation,
    get_recommended_action
)

__all__ = [
    "build_explanation",
    "extract_evidence",
    "generate_plain_explanation",
    "get_recommended_action"
]
