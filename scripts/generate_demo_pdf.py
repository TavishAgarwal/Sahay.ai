import base64
import os
import subprocess
import sys

SCREENSHOTS_DIR = "/Users/tavishagarwal/Desktop/Sahay-ai/docs/screenshots"
HTML_OUT = "/Users/tavishagarwal/Desktop/Sahay-ai/docs/sahay_demo_guide.html"
PDF_OUT = "/Users/tavishagarwal/Desktop/Sahay-ai/docs/Sahay_AI_Complete_Demo_Guide.pdf"
CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

def get_b64_image(filename):
    path = os.path.join(SCREENSHOTS_DIR, filename)
    if not os.path.exists(path):
        print(f"Warning: {path} does not exist!")
        return ""
    with open(path, "rb") as f:
        data = f.read()
    return f"data:image/png;base64,{base64.b64encode(data).decode('utf-8')}"

img_landing = get_b64_image("01_landing_home.png")
img_onboarding = get_b64_image("01_onboarding_form.png")
img_dashboard = get_b64_image("02_dashboard.png")
img_conversation = get_b64_image("03_conversation_settings.png")
img_practice = get_b64_image("04_practice.png")
img_parent = get_b64_image("05_parent_info.png")

print(f"Loaded images. Landing: {len(img_landing)}, Dashboard: {len(img_dashboard)}, Conversation: {len(img_conversation)}")
