"""
Root-level import entry point for Threat Classifier (Role 2).
Re-exports `classify_threat` from `module_a_nlp.classifier`.
"""

from module_a_nlp.classifier import classify_threat

__all__ = ["classify_threat"]


