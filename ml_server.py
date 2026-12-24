#!/usr/bin/env python3
"""
Production ML Server - Gunicorn/WSGI compatible
Serves the Neurons Threat Classifier via REST API
"""

import os
import logging
import sys
from flask import Flask, request, jsonify
from werkzeug.middleware.proxy_fix import ProxyFix

# Add project root to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Configure logging BEFORE importing classifier
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s %(levelname)s [%(name)s] %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout),
        logging.FileHandler('ml_server.log')
    ]
)
logger = logging.getLogger(__name__)

# Import classifier AFTER logging setup
try:
    from module_a_nlp.classifier import classify_threat
    logger.info("Threat classifier imported successfully")
except Exception as e:
    logger.error(f"Failed to import classifier: {e}")
    classify_threat = None

# Create Flask app
app = Flask(__name__)
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1, x_prefix=1)

# Configuration
app.config['MAX_CONTENT_LENGTH'] = 10 * 1024 * 1024  # 10MB
app.config['JSON_SORT_KEYS'] = False

# Health check endpoint (no auth required)
@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint for load balancers"""
    classifier_status = "ok" if classify_threat else "unavailable"
    return jsonify({
        "status": "healthy" if classify_threat else "degraded",
        "service": "neurons-ml-classifier",
        "version": "1.0.0",
        "classifier": classifier_status,
        "timestamp": __import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat().replace('+00:00', 'Z')
    }), 200

@app.route('/ready', methods=['GET'])
def ready():
    """Readiness probe for Kubernetes"""
    if classify_threat:
        return jsonify({"ready": True}), 200
    return jsonify({"ready": False, "reason": "classifier not loaded"}), 503

# Error handlers
@app.errorhandler(413)
def request_entity_too_large(error):
    return jsonify({"error": "Request too large", "max_size": "10MB"}), 413

@app.errorhandler(500)
def internal_error(error):
    logger.exception("Internal server error")
    return jsonify({"error": "Internal server error"}), 500

# Main classification endpoint
@app.route('/classify', methods=['POST'])
def classify():
    """Classify a single text for threats"""
    if not classify_threat:
        return jsonify({"error": "Classifier not available"}), 503

    try:
        # Validate content type
        if not request.is_json:
            return jsonify({"error": "Content-Type must be application/json"}), 415

        data = request.get_json()
        if not data:
            return jsonify({"error": "Invalid JSON body"}), 400

        # Validate required fields
        text = data.get('text', '').strip()
        if not text:
            return jsonify({"error": "Field 'text' is required and cannot be empty"}), 400

        if len(text) > 50000:
            return jsonify({"error": "Text too long (max 50000 characters)"}), 413

        context = data.get('context', {})
        if not isinstance(context, dict):
            return jsonify({"error": "Field 'context' must be an object"}), 400

        # Validate context fields
        valid_source_types = {'sms', 'email', 'whatsapp', 'ocr', 'audio', 'unknown'}
        if 'source_type' in context and context['source_type'] not in valid_source_types:
            return jsonify({"error": f"Invalid source_type. Must be one of: {valid_source_types}"}), 400

        # Log request (sanitized)
        logger.info(f"Classification request: source_type={context.get('source_type', 'unknown')}, text_len={len(text)}")

        # Run classification
        result = classify_threat(text=text, context=context)

        # Add request metadata
        result['_meta'] = {
            'request_id': request.headers.get('X-Request-ID', ''),
            'processing_time_ms': 0  # Could add timing
        }

        logger.info(f"Classification result: category={result.get('category_id')}, severity={result.get('severity')}, confidence={result.get('confidence')}")
        return jsonify(result), 200

    except Exception as e:
        logger.exception("Classification error")
        return jsonify({"error": "Classification failed", "message": str(e)}), 500

@app.route('/batch-classify', methods=['POST'])
def batch_classify():
    """Classify multiple texts in a single request"""
    if not classify_threat:
        return jsonify({"error": "Classifier not available"}), 503

    try:
        if not request.is_json:
            return jsonify({"error": "Content-Type must be application/json"}), 415

        data = request.get_json()
        if not data:
            return jsonify({"error": "Invalid JSON body"}), 400

        texts = data.get('texts', [])
        if not isinstance(texts, list) or not texts:
            return jsonify({"error": "Field 'texts' must be a non-empty array"}), 400

        if len(texts) > 100:
            return jsonify({"error": "Maximum 100 texts per batch"}), 400

        context = data.get('context', {})
        if not isinstance(context, dict):
            return jsonify({"error": "Field 'context' must be an object"}), 400

        # Validate each text
        for i, text in enumerate(texts):
            if not isinstance(text, str) or not text.strip():
                return jsonify({"error": f"Text at index {i} must be a non-empty string"}), 400
            if len(text) > 50000:
                return jsonify({"error": f"Text at index {i} too long (max 50000 characters)"}), 413

        logger.info(f"Batch classification request: {len(texts)} texts")

        results = []
        for text in texts:
            result = classify_threat(text=text.strip(), context=context)
            results.append(result)

        return jsonify({
            "results": results,
            "count": len(results),
            "meta": {
                "request_id": request.headers.get('X-Request-ID', '')
            }
        }), 200

    except Exception as e:
        logger.exception("Batch classification error")
        return jsonify({"error": "Batch classification failed", "message": str(e)}), 500

# WSGI entry point for Gunicorn
if __name__ == '__main__':
    # Development only - use Gunicorn in production
    port = int(os.environ.get('PORT', 5001))
    logger.info(f"Starting ML Server on port {port} (development mode)")
    app.run(host='0.0.0.0', port=port, debug=False, threaded=True)