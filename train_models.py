#!/usr/bin/env python3
"""
Training Script for Neurons Threat Detection Models
Trains classifiers for: Email Phishing, SMS/Chat Scams, Deepfake Audio/Video
"""

import os
import json
import pickle
import numpy as np
import pandas as pd
from pathlib import Path
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.svm import LinearSVC
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score, f1_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder
import joblib
import warnings
warnings.filterwarnings('ignore')


DATA_DIR = Path(__file__).parent / "data" / "processed"
MODEL_DIR = Path(__file__).parent / "models"
MODEL_DIR.mkdir(parents=True, exist_ok=True)


def load_text_datasets():
    """Load and combine all text-based datasets"""
    datasets = []

    # Load SMS spam
    sms_path = DATA_DIR / "sms_spam_processed.csv"
    if sms_path.exists():
        df = pd.read_csv(sms_path)
        df = df.rename(columns={'message': 'text'})
        datasets.append(df[['text', 'category', 'source_type', 'severity']])
        print(f"Loaded SMS spam: {len(df)} samples")

    # Load synthetic phishing
    synth_path = DATA_DIR / "synthetic_phishing.csv"
    if synth_path.exists():
        df = pd.read_csv(synth_path)
        df = df.rename(columns={'message': 'text'})
        datasets.append(df[['text', 'category', 'source_type', 'severity']])
        print(f"Loaded synthetic phishing: {len(df)} samples")

    # Load chat scam
    chat_path = DATA_DIR / "chat_scam_processed.csv"
    if chat_path.exists():
        df = pd.read_csv(chat_path)
        df = df.rename(columns={'message': 'text', 'platform': 'source_type'})
        datasets.append(df[['text', 'category', 'source_type', 'severity']])
        print(f"Loaded chat scam: {len(df)} samples")

    if not datasets:
        raise ValueError("No datasets found!")

    combined = pd.concat(datasets, ignore_index=True)
    return combined


def train_text_classifier():
    """Train text classification model for phishing/scam detection"""
    print("\n" + "=" * 60)
    print("Training Text Classifier (Phishing/Scam Detection)")
    print("=" * 60)

    # Load data
    df = load_text_datasets()

    # Prepare labels: binary classification (threat vs legitimate)
    df['is_threat'] = df['category'].apply(lambda x: 1 if x in ['phishing', 'spam', 'scam'] else 0)

    # Split
    X = df['text'].values
    y = df['is_threat'].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    # Create pipeline with TF-IDF + Classifier
    pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(
            max_features=10000,
            ngram_range=(1, 3),
            min_df=2,
            max_df=0.95,
            sublinear_tf=True
        )),
        ('clf', LogisticRegression(
            C=1.0,
            class_weight='balanced',
            max_iter=1000,
            random_state=42,
            n_jobs=-1
        ))
    ])

    # Train
    print("Training Logistic Regression with TF-IDF...")
    pipeline.fit(X_train, y_train)

    # Evaluate
    y_pred = pipeline.predict(X_test)
    y_proba = pipeline.predict_proba(X_test)[:, 1]

    print(f"\nAccuracy: {accuracy_score(y_test, y_pred):.4f}")
    print(f"F1 Score: {f1_score(y_test, y_pred):.4f}")
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred, target_names=['Legitimate', 'Threat']))
    print("\nConfusion Matrix:")
    print(confusion_matrix(y_test, y_pred))

    # Save model
    model_path = MODEL_DIR / "text_classifier.pkl"
    joblib.dump(pipeline, model_path)
    print(f"\nModel saved to: {model_path}")

    # Also train multi-class category classifier
    print("\n" + "-" * 40)
    print("Training Multi-class Category Classifier")
    print("-" * 40)

    # Map categories to integers
    le = LabelEncoder()
    y_cat = le.fit_transform(df['category'])

    X_train_cat, X_test_cat, y_train_cat, y_test_cat = train_test_split(
        X, y_cat, test_size=0.2, random_state=42, stratify=y_cat
    )

    cat_pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(
            max_features=10000,
            ngram_range=(1, 3),
            min_df=2,
            max_df=0.95,
            sublinear_tf=True
        )),
        ('clf', RandomForestClassifier(
            n_estimators=200,
            class_weight='balanced',
            max_depth=20,
            random_state=42,
            n_jobs=-1
        ))
    ])

    print("Training Random Forest for category classification...")
    cat_pipeline.fit(X_train_cat, y_train_cat)

    y_pred_cat = cat_pipeline.predict(X_test_cat)

    print(f"\nCategory Accuracy: {accuracy_score(y_test_cat, y_pred_cat):.4f}")
    print(f"Category F1 (macro): {f1_score(y_test_cat, y_pred_cat, average='macro'):.4f}")
    print("\nCategory Classification Report:")
    print(classification_report(y_test_cat, y_pred_cat, target_names=le.classes_))

    # Save category model and encoder
    joblib.dump(cat_pipeline, MODEL_DIR / "category_classifier.pkl")
    joblib.dump(le, MODEL_DIR / "category_encoder.pkl")
    print(f"Category model saved to: {MODEL_DIR / 'category_classifier.pkl'}")

    return pipeline, cat_pipeline, le


