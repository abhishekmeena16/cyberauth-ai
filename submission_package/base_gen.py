"""
CyberAuth AI - Master Deliverables Base Generator
Configures common styles, Chrome PDF rendering, and shared paths.
"""

import os
import shutil
import subprocess
import zipfile

BASE_DIR = "/Users/abhishekmeena/.gemini/antigravity/scratch/cyberauth-ai"
SUBMISSION_DIR = os.path.join(BASE_DIR, "submission_package/CyberAuthAI_Project_Submission")
ALT_SUBMISSION_DIR = os.path.join(BASE_DIR, "submission_package/CSE_Group07_CyberAuthAI_MidSem")
CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

COMMON_CSS = """
<style>
  @page {
    size: A4;
    margin: 16mm 16mm 18mm 16mm;
    @bottom-right {
      content: counter(page);
    }
  }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    color: #1e293b;
    line-height: 1.55;
    font-size: 12.5px;
  }
  h1 { font-size: 22px; color: #0f172a; margin-top: 22px; margin-bottom: 10px; border-bottom: 2px solid #0284c7; padding-bottom: 5px; }
  h2 { font-size: 17px; color: #0369a1; margin-top: 18px; margin-bottom: 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
  h3 { font-size: 14px; color: #334155; margin-top: 14px; margin-bottom: 6px; }
  h4 { font-size: 12.5px; color: #475569; margin-top: 10px; margin-bottom: 4px; }
  p { margin-bottom: 8px; text-align: justify; }
  ul, ol { margin-top: 4px; margin-bottom: 8px; padding-left: 20px; }
  li { margin-bottom: 3px; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0 14px 0; font-size: 11.5px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 9px; text-align: left; vertical-align: top; }
  th { background-color: #f1f5f9; color: #0f172a; font-weight: 600; }
  tr:nth-child(even) { background-color: #f8fafc; }
  .badge { display: inline-block; padding: 2px 7px; border-radius: 9999px; font-size: 9.5px; font-weight: 600; text-transform: uppercase; font-family: monospace; }
  .badge-green { background: #dcfce7; color: #166534; border: 1px solid #86efac; }
  .badge-blue { background: #e0f2fe; color: #075985; border: 1px solid #7dd3fc; }
  .badge-amber { background: #fef3c7; color: #92400e; border: 1px solid #fde68a; }
  .badge-red { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; }
  .callout { background: #f0fdf4; border-left: 4px solid #16a34a; padding: 9px 12px; margin: 10px 0; border-radius: 0 5px 5px 0; }
  .callout-info { background: #f0f9ff; border-left: 4px solid #0284c7; padding: 9px 12px; margin: 10px 0; border-radius: 0 5px 5px 0; }
  .callout-warn { background: #fffbeb; border-left: 4px solid #f59e0b; padding: 9px 12px; margin: 10px 0; border-radius: 0 5px 5px 0; }
  .code-block { background: #0f172a; color: #f8fafc; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 10.5px; padding: 10px 12px; border-radius: 6px; overflow-x: auto; margin: 8px 0; line-height: 1.4; }
  .formula-box { background: #f8fafc; border: 1px solid #cbd5e1; border-left: 3px solid #0284c7; padding: 8px 12px; margin: 8px 0; font-family: ui-monospace, monospace; font-size: 11px; }
  .page-break { page-break-after: always; }
  .cover-page { height: 90vh; display: flex; flex-direction: column; justify-content: space-between; text-align: center; padding: 35px 20px; }
  .cover-title { font-size: 26px; font-weight: 800; color: #0f172a; line-height: 1.25; margin-top: 30px; }
  .cover-subtitle { font-size: 15px; color: #0284c7; margin-top: 10px; font-weight: 600; letter-spacing: 0.3px; }
  .cover-badge { display: inline-block; background: #e0f2fe; color: #0369a1; padding: 5px 14px; border-radius: 18px; font-size: 11px; font-weight: bold; margin-top: 12px; border: 1px solid #bae6fd; }
  .cover-meta { margin: 35px auto; width: 90%; }
  .cover-meta table { margin: 0 auto; width: 100%; }
  .cover-footer { font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 12px; }
  .diagram-container { width: 100%; text-align: center; margin: 12px 0 16px 0; }
  .diagram-container img { max-width: 100%; height: auto; border: 1px solid #cbd5e1; border-radius: 6px; box-shadow: 0 1px 4px rgba(15, 23, 42, 0.08); }
  .diagram-caption { font-size: 10.5px; color: #64748b; font-style: italic; margin-top: 5px; text-align: center; }
</style>
"""

def render_pdf(html_content, output_path):
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    temp_html = output_path.replace(".pdf", ".html")
    with open(temp_html, "w", encoding="utf-8") as f:
        f.write(html_content)
    
    cmd = [
        CHROME_PATH,
        "--headless",
        "--disable-gpu",
        f"--print-to-pdf={output_path}",
        temp_html
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    size_kb = round(os.path.getsize(output_path) / 1024, 1)
    print(f"  ✔ Generated {os.path.basename(output_path)} ({size_kb} KB)")

print("Base generator module loaded.")
