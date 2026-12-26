
const API_URL = "https://sabya-qrify-api.onrender.com/generate";

const urlInput = document.getElementById("url");
const qrColor = document.getElementById("qrColor");
const bgColor = document.getElementById("bgColor");
const sizeInput = document.getElementById("size");
const logoInput = document.getElementById("logo");

const generateBtn = document.getElementById("generateBtn");
const downloadBtn = document.getElementById("downloadBtn");
const copyBtn = document.getElementById("copyBtn");

const qrImage = document.getElementById("qrImage");
const message = document.getElementById("message");

let currentQR = null;

generateBtn.addEventListener("click", generateQR);

async function generateQR() {
    const url = urlInput.value.trim();

    if (!url) {
        message.textContent = "Please enter a URL.";
        return;
    }

    try {
        new URL(url);

        if (!["http:", "https:"].includes(new URL(url).protocol)) {
            throw new Error("Only HTTP and HTTPS links are supported.");
        }
    } catch {
        message.textContent = "Please enter a valid website URL.";
        return;
    }

    message.textContent = "Generating QR code...";
    generateBtn.disabled = true;

    try {
        const formData = new FormData();

        formData.append("data", url);
        formData.append("qr_color", qrColor.value);
        formData.append("bg_color", bgColor.value);
        formData.append("size", sizeInput.value);

        if (logoInput.files[0]) {
            formData.append("logo", logoInput.files[0]);
        }

        const response = await fetch(API_URL, {
            method: "POST",
            body: formData
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || "QR generation failed.");
        }

        const blob = await response.blob();

        currentQR = URL.createObjectURL(blob);
        qrImage.src = currentQR;

        downloadBtn.disabled = false;
        message.textContent = "QR code generated successfully!";

        saveHistory(url);

    } catch (error) {
        message.textContent =
            error.message === "Failed to fetch"
            ? "Cannot connect to Python backend. Is Flask running?"
            : error.message;
    } finally {
        generateBtn.disabled = false;
    }
}

downloadBtn.addEventListener("click", () => {
    if (!currentQR) return;

    const link = document.createElement("a");
    link.href = currentQR;
    link.download = "qrify.png";
    link.click();
});

copyBtn.addEventListener("click", async () => {
    const url = urlInput.value.trim();

    if (!url) {
        message.textContent = "Enter a URL first.";
        return;
    }

    try {
        await navigator.clipboard.writeText(url);
        message.textContent = "URL copied!";
    } catch {
        message.textContent = "Could not copy URL.";
    }
});

document.getElementById("themeToggle").addEventListener("click", () => {
    document.body.classList.toggle("dark");

    localStorage.setItem(
        "qrifyTheme",
        document.body.classList.contains("dark") ? "dark" : "light"
    );
});

if (localStorage.getItem("qrifyTheme") === "dark") {
    document.body.classList.add("dark");
}

function saveHistory(url) {
    let history = JSON.parse(localStorage.getItem("qrifyHistory") || "[]");

    history = history.filter(item => item !== url);
    history.unshift(url);
    history = history.slice(0, 10);

    localStorage.setItem("qrifyHistory", JSON.stringify(history));

    renderHistory();
}

function renderHistory() {
    const history = JSON.parse(localStorage.getItem("qrifyHistory") || "[]");
    const container = document.getElementById("history");

    container.innerHTML = "";

    history.forEach(url => {
        const item = document.createElement("div");
        item.className = "historyItem";

        const text = document.createElement("span");
        text.textContent = url;

        const button = document.createElement("button");
        button.textContent = "Generate Again";

        button.addEventListener("click", () => {
            urlInput.value = url;
            generateQR();
        });

        item.append(text, button);
        container.appendChild(item);
    });
}

document.getElementById("clearHistory").addEventListener("click", () => {
    localStorage.removeItem("qrifyHistory");
    renderHistory();
});

renderHistory();
