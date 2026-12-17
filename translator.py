
# ==========================================
# PYTHON 3.14 COMPATIBILITY FIX
# ==========================================

import os
import sys
import pkgutil
import importlib.util
import importlib.machinery

if not hasattr(pkgutil, "get_loader"):

    def get_loader(module_name):
        module = sys.modules.get(module_name)

        if module is not None:
            spec = getattr(module, "__spec__", None)

            if spec is not None:
                return spec.loader

            module_file = getattr(module, "__file__", None)

            if module_file:
                return importlib.machinery.SourceFileLoader(
                    module_name, module_file
                )

        try:
            spec = importlib.util.find_spec(module_name)

            if spec:
                return spec.loader

        except (ImportError, ValueError, AttributeError):
            return None

        return None

    pkgutil.get_loader = get_loader


# ==========================================
# IMPORT PACKAGES
# ==========================================

from flask import Flask, request, jsonify, send_from_directory
from dotenv import load_dotenv
import requests


# ==========================================
# CONFIGURATION
# ==========================================

load_dotenv()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

TEMPLATES_DIR = os.path.join(BASE_DIR, "templates")
STATIC_DIR = os.path.join(TEMPLATES_DIR, "static")

app = Flask(
    __name__,
    template_folder=TEMPLATES_DIR,
    static_folder=STATIC_DIR
)

LIBRETRANSLATE_URL = os.getenv(
    "LIBRETRANSLATE_URL",
    "http://127.0.0.1:5001"
).rstrip("/")


# ==========================================
# HOME PAGE
# ==========================================

@app.route("/")
def home():

    return send_from_directory(
        TEMPLATES_DIR,
        "index.html"
    )


# ==========================================
# CSS FILE
# ==========================================

@app.route("/style.css")
def style():

    return send_from_directory(
        STATIC_DIR,
        "style.css"
    )


# ==========================================
# JAVASCRIPT FILE
# ==========================================

@app.route("/script.js")
def javascript():

    return send_from_directory(
        STATIC_DIR,
        "script.js"
    )


# ==========================================
# GET AVAILABLE LANGUAGES
# ==========================================

@app.route("/api/languages", methods=["GET"])
def get_languages():

    try:

        response = requests.get(
            f"{LIBRETRANSLATE_URL}/languages",
            timeout=15
        )

        response.raise_for_status()

        languages = response.json()

        return jsonify({
            "success": True,
            "languages": languages
        })

    except requests.RequestException as e:

        return jsonify({
            "success": False,
            "message": "Unable to connect to LibreTranslate.",
            "error": str(e)
        }), 503


# ==========================================
# TRANSLATE TEXT
# ==========================================

@app.route("/api/translate", methods=["POST"])
def translate_text():

    try:

        data = request.get_json(silent=True) or {}

        text = data.get("text", "").strip()
        source = data.get("source", "auto")
        target = data.get("target", "")

        if not text:

            return jsonify({
                "success": False,
                "message": "Please enter some text to translate."
            }), 400

        if len(text) > 5000:

            return jsonify({
                "success": False,
                "message": "Text must not exceed 5000 characters."
            }), 400

        if not target:

            return jsonify({
                "success": False,
                "message": "Please select a target language."
            }), 400

        if source == target and source != "auto":

            return jsonify({
                "success": False,
                "message": "Source and target languages must be different."
            }), 400

        payload = {
            "q": text,
            "source": source,
            "target": target,
            "format": "text"
        }

        response = requests.post(
            f"{LIBRETRANSLATE_URL}/translate",
            json=payload,
            timeout=90
        )

        response.raise_for_status()

        result = response.json()

        return jsonify({
            "success": True,
            "translatedText": result.get("translatedText", ""),
            "source": source,
            "target": target
        })

    except requests.Timeout:

        return jsonify({
            "success": False,
            "message": "Translation timed out. Please try again."
        }), 504

    except requests.ConnectionError:

        return jsonify({
            "success": False,
            "message": "LibreTranslate is not running. Please start the translation server."
        }), 503

    except requests.HTTPError as e:

        return jsonify({
            "success": False,
            "message": "Translation failed. Check the selected languages and try again.",
            "error": str(e)
        }), 502

    except requests.RequestException as e:

        return jsonify({
            "success": False,
            "message": "An error occurred while communicating with the translation service.",
            "error": str(e)
        }), 500

    except Exception as e:

        return jsonify({
            "success": False,
            "message": "Something went wrong.",
            "error": str(e)
        }), 500


# ==========================================
# RUN FLASK SERVER
# ==========================================

if __name__ == "__main__":

    host = os.getenv("FLASK_HOST", "127.0.0.1")
    port = int(os.getenv("FLASK_PORT", "5000"))

    print("===================================")
    print("       LinguaFlow Translator")
    print("===================================")
    print("Flask server is starting...")
    print(f"Open: http://{host}:{port}")

    app.run(
        host=host,
        port=port,
        debug=True
    )
