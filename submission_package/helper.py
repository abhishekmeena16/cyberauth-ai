import os
import shutil
import subprocess
import zipfile

BASE_DIR = "/Users/abhishekmeena/.gemini/antigravity/scratch/cyberauth-ai"
SUBMISSION_DIR = os.path.join(BASE_DIR, "submission_package/CSE_Group07_CyberAuthAI_MidSem")
CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

def html_to_pdf(html_content, output_pdf_path):
    temp_html_path = output_pdf_path.replace(".pdf", ".html")
    with open(temp_html_path, "w", encoding="utf-8") as f:
        f.write(html_content)
    
    cmd = [
        CHROME_PATH,
        "--headless",
        "--disable-gpu",
        f"--print-to-pdf={output_pdf_path}",
        temp_html_path
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    print(f"  ✔ Created PDF: {os.path.basename(output_pdf_path)} ({os.path.getsize(output_pdf_path)} bytes)")

print("PDF conversion helper ready.")
