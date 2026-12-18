import qrcode

data = "https://forms.gle/7mVxXo9u8dwhm97z9"
qr = qrcode.make(data)

qr.save("my_qr.png")

print("QR code created successfully!")
