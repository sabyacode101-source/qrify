
from flask import Flask, request, send_file, jsonify
from flask_cors import CORS
import qrcode
from qrcode.constants import ERROR_CORRECT_H
from io import BytesIO
from PIL import Image
import re

app = Flask(__name__)
CORS(app)

app.config["MAX_CONTENT_LENGTH"] = 2 * 1024 * 1024


def valid_color(color):
    return bool(re.fullmatch(r"#[0-9a-fA-F]{6}", color))


@app.route("/")
def home():
    return jsonify({
        "app": "QRify",
        "message": "QRify backend is running!"
    })


@app.route("/generate", methods=["POST"])
def generate_qr():
    try:
        data = request.form.get("data", "").strip()

        if not data:
            return jsonify({"error": "Please enter a URL"}), 400

        if not re.match(r"^https?://", data, re.IGNORECASE):
            return jsonify({
                "error": "URL must start with http:// or https://"
            }), 400

        qr_color = request.form.get("qr_color", "#000000")
        bg_color = request.form.get("bg_color", "#FFFFFF")
        size = request.form.get("size", "500")

        if not valid_color(qr_color) or not valid_color(bg_color):
            return jsonify({"error": "Invalid color format"}), 400

        try:
            size = int(size)
        except ValueError:
            return jsonify({"error": "Size must be a number"}), 400

        if not 200 <= size <= 2000:
            return jsonify({
                "error": "Size must be between 200 and 2000"
            }), 400

        qr = qrcode.QRCode(
            version=None,
            error_correction=ERROR_CORRECT_H,
            box_size=10,
            border=4
        )

        qr.add_data(data)
        qr.make(fit=True)

        img = qr.make_image(
            fill_color=qr_color,
            back_color=bg_color
        ).convert("RGB")

        img = img.resize(
            (size, size),
            Image.Resampling.NEAREST
        )

        logo = request.files.get("logo")

        if logo and logo.filename:
            logo_img = Image.open(logo.stream).convert("RGBA")

            logo_size = size // 5
            logo_img.thumbnail((logo_size, logo_size))

            padding = 10

            logo_bg = Image.new(
                "RGB",
                (
                    logo_img.width + padding * 2,
                    logo_img.height + padding * 2
                ),
                "white"
            )

            logo_bg.paste(
                logo_img,
                (padding, padding),
                logo_img
            )

            position = (
                (size - logo_bg.width) // 2,
                (size - logo_bg.height) // 2
            )

            img.paste(logo_bg, position)

        output = BytesIO()
        img.save(output, format="PNG")
        output.seek(0)

        return send_file(
            output,
            mimetype="image/png",
            as_attachment=True,
            download_name="qrify.png"
        )

    except Exception:
        app.logger.exception("QR generation failed")

        return jsonify({
            "error": "QR generation failed. Please check your input."
        }), 500


if __name__ == "__main__":
    app.run()