def train_severity_classifier():
    """Train severity level classifier"""
    print("\n" + "=" * 60)
    print("Training Severity Classifier")
    print("=" * 60)

    df = load_text_datasets()

    # Map severity to ordinal
    severity_map = {'info': 0, 'low': 1, 'medium': 2, 'high': 3, 'critical': 4}
    df['severity_encoded'] = df['severity'].map(severity_map)

    X = df['text'].values
    y = df['severity_encoded'].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(
            max_features=10000,
            ngram_range=(1, 3),
            min_df=2,
            max_df=0.95,
            sublinear_tf=True
        )),
        ('clf', GradientBoostingClassifier(
            n_estimators=100,
            max_depth=5,
            learning_rate=0.1,
            random_state=42
        ))
    ])

    print("Training Gradient Boosting for severity...")
    pipeline.fit(X_train, y_train)

    y_pred = pipeline.predict(X_test)

    print(f"\nSeverity Accuracy: {accuracy_score(y_test, y_pred):.4f}")
    print(f"Severity F1 (macro): {f1_score(y_test, y_pred, average='macro'):.4f}")

    # Save
    joblib.dump(pipeline, MODEL_DIR / "severity_classifier.pkl")
    joblib.dump(severity_map, MODEL_DIR / "severity_map.pkl")
    print(f"Severity model saved to: {MODEL_DIR / 'severity_classifier.pkl'}")

    return pipeline


def create_ensemble_model():
    """Create ensemble of multiple models for robust prediction"""
    print("\n" + "=" * 60)
    print("Creating Ensemble Model")
    print("=" * 60)

    df = load_text_datasets()
    df['is_threat'] = df['category'].apply(lambda x: 1 if x in ['phishing', 'spam', 'scam'] else 0)

    X = df['text'].values
    y = df['is_threat'].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    # Train multiple models
    models = {
        'lr': Pipeline([
            ('tfidf', TfidfVectorizer(max_features=10000, ngram_range=(1, 3), min_df=2, max_df=0.95, sublinear_tf=True)),
            ('clf', LogisticRegression(C=1.0, class_weight='balanced', max_iter=1000, random_state=42, n_jobs=-1))
        ]),
        'rf': Pipeline([
            ('tfidf', TfidfVectorizer(max_features=10000, ngram_range=(1, 3), min_df=2, max_df=0.95, sublinear_tf=True)),
            ('clf', RandomForestClassifier(n_estimators=200, class_weight='balanced', max_depth=20, random_state=42, n_jobs=-1))
        ]),
        'svm': Pipeline([
            ('tfidf', TfidfVectorizer(max_features=10000, ngram_range=(1, 3), min_df=2, max_df=0.95, sublinear_tf=True)),
            ('clf', LinearSVC(class_weight='balanced', max_iter=5000, random_state=42))
        ]),
        'gb': Pipeline([
            ('tfidf', TfidfVectorizer(max_features=10000, ngram_range=(1, 3), min_df=2, max_df=0.95, sublinear_tf=True)),
            ('clf', GradientBoostingClassifier(n_estimators=100, max_depth=5, learning_rate=0.1, random_state=42))
        ])
    }

    print("Training ensemble models...")
    for name, model in models.items():
        model.fit(X_train, y_train)
        y_pred = model.predict(X_test)
        acc = accuracy_score(y_test, y_pred)
        f1 = f1_score(y_test, y_pred)
        print(f"  {name}: Accuracy={acc:.4f}, F1={f1:.4f}")

    # Soft voting ensemble (average probabilities)
    # For SVM, use decision_function
    print("\nEvaluating ensemble (soft voting)...")
    probas = []
    for name, model in models.items():
        if name == 'svm':
            # SVM doesn't have predict_proba, use decision_function
            scores = model.decision_function(X_test)
            # Convert to probabilities using sigmoid
            prob = 1 / (1 + np.exp(-scores))
        else:
            prob = model.predict_proba(X_test)[:, 1]
        probas.append(prob)

    ensemble_proba = np.mean(probas, axis=0)
    ensemble_pred = (ensemble_proba > 0.5).astype(int)

    print(f"Ensemble Accuracy: {accuracy_score(y_test, ensemble_pred):.4f}")
    print(f"Ensemble F1: {f1_score(y_test, ensemble_pred):.4f}")

    # Save ensemble
    ensemble_data = {
        'models': models,
        'weights': [1.0] * len(models)  # Equal weights
    }
    joblib.dump(ensemble_data, MODEL_DIR / "ensemble_model.pkl")
    print(f"Ensemble saved to: {MODEL_DIR / 'ensemble_model.pkl'}")

    return ensemble_data


def export_for_inference():
    """Export models in format suitable for inference server"""
    print("\n" + "=" * 60)
    print("Exporting Models for Inference")
    print("=" * 60)

    # Load all models
    text_clf = joblib.load(MODEL_DIR / "text_classifier.pkl")
    cat_clf = joblib.load(MODEL_DIR / "category_classifier.pkl")
    cat_encoder = joblib.load(MODEL_DIR / "category_encoder.pkl")
    sev_clf = joblib.load(MODEL_DIR / "severity_classifier.pkl")
    sev_map = joblib.load(MODEL_DIR / "severity_map.pkl")
    ensemble = joblib.load(MODEL_DIR / "ensemble_model.pkl")

    # Create inference package
    inference_package = {
        'version': '1.0.0',
        'models': {
            'threat_detection': text_clf,
            'category_classification': cat_clf,
            'severity_estimation': sev_clf,
        },
        'encoders': {
            'category': cat_encoder,
            'severity': sev_map,
        },
        'ensemble': ensemble,
        'metadata': {
            'training_date': pd.Timestamp.now().isoformat(),
            'features': 'tfidf_ngram_1_3',
            'max_features': 10000,
        }
    }

    joblib.dump(inference_package, MODEL_DIR / "inference_package.pkl")
    print(f"Inference package saved to: {MODEL_DIR / 'inference_package.pkl'}")

    # Also save a lightweight version with just the vectorizer and coefficients
    # for fast inference without sklearn
    tfidf = text_clf.named_steps['tfidf']
    lr = text_clf.named_steps['clf']

    def convert_numpy(obj):
        """Convert numpy types to Python native types for JSON serialization"""
        if isinstance(obj, (np.integer, np.int64, np.int32)):
            return int(obj)
        elif isinstance(obj, (np.floating, np.float64, np.float32)):
            return float(obj)
        elif isinstance(obj, np.ndarray):
            return obj.tolist()
        elif isinstance(obj, dict):
            return {k: convert_numpy(v) for k, v in obj.items()}
        elif isinstance(obj, list):
            return [convert_numpy(v) for v in obj]
        elif isinstance(obj, tuple):
            return tuple(convert_numpy(v) for v in obj)
        return obj

    lightweight = {
        'vocabulary': convert_numpy(tfidf.vocabulary_),
        'idf': convert_numpy(tfidf.idf_),
        'coef': convert_numpy(lr.coef_),
        'intercept': convert_numpy(lr.intercept_),
        'classes': convert_numpy(lr.classes_),
        'category_vocabulary': convert_numpy(cat_clf.named_steps['tfidf'].vocabulary_),
        'category_idf': convert_numpy(cat_clf.named_steps['tfidf'].idf_),
        'category_classes': convert_numpy(cat_encoder.classes_),
    }

    with open(MODEL_DIR / "lightweight_model.json", 'w') as f:
        json.dump(lightweight, f)
    print(f"Lightweight model saved to: {MODEL_DIR / 'lightweight_model.json'}")


def main():
    print("=" * 60)
    print("Neurons Threat Detection - Model Training Pipeline")
    print("=" * 60)

    # Train all models
    train_text_classifier()
    train_severity_classifier()
    create_ensemble_model()
    export_for_inference()

    print("\n" + "=" * 60)
    print("All models trained and saved successfully!")
    print(f"Models saved to: {MODEL_DIR}")
    print("=" * 60)


if __name__ == "__main__":
    main()